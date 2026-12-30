// Run with node sync.test.cjs. Two isolated browser profiles and a fake Supabase API.
// No outbound requests, credentials, or real financial records.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=f=>fs.readFileSync(fs.existsSync(f)?f:'dist/'+f,'utf8');
let remote=null,writes=0,refreshes=0,attempts=0,race=false;
const email='owner@example.invalid',key='ipon.pocket.v1';
function storage(){
 const m=new Map();
 return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
}
async function api(input,options){
 const url=new URL(input),method=options.method,body=options.body&&JSON.parse(options.body);
 assert.match(options.headers.apikey,/^sb_publishable_/);
 const ok=(output,status=200)=>({ok:status<400,status,json:async()=>structuredClone(output)});
 const session={user:{email,id:'owner'},access_token:'session',refresh_token:'refresh',expires_in:3600};
 if(url.pathname.endsWith('/otp')){assert.equal(body.email,email);return ok({})}
 if(url.pathname.endsWith('/verify')){
  attempts++;assert.equal(body.type,'email');assert.ok(body.token_hash==='example-hash'||body.token==='12345678');return ok(session)
 }
 if(url.pathname.endsWith('/token')){refreshes++;return ok(session)}
 assert.equal(options.headers.Authorization,'Bearer session');
 if(url.pathname.endsWith('/logout'))return ok(null,204);
 assert.equal(url.pathname,'/rest/v1/ipon_ledgers');
 if(method!=='POST')assert.equal(url.searchParams.get('user_id'),'eq.owner');
 if(method==='GET'){
  if(!remote)return ok([]);
  if(url.searchParams.get('select')==='revision')return ok([{revision:remote.revision}]);
  return ok([remote])
 }
 if(method==='POST'&&remote)return ok({},409);
 if(method==='PATCH'){
  if(race){race=false;remote.revision++;remote.data.week=8100}
  if(url.searchParams.get('revision')!=='eq.'+remote.revision)return ok([])
 }
 writes++;
 remote={revision:(remote?.revision||0)+1,data:Object.fromEntries(Object.entries(body.data).reverse())};
 return ok([{revision:remote.revision}])
}
function device(localStorage=storage(),WebSocket){
 const els={},events={},tasks=new Map();let counter=0;
 function el(id){return els[id]??={id,dataset:{},style:{},value:'',setAttribute(){},addEventListener(){},
  showModal(){this.open=true},close(){this.open=false},querySelectorAll(){return []},querySelector(){return el('button')},scrollIntoView(){}}}
 const document={hidden:false,addEventListener(){},querySelectorAll:()=>[],
  getElementById(id){if(id==='syncSheet'&&!el('dialog').innerHTML?.includes('syncSheet'))return null;return el(id)}};
 const c=vm.createContext({console,document,localStorage,sessionStorage:storage(),navigator:{onLine:true},
  WebSocket,AbortController,URL,URLSearchParams,fetch:api,structuredClone,scrollTo(){},
  addEventListener:(e,fn)=>(events[e]??=[]).push(fn),
  setInterval(fn){events.tick=[fn]},setTimeout(fn,ms){tasks.set(++counter,{fn,ms});return counter},
  clearTimeout(id){tasks.delete(id)}});
 c.window=c;
 const js=code=>vm.runInContext(code,c);
 for(const file of ['pixels.js','focus.js','app.js','sync.js'])js(source(file));
 const flush=async()=>{
  for(let i=0;i<6;i++){
   for(const [id,{fn,ms}] of tasks)if(ms<2000){tasks.delete(id);fn()}
   await new Promise(r=>setImmediate(r))
  }
 };
 const submit=async()=>{el('editor').onsubmit({preventDefault(){}});await flush()};
 const click=async code=>{js('IponSync.'+code);await flush()};
 const login=async link=>{
  await click('open()');el('syncEmail').value=email;await submit();
  if(link){
   const before=attempts;
   el('proof').value='https://example.invalid/auth/v1/verify?token=example-hash&type=signup';await submit();
   assert.equal(attempts,before);
   const origin=/const origin='([^']+)'/.exec(source('sync.js'))[1];
   el('proof').value=origin+'/auth/v1/verify?token=example-hash&type=signup&redirect_to=http://localhost:3000'
  }else el('proof').value='12345678';
  await submit();assert.ok(localStorage.getItem(key+'.auth'));
 };
 return {js,login,localStorage,flush,click,submit,el,state:()=>el('cloud').dataset.state,
  timer(ms){const [id,t]=[...tasks].find(([,t])=>t.ms===ms);tasks.delete(id);t.fn()},
  fire:async e=>{events[e].forEach(fn=>fn());await flush()}};
}
// Trigger change notifications explicitly, with no polling ticks between writes and reads.
async function liveChecks(){
 remote=null;
 const sockets=[];
 class Socket {
  constructor(url){
   assert.match(url,/^wss:\/\/[^/]+\/realtime\/v1\/websocket\?vsn=1\.0\.0&apikey=sb_publishable_/);
   assert.ok(!url.includes('session'));sockets.push(this);
  }
  close(){this.closed=true}
  send(packet){
   const msg=JSON.parse(packet);
   if(msg.event==='heartbeat'){this.ping=msg;return}
   this.join=msg;
  }
  emit(event,payload,topic=this.join.topic,ref=null){
   this.onmessage({data:JSON.stringify({topic,event,payload,ref})});
  }
  ready(){
   this.onopen();
   const {event,topic,payload,ref}=this.join;
   assert.equal(event,'phx_join');assert.ok(topic.startsWith('realtime:'));
   assert.equal(payload.access_token,'session');
   const subscriptions=payload.config.postgres_changes;
   assert.deepEqual(subscriptions.map(x=>x.event),['INSERT','UPDATE']);
   for(const sub of subscriptions){
    assert.equal(sub.filter,'user_id=eq.owner');assert.equal(sub.schema,'public');
    assert.equal(sub.table,'ipon_ledgers');assert.deepEqual(sub.select,['user_id','revision']);
   }
   this.emit('phx_reply',{status:'ok',response:{postgres_changes:subscriptions}},topic,ref);
   this.emit('system',{extension:'postgres_changes',status:'ok'});
  }
  signal(type='UPDATE',id='owner'){
   this.emit('postgres_changes',{ids:[1],data:{schema:'public',table:'ipon_ledgers',type,
     record:{user_id:id,revision:remote.revision}}});
  }
 }
 const phone=device(storage(),Socket),mac=device(storage(),Socket);
 assert.equal(sockets.length,0);
 phone.js("demo=false;commit({...blank(),week:1000},'start')");
 await phone.login(true);await mac.login(false);
 const [a,b]=sockets;a.ready();b.ready();await phone.flush();await mac.flush();
 await phone.click("choose('push')");b.signal('INSERT');await mac.flush();
 assert.ok(mac.js('demo'));assert.match(mac.el('dialog').innerHTML,/Use cloud copy/);
 await mac.click("choose('pull')");assert.equal(mac.js('db.week'),1000);
 assert.match(mac.el('dialog').innerHTML,/Live sync on/);
 mac.js('dlg.close()');phone.js('dlg.close()');
 phone.js("commit({...db,week:2200},'saved')");await phone.flush();
 const saved=writes;
 b.signal('UPDATE','other');await mac.flush();assert.equal(mac.js('db.week'),1000);
 b.signal();b.signal();a.signal();await mac.flush();await phone.flush();
 assert.equal(mac.js('db.week'),2200);assert.equal(writes,saved);
 mac.js("commit({...db,daily:800},'saved')");await mac.flush();
 a.signal();await phone.flush();assert.equal(phone.js('db.daily'),800);
 // A signal during an edit must not replace the draft or open form.
 mac.js('setup()');
 phone.js("commit({...db,daily:900},'saved')");await phone.flush();
 b.signal();await mac.flush();assert.equal(mac.js('db.daily'),800);assert.equal(mac.state(),'pending');
 mac.js('dlg.close()');await mac.fire('focus');assert.equal(mac.js('db.daily'),900);
 // A missed event is reconciled on re-subscription.
 b.onclose();assert.ok(b.closed);await mac.flush();
 const replacement=sockets.at(-1);assert.notEqual(replacement,b);
 phone.js("commit({...db,week:3200},'saved')");await phone.flush();
 replacement.ready();await mac.flush();assert.equal(mac.js('db.week'),3200);
 mac.timer(20000);assert.equal(replacement.ping.topic,'phoenix');
 replacement.emit('phx_reply',{status:'ok'},'phoenix',replacement.ping.ref);
 mac.timer(20000);assert.ok(!replacement.closed);
 await mac.fire('pagehide');assert.ok(replacement.closed);
 await mac.fire('pageshow');const refreshed=sockets.at(-1);refreshed.ready();await mac.flush();
 await mac.click('disconnect()');assert.ok(refreshed.closed);
 phone.js("commit({...db,week:4200},'saved')");await phone.flush();
 refreshed.signal();await mac.flush();assert.equal(mac.js('db.week'),3200);
 console.log('Realtime insert, bidirectional updates, owner filter, duplicate events, draft protection, heartbeat, reconnect and sign-out passed.');
}

