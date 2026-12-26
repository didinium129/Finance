'use strict';
// Only this browser can use its pairing link. No study details or account
// credentials go in URLs. The native shortcut only signals a work interval end.
window.BeFocused=(()=>{
 const settingsKey='ganap.beFocused.1';
 function read(){
  try{return JSON.parse(localStorage.getItem(settingsKey))}catch{return null}
 }
 function save(c){
  try{localStorage.setItem(settingsKey,JSON.stringify(c));return true}
  catch{return error('Allow storage for this site before connecting Be Focused.')}
 }
 function profile(){
  try{return JSON.parse(localStorage.getItem(key+'.sync'))?.id||'local'}catch{return 'local'}
 }
 function paired(c){return !!c&&c.profile===profile()&&/^[a-f0-9]{32}$/.test(c.code)}
 function button(){
  const c=read();
  const label=!demo&&paired(c)&&c.enabled?'Be Focused · '+c.min+' min':'Connect Be Focused';
  return btn(esc(label),'BeFocused.open()','bfOpen');
 }
 function message(title,body){
  modal(title,note(body)+btn('Back to Compre','dlg.close()','outline'));
 }
 function link(c){return location.origin+location.pathname+'?v=22#bf-end='+c.code}
 function noData(){
  return modal('Open your saved Ganap',note('This browser is showing sample data. Open the setup link in the regular browser profile where you see your saved records, or connect your existing cloud account first. No minutes were added.')+
   btn('Cloud sync','IponSync.open()','primary'));
 }
 function open(){
  if(demo||storageIssue)return noData();
  let c=read();
  if(!paired(c)){
   const bytes=crypto.getRandomValues(new Uint8Array(16));
   c={code:Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''),profile:profile(),enabled:false,
    min:40,mode:'Reading',subject:'OB-GYN',topic:''};
   if(!save(c))return;
  }
  if(c.enabled)return settings(c);
  if(c.tested)return settings(c,true);
  const steps=`<ol class="bfGuide">
  <li><b>Copy the link below.</b> Use the same Mac browser that holds your Ganap data. Keep the link private.</li>
  <li><b>Shortcuts → Ganap Focus</b><br>Remove Show Alert. Add these two actions in order.
  <div class="bfActions"><b>1 &nbsp; URL</b><span>Paste the copied link</span><b>2 &nbsp; Open URLs</b><span>Use URL from step 1</span></div></li>
  <li><b>Be Focused Pro → Settings → Automation</b><br>Enter <b>Ganap Focus</b> beside <b>Work Interval Ended</b> only. Leave other events alone.</li>
  <li><b>Test one work interval.</b> Let a one-minute test end naturally. Ganap will open with “Test received”. The first run logs zero minutes.</li>
  </ol>`;
  modal('Connect Be Focused',btn('Copy shortcut URL','BeFocused.copy()','primary')+
   '<p id="bfCopyStatus" role="status" hidden></p>'+steps+
   '<details class="bfDetails"><summary>Show link for manual copying</summary>'+
   input('Mac shortcut URL','bfURL',link(c),'readonly onclick="this.select()"')+'</details>');
 }
 async function copy(){
  const c=read();
  if(!paired(c)||demo)return;
  const status=$('bfCopyStatus');
  status.hidden=false;
  try{
   await navigator.clipboard.writeText(link(c));
   status.textContent='Copied. Paste into the URL action in Ganap Focus.';
  }catch{
   const field=$('bfURL');
   field.closest('details').open=true;field.focus();field.select();
   status.textContent='Press ⌘C to copy the selected link.';
  }
 }
 function settings(c,test=false){
  const intro=test?note('The shortcut reached Ganap. No study time was added. Restore your usual work interval in Be Focused before enabling logging.'):
   note('Connected in this browser. Change these details before switching tasks or work intervals in Be Focused.');
  modal(test?'Test received':'Be Focused Pro',intro+
   input('Work minutes · match Be Focused','bfMin',c.min,'type="number" min="1" max="240" step="1" required')+
   select('Subject','bfSubject',reviewSubjects,c.subject)+select('Material','bfMode',reviewModes,c.mode)+
   input('Topic (optional)','bfTopic',c.topic,'maxlength="120" placeholder="e.g. Preeclampsia"')+
   '<p>Each work-end signal opens Ganap and logs the minutes above. Use only one timer. A manual run or a skipped interval that sends this signal can also count.</p>',
   test?'Enable automatic logging':'Save changes',()=>{
    const current=read();
    if(demo||!paired(current)||current.code!==c.code||!current.tested)return error('Open the Be Focused setup again.');
    const min=+val('bfMin'),subject=val('bfSubject'),mode=val('bfMode');
    if(!Number.isInteger(min)||min<1||min>240||!reviewSubjects.includes(subject)||!reviewModes.includes(mode))return error('Choose 1–240 minutes, a subject and a material.');
    if(!save({...current,min,subject,mode,topic:val('bfTopic'),enabled:true,since:current.since||Date.now()}))return;
    dlg.close();Pomodoro.show();toast('Be Focused connected · '+min+' min per round');
   },test?'':btn('Disconnect this browser','BeFocused.disconnect()','outline'));
 }
 function disconnect(){
  localStorage.removeItem(settingsKey);
  dlg.close();Pomodoro.show();toast('Disconnected. Clear Work Interval Ended in Be Focused.');
 }
 function receive(code){
  const c=read();
  if(demo||storageIssue)return noData();
  if(!paired(c)||code!==c.code)return message('Link not paired','Nothing was logged. Open Compre → Connect Be Focused in the browser that opens from Shortcuts and copy its link.');
  if(!c.enabled){
   c.tested=true;
   if(save(c))settings(c,true);
   return;
  }
  if(!reviewSubjects.includes(c.subject)||!reviewModes.includes(c.mode)||typeof c.topic!=='string'||c.topic.length>120||
    !Number.isInteger(c.min)||c.min<1||c.min>240)return message('Check settings','Review your work interval and subject in Compre.');
  const now=Date.now();
  const raw=localStorage.getItem(key);
  const d=JSON.parse(raw);
  if(!d||!valid(d))return message('Check Ganap','Your current records could not be loaded. No changes were made.');
  const last=(d.reviews||[]).reduce((n,x)=>Math.max(n,x.bfEnded||0),0);
  // One event has no task ID or duration. Require enough elapsed time for
  // a full round and reject repeats even when another tab opens the URL.
  const earliest=Math.max(c.since||0,last,c.last||0)+c.min*60000-5000;
  if(now<earliest)return message('Too soon for a full round','No time was added. A '+c.min+'-minute round could not have elapsed since connection or the previous log. Check the minutes in Compre if you changed your timer.');
  if(Pomodoro.busy())return message('Ganap timer active','To prevent double counting, no Be Focused time was added. Use only one timer for each round.');
  const id='bf-'+now;
  const record={date:today(),subject:c.subject,mode:c.mode,topic:c.topic||c.mode,untitled:!c.topic,min:c.min,
    correct:0,total:0,done:true,notes:'',focusId:id,bfEnded:now};
  Pomodoro.addRound(d,record);
  if(raw!==localStorage.getItem(key))return message('Records changed','Nothing was added. Run Ganap Focus again after your records refresh.');
  // Only allow undo to restore the exact state immediately before this event.
  db=JSON.parse(raw);
  if(!commit(d,'Be Focused · '+c.min+' min logged',true))return;
  save({...c,last:now});
 }
 function route(){
  const hash=location.hash;
  if(hash!=='#be-focused'&&!hash.startsWith('#bf-end='))return;
  history.replaceState(null,'',location.pathname+location.search+'#compre');
  if(dlg.open)return error('Finish your edit, then run the shortcut again. No time added.');
  Pomodoro.show();
  if(hash==='#be-focused')return open();
  const run=()=>receive(hash.slice('#bf-end='.length));
  if(navigator.locks)navigator.locks.request(settingsKey,run).catch(()=>message('Could not log','Check your study history before retrying.'));
  else run();
 }
 function init(){
  window.addEventListener('hashchange',route);
  window.addEventListener('storage',e=>{
   if(e.key===settingsKey&&$('focusSlot'))$('focusSlot').innerHTML=Pomodoro.card();
  });
  if($('focusSlot'))$('focusSlot').innerHTML=Pomodoro.card();
  route();
 }
 return {init,open,copy,button,disconnect};
})();
BeFocused.init();
