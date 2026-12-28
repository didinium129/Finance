'use strict';
// The publishable key identifies the project. Only a signed-in owner can access a row.
window.IponSync=(()=>{
 const origin='https://goeupzaxjipbbgzjhzli.supabase.co', apiKey='sb_publishable_Y5VV_7wvmkwPkOOYlZacWA_BeXBwzVp';
 const sessionKey=key+'.auth', syncKey=key+'.sync', undoKey=key+'.previous', mailKey=key+'.mail';
 const cloud=$('cloud'), labels={off:'This device only',busy:'Checking…',ok:'Up to date',pending:'Saved locally',offline:'Offline',choose:'Review copies',blocked:'Check sync',expired:'Sign in again'};
 let state='off', detail='', checked='', review=null, busy=false, queued=false, timeout, sending=false;
 const read=k=>JSON.parse(localStorage.getItem(k)||'null');
 const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
 function session(){try{return read(sessionKey)}catch{return null}}
 function pending(){try{return sessionStorage.getItem(mailKey)||''}catch{return ''}}
 const inSheet=()=>dlg.open && !!$('syncSheet');
 // Supabase Realtime, Phoenix JSON protocol 1.0. Events invalidate the
 // local revision. Only the existing authenticated reconciliation can apply data.
 let stream=null,retryTimer,failures=0,live=false,lastCheck=0;
 const liveLabel=()=>live?'Live sync on':'Checking periodically';
 function markLive(value){
  live=value;
  const title='Cloud sync · '+(state==='ok'&&live?'Live':labels[state]);
  cloud.title=title;
  cloud.setAttribute('aria-label',title);
  if(inSheet()&&$('liveState'))$('liveState').textContent=liveLabel();
 }
 function stopLive(){
  clearTimeout(retryTimer);retryTimer=null;
  const old=stream;
  stream=null;
  if(old){
   clearTimeout(old.deadline);clearTimeout(old.pulse);
   try{old.socket.close()}catch{}
  }
  markLive(false);
 }
 function listen(s){
  if(!window.WebSocket||document.hidden||navigator.onLine===false||!s?.access||session()?.access!==s.access)return;
  if(stream?.access===s.access||retryTimer)return;
  stopLive();
  const topic='realtime:ipon-ledger';
  const link=stream={access:s.access};
  const validLink=()=>stream===link&&session()?.access===s.access;
  function lost(){
   if(stream!==link)return;
   stopLive();
   if(!session()||document.hidden||navigator.onLine===false)return;
   const wait=Math.min(30000,1000*2**Math.min(failures++,5));
   retryTimer=setTimeout(()=>{retryTimer=null;schedule(0)},wait);
  }
  let socket;
  try{
   socket=link.socket=new WebSocket(origin.replace('https:','wss:')+
    '/realtime/v1/websocket?vsn=1.0.0&apikey='+encodeURIComponent(apiKey));
  }catch{lost();return}
  let seq=0,awaiting=null;
  function send(event,payload,heartbeat=false){
   const ref=String(++seq);
   try{socket.send(JSON.stringify({topic:heartbeat?'phoenix':topic,event,payload,ref,join_ref:heartbeat?null:'1'}))}
   catch{lost()}
   return ref;
  }
  function pulse(){
   if(!validLink()||awaiting)return lost();
   awaiting=send('heartbeat',{},true);
   if(stream===link)link.pulse=setTimeout(pulse,20000);
  }
  link.deadline=setTimeout(lost,15000);
  socket.onclose=socket.onerror=lost;
  socket.onopen=()=>{
   if(!validLink())return lost();
   const postgres_changes=['INSERT','UPDATE'].map(event=>({
    event,schema:'public',table:'ipon_ledgers',filter:'user_id=eq.'+s.id,select:['user_id','revision']
   }));
   send('phx_join',{access_token:s.access,config:{
    broadcast:{ack:false,self:false},presence:{enabled:false,key:''},postgres_changes
   }});
   if(stream===link)link.pulse=setTimeout(pulse,20000);
  };
  socket.onmessage=message=>{
   if(!validLink())return lost();
   let packet;
   try{packet=JSON.parse(message.data)}catch{return}
   if(!packet||typeof packet!=='object')return;
   const {event,payload,ref}=packet;
   if(packet.topic==='phoenix'&&event==='phx_reply'&&ref===awaiting&&payload?.status==='ok'){
    awaiting=null;return;
   }
   if(packet.topic!==topic)return;
   if(event==='phx_error'||event==='phx_close'||payload?.status==='error'||payload?.status==='timeout')return lost();
   if(event==='system'&&payload?.extension==='postgres_changes'&&payload.status==='ok'){
    clearTimeout(link.deadline);failures=0;markLive(true);
    schedule(0); // Catch changes committed before the subscription became ready.
    return;
   }
   if(event!=='postgres_changes')return;
   const change=payload?.data;
   if(change?.schema!=='public'||change.table!=='ipon_ledgers'||!['INSERT','UPDATE'].includes(change.type))return;
   if(change.record?.user_id!==s.id)return;
   schedule(0);
  };
 }

 function status(next,msg=''){
  const redraw=state!==next||detail!==msg;
  state=next;detail=msg;
  cloud.dataset.state=next;
  if(['off','expired','offline'].includes(next))stopLive();else markLive(live);
  if(redraw && inSheet())open();
  else if(redraw&&next==='choose'&&!dlg.open)toast('Tap the cloud to review your copies');
 }
 function failure(message){return Object.assign(new Error(message),{safe:true})}
 async function request(path,{method='GET',body,token}={}){
  const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),16000);
  try{
   const headers={apikey:apiKey,'Content-Type':'application/json'};
   if(token)headers.Authorization='Bearer '+token;
   if(method!=='GET'&&path.startsWith('/rest/'))headers.Prefer='return=representation';
   const r=await fetch(origin+path,{method,headers,body:body&&JSON.stringify(body),signal:ctl.signal,
    cache:'no-store',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'});
   if(!r.ok)throw Object.assign(new Error('Request failed'),{status:r.status});
   return r.status===204?null:r.json();
  }finally{clearTimeout(timer)}
 }
 function saveSession(s,email,id){
  if(!s.user?.id||!s.access_token||!s.refresh_token||s.user.email?.toLowerCase()!==email.toLowerCase()||
    (id&&s.user.id!==id))throw failure('That sign-in belongs to a different account. Request a fresh email.');
  const next={id:s.user.id,email:s.user.email,access:s.access_token,refresh:s.refresh_token,until:Date.now()+s.expires_in*1000};
  write(sessionKey,next);
  return next;
 }
 // Keep rotating refresh tokens and writes serialized across tabs.
 const locked=fn=>navigator.locks?navigator.locks.request(syncKey,fn):fn();
 async function active(){
  const s=session();
  if(!s||s.until>Date.now()+90000)return s;
  try{
   const r=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:s.refresh}});
   if(session()?.refresh!==s.refresh)return null;
   return saveSession(r,s.email,s.id);
  }catch(e){
   if([400,401,403].includes(e.status)&&session()?.refresh===s.refresh){
    localStorage.removeItem(sessionKey);status('expired');return null;
   }
   throw e;
  }
 }
 function emailProof(email,value){
  if(/^\d{6,10}$/.test(value))return {email,token:value,type:'email'};
  let link;
  try{link=new URL(value)}catch{}
  const hash=link?.searchParams.get('token');
  if(link?.origin!==origin||link.pathname!=='/auth/v1/verify'||!hash||
    !['signup','magiclink','email'].includes(link.searchParams.get('type')))
   throw failure('Copy the sign-in button’s link from your latest Supabase email, then paste it here.');
  // Verify the original one-time hash at our project only. Never follow a URL from the clipboard.
  return {type:'email',token_hash:hash};
 }
 async function signIn(email,proof){
  if(sending)return;
  sending=true;
  const form=$('editor'),submit=form.querySelector('.primary');
  submit.disabled=true; submit.textContent=proof?'Signing in…':'Sending…';
  try{
   if(!proof){
    await request('/auth/v1/otp',{method:'POST',body:{email,create_user:true}});
    sessionStorage.setItem(mailKey,email);
    if(dlg.open&&form===$('editor'))open();
   }else{
    const body=emailProof(email,proof);
    await locked(async()=>{
     if(session())throw failure('Already connected in another tab. Reopen Cloud sync.');
     const result=await request('/auth/v1/verify',{method:'POST',body});
     saveSession(result,email);
    });
    sessionStorage.removeItem(mailKey);
    review=null;
    status('busy');
    if(dlg.open&&form===$('editor'))open();
    run();
   }
  }catch(e){
   const message=e.safe?e.message:e.status===429?'Email limit reached. Use the latest email or wait an hour before trying again.':
    !e.status?'Check your internet connection and browser storage. Your ledger is unchanged.':
    proof?'That link or code may have expired or already been opened. Request a new email.':'Use your Supabase organization email. If you reached the email limit, try again in an hour.';
   if(dlg.open&&form===$('editor'))error(message);else toast(message);
  }finally{
   submit.disabled=false;submit.textContent=proof?'Sign in':'Send sign-in email';sending=false;
  }
 }
 // Postgres jsonb changes object key order. Arrays retain ledger order.
 const canonical=d=>JSON.stringify(d,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
  Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 const same=(a,b)=>canonical(a)===canonical(b);
 function check(d){
  try{if(valid(d))return}catch{}
  throw failure('This copy could not be validated. Sync is paused. Export your entries before making changes.');
 }
 function remember(s,row){
  write(syncKey,{id:s.id,revision:row.revision,base:row.data});
  review=null;checked=new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
  status('ok');
 }
 function install(data){
  const quick=$('quick')?.value;
  write(key,data);
  db=structuredClone(data);demo=false;clearToast();render();
  if(quick&&$('quick'))$('quick').value=quick;
 }
 function ask(s,local,row){
  review={id:s.id,local,row};
  status('choose',row?'Choose which copy to keep.':'No cloud copy yet.');
  if(inSheet())open();
 }
 async function reconcile(choice,expected){
  const s=await active();
  if(!s)return;
  listen(s);
  lastCheck=Date.now();
  if(storageIssue)throw failure('Browser storage is unavailable. Export a backup before continuing.');
  const local=demo?null:clone(), stored=read(key), meta=read(syncKey);
  if(!same(local,stored))throw failure('This tab is out of date. Reload it to continue.');
  if(local)check(local);
  const base=meta?.id===s.id?meta:null;
  const path='/rest/v1/ipon_ledgers?user_id=eq.'+encodeURIComponent(s.id);
  const get=select=>request(path+'&select='+select,{token:s.access});
  const changed=base&&!same(local,base.base);
  const current=()=>session()?.id===s.id&&same(local,read(key))&&same(meta,read(syncKey));
  // Small revision-only reads while visible. Never send ledger data in the URL.
  if(!choice&&base&&!changed&&local){
   const [head]=await get('revision');
   if(!current()){queued=true;return}
   if(head?.revision===base.revision){rememberChecked();return}
  }
  const [row]=await get('revision,updated_at,data');
  if(!current()){queued=true;return}
  if(row)check(row.data);
  if(row&&local&&same(row.data,local)){remember(s,row);return}
  if(choice&&(!expected||expected.id!==s.id||!same(expected.local,local)||expected.row?.revision!==row?.revision||!same(expected.row?.data,row?.data))){
   ask(s,local,row);return;
  }
  if(!choice){
   if(!base||!local||!row||row.revision<base.revision){ask(s,local,row);return}
   if(!changed)choice='pull';
   else if(same(row.data,base.base))choice='push';
   else{ask(s,local,row);return}
  }
  if(choice==='pull'&&row){
   if(dlg.open&&!inSheet()){status('pending','Finish your edit to get the latest changes.');return}
   if(local&&expected)write(undoKey,local);
   install(row.data);
   remember(s,row);
   if(!dlg.open)toast('Updated from cloud');
  }else if(choice==='push'&&local){
   if(row&&expected)write(undoKey,row.data);
   const method=row?'PATCH':'POST';
   const target=row?path+'&revision=eq.'+row.revision+'&select=revision':'/rest/v1/ipon_ledgers?select=revision';
   const [saved]=await request(target,{method,body:{data:local},token:s.access});
   if(!saved){queued=true;return}
   if(session()?.id!==s.id||!same(meta,read(syncKey)))return;
   remember(s,{revision:saved.revision,data:local});
   if(!same(local,read(key))){queued=true;status('pending')}
  }else ask(s,local,row);
 }
 function rememberChecked(){
  checked=new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
  status('ok');
  if(inSheet()&&$('checkTime'))$('checkTime').textContent=checked;
 }

 async function run(choice,expected){
  if(!session())return;
  if(busy){queued=true;return}
  if(navigator.onLine===false){status('offline','Changes stay here until you reconnect.');return}
  busy=true;
  if(choice||['off','expired','blocked','offline'].includes(state))status('busy');
  try{await locked(()=>reconcile(choice,expected))}
  catch(e){
   if(e.status===409){queued=true}
   else if(e.status===401){
    const s=session();
    if(s&&s.until>Date.now()+90000){write(sessionKey,{...s,until:0});status('blocked','Session needs a refresh. Try again.')}
    else status('blocked','Sign out and reconnect to continue.');
   }else if(e.name==='QuotaExceededError')status('blocked','Storage is full. Download a backup and make space before continuing.');
   else if(e.safe||e.status)status('blocked',e.safe?e.message:'Could not sync. Check your project and retry. Your local records are safe.');
   else status('offline','Could not reach Supabase. Ganap will try again when online.');
  }finally{
   busy=false;
   if(queued){queued=false;schedule(150)}
  }
 }
 function schedule(ms=300){
  clearTimeout(timeout);
  if(session())timeout=setTimeout(()=>run(),ms);
 }
 function changed(){
  if(!session())return;
  review=null;status('pending');schedule(0);
 }
 function choose(which){
  const snapshot=review;
  if(!snapshot||busy)return;
  if(snapshot.row&&snapshot.local){
   const push=which==='push';
   modal('Replace '+(push?'cloud':'device')+' copy?',note(push?
    'This device will replace the cloud copy on all connected devices.':
    'Cloud records will replace the records on this device.')+
    '<p>The two copies will not be merged. Ganap saves the replaced copy on this device until your next manual replacement.</p>',
    push?'Replace cloud copy':'Replace device copy',()=>{open();run(which,snapshot)},btn('Go back','IponSync.open()','outline'));
  }else run(which,snapshot);
 }
 function describe(title,d){
  if(!d)return '';
  const mostRecent=d.tx.map(t=>t.date).sort().at(-1);
  return '<div class="syncCopy"><b>'+title+'</b><small>'+d.tx.length+' transactions · '+d.goals.length+' goals · '+d.plans.length+' bills</small><small>Wallets '+money(calc(d).total)+(mostRecent?' · Last entry '+esc(mostRecent):'')+'</small></div>';
 }
 function choices(){
  const {local,row}=review;
  if(!row&&!local)return note('There’s no cloud copy yet. Start on the device with your entries or set up your balances here. Sample data stays here.')+
    btn('Set up balances','setup()','primary')+btn('Check again','IponSync.retry()','outline');
  return note(row&&local?'These copies differ. Review them before replacing either one. Sync is paused.':
    row?'Bring your saved records to this device. The sample will disappear.':
    'Start syncing these records with your private account. On your other device, sign in with the same email.')+
   describe('This device',local)+describe('Cloud',row?.data)+
   (local?btn(row?'Keep this device’s copy':'Upload this device',`IponSync.choose('push')`,row?'outline':'primary'):'')+
   (row?btn(local?'Keep the cloud copy':'Use cloud copy',`IponSync.choose('pull')`,local?'outline':'primary'):'')+
   (local&&row?btn('Download device backup','IponSync.copy(false)','link')+btn('Download cloud backup','IponSync.copy(true)','link'):'');
 }
 function open(){
  const s=session(), email=pending();
  if(!s){
   if(email){
    modal('Check your email','<p>Sent to <b class="mail">'+esc(email)+'</b></p>'+
     note('Copy the confirmation or login link <b>without opening it</b>. On iPhone, hold the email button and choose Copy Link. On Mac, right-click and copy the link.')+
     input('Paste the link here, or enter a code','proof','','type="password" autocomplete="one-time-code" autocapitalize="none" spellcheck="false" required')+
     '<small>Keep this link private. It works once.</small>','Sign in',()=>signIn(email,val('proof')),
     btn('Use another email or resend','IponSync.reset()','link'));
   }else{
    modal('Cloud sync',note(state==='expired'?'Sign in again to resume. Your entries are saved here.':
     'Use the same email on both devices. Start with the device that has your records.')+
     input('Supabase account email','syncEmail','','type="email" autocomplete="email" autocapitalize="none" required placeholder="you@example.com"')+
     '<small>Use your Supabase team email. The free mail service allows two emails per hour. You’ll review your first sync before uploading.</small>',
     'Send sign-in email',()=>signIn(val('syncEmail')));
   }
   return;
  }
  const header='<div class="syncHeading" id="syncSheet">'+icon('cloud')+'<div><b>'+labels[state]+'</b><small class="mail">'+esc(s.email)+'</small></div></div>';
  const body=state==='choose'&&review?choices():state==='busy'?note('Checking your cloud copy…'):
   (state==='ok'?note('<b id="liveState">'+liveLabel()+'</b> · Last checked <b id="checkTime">'+checked+'</b>. Changes appear here while Ganap is open.'):
    note(esc(detail||'Your changes are saved on this device.')))+btn(state==='ok'?'Sync now':'Try again','IponSync.retry()','primary');
  modal('Cloud sync',header+body+
   (localStorage.getItem(undoKey)?btn('Download previous copy','IponSync.previous()','outline'):'')+
   '<small>Signing out stops sync here. Your records remain visible on this browser.</small>'+
   btn('Sign out on this device','IponSync.disconnect()','link'));
 }
 async function disconnect(){
  if(busy)return error('Please wait for this check to finish.');
  const s=session();
  clearTimeout(timeout);review=null;checked='';
  localStorage.removeItem(sessionKey);localStorage.removeItem(syncKey);sessionStorage.removeItem(mailKey);
  dlg.close();status('off');window.GanapAnki?.reset();toast('Signed out · Records kept on this device');
  if(s)try{await request('/auth/v1/logout?scope=local',{method:'POST',token:s.access})}catch{}
 }
 function retry(){if(!busy){status('busy');run()}}
 cloud.onclick=open;
 cloud.hidden=false;cloud.innerHTML=icon('cloud')+'<span aria-hidden="true"></span>';
 function shortcut(){
  if(window.location?.hash!=='#sync'||dlg.open)return;
  window.history.replaceState(null,'',window.location.pathname+window.location.search);
  open();
 }
 window.addEventListener('hashchange',shortcut);
 const wake=()=>{
  if(document.hidden){stopLive();return}
  if(!stream){clearTimeout(retryTimer);retryTimer=null}
  schedule(50);
 };
 window.addEventListener('pagehide',stopLive);
 window.addEventListener('online',wake);
 window.addEventListener('offline',()=>{if(session())status('offline','Changes stay here until you reconnect.')});
 window.addEventListener('pageshow',wake);
 window.addEventListener('focus',wake);
 document.addEventListener('visibilitychange',wake);
 dlg.addEventListener('close',()=>{if(state==='pending')schedule(10)});
 window.addEventListener('storage',e=>{
  if(e.key===null||e.key===sessionKey){
   if(stream?.access!==session()?.access)stopLive();
   if(!session()){review=null;status('off')}
   else if(!e.oldValue){review=null;status('busy');schedule()}
   else schedule();
  }else if(e.key===key||e.key===syncKey)schedule();
 });
 // Keep a fallback for network trouble and periodically check for missed events.
 setInterval(()=>{
  if(document.hidden||busy||!session())return;
  if(state==='choose'&&review?.row&&review.local)return;
  if(!live||Date.now()-lastCheck>=60000)run();
 },8000);
 status(session()?'busy':'off');schedule(0);shortcut();
 // Anki uses an independent, owner-scoped summary. Never pass a session to the add-on.
 const ankiOwner=()=>session()?.id||'';
 function anki(action,body={}){
  const owner=ankiOwner();
  return locked(async()=>{
   const s=await active();
   if(!owner||owner!==s?.id||!['read','pair','remove'].includes(action))throw failure('Sign in first.');
   const result=await request('/rest/v1/rpc/ganap_anki_'+action,{token:s.access,method:'POST',body});
   if(owner!==ankiOwner())throw failure('Account changed.');
   return result;
  });
 }
 return {open,changed,choose,retry,disconnect,ankiOwner,anki,label:()=>labels[state],
  reset(){sessionStorage.removeItem(mailKey);open()},
  previous(){backup(read(undoKey),'ipon-previous-')},
  copy(remote){if(review)backup(remote?review.row.data:review.local,remote?'ipon-cloud-':'ipon-device-')}};
})();

