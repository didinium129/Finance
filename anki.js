'use strict';
// Display only. Nothing here writes to the study log, planner, Pomodoro or wallet.
window.GanapAnki=(()=>{
 const api=window.IponSync;
 let owner='',snapshot=null,days=7,pending=false,issue='',lastCheck=0;
 const panel=()=>$('ankiPanel');
 const counts=['right','wrong','again','hard','good','easy','retries','repeated'];
 const download='<a href="Ganap.ankiaddon" download="Ganap.ankiaddon">Download Mac add-on</a>';
 const label=s=>typeof s==='string'&&s.trim().length>0&&s.length<=160;
 const isDay=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(+date(s))&&shift(s,0)===s;
 function validData(data){
  return data?.format==='ganap-anki-1'&&isDay(data.through)&&Array.isArray(data.rows)&&data.rows.length<=10000&&
   data.rows.every(r=>r&&label(r.subject)&&label(r.topic)&&isDay(r.day)&&r.day<=data.through&&
   counts.every(k=>Number.isSafeInteger(r[k])&&r[k]>=0&&r[k]<1e7)&&r.repeated<=r.retries);
 }
 function totals(rows){
  const t=Object.fromEntries(counts.map(k=>[k,sum(rows,r=>r[k])]));
  t.checked=t.right+t.wrong;
  t.rated=t.again+t.hard+t.good+t.easy;
  t.first=t.checked+t.rated;
  return t;
 }
 const pct=(a,n)=>n?Math.round(a*100/n)+'%':'—';
 function grouped(rows,keyOf){
  const groups=new Map();
  for(const r of rows){
   const k=keyOf(r);
   if(!groups.has(k))groups.set(k,[]);
   groups.get(k).push(r);
  }
  return [...groups.values()].map(g=>({...totals(g),subject:g[0].subject,topic:g[0].topic}));
 }
 function report(data){
  const now=today(),from=shift(now,1-days),rows=data.rows.filter(r=>r.day>=from&&r.day<=now),t=totals(rows);
  const tabs='<div class="pplchoices">'+[1,7,30,90].map(n=>'<button aria-pressed="'+(days===n)+'" onclick="GanapAnki.period('+n+')">'+(n===1?'Today':n+'d')+'</button>').join('')+'</div>';
  if(!t.first)return tabs+note('No reviews in this period. Check the selected decks in Anki or try a longer period.');
  const meter=(name,a,n,description)=>'<div class="ankiMeter"><div class="spread"><b>'+name+'</b><b>'+pct(a,n)+'</b></div>'+
   (n?'<progress aria-label="'+name+'" value="'+a+'" max="'+n+'"></progress><small>'+description+'</small>':'<small>'+description+'</small>')+'</div>';
  const subjects=grouped(rows,r=>r.subject).sort((a,b)=>b.first-a.first);
  const weak=grouped(rows,r=>JSON.stringify([r.subject,r.topic])).filter(x=>x.wrong+x.again+x.repeated)
    .sort((a,b)=>b.repeated-a.repeated||b.wrong-a.wrong||b.again-a.again).slice(0,5);
  return tabs+'<div class="spread"><b>'+t.first+' first attempts</b><small>'+t.retries+' retries</small></div>'+
   meter('Checked MCQs',t.right,t.checked,t.checked?t.right+' correct · '+t.wrong+' incorrect':'Use Check choice on an Autumn card on your Mac.')+
   meter('Self-rated recall',t.rated-t.again,t.rated,t.rated?t.again+' Again · '+t.hard+' Hard · '+t.good+' Good · '+t.easy+' Easy':'No self-ratings in this period.')+
   (weak.length?'<div><h3>Revisit next</h3>'+weak.map(x=>'<div class="ankiTopic"><b>'+esc(x.topic)+'</b><small>'+esc(x.subject)+' · '+
    [x.wrong?x.wrong+' incorrect':'',x.again?x.again+' Again':'',x.repeated?x.repeated+' missed repeatedly':''].filter(Boolean).join(' · ')+'</small></div>').join('')+'</div>':'')+
   '<details><summary>By subject · '+subjects.length+'</summary>'+subjects.map(x=>'<div class="ankiTopic"><b>'+esc(x.subject)+'</b><small>'+
   [x.checked?'MCQ '+x.right+'/'+x.checked:'',x.rated?'Self-rated '+(x.rated-x.again)+'/'+x.rated:''].filter(Boolean).join(' · ')+'</small></div>').join('')+'</details>'+
   '<details><summary>How this counts</summary><p>Only the first attempt per card per Manila day counts toward either score. Checked Mac choices take priority over ratings. All other attempts use Anki ratings, including older and iPhone reviews. Hard, Good and Easy count as recalled. Repeated misses count once per card per day. Retries never raise either percentage.</p></details>';
 }
 function draw(){
  const el=panel();if(!el)return;
  const signed=!!api?.ankiOwner()&&owner===api.ankiOwner();
  const head='<div class="spread"><h2>'+sprite('book')+' Anki</h2>'+
   (signed&&snapshot?.paired?btn('Manage','GanapAnki.setup()'):'')+'</div>';
  const small='<p>Track checked answers and self-ratings separately. No extra study time or review credit.</p>';
  const notice=issue?note(issue)+btn('Try again','GanapAnki.refresh()','outline'):'';
  let body='';
  if(!signed)body=small+btn('Sign in with Cloud sync','IponSync.open()','primary');
  else if(!snapshot)body=issue?'':'<p>Checking Anki…</p>';
  else if(!snapshot.paired)body=small+btn('Connect Anki','GanapAnki.setup()','primary');
  else body=(snapshot.data?report(snapshot.data):note('Waiting for the first upload. In Anki on your Mac, open Tools → Ganap, select your decks and choose Save & sync now.'))+
    '<div class="spread"><small>'+(snapshot.stamp?'Updated '+esc(new Date(snapshot.stamp).toLocaleString('en-PH',{timeZone:'Asia/Manila',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})):'Ready to pair')+'</small>'+
    btn('Refresh','GanapAnki.refresh()')+'</div>';
  el.innerHTML=head+notice+body;
 }
 function reset(){
  owner=api?.ankiOwner()||'';snapshot=null;lastCheck=0;issue='';
  if($('ankiSetup')&&dlg.open)dlg.close();
  draw();
 }
 async function refresh(){
  if(!panel()||document.hidden||pending)return;
  if(owner!==api?.ankiOwner())reset();
  if(!owner)return;
  pending=true;
  const before=owner;
  try{
   const r=await api.anki('read',{known:snapshot?.revision||''});
   if(before!==owner)return;
   if(typeof r?.paired!=='boolean'||(r.data&&!validData(r.data)))throw Error();
   const same=snapshot&&snapshot.paired===r.paired&&snapshot.revision===r.revision;
   if(!same||issue){snapshot=same?snapshot:r;issue='';draw()}
   lastCheck=Date.now();
  }catch{if(owner===before){issue='Couldn’t refresh Anki. Check Cloud sync and your connection.';draw()}}
  finally{pending=false}
 }
 function mount(){
  if(!panel())return;
  if(owner!==api?.ankiOwner())reset();
  draw();
  if(Date.now()-lastCheck>15000)refresh();
 }
 function setup(){
  const paired=snapshot?.paired;
  modal('Connect Anki','<div id="ankiSetup" class="col"><b>1. '+download+'</b><p>In Anki on your Mac, choose Tools → Add-ons → Install from file. Select Ganap.ankiaddon and restart Anki.</p>'+
   '<b>2. Pair your Mac</b><p>Paste your private code into Tools → Ganap • Anki. Select each deck and subdeck you want, then click Save &amp; sync now.</p>'+
   note('Uploads 90 days of deck and topic labels and daily counts. Questions and answer text stay in Anki.')+
   (paired?note('Making a new code disables the previous code.'):'')+'</div>',
   paired?'Replace pairing code':'Create pairing code',()=>change('pair'),
   paired?btn('Disconnect and erase Anki summary','GanapAnki.remove()','danger'):'');
 }
 function remove(){
  modal('Disconnect Anki?',note('This removes the uploaded Anki summary and disables the code. Your Anki decks, study hours and other Ganap data stay intact.'),'Disconnect',()=>change('remove'));
 }
 async function change(action){
  const form=$('editor'),button=form.querySelector('.primary'),before=owner;
  if(button.disabled||!before||before!==api.ankiOwner())return;
  button.disabled=true;
  const code=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
  try{
   if(await api.anki(action,action==='pair'?{code}:{})!==true)throw Error();
   if(before!==owner)return;
   snapshot=action==='pair'?{...snapshot,paired:true}:{paired:false};issue='';draw();
   if(!dlg.open||form!==$('editor'))return;
   if(action==='remove'){dlg.close();toast('Anki disconnected');return}
   modal('Pair your Mac','<div id="ankiSetup" class="col">'+note('Keep this code private. It is shown once.')+
    input('Pairing code','ankiCode',code,'readonly autocomplete="off" onclick="this.select()"')+
    btn('Copy code','GanapAnki.copy()','primary')+
    '<p>In Anki, open Tools → Ganap • Anki. Paste the code, check your decks, then click Save &amp; sync now.</p>'+
    btn('Done','dlg.close();GanapAnki.refresh()','outline')+'</div>');
  }catch{if(form===$('editor'))error('Couldn’t update the connection. Check Cloud sync and try again.')}
  finally{button.disabled=false}
 }
 async function copy(){
  const el=$('ankiCode');el.select();
  try{await navigator.clipboard.writeText(el.value);toast('Code copied')}
  catch{error('Press ⌘C to copy the selected code.')}
 }
 window.addEventListener('storage',()=>{if(owner!==api?.ankiOwner()){reset();mount()}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)mount()});
 dlg.addEventListener('close',()=>{const code=$('ankiCode');if(code){code.value='';code.removeAttribute('value')}});
 setInterval(refresh,30000);
 return {mount,refresh,reset,setup,remove,copy,period(n){days=n;draw()}};
})();
GanapAnki.mount();
