'use strict';
// The clock belongs to this browser. Only study records go into the synced ledger.
window.Pomodoro=(()=>{
 const presets=[
  {name:'Gentle',work:15,rest:5,long:15,every:4},
  {name:'Classic',work:25,rest:5,long:15,every:4},
  {name:'Normal',work:40,rest:10,long:25,every:3},
  {name:'Deep focus',work:50,rest:10,long:30,every:2}
 ];
 const storageKey='ganap.pomodoro.1';
 const fresh=()=>({mode:'Reading',subject:'OB-GYN',topic:'',preset:2,phase:'ready',count:0,sound:true});
 let s=fresh(),snapshot=null,context,failed=false,wasDemo=false;
 const preset=()=>presets[s.preset];
 const active=()=>s.phase!=='ready';
 const stamp=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Manila'}).format(new Date(ms));
 const left=()=>active()?Math.max(0,s.until?s.until-Date.now():s.remaining):preset().work*60000;
 const clock=ms=>[Math.floor(Math.ceil(ms/1000)/60),Math.ceil(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':');
 function suggested(mode){
  if(mode==='Anki'||mode==='Active recall')return 1;
  if(mode==='Catch-up')return 0;
  if(mode==='Practice questions')return 3;
  return 2;
 }
 function read(){
  if(demo){wasDemo=true;return false}
  const switched=wasDemo;
  if(switched){wasDemo=false;s=fresh();snapshot=null}
  try{
   const str=localStorage.getItem(storageKey);
   if(snapshot===str)return switched;
   snapshot=str;
   const t=JSON.parse(str);
   const ok=t&&Number.isInteger(t.preset)&&presets[t.preset]&&reviewModes.includes(t.mode)&&reviewSubjects.includes(t.subject)&&
    typeof t.topic==='string'&&t.topic.length<=120&&['ready','focus','break'].includes(t.phase)&&
    Number.isInteger(t.count)&&t.count>=0&&t.count<4&&(t.phase==='ready'||(typeof t.id==='string'&&t.id.length<100&&
    Number.isFinite(t.until)&&Number.isFinite(t.remaining)&&t.remaining>=0&&t.remaining<=3000000&&
    Number.isInteger(t.duration)&&t.duration>0&&t.duration<=3000000));
   s=ok?t:fresh();failed=false;
   return true;
  }catch{return false}
 }
 function storeClock(){
  if(demo){wasDemo=true;return}
  try{
   const text=JSON.stringify(s);
   localStorage.setItem(storageKey,text);snapshot=text;
  }catch{toast('Timer is temporary. Keep this tab open.')}
 }
 function update(){
  const time=clock(left());
  const el=$('focusTime');
  if(el&&el.textContent!==time)el.textContent=time;
  const bar=$('focusFill');
  if(bar)bar.value=active()?Math.max(0,1-left()/s.duration):0;
  const mini=$('focusMini');
  if(mini){
   mini.hidden=!active()||!!el;
   if(!mini.hidden)mini.textContent=(s.until?(s.phase==='break'?'Break ':'Focus '):'Paused ')+time;
  }
 }
 function redraw(){
  const slot=$('focusSlot');
  if(slot)slot.innerHTML=card();
  update();
 }
 function ready(){
  s={...fresh(),mode:s.mode,subject:s.subject,topic:s.topic,preset:s.preset,count:s.count,sound:s.sound,day:s.day};
 }
 // Unlock a soft, single notification tone on the initial user gesture.
 function soundOn(){
  try{
   if(s.sound&&window.AudioContext){
    context??=new AudioContext();
    context.resume().catch(()=>{});
   }
  }catch{}
 }
 function chime(){
  if(!s.sound||!context||context.state!=='running'||document.hidden)return;
  try{
   const beep=context.createOscillator(),gain=context.createGain(),t=context.currentTime;
   beep.frequency.value=690;gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.09,t+.03);
   gain.gain.exponentialRampToValueAtTime(.001,t+.5);beep.connect(gain).connect(context.destination);
   beep.start(t);beep.stop(t+.52);
  }catch{}
 }
 function writeRecord(next,msg){
  if(!demo){
   // Wait for a pending storage event rather than overwriting another tab's changes.
   try{if(JSON.stringify(db)!==JSON.stringify(JSON.parse(localStorage.getItem(key))))return false}catch{return false}
  }
  const draft=$('quick')?.value;
  const ok=commit(next,msg,false);
  if(draft&&$('quick'))$('quick').value=draft;
  if(!ok){failed=true;redraw()}
  return ok;
 }
 function addRound(d,record){
  d.reviews??=[];
  const match=d.reviews.find(x=>!x.done&&x.date===record.date&&x.subject===record.subject&&x.mode===record.mode&&
    !record.untitled&&x.topic.trim().toLowerCase()===record.topic.trim().toLowerCase());
  if(match&&match.min<=record.min){
   Object.assign(match,{min:record.min,done:true,focusId:record.focusId});
   if(record.bfEnded)match.bfEnded=record.bfEnded;
  }else{
   if(match)match.min-=record.min;
   d.reviews.push(record);
  }
 }
 function finishFocus(end){
  const p=preset(),d=clone(),date=stamp(end);
  // The ID also covers a reload between saving the record and advancing the clock.
  if(!d.reviews?.some(x=>x.focusId===s.id)){
   addRound(d,{subject:s.subject,mode:s.mode,topic:s.topic||s.mode,date,min:p.work,done:true,correct:0,total:0,notes:'',focusId:s.id,untitled:!s.topic});
   if(!writeRecord(d,studyTime(p.work)+' of focus logged'))return false;
  }
  s.count=(s.count+1)%p.every;
  s.day=date;
  s.duration=(s.count?p.rest:p.long)*60000;
  s.phase='break';s.remaining=s.duration;s.until=end+s.duration;
  return true;
 }
 function finishBreak(){
  const seconds=Math.floor((s.duration-left())/1000);
  const d=clone(),record=d.reviews?.find(x=>x.focusId===s.id);
  if(seconds&&record&&record.breakSeconds===undefined){
   record.breakSeconds=seconds;
   if(!writeRecord(d,'Break logged · ready when you are'))return false;
  }
  ready();return true;
 }
 function tick(){
  const changed=read();
  if(changed)redraw();
  update();
  if(!active()||!s.until||left()>0||failed||dlg.open)return;
  if(s.phase==='focus'){
   if(!finishFocus(s.until))return;
   storeClock();
   if(left()>0)chime();
  }
  if(s.phase==='break'&&!left()){
   if(!finishBreak())return;
   storeClock();chime();
  }
  redraw();
 }
 function act(action){
  if(read()){redraw();if(action!=='start'||active())return}
  if(failed){failed=false;tick();redraw();return}
  if(active()&&s.until&&!left()){tick();return}
  if(action==='start'&&!active()){
   soundOn();
   if(s.day!==today())s.count=0;
   s.day=today();s.id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
   s.phase='focus';s.remaining=s.duration=preset().work*60000;s.until=Date.now()+s.duration;
  }else if(action==='pause'&&active()){
   if(s.until){s.remaining=left();s.until=0}
   else{soundOn();s.until=Date.now()+s.remaining}
  }else if(action==='skip'&&s.phase==='break'){
   if(!finishBreak()){redraw();return}
  }else if(action==='stop'&&s.phase==='focus'){
   const id=s.id;
   return modal('End this round?',note('Discard the unfinished round? Completed sessions are safe.'),'Discard round',()=>{
    dlg.close();
    if(read()||s.id!==id||s.phase!=='focus'){redraw();return}
    if(!left()){tick();return}
    ready();storeClock();redraw();
   },btn('Keep studying','dlg.close()','outline'));
  }else if(action==='sound'){
   s.sound=!s.sound;soundOn();
  }
  storeClock();redraw();
 }
 function options(mode){
  if(read())redraw();
  if(active())return toast('Finish this round first.');
  const current=mode||s.mode,k=mode?suggested(mode):s.preset;
  const dayInfo=studyDay(planForStudy(),today());
  const shift=dayInfo.change?.kind||dayInfo.kind;
  const tip=shift==='N'?'Post-PM · Rest first. Try Gentle 15/5 when ready.':
   shift==='A'||dayInfo.label.includes('school review')?'Try Classic 25/5 after a long day.':'';
  modal('Focus settings',select('Subject','focusSubject',reviewSubjects,s.subject)+
   input('Topic (optional)','focusTopic',s.topic,'maxlength="120" placeholder="e.g. Fetal monitoring"')+
   select('Material','focusMode',reviewModes,current,'onchange="Pomodoro.suggest(this.value)"')+
   (tip?note(tip):'')+'<fieldset class="focusPresets"><legend>Focus / break · minutes</legend>'+
   presets.map((p,i)=>`<label><input type="radio" name="rhythm" id="rhythm${i}" value="${i}" ${i===k?'checked':''}><span><b>${p.name} · ${p.work}/${p.rest}</b><small>${p.long} min break every ${p.every} rounds</small></span></label>`).join('')+'</fieldset>'+
   note('Each completed round logs automatically. Use the same subject, material and topic to count it toward a planned session. Breaks start automatically. Start each focus round yourself.'),
   'Apply settings',()=>{
    if(read()&&active()){dlg.close();redraw();return}
    const i=presets.findIndex((_,i)=>$('rhythm'+i).checked);
    if(i<0)return error('Choose a focus rhythm.');
    if(i!==s.preset)s.count=0;
    Object.assign(s,{mode:val('focusMode'),topic:val('focusTopic'),subject:val('focusSubject'),preset:i});
    dlg.close();storeClock();redraw();
    $('focusSlot')?.scrollIntoView?.({block:'nearest'});
   });
 }
 function suggest(mode){$('rhythm'+suggested(mode)).checked=true}
 function loadSession(i,mode=db.reviews[i].mode){
  if(read())redraw();
  if(active())return show();
  const x=db.reviews[i],planned=!x.done&&planForStudy().rhythm?presets.findIndex(p=>p.work===x.min):-1;
  const k=planned>=0?planned:suggested(mode);
  if(s.preset!==k)s.count=0;
  Object.assign(s,{subject:x.subject,mode,topic:x.topic,preset:k});
  storeClock();show();
 }
 function show(){page=5;studyPane=0;render();$('focusSlot')?.scrollIntoView?.({block:'start'})}
 // Stage thresholds are cumulative focused minutes across all timer rounds.
 function stats(){
  const now=today(),rows=(db.reviews||[]).filter(x=>x.done&&x.date<=now);
  const timed=rows.filter(x=>x.focusId),dayRows=timed.filter(x=>x.date===now);
  const total=sum(timed,x=>x.min),dates=new Set(rows.map(x=>x.date)),p=planForStudy();
  let streak=0;
  for(let d=now;d>=p.from;d=shift(d,-1)){
   if(dates.has(d))streak++;
   else if(d!==now&&(d>=p.exam||studyDay(p,d).min>0))break;
  }
  const milestones=[15,60,150,300,600];
  const stage=milestones.filter(m=>total>=m).length;
  return {total,streak,stage,next:milestones[stage]-total,rounds:timed.length,minutes:sum(dayRows,x=>x.min),
   seconds:sum(dayRows,x=>x.breakSeconds||0),allBreaks:sum(timed,x=>x.breakSeconds||0)};
 }
 function garden(stage,rest){
  const paths={};
  function box(x,y,w,h,color){
   paths[color]=(paths[color]||'')+`M${x} ${y}h${w}v${h}h-${w}Z`;
  }
  const tile=(x,y,lines)=>lines.forEach((r,j)=>[...r].forEach((c,i)=>{if(ink[c])box(x+i,y+j,1,1,ink[c])}));
  // Distant amber hills, clouds and orchard floor.
  for(const [x,y] of [[3,11],[25,6],[111,10],[136,4]]){
   box(x,y,10,2,'#fff8dc');box(x+3,y-2,4,2,'#fff8dc');box(x+6,y-1,6,3,'#fff8dc');
  }
  for(let x=0;x<148;x+=3){
   const y=34+Math.round(Math.sin(x*.09)*2+Math.sin(x*.18));
   box(x,y,3,11,'#efc180');
   box(x,39+Math.round(Math.cos(x*.14)*2),3,8,'#d49752');
  }
  box(0,44,148,9,'#c98742');box(0,44,148,3,'#f1b250');
  for(let i=0;i<36;i++)box(i*31%148,45+i*17%7,2,1,i%2?'#ffe090':'#a95930');
  box(7,45,23,2,'#a95930');
  tile(7,17,[
   '....XXX...XXX......',
   '...XWWWX.XWWWX.....',
   '...XWPWX.XWPWX.....',
   '...XWPWX.XWPWX.....',
   '...XWPWX.XWPWX.....',
   '...XWPWX.XWPWX.....',
   '...XWWWXXXWWWX.....',
   '...XWWWWWWWWWXX....',
   '..XWWWWWWWWWWWWX...',
   '.XWWWWWWWWWWWWWWX..',
   '.XWWWWWWWWWWWWWWX..',
   rest?'.XWWWXXWWWWWWXXWX..':'.XWWWWXWWWWWWXWWX..',
   rest?'.XWWWWWWWWWWWWWWX..':'.XWWWWXWWWWWWXWWX..',
   '.XWWPPWWWXXWWWPPX..',
   '..XWWWWWWWWWWWWX...',
   '...XXHHWWWWWHXX....',
   '....XRRRRRRRRX.....',
   '...XROOOOOOOORX....',
   '..XRRXRRRRRRXXX....',
   '..XRXWXWWWWWWWWX...',
   '.XRRXWXWWWWWWWWX...',
   '.XXXWWWWWWWWWWWX...',
   'XXWXWWWWWWWWWWWX...',
   'XWWXWWWWWWWWWWHX...',
   '.XXXHHHHHHHHHHX....',
   '....XWWWXXXWWWX....',
   '....XXXXX.XXXXX....'
  ]);
  if(rest){
   tile(16,35,['.....X.X...','....X.X....','...........','..XXXXXXXX.','..XBBBBBBX.','XXXTTTTTTX.','XWXTTTTTTX.','XXXAAAAAAX.','..XXXXXXX..']);
  }else{
   tile(13,36,['XXXX......XXXX','XWWXXXX.XXXWWX','XDWWWWXXXWWWDX','XDDDDDDXDDDDDX','XDDDDDDXDDDDDX','XXDDDDDXDDDDXX','..XXXXDXDXXX..','......XXX.....']);
  }
  box(117,45,19,2,'#a95930');
  if(!stage){
   tile(121,35,['......GGGG','......GLLG','GGGG.GGGG.','GLLGGG....','.GGGG.....','....B.....','....B.....','....B.....','...BBB....','..BBBBB...']);
  }else{
   const x=125,y=38-stage*4,r=4+stage*2;
   box(x-2,y,4,45-y,'#703c28');box(x-1,y,2,44-y,'#af5f32');
   for(let j=0;j<5;j++){box(x-j-2,y+7-j,2,2,'#703c28');box(x+j,y+6-j,2,2,'#703c28')}
   for(let j=-r;j<=r;j+=2){
    const half=Math.round(Math.sqrt(r*r-j*j))+((j+20)%6===0?1:0);
    box(x-half-1,y+j,half*2+3,3,'#8e4225');
    box(x-half,y+j,half*2+1,2,j>r*.5?'#bc4c20':j>0?'#eb7926':'#f3a536');
   }
   for(let j=0;j<stage*6;j++){
    const a=Math.round((r-2)*Math.cos(j*2.4)*Math.sqrt(j/(stage*6)));
    const b=Math.round((r-2)*Math.sin(j*2.4)*Math.sqrt(j/(stage*6)));
    box(x+a-1,y+b,3,2,['#ffe087','#d95123','#ffbd42','#ffdf60'][j%4]);
   }
   if(stage===5)for(const dx of [-8,1,9])tile(x+dx-2,y+(dx===1?-6:0),['..G..','.RRR.','RWRRR','RRRRR','.BBB.']);
  }
  for(const x of [34,104,141])tile(x,40,['.RRR.','RWRWR','BBBBB','..W..','..W..']);
  const art=Object.entries(paths).map(([fill,d])=>`<path fill="${fill}" d="${d}"/>`).join('');
  return `<svg class="orchard" viewBox="0 0 148 53" shape-rendering="crispEdges" aria-hidden="true">${art}<path class="leafFall" fill="#ba4b21" d="M29 13h3v2h-3zM31 12h1v1h-1zM106 4h3v2h-3z"/></svg>`;
 }
 const breakTime=n=>n<60&&n>0?n+'s':studyTime(Math.floor(n/60))+(n>=60&&n%60?' '+n%60+'s':'');
 function summary(){
  const a=stats();
  return `<section class="panel col"><h2>Focus garden</h2>
  <div class="spread"><b>${a.rounds} rounds</b><b>${a.streak} study days in a row</b></div>
  <div class="row"><div><strong>${studyTime(a.total)}</strong><small>Timed focus</small></div><div><strong>${breakTime(a.allBreaks)}</strong><small>Timed breaks</small></div></div>
  <p>${a.next?studyTime(a.next)+' of focus until your tree grows.':'Your autumn tree is fully grown!'} Timed focus is included in study hours. Breaks are tracked separately.</p>
  <p>Any completed study session counts toward your streak. Scheduled rest days keep it intact.</p></section>`;
 }
 function card(){
  const a=stats(),p=preset(),rest=s.phase==='break',work=s.phase==='focus';
  const count=s.day===today()||active()?s.count:0;
  const label=active()&&!s.until?'Paused':rest?(s.count?'Short break':'Long break'):work?'Focusing':'Ready';
  const controls=failed?btn('Retry saving',"Pomodoro.act('retry')",'primary'):active()?
   btn(s.until?'Pause':'Resume',"Pomodoro.act('pause')",'primary')+
   btn(rest?'End break':'End round',rest?"Pomodoro.act('skip')":"Pomodoro.act('stop')",'outline'):
   btn('Start '+p.work+' min',"Pomodoro.act('start')",'primary')+btn('Customize','Pomodoro.options()','outline');
  return `<section class="panel focusPanel">
   <div class="spread"><h2>Pomodoro</h2><button type="button" class="soundToggle" aria-pressed="${!!s.sound}" onclick="Pomodoro.act('sound')">Sound ${s.sound?'on':'off'}</button></div>
   <div class="orchardFrame ${rest?'rest':''}">${garden(a.stage,rest)}
    <div class="timeFace"><b>${label}</b><strong id="focusTime" role="timer">${clock(left())}</strong><small>${rest?'Rest & reset':'Round '+(count+1)+' of '+p.every}</small></div>
   </div>
   <progress id="focusFill" max="1" value="${active()?Math.max(0,1-left()/s.duration):0}" aria-label="Timer progress"></progress>
   <div class="focusPick"><b>${esc(s.subject)} · ${esc(s.mode)}</b><span>${p.work}/${p.rest} min</span></div>
   ${s.topic?'<p class="focusTopic">'+esc(s.topic)+'</p>':''}
   <div class="focusActions">${controls}</div>
   <div class="focusFacts"><span>${studyTime(a.minutes)} focus</span><span>${breakTime(a.seconds)} rest</span><span>${a.streak}d streak</span></div>
   ${window.BeFocused?.button()||''}
   ${demo?'<small>Sample mode · rounds are temporary</small>':''}
  </section>`;
 }
 function init(){
  read();redraw();
  window.addEventListener('storage',e=>{if(e.key===storageKey||e.key===null)tick()});
  window.addEventListener('pageshow',tick);
  window.addEventListener('focus',tick);
  document.addEventListener?.('visibilitychange',tick);
  dlg.addEventListener?.('close',tick);
  setInterval(tick,1000);
 }
 return {rhythms:presets,init,addRound,busy(){read();return active()},act,card,summary,options,suggest,loadSession,show,update,tick,stats};
})();