async function weeklyResetChecks(){
 remote=null;
 const phone=device(),mac=device();
 phone.js("demo=false;commit({...blank(),week:300000,open:[900000,0,0,0,0],limits:{Food:100000},tx:[{date:today(),type:'Expense',a:35000,w:'Cash',note:'Lunch',cat:'Food',to:''}]},'start')");
 await phone.login(true);await phone.click("choose('push')");
 await mac.login(false);await mac.click("choose('pull')");
 for(const d of [phone,mac])d.js('dlg.close()');
 const original=phone.js('JSON.stringify(db)'),wallet=phone.js('calc().total');
 assert.match(phone.js('weekly()'),/aria-label="Reset weekly spending"/);
 assert.match(phone.js('planner()'),/aria-label="Reset weekly spending"/);
 assert.doesNotMatch(phone.js('weekOffset=-1;weekly()'),/resetWeek\(/);
 phone.js('weekOffset=0; hide=true; resetWeek()');
 assert.doesNotMatch(phone.el('dialog').innerHTML,/₱|3,000/);
 phone.js('dlg.close();hide=false');
 assert.equal(phone.js('JSON.stringify(db)'),original);
 phone.js('resetWeek()');assert.match(phone.el('dialog').innerHTML,/₱3,000 left/);
 assert.equal(phone.js('stats().left'),265000);
 await phone.submit();
 assert.equal(phone.js('stats().used'),0);
 assert.equal(phone.js('stats().left'),300000);
 assert.equal(phone.js('stats().guide===Math.floor(300000/stats().remaining)'),true);
 assert.equal(phone.js('calc().total'),wallet);
 assert.equal(phone.js('spent(start(),today(),"Food")'),35000);
 assert.equal(phone.js('JSON.stringify(db.tx)'),JSON.stringify(JSON.parse(original).tx));
 assert.match(phone.js('weekly()'),/₱350 spent/);
 assert.match(phone.js('weekly()'),/₱0 since reset/);
 assert.ok(phone.js('valid(clone())'));
 assert.ok(!phone.js('valid({...db,weekReset:{cycle:-5,date:today()}})'));
 await mac.fire('tick');assert.equal(mac.js('stats().left'),300000);
 phone.js('undoChange()');await phone.flush();
 assert.equal(phone.js('JSON.stringify(db)'),original);
 phone.js('resetWeek()');await phone.submit();
 async function purchase(amount,index=-1){
  phone.js("entry({a:5000},"+index+")");
  for(const [id,v] of Object.entries({type:'Expense',a:String(amount),date:phone.js('today()'),w:'Cash',cat:'Food',to:'',memo:'Lunch'}))phone.el(id).value=v;
  await phone.submit();
 }
 await purchase(50);assert.equal(phone.js('stats().left'),295000);
 await purchase(400,1);assert.equal(phone.js('stats().left'),295000);
 await purchase(80,1);assert.equal(phone.js('stats().left'),292000);
 assert.equal(phone.js('spent(today())'),48000);
 phone.js('resetWeek()');await phone.submit();
 await purchase(30);assert.equal(phone.js('stats().left'),297000);
 assert.equal(phone.js('spent(today())'),51000);
 assert.equal(device(phone.localStorage).js('stats().left'),297000);
 await mac.fire('tick');assert.equal(mac.js('stats().left'),297000);
 assert.equal(mac.js("db.weekReset.date=shift(start(),-1);stats().used"),51000);
 assert.doesNotMatch(mac.js("db.week=0;weekly()+planner()"),/resetWeek\(/);
 console.log('Weekly restart, history, privacy, Undo, repeat resets, same-day edits, reload, rollover and sync passed.');
}

async function allowanceChecks(){
 remote=null;
 const phone=device(),mac=device();
 phone.js("demo=false;commit({...blank(),week:300000,open:[0,800000,0,0,0],limits:{Food:80000}},'start')");
 await phone.login(true);await phone.click("choose('push')");
 await mac.login(false);await mac.click("choose('pull')");
 for(const d of [phone,mac])d.js('dlg.close()');
 const {js,el,submit}=phone;
 const today=js('today()');
 async function expense(amount,include,w='GCash',edit=false,date=today){
  for(const [id,v] of Object.entries({type:'Expense',a:String(amount),date,w,cat:'Food',to:'',memo:'Lunch'}))el(id).value=v;
  js(edit?'editTx(0)':'entry(parse("120 lunch gcash"))');
  assert.equal(el('weeklyChoice').hidden,false);
  assert.equal(/id="includeWeekly" checked/.test(el('dialog').innerHTML),!edit||js('db.tx[0].inWeeklyBudget!==false'));
  el('includeWeekly').checked=include;
  await submit();
 }
 await expense(120,false);
 assert.equal(js('stats().left'),300000);
 assert.equal(js('calc().bal[1]'),788000);
 assert.equal(js('spent(today())'),12000);
 assert.equal(js('spent(start(),today(),"Food")'),12000);
 assert.match(js('weekly()'),/₱0 used.*₱3,000 left/);
 assert.match(js('planner()'),/₱0 \/ ₱3,000/);
 assert.match(js('activity()'),/Outside weekly budget/);
 assert.ok(js('valid(clone())'));
 assert.ok(!js("valid({...db,tx:[{...db.tx[0],inWeeklyBudget:'false'}]})"));
 assert.equal(device(phone.localStorage).js('stats().left'),300000);
 await mac.fire('tick');
 assert.equal(mac.js('db.tx[0].inWeeklyBudget'),false);
 assert.equal(mac.js('stats().used'),0);
 await expense(120,true,'GCash',true);
 assert.equal(js('stats().used'),12000);
 assert.equal(js('calc().bal[1]'),788000);
 assert.doesNotMatch(js('activity()'),/Outside weekly budget/);
 await expense(500,false,'Metrobank');
 assert.equal(js('calc().owed'),50000);
 assert.equal(js('stats().left'),288000);
 assert.equal(js('spent(today())'),62000);
 js('resetWeek()');await submit();
 await expense(70,false);await expense(30,true);
 assert.equal(js('stats().left'),297000);
 assert.equal(js('spent(today())'),72000);
 assert.match(js('weekly()'),/₱30 since reset/);
 await expense(90,false,'GCash',false,js('shift(start(),-1)'));
 assert.match(js('weekOffset=-1;weekly()'),/₱0 used.*₱3,000 left/);
 assert.match(js('db.week=0;weekly()'),/₱90 spent/);
 for(const type of ['Income','Transfer','Debt payment']){
  el('type').value=type;js('txFields()');assert.equal(el('weeklyChoice').hidden,true);
 }
 console.log('Expense exclusions, edits, actual spending, credit balances, resets, history, backup and sync passed.');
}

async function weeklyIncomeChecks(){
 remote=null;
 const phone=device(),mac=device();
 const {js,el,submit}=phone;
 js("demo=false;commit({...blank(),week:300000,open:[500000,0,0,0,0],tx:[{date:today(),type:'Expense',cat:'Food',w:'Cash',to:'',note:'Lunch',a:18000}]},'start')");
 await phone.login(true);await phone.click("choose('push')");
 await mac.login(false);await mac.click("choose('pull')");
 for(const device of [phone,mac])device.js('dlg.close()');
 function fill(type,cat,amount,w='GCash'){
  for(const [id,v] of Object.entries({type,cat,a:String(amount),w,date:js('today()'),to:'',memo:''}))el(id).value=v;
 }
 const before=js('JSON.stringify(db)');
 fill('Income','Weekly allowance',2500);
 el('quick').value='2500 weekly allowance gcash';
 js('reviewQuick()');
 assert.match(el('dialog').innerHTML,/resets your weekly budget to ₱3,000/);
 assert.match(el('fields').innerHTML,/selected>Weekly allowance/);
 assert.equal(el('allowanceHint').hidden,false);
 assert.equal(js('JSON.stringify(db)'),before);
 await submit();
 assert.equal(js('calc().bal[1]'),250000);
 assert.equal(js('stats().left'),300000);
 assert.equal(js('spent(today())'),18000);
 assert.match(el('toast').innerHTML,/Weekly budget reset/);
 assert.ok(js('valid(clone())'));
 await mac.fire('tick');
 assert.equal(mac.js('stats().left'),300000);
 assert.equal(mac.js('calc().bal[1]'),250000);
 js('undoChange()');await phone.flush();
 assert.equal(js('JSON.stringify(db)'),before);
 await mac.fire('tick');assert.equal(mac.js('stats().left'),282000);
 fill('Income','Weekly allowance',3000);
 js("entry({type:'Income',a:300000})");await submit();
 fill('Expense','Food',100);
 js("entry({a:10000})");await submit();
 assert.equal(js('stats().left'),290000);
 fill('Income','Weekly allowance',3100);
 js('editTx(1)');assert.doesNotMatch(el('dialog').innerHTML,/allowanceHint/);await submit();
 assert.equal(js('stats().left'),290000);
 for(const source of ['Scholarship','Other income']){
  fill('Income',source,500);
  js("entry({type:'Income',a:50000})");
  assert.equal(el('allowanceHint').hidden,true);
  await submit();assert.equal(js('stats().left'),290000);
 }
 fill('Income','Weekly allowance',700);
 el('quick').value='700 baon gcash';
 js('reviewQuick()');await submit();
 assert.equal(js('db.weekReset.cycle'),2);
 assert.equal(js('stats().left'),300000);
 assert.equal(js('spent(today())'),28000);
 assert.equal(device(phone.localStorage).js('stats().left'),300000);
 await mac.fire('tick');
 assert.equal(mac.js('db.weekReset.cycle'),2);
 assert.equal(mac.js('stats().left'),300000);
 console.log('Weekly allowance resets, quick entry, repeated income, edits, other income, Undo and sync passed.');
}

(async()=>{
 const a=device(),b=device();
 a.js("demo=false;commit({...blank(),open:[100000,0,0,0,0]},'start')");
 await a.login(true);
 assert.equal(a.state(),'choose');assert.equal(writes,0);
 await a.click("choose('push')");assert.equal(writes,1);assert.equal(a.state(),'ok');
 await b.login(false);assert.ok(b.js('demo'));assert.equal(writes,1);
 await b.click("choose('pull')");assert.equal(b.js('db.open[0]'),100000);assert.equal(b.state(),'ok');
 b.js('dlg.close()');a.js('dlg.close()');
 a.js("commit({...db,goals:[{name:'Travel',a:1000,target:4000}]},'saved')");
 await a.flush();await b.fire('tick');assert.equal(b.js('db.goals[0].name'),'Travel');assert.equal(writes,2);
 b.js("navigator.onLine=false;commit({...db,deductMetrobank:false},'saved')");
 await b.flush();assert.equal(b.state(),'offline');assert.equal(writes,2);
 const resumed=device(b.localStorage);await resumed.flush();assert.equal(writes,3);
 await a.fire('focus');assert.equal(a.js('db.deductMetrobank'),false);
 resumed.js("navigator.onLine=false;commit({...db,week:3500},'saved')");
 a.js("commit({...db,daily:500},'saved')");await a.flush();
 resumed.js("navigator.onLine=true");await resumed.fire('online');
 assert.equal(resumed.state(),'choose');assert.equal(remote.data.week,0);
 await resumed.click('open()');await resumed.click("choose('pull')");assert.equal(resumed.js('db.week'),3500);
 await resumed.submit();assert.equal(resumed.js('db.week'),0);assert.equal(resumed.js('db.daily'),500);
 assert.equal(JSON.parse(resumed.localStorage.getItem(key+'.previous')).week,3500);
 race=true;
 a.js("commit({...db,daily:700},'saved')");await a.flush();
 assert.equal(a.state(),'choose');assert.equal(remote.data.week,8100);assert.equal(a.js('db.daily'),700);
 await a.click('open()');await a.click("choose('push')");await a.submit();
 assert.equal(remote.data.daily,700);assert.equal(JSON.parse(a.localStorage.getItem(key+'.previous')).week,8100);
 resumed.js('setup()');await resumed.fire('tick');assert.equal(resumed.js('db.daily'),500);
 resumed.js('dlg.close()');await resumed.fire('tick');assert.equal(resumed.js('db.daily'),700);
 const auth=JSON.parse(a.localStorage.getItem(key+'.auth'));auth.until=0;
 a.localStorage.setItem(key+'.auth',JSON.stringify(auth));await a.fire('tick');assert.equal(refreshes,1);
 await a.click('disconnect()');assert.equal(a.state(),'off');assert.equal(a.js('db.daily'),700);
 const count=writes;await a.fire('tick');assert.equal(count,writes);
 remote=null;const empty=device();await empty.login(false);assert.equal(writes,count);assert.equal(empty.state(),'choose');
 console.log('Two-device setup, authentication, sync, offline recovery, conflicts, backups, open forms, refresh, sign-out and demo safety passed.')
 await liveChecks();
 await weeklyResetChecks();
 await allowanceChecks();
 await weeklyIncomeChecks();await studyChecks();await recallNoteChecks();roundChecks();await freshChecks();breakCreditChecks();await liftChecks();await manualTimeChecks();await examSeriesChecks();await rotationChecks();balanceChecks();await focusChecks();await beFocusedChecks();
})().catch(e=>{console.error(e);process.exitCode=1})

async function studyChecks(){
 const d=device(),{js,el,submit}=d;
 js("Date=class extends Date {constructor(...args){super(...(args.length?args:[Date.UTC(2026,11,26)]))}};demo=false;db=blank();db.open[0]=12345;page=5;render()");
 assert.match(el('app').innerHTML,/Spaced review/);
 const plan={from:'2027-04-05',exam:'2027-04-09',hours:4,saturday:0};
 const pace=(rows,now,p=plan)=>js('studyProgress('+JSON.stringify(rows)+','+JSON.stringify(p)+',"'+now+'")');
 const a=pace([],'2027-04-06');
 assert.equal(a.target,80);assert.equal(a.gap,60);assert.equal(a.daysLeft,3);
 const row={date:'2027-04-06',min:25,subject:'Surgery',done:true};
 const b=pace([row,{...row,done:false}],'2027-04-06');
 assert.equal(b.need,55);assert.equal(b.coverage,1);assert.equal(b.logged,25);
 assert.equal(pace([],'2027-04-09').target,0);
 assert.equal(pace([],'2027-04-03',{...plan,from:'2027-04-02'}).target,0);
 js('studySettings()');
 for(const [k,v] of Object.entries({studyFrom:js('shift(today(),-4)'),examDay:js('shift(today(),10)'),studyHours:'20',studySat:'0'}))el(k).value=v;
 await submit();assert.equal(js('db.studyPlan.hours'),20);
 js('studyTool=3;studyBlock(true)');
 for(const [k,v] of Object.entries({rs:'OB-GYN',rt:'Preeclampsia',rd:js('today()'),rstatus:'Completed',rmin:'10',rc:'4',rq:'10',rn:'',rm:'Catch-up'}))el(k).value=v;
 await submit();
 assert(js('valid(db)'));assert.equal(js('db.reviews.length'),1);
 assert.equal(js('topicQueue(db.reviews,today())[0].due'),js('shift(today(),1)'));
 js("db.reviews.unshift({...db.reviews[0],date:shift(today(),-2),correct:10})");
 assert.equal(js('topicQueue(db.reviews,today())[0].level'),0);
 js('db.reviews[1].correct=9');
 assert.equal(js('topicQueue(db.reviews,today())[0].due'),js('shift(today(),3)'));
 js("db.reviews.push({...db.reviews[0],date:shift(today(),-2),done:false,topic:'Missed'}); spreadMissed()");
 assert(js('db.reviews[2].date<today()'));await submit();
 assert(js('db.reviews[2].date>today()&&day(db.reviews[2].date)!==6'));
 const reload=device(d.localStorage);
 assert(reload.js('valid(db)&&db.studyPlan.hours===20&&db.open[0]===12345&&db.reviews.length===3'));
 console.log('Compre pacing, school Saturdays, recall intervals, missed sessions, plan persistence and wallet preservation passed.');
}

async function rotationChecks(){
 const {js,el,submit}=device();
 js("Date=class extends Date {constructor(...args){super(...(args.length?args:[Date.UTC(2026,11,26)]))}};demo=false;db=blank();page=5;render()");
 assert.equal(js("planForStudy().exam"),'2027-03-01');
 assert.equal(js("studyCapacity(planForStudy(),'2027-02-01')"),148*60);
 const minutes=d=>js("studyDay(planForStudy(),'"+d+"').min");
 assert.equal(minutes('2027-01-06'),60);
 assert.equal(minutes('2027-01-14'),30);
 assert.equal(minutes('2027-01-29'),30);
 assert.equal(minutes('2027-01-31'),30);
 assert.equal(minutes('2027-02-01'),240);
 assert.equal(minutes('2027-02-05'),300);
 assert.equal(minutes('2027-02-06'),480);
 assert.equal(minutes('2027-02-07'),480);
 assert.equal(minutes('2027-03-01'),0);
 js("db.studyPlan={from:rotationStart,exam:'2027-02-28',hours:270,saturday:2}");
 assert.equal(js("planForStudy().exam"),'2027-03-01');
 js("previewRoster='P'.repeat(37);studySettings()");
 for(const [k,v] of Object.entries({studyFrom:'2026-12-26',examDay:'2027-03-01',studyHours:'257.5',studySat:'3'}))el(k).value=v;
 await submit();
 assert(js("valid(db)&&db.studyPlan.roster.length===37"));
 assert.equal(minutes('2027-01-11'),180);
 js("editStudyDay('2027-01-11')");
 el('dayMinutes').value='0';el('shiftKind').value='Rest';
 await submit();assert.equal(minutes('2027-01-11'),0);
 js("restoreDay('2027-01-11')");assert.equal(minutes('2027-01-11'),180);
 js("studySwitch(1);reviewAnchor='2027-02-01';render()");
 assert.match(el('app').innerHTML,/Half day/);
 js("planMix('2027-02-01')");
 el('mixSubject').value='Surgery';el('mixTopic').value='Appendicitis';
 await submit();
 assert(js("valid(db)&&db.reviews.length===3&&sum(db.reviews,x=>x.min)===120&&studyMix('2027-02-01').length===3"));
 assert.equal(js("db.reviews.map(x=>x.mode).join(',')"),'Reading,Anki,Lecture video');
 assert(js("!valid({...db,studyPlan:{...db.studyPlan,weekday:-1}})"));
 console.log('Rotation, exam days, February availability, daily changes and material rounds passed.');
}

function balanceChecks(){
 const {js}=device();
 js("db=blank();db.studyPlan={from:'2026-12-27',exam:march,hours:154,saturday:2,weekday:120,friday:240,weekend:360,roster:'AFOPN'.repeat(7)+'AO',schedule:1}");
 const upgraded=js('planForStudy()');
 assert.equal(upgraded.from,'2026-12-26');assert.equal(upgraded.saturday,3);
 assert.equal(upgraded.weekday,240);assert.equal(upgraded.friday,300);assert.equal(upgraded.weekend,480);
 const minutes=(d,k)=>js("studyDay({...planForStudy(),roster:'"+k+"'.repeat(37)},'"+d+"').min");
 for(const [k,m] of Object.entries({A:120,P:180,F:300,N:240,O:240})){
  assert.equal(minutes('2027-01-04',k),m);
  assert.equal(minutes('2026-12-26',k),Math.min(180,m));
 }
 const p={from:'2027-02-01',exam:'2027-02-08',hours:37,weekday:240,friday:300,weekend:480,saturday:3};
 const pace=(rows,plan=p,now='2027-02-02')=>js('studyProgress('+JSON.stringify(rows)+','+JSON.stringify(plan)+',"'+now+'")');
 const row=(date,min,done=true)=>({date,min,done,subject:'Surgery'});
 const on=pace([row('2027-02-01',240),row('2027-02-02',100,false),row('2027-01-31',500)]);
 assert.equal(on.gap,0);assert.equal(on.target,240);assert.equal(on.logged,240);
 const behind=pace([row('2027-02-01',120)]);
 assert.equal(behind.target,270);assert.equal(behind.shortfall,0);assert.equal(behind.gap,120);
 assert.equal(behind.targets.get('2027-02-06').min,480);
 const disabled=pace([],{...p,extra:false});
 assert.equal(disabled.target,240);assert.equal(disabled.shortfall,240);
 const excess=pace([row('2027-02-01',300)]);
 assert.equal(excess.gap,-60);assert.equal(excess.target,230);
 const sameDay=pace([row('2027-02-01',180),row('2027-02-02',315)]);
 assert.equal(sameDay.balance,15);assert.equal(sameDay.target,255);assert.equal(sameDay.need,0);
 assert.equal([...sameDay.targets].slice(1).reduce((n,[,t])=>n+t.min,0),sameDay.left);
 assert.equal(pace([],{...p,changes:{'2027-02-02':{kind:'R',min:0}}}).target,0);
 assert.equal(pace([row('2027-02-08',600)],p,'2027-02-08').logged,0);
 assert(js("!valid({...db,studyPlan:{...db.studyPlan,goalMinutesExtra:60}})"));
 console.log('Dec 26 start, shift limits, carried surplus, capped deficits, real-time credit, opt-out and date exclusions passed.');
}

async function focusChecks(){
 remote=null;
 const a=device(),b=device(),{js,el}=a;
 js("demo=false;commit({...blank(),open:[4200,0,0,0,0],reviews:[{subject:'OB-GYN',mode:'Reading',topic:'Labor',date:today(),min:60,notes:'Unit 1',done:false,total:0,correct:0}]},'start')");
 await a.login(true);await a.click("choose('push')");
 await b.login(false);await b.click("choose('pull')");
 js("dlg.close();let now=Date.now();Date.now=()=>now;Pomodoro.loadSession(0);Pomodoro.act('start')");
 const advance=seconds=>js("now+="+seconds*1000+";Pomodoro.tick()");
 advance(60);
 assert.equal(el('focusTime').textContent,'39:00');
 js("Pomodoro.act('pause')");advance(100);
 assert.equal(el('focusTime').textContent,'39:00');
 js("Pomodoro.act('pause');studySettings()");advance(2340);
 assert(js('dlg.open&&!db.reviews[0].done&&db.reviews.length===1'));
 js("dlg.close();Pomodoro.tick()");
 assert.equal(el('focusTime').textContent,'10:00');
 assert(js("valid(db)&&db.reviews.length===2&&db.reviews[0].min===20&&db.reviews[1].min===40&&db.open[0]===4200"));
 advance(95);js("Pomodoro.act('skip')");advance(1);
 assert.equal(js('Pomodoro.stats().seconds'),95);
 assert.equal(js('Pomodoro.stats().minutes'),40);
 await a.flush();await b.fire('tick');
 assert.equal(b.js('Pomodoro.stats().minutes'),40);assert.equal(b.js('Pomodoro.stats().seconds'),95);
 assert.equal(b.js('db.open[0]'),4200);
 js("Pomodoro.act('start')");advance(3100);
 assert.equal(js('db.reviews.length'),2);
 assert(js("db.reviews[0].done&&Pomodoro.stats().total===80"));
 js("Pomodoro.act('start')");advance(2400);assert.equal(el('focusTime').textContent,'25:00');
 advance(1500);assert(js('valid(db)&&Pomodoro.stats().total===120&&Pomodoro.stats().seconds===2195'));
 js("Pomodoro.act('start');Pomodoro.act('stop')");await a.submit();advance(3000);
 assert.equal(js('Pomodoro.stats().rounds'),3);
 const c=device();c.js("demo=false;commit(blank(),'Start');Pomodoro.act('start')");
 const snap=c.localStorage.getItem('ganap.pomodoro.1'),end=JSON.parse(snap).until;
 const r=device(c.localStorage);
 r.js("Date.now=()=>"+(end+700000)+";Pomodoro.tick()");
 assert(r.js("db.reviews.length===1&&db.reviews[0].breakSeconds===600&&valid(db)"));
 c.localStorage.setItem('ganap.pomodoro.1',snap);
 r.js("Pomodoro.tick();Pomodoro.tick()");
 assert.equal(r.js("db.reviews.length"),1);
 r.js("db.reviews.push({...db.reviews[0],date:shift(today(),-2)});db.studyPlan={...planForStudy(),schedule:2,exam:shift(today(),10),from:shift(today(),-3),changes:{[shift(today(),-1)]:{kind:'R',min:0}}}");
 assert.equal(r.js("Pomodoro.stats().streak"),2);
 r.js("db.studyPlan.changes={}");
 assert.equal(r.js("Pomodoro.stats().streak"),1);
 console.log('Focus pause, drafts, matching plans, breaks, long cycles, cancel, sync, reload, duplicate protection and rest-day streak passed.');
}

async function beFocusedChecks(){
 remote=null;
 const mac=device(),phone=device(),{js,el,submit}=mac;
 js("demo=false;commit({...blank(),open:[10000,0,0,0,0]},'setup')");
 await mac.login(true);await mac.click("choose('push')");
 await phone.login(false);await phone.click("choose('pull')");
 js("dlg.close();let clockNow=Date.now();Date.now=()=>clockNow;window.crypto={getRandomValues(b){b.fill(7);return b}};window.location={origin:'https://example.invalid',pathname:'/Finance/',search:'',hash:'#be-focused'};window.history={replaceState(){location.hash='#compre'}}");
 js(source('befocused.js'));
 const config=()=>JSON.parse(mac.localStorage.getItem('ganap.beFocused.1'));
 const url='#bf-end='+config().code;
 async function trigger(minutes){
  js('clockNow+='+minutes*60000+';location.hash="'+url+'"');
  await mac.fire('hashchange');
 }
 assert(!config().enabled);
 js("dlg.close()");await trigger(1);
 assert(config().tested&&!config().enabled);assert(!js('db.reviews'));
 assert.match(el('dialog').innerHTML,/Test received/);
 for(const [id,val] of Object.entries({bfMin:'40',bfMode:'Reading',bfSubject:'Surgery',bfTopic:'Hernia'}))el(id).value=val;
 await submit();assert(config().enabled);
 await trigger(40);await phone.fire('tick');
 for(const d of [mac,phone])assert(d.js("valid(db)&&db.open[0]===10000&&db.reviews.length===1&&db.reviews[0].topic==='Hernia'&&db.reviews[0].min===40&&Pomodoro.stats().rounds===1"));
 assert(!JSON.stringify(remote).includes(config().code));
 await trigger(0);assert.equal(js('db.reviews.length'),1);
 js('BeFocused.disconnect()');await trigger(41);assert.equal(js('db.reviews.length'),1);
 console.log('Be Focused setup, dry run, work log, sync, repeats and revocation passed.');
}


async function recallNoteChecks(){
 remote=null;
 const mac=device(),phone=device(),{js,el,submit}=mac;
 js("demo=false;page=5;commit({...blank(),reviews:[{subject:'Surgery',mode:'Reading',topic:'Hernia',date:shift(today(),-1),min:40,notes:'',done:true,total:10,correct:4}]},'start')");
 await mac.login(true);await mac.click("choose('push')");
 await phone.login(false);await phone.click("choose('pull')");
 js("dlg.close();let now=Date.now();Date.now=()=>now");
 const snapshot=()=>js("JSON.stringify([db.reviews,topicQueue(db.reviews,today()),studyProgress(db.reviews,planForStudy(),today()),Pomodoro.stats()])");
 const before=snapshot();
 assert.doesNotMatch(el('app').innerHTML,/Log recall/);
 js("db.recallNotes=[{subject:'Surgery',topic:'Hernia',date:today(),correct:0,total:0,notes:'Old note'}];editRecallNote(0)");
 assert.doesNotMatch(el('dialog').innerHTML,/rmin|rstatus/);
 for(const [k,v] of Object.entries({recallDate:js('today()'),recallText:'<miss>',recallCorrect:'11',recallTotal:'10'}))el(k).value=v;
 await submit();assert(js('db.recallNotes[0].notes==="Old note"'));
 el('recallCorrect').value='10';await submit();
 assert.equal(snapshot(),before);
 assert(js("valid(db)&&db.recallNotes.length===1&&recallHistory().includes(esc('<miss>'))"));
 assert(!js("valid({...db,recallNotes:[{...db.recallNotes[0],correct:11}]})"));
 await phone.fire('tick');
 assert(phone.js("db.recallNotes[0].correct===10&&db.reviews.length===1&&topicQueue(db.reviews,today())[0].weak"));
 js("editRecallNote(0)");el('recallText').value='Retry';await submit();
 assert(js("db.recallNotes.length===1&&db.recallNotes[0].notes==='Retry'"));
 assert.equal(snapshot(),before);
 js("Pomodoro.loadSession(0,reviewModes[0]);Pomodoro.act('start');now+=1500000;Pomodoro.tick();Pomodoro.tick()");
 assert(js("db.reviews.length===2&&db.reviews[1].mode==='Active recall'&&db.reviews[1].topic==='Hernia'&&Pomodoro.stats().minutes===25&&topicQueue(db.reviews,today())[0].due===shift(today(),3)"));
 const after=snapshot();
 js("deleteRecallNote(0)");assert.equal(snapshot(),after);assert(js('!db.recallNotes.length'));
 console.log('Recall notes, edits, deletion, sync and score isolation passed. Only the finished timer counted.');
}

function roundChecks(){
 const {js}=device();
 const budget=(n,k=40)=>js('focusBudget('+n+','+k+')');
 for(const [m,f,r] of [[0,0,0],[30,25,5],[60,40,10],[120,80,20],[180,120,45],[240,160,55],[300,200,65],[480,320,110]]){
  assert.deepEqual(Object.values(budget(m)).slice(2),[f,r,m-f-r]);
 }
 assert(js("Pomodoro.rhythms.every(p=>Array.from({length:721},(_,m)=>focusBudget(m,p.work)).every((z,m)=>z.focus+z.rest+z.free===m&&z.free>=0&&z.focus>=0))"));
 js("db=blank();db.studyPlan={...planForStudy(),from:'2027-02-01',exam:'2027-02-08',schedule:2,rhythm:40,hours:37};");
 const pace=rows=>js("studyProgress("+JSON.stringify(rows)+",planForStudy(),'2027-02-02')");
 assert(js("valid(db)&&!valid({...db,studyPlan:{...db.studyPlan,rhythm:42}})"));
 const missed=pace([]);
 assert.equal(missed.target,160);assert.equal(missed.gap,160);assert.equal(missed.goal,1480);
 const done=pace([{date:'2027-02-02',min:160,breakSeconds:3300,done:true}]);
 assert.equal(done.logged,160);assert.equal(done.need,0);
 assert.equal(done.targets.get('2027-02-06').min,320);
 js("db.studyPlan.changes={'2027-02-02':{kind:'R',min:0}}");
 assert.equal(pace([]).target,0);assert.equal(pace([]).goal,1320);
 console.log('All timer rhythms, long breaks, daily caps, optional catch-up and rest days passed.');
}

async function freshChecks(){
 const d=device(),{js,submit,el}=d;
 js("Date=class extends Date{constructor(...a){super(...(a.length?a:[Date.UTC(2027,1,4)]))}};demo=false;page=5;db=blank();db.studyPlan={...planForStudy(),schedule:2,from:'2027-02-01',exam:'2027-02-08',hours:37,goalMinutesExtra:0};db.reviews=[-3,-2,-1,0].map(i=>({date:shift(today(),i),subject:'Surgery',topic:'Test',mode:'Reading',min:30,notes:'',total:0,correct:0,done:true}));render()");
 const entries=js('JSON.stringify(db.reviews)');
 for(const rhythm of [0,40]){
  js('db.studyPlan.rhythm='+rhythm+';delete db.studyPlan.freshFrom;freshStart()');await submit();
  assert(js("valid(db)&&db.studyPlan.freshFrom===today()"));
  assert.equal(js('JSON.stringify(db.reviews)'),entries);
  const now=js('studyProgress(db.reviews,planForStudy(),today())');
  assert.equal(now.gap,0);assert.equal(now.target,now.base);assert.equal(now.logged,120);
  assert.equal(now.expected,90);assert.equal(now.need,now.base-30);
  assert.equal(now.goal,90+(rhythm?1000:1500));
  assert.equal(js('studyProgress(db.reviews,planForStudy(),shift(today(),1)).gap'),now.base-30);
  js('studySwitch(1)');
  assert.equal(el('app').innerHTML.split('✓ Complete').length-1,3);
 }
 assert(device(d.localStorage).js("db.studyPlan.freshFrom==='2027-02-04'&&valid(db)"));
 console.log('Fresh start preserves scores and minutes, closes earlier days and resumes normal pacing.');
}
function breakCreditChecks(){
 const {js}=device();
 const stats=(n=90)=>js(`(()=>{
 const day='2027-02-05';
 const p={...planForStudy(),from:'2027-02-01',exam:'2027-02-08',freshFrom:day,windowPercent:${n},rhythm:40};
 const row={date:day,done:true,min:40,focusId:'test',breakSeconds:600};
 return studyProgress([row,{...row,focusId:'prev',date:'2027-02-03'},{...row,focusId:'short',breakSeconds:95},{...row,done:false}],p,day);
 })()`);
 assert.equal(stats().todayMin,91);assert.equal(stats().logged,131);
 assert.equal(stats().target,270);assert.equal(stats().need,179);assert.equal(stats().gap,0);
 assert.equal(stats(100).target,300);assert.equal(stats(0).todayMin,80);
 console.log('Recorded breaks, partial rests, fresh start and focus-only settings passed.');
}
async function examSeriesChecks(){
 const d=device(),{js,submit,el}=d;
 js(`demo=false;page=5;db=blank();
 const daysOfTests=['2030-02-04','2030-02-05','2030-02-11'];
 db.studyPlan={...planForStudy(),schedule:2,from:'2030-02-01',exam:daysOfTests[2],
 hours:20,rhythm:40,windowPercent:90,
 changes:Object.fromEntries(daysOfTests.map(day=>[day,{min:0,kind:'R',examSubject:''}]))};`);
 assert(js("valid(db)&&daysOfTests.every(day=>studyProgress([],planForStudy(),day).target===0)"));
 assert(js("studyProgress([],planForStudy(),'2030-02-06').target>0"));
 const summary=day=>js("examSummary(planForStudy(),'"+day+"').countdown");
 assert.equal(summary('2030-02-01'),'3 days left');
 assert.equal(summary('2030-02-05'),'Exam day');
 assert.equal(summary('2030-02-06'),'5 days left');
 assert.equal(summary('2030-02-12'),'Exam passed');
 js("editStudyDay('2030-02-04')");
 assert.match(el('dialog').innerHTML,/paper2/);
 el('paper0').value='IM <test>';el('paper2').value='Surgery';
 await submit();
 assert(js("valid(db)&&examSummary(planForStudy(),'2030-02-04').info.includes('IM &#60;test&#62;')"));
 assert(device(d.localStorage).js("db.studyPlan.changes['2030-02-11'].examSubject==='Surgery'"));
 assert(js("studyMix('2030-02-04').length===0"));
 assert(js("examDates({...planForStudy(),changes:{}}).length===1"));
 console.log('Multiple exam dates, zero targets, gaps, countdown, saved subjects and escaping passed.');
}
async function manualTimeChecks(){
 const d=device(),{js,submit,el}=d;
 js("demo=false;page=5;db=blank();db.studyPlan={...planForStudy(),from:shift(today(),-1),exam:shift(today(),9),hours:20,schedule:2,rhythm:40,windowPercent:90,freshFrom:today()};manualLog()");
 for(const [k,v] of Object.entries({rs:'Surgery',rt:'Sample',rm:'Reading',rd:js('today()'),rmin:'40',rrest:'10',rstatus:'Completed'}))el(k).value=v;
 await submit();
 assert(js('valid(db)&&db.reviews[0].min===40&&!db.reviews[0].focusId'));
 assert(js('studyProgress(db.reviews,planForStudy(),today()).todayMin===50'));
 assert(js('countedTime({...planForStudy(),windowPercent:0},db.reviews)===40'));
 assert(device(d.localStorage).js("db.reviews[0].restMinutes===10"));
 js('studyEdit(0)');el('rrest').value='20';await submit();
 assert(js('db.reviews.length===1&&countedTime(planForStudy(),db.reviews)===60'));
 js('studyEdit(0)');el('rrest').value='0';await submit();
 assert(js('!db.reviews[0].restMinutes&&countedTime(planForStudy(),db.reviews)===40'));
 console.log('Manual focus, rest, persistence, editing, clearing and focus-only credit passed.');
}
async function liftChecks(){
 const {js,el,submit}=device();
 js("demo=false;db=blank();go(4);moveEdit();appendLift(0)");
 assert.equal(el('mvsteps').value,'Pull-ups');
 for(const [id,v] of Object.entries({mvname:'Upper',mvdate:js("today()"),mvmin:'45',mvnotes:''}))el(id).value=v;
 await submit();
 js("document.createElement=()=>({querySelector:()=>({})});$('setList').appendChild=()=>{};liftEditor(0,0);$('setList').children=[8,7].map(n=>({querySelector:k=>({value:k==='.kg'?0:n})}))");
 await submit();
 assert(js("valid(db)&&db.workouts[0].steps[0].sets[1].reps===7"));
 assert(js("liftHistory('pull-ups',shift(today(),1)).length===1"));
 js("moveEdit(0)");await submit();
 assert(js("db.workouts[0].steps[0].sets.length===2"));
 js("moveEdit(0,true)");await submit();
 assert(js("!db.workouts[1].steps[0].sets&&valid(db)"));
 assert(js("pplDays.length===6&&pplDays.every((_,i)=>{pplDay=i;return pplPlan()[2].length>=7})"));
 console.log('Set logging, history, edits, fresh copies and splits passed');
}
