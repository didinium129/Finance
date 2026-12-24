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
function device(localStorage=storage()){
 const els={},events={},tasks=new Map();let counter=0;
 function el(id){return els[id]??={id,dataset:{},style:{},value:'',setAttribute(){},addEventListener(){},
  showModal(){this.open=true},close(){this.open=false},querySelector(){return el('button')},scrollIntoView(){}}}
 const document={hidden:false,addEventListener(){},querySelectorAll:()=>[],
  getElementById(id){if(id==='syncSheet'&&!el('dialog').innerHTML?.includes('syncSheet'))return null;return el(id)}};
 const c=vm.createContext({console,document,localStorage,sessionStorage:storage(),navigator:{onLine:true},
  AbortController,URL,URLSearchParams,fetch:api,structuredClone,scrollTo(){},
  addEventListener:(e,fn)=>(events[e]??=[]).push(fn),
  setInterval(fn){events.tick=[fn]},setTimeout(fn,ms){tasks.set(++counter,{fn,ms});return counter},
  clearTimeout(id){tasks.delete(id)}});
 c.window=c;
 const js=code=>vm.runInContext(code,c);
 for(const file of ['pixels.js','app.js','sync.js'])js(source(file));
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
  fire:async e=>{events[e].forEach(fn=>fn());await flush()}};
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
})().catch(e=>{console.error(e);process.exitCode=1})

