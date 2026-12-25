'use strict';
const $=id=>document.getElementById(id), app=$('app'),dlg=$('dialog');
const icons={
reset:'M20 5v6h-6 M19.8 10A8 8 0 1 0 19 16',
Overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
Activity:'M3 7h18v14H3z M7 7V3h10v4 M7 12h10M7 16h6',
Wallets:'M21 10V7H5a2 2 0 0 1 0-4h13v4 M3 5v14a2 2 0 0 0 2 2h16v-5 M22 10h-6a3 3 0 0 0 0 6h6z M16 13h.2',
Planner:'M3 5h18v16H3z M3 10h18 M7 3v4 M17 3v4 M8 15l3 3 5-5',
settings:'M4 7h7m5 0h4M4 17h4m5 0h7 M16 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M13 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
plus:'M12 4v16M4 12h16',close:'M6 6l12 12M6 18L18 6',
eye:'M2 12Q12-4 22 12Q12 28 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',hide:'M3 3l18 18M2 12Q12-4 22 12Q12 28 2 12',
spark:'M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3Z M19 2v6m-3-3h6',
cash:'M2 5h20v14H2z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M5 12h.2M19 12h.2',
gcash:'M19 8a8 8 0 1 0 0 8v-4h-6 M20 4l2 2m-2 14 2-2',
metro:'M2 5h20v14H2zM2 10h20M6 15h4',
shopee:'M4 7h16l1 14H3zM8 9V6a4 4 0 0 1 8 0v3',
food:'M3 3v6q0 3 4 3t4-3V3M7 3v18M19 21V3q-5 3-4 11h4',
coffee:'M3 8h14v7q0 5-5 5H8q-5 0-5-5zM17 9h2q5 3 0 6h-2M7 2v2M12 2v2',
car:'M3 17V11l3-6h12l3 6v6H3 M3 11h18M6 17v3M18 17v3M7 14h1M16 14h1',
cloud:'M6 19H4v-2H2v-5h2v-2h3V6h2V4h6v2h2v4h3v2h2v5h-2v2H6Z',
swap:'M3 8h18l-4-4M21 16H3l4 4'};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[k]||icons.Activity}"/></svg>`;
$('settings').innerHTML=icon('settings');
Object.assign(glyphs,{G:[30,51,48,55,51,51,51,30],a:[0,0,30,3,31,51,51,31]});
tiles.lift=['................','................','................','...XXX....XXX...','.XXXTX....XTX XX.'.replace(' ',''),'.XVXTX....XTXVX.','XXVXTXXXXXXTXVXX','XWVXTHHHHHHTXVWX','XXVXTXXXXXXTXVXX','.XVXTX....XTXVX.','.XXXTX....XTXXX.','...XXX....XXX...','................'];
let moveDate;
const routines=[
 ['Full body',15,['Chair squats · 2 × 8','Wall push-ups · 2 × 8','Glute bridges · 2 × 10']],
 ['Duty break',5,['Easy walk · 3 min','Shoulder rolls · 1 min','Calf raises · 1 min']],
 ['Outdoor walk',20,['Easy walk · 5 min','Steady walk · 10 min','Easy walk · 5 min']],
 ['Gym day',25,['Warm-up · 5 min','Leg press · 2 × 8','Seated row · 2 × 8','Chest press · 2 × 8']],
 ['Custom workout',10,[]]
];

// Each row pairs a floor/standing option with a gym exercise and its rep target.
const pplDays=[
 ['Push','Chest, shoulders & triceps',[
 ['Dumbbell floor press','Machine chest press','8–12'],
 ['Standing dumbbell shoulder press','Seated machine shoulder press','8–12'],
 ['Push-up from knees or toes','Incline dumbbell press','8–12'],
 ['Dumbbell lateral raise','Cable lateral raise','12–18'],
 ['Two-hand dumbbell overhead triceps extension','Rope triceps pressdown','10–15']]],
 ['Pull','Back, rear shoulders & biceps',[
 ['One-arm dumbbell row, free hand on thigh','Neutral-grip lat pulldown','8–12'],
 ['Dumbbell high row, elbows out','Chest-supported row','10–12'],
 ['Dumbbell shrug','Cable shrug','10–15'],
 ['Bent-over dumbbell reverse fly','Reverse pec deck','12–18'],
 ['Alternating dumbbell curl','Cable curl','10–15'],
 ['Dumbbell hammer curl','Rope hammer curl','10–15']]],
 ['Legs','Quads, hamstrings, glutes & calves',[
 ['Goblet squat','Leg press','8–12'],
 ['Dumbbell Romanian deadlift','Dumbbell Romanian deadlift','8–12'],
 ['Dumbbell reverse lunge','Dumbbell split squat','8–10'],
 ['Dumbbell glute bridge on floor','Seated leg curl','10–15'],
 ['Standing dumbbell calf raise','Machine calf raise','12–20'],
 ['Dead bug','Dead bug','8–10']]]
];
let pplPlace=0,pplLong=0,pplDay=0;
function pplPlan(){
 const [title,,moves]=pplDays[pplDay],minutes=pplLong?75:60;
 const steps=moves.map(([home,gym,reps],i)=>{
  const lift=pplPlace?gym:home,side=/One-arm|Alternating|lunge|split squat|Dead bug|Cable lateral/.test(lift);
  const sets=pplLong&&(i<3||moves.length===5&&i===3)?3:2;
  const rest=i<2||i===2&&pplDay!==1?'2–3 min':'60–90 sec';
  return lift+' · '+sets+' × '+reps+(side?' each side':'')+' · rest '+rest
 });
 return [title+' · '+(pplPlace?'Gym':'Home')+' · '+(pplLong?'Standard':'Return'),minutes,
 ['Warm up · 5 min easy movement + 5 min lighter practice sets on the first lift',...steps,'Easy walk and log weights · 5 min']];
}
function pplSwitch(group,index){
 if(group===0)pplPlace=index;
 if(group===1)pplLong=index;
 if(group===2)pplDay=index;
 $('ppl').innerHTML=pplPanel()
}
function pplPanel(){
 const [title,minutes,steps]=pplPlan();
 const choices=(group,items,active)=>'<div class="pplchoices">'+items.map((x,i)=>'<button type="button" aria-pressed="'+(i===active)+'" onclick="pplSwitch('+group+','+i+')">'+x+'</button>').join('')+'</div>';
 return '<div class="cardInfo">'+sprite('lift')+'<h2>Push / Pull / Legs</h2></div>'+
 choices(0,['Home · dumbbells','Gym'],pplPlace)+choices(1,['Return · 60 min','Standard · 75 min'],pplLong)+choices(2,['Push','Pull','Legs'],pplDay)+
 '<div><h3>'+pplDays[pplDay][1]+'</h3><small>'+(pplPlace?'Gym equipment':'Dumbbells and floor space only')+' · '+minutes+' min planned</small></div>'+
 steps.map((s,i)=>{const [name,...rest]=s.split(' · ');return '<div class="pplline"><b>'+name+'</b><br>'+rest.join(' · ')+'</div>'}).join('')+
 btn('Plan '+pplDays[pplDay][0]+' for '+pretty(moveDate),'moveEdit(-1,false,5)','primary')+
 '<details><summary>How to start and progress</summary><p>Try Push on Monday, Pull on Wednesday and Legs on Friday. If duty gets in the way, pick up with the next session. This introductory split trains each group directly once a week. For twice-weekly coverage on three days, use full-body sessions instead.</p><p>Start with Return for two weeks. Choose a weight that leaves 2–3 good reps in reserve. For one-sided lifts, do both sides before resting. Switch to Standard when recovered. Once every set reaches the top of its range with good form twice in a row, increase weight by the smallest step and restart at the low end.</p><p>Allow 10 minutes to warm up, '+(minutes-15)+' minutes for lifting including rests and setup, and 5 minutes to finish. Skip the last accessory if time runs short. Stop if you feel sharp pain. Record actual minutes and weights in Edit.</p><a href="https://acsm.org/resistance-training-guidelines-update-2026/" target="_blank" rel="noopener">ACSM guidance</a> · <a href="https://journal.iusca.org/index.php/Journal/article/view/81" target="_blank" rel="noopener">Rest intervals</a></details>'
}
const reviewSubjects=['OB-GYN','Surgery','Internal Medicine','Pediatrics','Anatomy & Histology','Physiology','Biochemistry','Microbiology & Parasitology','Pathology','Pharmacology','Legal Medicine & Ethics','Preventive Medicine','Mixed subjects'];
const reviewModes=['Active recall','Anki','Practice questions','Reading','School review','Catch-up'];
let reviewAnchor='';
function studyWeek(n){reviewAnchor=n?shift(reviewAnchor||today(),7*n):'';render()}
function studyTime(m){return m>=60?Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':''):m+'m'}
// Compre uses Manila calendar dates. The exam day itself is reserved for the exam.
const defaultStudy={from:'2026-12-26',exam:'2027-02-28',hours:270,saturday:2};
const studyDays=(a,b)=>Math.round((date(b)-date(a))/86400000);
function studySettings(){
 const p=db.studyPlan||defaultStudy;
 modal('Exam plan',input('First study day','studyFrom',p.from,'type="date" min="1900-01-01" max="2199-12-31" required')+
 input('Exam date','examDay',p.exam,'type="date" min="1900-01-01" max="2199-12-31" required')+
 '<div class="row">'+input('Total goal (hours)','studyHours',p.hours,'type="number" min="1" max="9999" required')+
 input('Saturday hours','studySat',p.saturday,'type="number" min="0" max="12" required')+'</div>'+
 note('The plan gives more time to later months. It uses 3 hours in December, 4 in January and 6 from February as weights. Set Saturdays to 0 to reserve them for school. Completed sessions within these dates count toward your goal.'),
 'Save plan',()=>{
  const p={from:val('studyFrom'),exam:val('examDay'),hours:+val('studyHours'),saturday:+val('studySat')};
  if(!(p.from<p.exam&&studyDays(p.from,p.exam)<=730&&p.hours<=24*studyDays(p.from,p.exam)))return error('Choose a study period up to two years long with enough hours for your goal.');
  const d=clone();d.studyPlan=p;reviewAnchor='';commit(d,'Exam plan saved');
 });
}
function studyProgress(rows,p,now){
 const daysLeft=studyDays(now,p.exam),goal=p.hours*60;
 const done=rows.filter(x=>x.done&&x.date>=p.from&&x.date<p.exam&&x.date<=now);
 const logged=sum(done,x=>x.min),todayMin=sum(done,x=>x.date===now?x.min:0),left=Math.max(0,goal-logged);
 let weight=0,past=0,current=0;
 for(let i=0,n=Math.min(730,studyDays(p.from,p.exam));i<n;i++){
  const d=shift(p.from,i),w=day(d)===6?p.saturday:d<'2027-01-01'?3:d<'2027-02-01'?4:6;
  weight+=w;
  if(d<now)past+=w;
  if(d===now)current=w;
 }
 const expected=weight?Math.round(goal*past/weight):0;
 const target=weight>past?Math.ceil(Math.max(0,goal-logged+todayMin)*current/(weight-past)):0;
 return {daysLeft,goal,done,logged,left,todayMin,target,need:Math.max(0,target-todayMin),
  gap:expected-(logged-todayMin),available:weight-past,coverage:new Set(done.map(x=>x.subject).filter(s=>s!=='Mixed subjects')).size};
}
const studyTools=[
 ['Recall',25,0,'Close your notes. Write what you remember for 10 minutes, check gaps for 10, then explain the hardest point aloud for 5.'],
 ['Questions',45,2,'Answer a mixed set for 25 minutes. Spend 15 reviewing missed or guessed answers, then write one rule per mistake for 5.'],
 ['Anki',15,1,'Do due cards first. Say each answer before revealing it. Use the last 3 minutes to retry misses.'],
 ['Catch-up',10,5,'Pick one weak point. Recall it for 5 minutes, check your answer for 3, then retry from memory for 2.']
];
let studyTool=0;
function pickTechnique(i){
 studyTool=i;$('techniques').innerHTML=techniqueView();
}
function techniqueView(){
 const [title,min,,tip]=studyTools[studyTool];
 return '<div class="techTabs">'+studyTools.map(([label],i)=>`<button type="button" aria-pressed="${i===studyTool}" onclick="pickTechnique(${i})">${label}</button>`).join('')+'</div>'+
 '<p>'+tip+'</p><div class="spread">'+btn('Plan · '+min+' min','studyBlock(false)','outline')+btn('Log '+title.toLowerCase(),'studyBlock(true)','primary')+'</div>';
}
function studyBlock(done){
 const [,min,mode]=studyTools[studyTool];
 studyEdit(-1,false,false,mode,{date:today(),min,done});
}
function topicQueue(rows,now){
 const topics=new Map(),scheduled=new Set();
 for(const x of rows){
  const k=x.subject+'|'+x.topic.trim().toLowerCase();
  if(!x.done){scheduled.add(k);continue}
  if(x.date>now)continue;
  const last=topics.get(k),weak=x.total>0&&x.correct/x.total<0.7;
  const level=weak?0:!last?0:Math.min(3,last.level+Number(x.date!==last.date));
  topics.set(k,{...x,level,weak,due:shift(x.date,[1,3,7,14][level])});
 }
 return [...topics].filter(([k])=>!scheduled.has(k)).map(([,x])=>x).sort((a,b)=>a.due.localeCompare(b.due)||Number(b.weak)-Number(a.weak));
}
function logRecall(i){
 const x=db.reviews[i];
 studyEdit(-1,false,false,0,{subject:x.subject,topic:x.topic,date:today(),min:15,done:true});
}
function spreadMissed(){
 const now=today(),p=db.studyPlan||defaultStudy,items=db.reviews||[];
 const missed=items.map((x,i)=>({...x,i})).filter(x=>!x.done&&x.date<now).sort((a,b)=>a.date.localeCompare(b.date));
 const slots=[];
 for(let date=now<p.from?p.from:now;date<p.exam&&slots.length<7;date=shift(date,1)){
  if(!p.saturday&&day(date)===6)continue;
  slots.push({date,min:sum(items,x=>x.date===date?x.min:0),add:[]});
 }
 if(!slots.length)return studySettings();
 for(const x of missed){
  const slot=slots.reduce((a,b)=>a.min<=b.min?a:b);
  slot.add.push(x);slot.min+=x.min;
 }
 modal('Catch-up plan',note('Move missed sessions to the lightest days in your next study week. Totals include your existing sessions.')+
 slots.filter(s=>s.add.length).map(s=>'<div class="studycard"><b>'+pretty(s.date)+' · '+studyTime(s.min)+' total</b><p>'+s.add.map(x=>esc(x.topic)+' ('+studyTime(x.min)+')').join(' · ')+'</p></div>').join(''),
 'Move '+missed.length+' session'+(missed.length===1?'':'s'),()=>{
  const d=clone();
  for(const slot of slots)for(const x of slot.add)d.reviews[x.i].date=slot.date;
  reviewAnchor='';commit(d,'Catch-up scheduled');
 },btn('Cancel','dlg.close()','outline'));
}
function studyDashboard(rows){
 const now=today(),p=db.studyPlan||defaultStudy,z=studyProgress(rows,p,now);
 const {daysLeft,goal,logged,left,todayMin,target,need,gap,coverage}=z;
 const missed=rows.filter(x=>!x.done&&x.date<now),queue=topicQueue(rows,now);
 const due=queue.filter(x=>x.due<=now),percent=Math.min(100,Math.floor(logged*100/goal));
 const planned=rows.filter(x=>!x.done&&x.date===now);
 const status=!left?'Goal reached':daysLeft<=0?'Plan ended':now<p.from?'Starts '+pretty(p.from):!z.available?'Adjust study days':target>1440?'Revise goal':!target?'Rest day':!need?'Today’s goal met':studyTime(need)+' left today';
 const pace=!left?'Keep revisiting your weak points.':daysLeft<=0?'Update your exam date to plan ahead.':!z.available?'No study days left in this plan.':target>720?'Heavy workload. Adjust the goal or dates.':gap>0?studyTime(gap)+' behind at daybreak. Your targets include catch-up time.':gap<0?studyTime(-gap)+' ahead at daybreak.':'Missed time spreads across the remaining study days.';
 const todayList=planned.map(x=>btn('<span>'+esc(x.topic)+'</span><b>'+studyTime(x.min)+' ›</b>','studyEdit('+x.i+',false,true)','studyTask')).join('');
 const dueList=due.map(x=>btn('<span>'+esc(x.topic)+'<small>'+esc(x.subject)+' · '+(x.weak?'Retry misses':'Due '+pretty(x.due))+'</small></span><b>Log recall ›</b>','logRecall('+x.i+')','studyTask')).join('');
 const subjects=reviewSubjects.map(s=>{
  const sessions=z.done.filter(x=>x.subject===s),n=sum(sessions,x=>x.total);
  return '<div class="studySubject"><span>'+esc(s)+'</span><b>'+(sessions.length?studyTime(sum(sessions,x=>x.min)):'—')+'</b><small>'+(n?Math.round(100*sum(sessions,x=>x.correct)/n)+'%':'—')+'</small></div>';
 }).join('');
 return `<div class="studyGrid"><div class="col">
 <section class="panel col examHero">
 <div class="spread"><div class="examDate">${sprite('calendar')}<b>${daysLeft>0?daysLeft+' day'+(daysLeft===1?'':'s')+' left':daysLeft===0?'Exam day':'Exam passed'}</b></div>${btn(db.studyPlan?'Edit plan':'Set plan','studySettings()','outline')}</div>
 <p>${db.studyPlan?'Exam':'Estimated exam'} · ${pretty(p.exam,{month:'short',day:'numeric',year:'numeric'})}</p>
 <div class="spread"><strong>${studyTime(logged)} / ${p.hours}h</strong><b>${percent}%</b></div>
 <progress aria-label="Hours toward exam goal" value="${Math.min(goal,logged)}" max="${goal}"></progress>
 <p>${studyTime(left)} remaining · ${coverage}/12 subjects studied</p></section>
 <section class="panel col studyToday"><div class="spread"><h2>${status}</h2>${btn('+ Log','studyBlock(true)')}</div>
 <progress aria-label="Today’s study time" value="${Math.min(target,todayMin)}" max="${target||1}"></progress>
 <p>${studyTime(todayMin)} logged${target?' of '+studyTime(target):''} · ${pace}</p>
 ${missed.length&&daysLeft>0?btn('Spread '+missed.length+' missed · '+studyTime(sum(missed,x=>x.min)),'spreadMissed()','pale'):''}
 ${todayList?'<div><h3>Today’s sessions</h3>'+todayList+'</div>':''}
 <h3>Choose a study block</h3><div id="techniques" class="col">${techniqueView()}</div></section>
 </div><div class="col">
 <section class="panel col"><div class="spread"><h2>Spaced review</h2><b>${due.length} due</b></div>
 <p>Recall each topic without notes, then check your answer. Revisit after 1, 3, 7 and 14 days. Scores below 70% restart at one day.</p>
 ${dueList||'<div class="note">'+(queue.length?'Next · '+pretty(queue[0].due)+' · '+esc(queue[0].topic):'Complete a session to start a review schedule.')+'</div>'}</section>
 <details class="panel"><summary>Subject progress · ${coverage}/12</summary><p>Completed time and question accuracy since ${pretty(p.from)}. Mixed sets don’t increase subject coverage.</p>${subjects}</details>`;
}

function studyView(){
 const first=start(reviewAnchor||today()),end=shift(first,7);
 const all=(db.reviews||[]).map((x,i)=>({...x,i})).sort((a,b)=>a.date.localeCompare(b.date));
 const week=all.filter(x=>x.date>=first&&x.date<end),done=week.filter(x=>x.done),late=all.filter(x=>!x.done&&x.date<first&&x.date<today());
 const total=sum(done,x=>x.total),correct=sum(done,x=>x.correct);
 const card=x=>'<article class="panel col studycard"><div class="spread"><b>'+pretty(x.date,{weekday:'short',month:'short',day:'numeric'})+' · '+studyTime(x.min)+'</b>'+btn('Edit','studyEdit('+x.i+')')+'</div><div><small>'+esc(x.subject)+' · '+esc(x.mode)+'</small><h3>'+esc(x.topic)+'</h3>'+
 (x.done&&x.total?'<b>'+x.correct+'/'+x.total+' correct · '+Math.round(100*x.correct/x.total)+'%</b>':'')+
 (x.notes?'<p>'+esc(x.notes)+'</p>':'')+'</div><div class="spread">'+(x.done?btn('Review again','studyEdit('+x.i+',true)'):x.date<today()?btn('Move to today','studyAction('+x.i+',1)'):'<span>Planned</span>')+
 (x.date<=today()?btn(x.done?'✓ Reopen':'Log session','studyEdit('+x.i+',false,true)',x.done?'outline':'primary'):'')+'</div></article>';
 return studyDashboard(all)+'<section class="panel col"><div class="spread">'+btn('‹ Prev','studyWeek(-1)')+'<b>'+range(first)+'</b>'+btn('Next ›','studyWeek(1)')+'</div><div class="spread"><h2>'+studyTime(sum(done,x=>x.min))+' studied</h2>'+btn('This week','studyWeek(0)')+'</div><progress aria-label="Sessions completed" max="'+(week.length||1)+'" value="'+done.length+'"></progress><p>'+done.length+' of '+week.length+' sessions done · '+studyTime(sum(week.filter(x=>!x.done),x=>x.min))+' left'+(total?'<br>'+correct+' of '+total+' correct · '+Math.round(100*correct/total)+'% accuracy':'')+'</p></section>'+
 '<div class="spread"><h2>Review plan</h2>'+btn('+ Session','studyEdit()','primary')+'</div>'+
 (late.length?'<details class="panel"><summary>Catch up · '+late.length+' earlier sessions</summary><div class="col">'+late.map(card).join('')+'</div></details>':'')+
 (week.length?week.map(card).join(''):'<section class="panel col"><div class="cardInfo">'+sprite('pencil')+'<h3>Plan your first review this week</h3></div><div class="row">'+btn('Anki · 25 min','studyEdit(-1,false,false,1)','outline')+btn('Questions · 45 min','studyEdit(-1,false,false,2)','outline')+'</div></section>')+'</div></div>'
}
function studyAction(i,kind){
 const d=clone();if(kind){d.reviews[i].date=today();reviewAnchor=''}else d.reviews.splice(i,1);
 commit(d,kind?'Moved to today':'Session removed')
}
function studyEdit(i=-1,again=false,toggle=false,mode=0,preset={}){
 const old=db.reviews?.[i],x=old||preset,done=again?false:toggle?!x.done:!!x.done;
 const when=again?shift(x.date<today()?today():x.date,3):toggle&&done?today():x.date||reviewAnchor||today();
 modal(again?'Review again':(toggle&&done||preset.done)?'Log session':old?'Edit review':'Plan a review',
 select('Subject','rs',reviewSubjects,x.subject)+input('Topic','rt',x.topic,'required maxlength="120" placeholder="e.g. Preeclampsia"')+
 select('Study method','rm',reviewModes,x.mode||reviewModes[mode])+
 input('Date','rd',when,'type="date" min="1900-01-01" max="2199-12-31" required')+
 '<div class="row">'+input('Minutes','rmin',x.min||(mode===2?45:25),'type="number" min="1" max="1440" required')+select('Status','rstatus',['Planned','Completed'],done?'Completed':'Planned')+'</div>'+
 '<div class="row">'+input('Correct','rc',!again&&x.total?x.correct:'','type="number" min="0" max="9999"')+input('Questions','rq',!again&&x.total?x.total:'','type="number" min="1" max="9999"')+'</div>'+
 note('Scores are optional. Only completed sessions count towards study time and accuracy.')+
 input('Notes / weak points','rn',again?'':x.notes,'maxlength="150"'),'Save session',()=>{
 const d=clone(),entry={subject:val('rs'),topic:val('rt'),mode:val('rm'),date:val('rd'),min:+val('rmin'),done:val('rstatus')==='Completed',correct:+val('rc'),total:+val('rq'),notes:val('rn')};
 if(!entry.topic)return error('Enter a topic.');
 if(entry.date>today()&&entry.done)return error('Choose a past date or today to log a completed session.');
 if(!!val('rc')!==!!val('rq')||entry.correct>entry.total)return error('Enter both score fields with correct answers no higher than questions, or leave both blank.');
 d.reviews??=[];if(!old||again)d.reviews.push(entry);else d.reviews[i]=entry;
 reviewAnchor=entry.date;commit(d,'Review saved')
 },old&&!again?btn('Delete session','studyAction('+i+',0)'):'')
}
function moveTo(d){moveDate=d;render()}
function movement(){
 const first=start(moveDate),list=db.workouts||[],week=list.filter(x=>x.date>=first&&x.date<=shift(first,6)),done=week.filter(x=>x.done);
 return '<div class="col"><section class="panel col"><div class="spread"><div><h2>'+range(first)+'</h2><p>'+done.length+' of '+week.length+' sessions done · '+sum(done,x=>x.min)+' min</p></div>'+btn('Today','moveTo(today())','outline')+'</div>'+
 '<div class="mvweek"><button aria-label="Previous week" onclick="moveTo(shift(moveDate,-7))">‹</button>'+
 Array.from({length:7},(_,i)=>{const d=shift(first,i),xs=week.filter(x=>x.date===d);return '<button aria-pressed="'+(moveDate===d)+'" onclick="moveTo(shift(start(moveDate),'+i+'))">'+pretty(d,{weekday:'short'}).slice(0,2)+'<b>'+Number(d.slice(-2))+'</b><small>'+(xs.length?xs.every(x=>x.done)?'✓':'●':'·')+'</small></button>'}).join('')+
 '<button aria-label="Next week" onclick="moveTo(shift(moveDate,7))">›</button></div></section>'+
 '<div class="spread"><h2>'+pretty(moveDate,{weekday:'long',month:'short',day:'numeric'})+'</h2>'+btn('+ Workout','moveEdit()','primary')+'</div>'+
 (list.map((x,i)=>x.date!==moveDate?'':'<section class="panel col"><div class="spread"><h3>'+esc(x.name)+' · '+x.min+' min</h3>'+btn('Edit','moveEdit('+i+')')+'</div>'+
 x.steps.map((s,j)=>btn((s.ok?'☑ ':'☐ ')+esc(s.text),'moveCheck('+i+','+j+')','mvstep'+(s.ok?' tick':''))).join('')+
 (x.notes?note(esc(x.notes)):'')+'<div class="spread">'+btn('Copy to…','moveEdit('+i+',true)')+btn(x.done?'✓ Completed · Reopen':'Finish workout','moveCheck('+i+')',x.done?'outline':'primary')+'</div></section>').join('')||
 '<section class="panel col"><div class="cardInfo">'+sprite('leaf')+'<div><h3>Open day</h3><p>Keep it for rest or pick a routine below.</p></div></div></section>')+
 '<section id="ppl" class="panel col">'+pplPanel()+'</section><h2>Quick routines</h2><div class="row">'+routines.slice(0,4).map(([n,m],i)=>btn(sprite(['lift','health','leaf','lift'][i])+'<span>'+n+'<br><small>'+m+' min</small></span>','moveEdit(-1,false,'+i+')','outline mvpick')).join('')+'</div></div>'
}
function moveCheck(i,j){
 const d=clone(),x=d.workouts[i];
 if(x.date>today())return toast('Select today or a past date to log progress.');
 if(j==null)x.done=!x.done;
 else{const s=x.steps[j];s.ok=!s.ok;if(!s.ok)x.done=false}
 commit(d,j==null&&x.done?'Workout complete!':'Progress saved')
}
function moveEdit(i=-1,copy=false,r=4){
 const old=db.workouts?.[i], [name,min,steps]=r===5?pplPlan():routines[r],x=old||{name:r===4?'':name,min,steps:steps.map(text=>({text}))};
 modal(copy?'Copy workout':old?'Edit workout':'Plan workout',
 '<label>Workout name<input id="mvname" maxlength="70" required value="'+esc(x.name)+'"></label><div class="row"><label>Date<input type="date" id="mvdate" required min="1900-01-01" max="2199-12-31" value="'+(copy?shift(moveDate,7):moveDate)+'"></label><label>Minutes<input id="mvmin" type="number" min="1" max="1440" required value="'+x.min+'"></label></div><label>Exercises · one per line<textarea rows="8" maxlength="3000" id="mvsteps" placeholder="Squats · 2 × 8">'+esc(x.steps.map(s=>s.text).join('\n'))+'</textarea></label><label>Notes<input id="mvnotes" maxlength="300" placeholder="Weights, reps or how you felt" value="'+esc(copy?'':x.notes)+'"></label>',
 'Save workout',()=>{
 const d=clone(),date=val('mvdate'),name=val('mvname').trim();
 if(!name)return error('Enter a workout name.');
 const pool=copy?[]:[...x.steps],item={name,date,min:+val('mvmin'),notes:val('mvnotes'),done:!!x.done&&!copy&&date<=today(),steps:val('mvsteps').split('\n').map(t=>t.trim()).filter(Boolean).map(text=>{const k=pool.findIndex(s=>s.text===text);return {text,ok:k>=0&&date<=today()&&!!pool.splice(k,1)[0].ok}})};
 d.workouts??=[];if(copy||!old)d.workouts.push(item);else d.workouts[i]=item;
 moveDate=date;commit(d,'Workout saved')
 },old&&!copy?btn('Delete workout','moveDelete('+i+')','link'):'')
}
function moveDelete(i){const d=clone();d.workouts.splice(i,1);commit(d,'Workout removed')}

$('logo').innerHTML=sprite('leaf')+pixelText('Ganap');
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
const categoryIcons={
 Food:'food',Coffee:'coffee',Transport:'car',Shopping:'shopping',Clerkship:'clerkship',
 Bills:'bills',Health:'health',Leisure:'leisure',Fees:'fees',Other:'other'
};
const cash=['Cash','GCash','BPI'],credit=['Metrobank','SPayLater'],all=[...cash,...credit],cats=Object.keys(categoryIcons),sources=['Weekly allowance','Scholarship','Other income'],types=['Expense','Income','Transfer','Debt payment'],days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],pages=['Overview','Activity','Wallets','Planner','Move','Compre'];
const sum=(a,fn=x=>x)=>a.reduce((s,x)=>s+fn(x),0);
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Manila'}).format(new Date());
const date=x=>new Date(x+'T12:00:00Z'),shift=(d,n)=>new Date(+date(d)+n*86400000).toISOString().slice(0,10),day=x=>date(x).getUTCDay();
const pretty=(x,opt={month:'short',day:'numeric'})=>date(x).toLocaleDateString('en-US',{...opt,timeZone:'UTC'});
const start=(d=today(),first=db.start)=>shift(d,-((day(d)-first+7)%7));
const range=d=>pretty(d)+' – '+pretty(shift(d,6));
const key='ipon.pocket.v1',blank=()=>({v:1,start:1,open:[0,0,0,0,0],due:[{},{}],week:0,daily:0,limits:{},plans:[],goals:[],tx:[],last:'Cash'});
function sample(){
 const d=blank(),now=today(),m=start(now,1);d.open=[225000,410000,1460000,180000,72000];d.week=350000;d.limits={Food:140000,Transport:50000,Coffee:45000};
 d.due=[{date:shift(now,4),a:180000},{date:shift(now,10),a:36000}];
 d.plans=[{name:'Phone bill',a:59900,date:shift(now,2)}];d.goals=[{name:'Emergency fund',a:500000,target:1500000}];
 const add=(date,a,cat,w,note='',type='Expense')=>d.tx.unshift({type,date,a:a*100,cat,w,note,to:''});
 add(m,3500,sources[0],'BPI','',types[1]);
 for(let i=0;i<7;i++){
 let dt=shift(m,i);if(dt>now)break;
 add(dt,[150,195,160,155,185,190,215][i],'Food','Cash','Lunch');add(dt,[75,180,40,60,90,195,80][i],'Transport','GCash',i===3?'Jeepney':'Ride');
 if(i%2===1)add(dt,120,'Coffee','GCash','Iced coffee');if(i===2)add(dt,490,'Clerkship','BPI','Medical supplies');
 }
 return d;
}
let db,demo=true,storageIssue=false,page=0,hide=false,undo=null,timer,filter='',period='All dates',shownDate=today();
try{const raw=localStorage.getItem(key);if(raw){db=JSON.parse(raw);demo=false}}catch{storageIssue=true}
if(!db)db=sample();
const fmt=n=>(n<0?'−':'')+'₱'+(Math.abs(n)/100).toLocaleString('en-US',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2}),money=n=>hide?'••••':fmt(n);
// All amounts are integer centavos. Credit balances are positive liabilities.
function calc(d=db){
 const bal=d.open.slice();
 for(const t of d.tx){
 const i=all.indexOf(t.w),j=all.indexOf(t.to);
 if(t.type==='Expense')bal[i]+=i>2?t.a:-t.a;
 else if(t.type==='Income')bal[i]+=t.a;
 else {bal[i]-=t.a;bal[j]+=t.type==='Transfer'?t.a:-t.a}
 }
 const total=sum(bal.slice(0,3)),owed=bal[3]+bal[4],reserved=sum(d.plans,p=>p.a),saved=sum(d.goals,g=>g.a);
 // Only the spending estimate is optional. Always keep the full debt in the ledger.
 const cardDeduction=d.deductMetrobank===false?0:bal[3];
 const available=total-cardDeduction-bal[4]-reserved-saved;
 return {bal,total,owed,cardDeduction,reserved,saved,available};
}
const spent=(from,to=from,cat)=>sum(db.tx,t=>t.type==='Expense'&&t.date>=from&&t.date<=to&&(!cat||cat===t.cat)?t.a:0);
// Only the overall weekly allowance filters purchases. Keep spent() and
// wallet calculations based on the actual transactions.
function weeklyUsage(s,now,reset){
 return sum(db.tx,t=>t.type==='Expense'&&t.inWeeklyBudget!==false&&t.date>=s&&t.date<=now&&
  (!reset||t.date>reset.date||(t.date===reset.date&&t.weekCycle===reset.cycle))?t.a:0);
}
function stats(){
 const now=today(),s=start(now);
 const reset=db.weekReset?.date>=s&&db.weekReset.date<=now?db.weekReset:null;
 const used=weeklyUsage(s,now,reset),remaining=7-((day(now)-db.start+7)%7),left=db.week?db.week-used:null;
 const a=calc().available,guide=Math.max(0,Math.min(Math.floor(Math.min(a,left??a)/remaining),db.daily?db.daily-spent(now):Infinity));
 return {s,now,used,remaining,left,guide,reset};
}
function toast(msg,canUndo=false){
 clearTimeout(timer);$('toast').innerHTML=esc(msg)+(canUndo?'<button onclick="undoChange()">Undo</button>':'');$('toast').style.display='block';timer=setTimeout(clearToast,6500);
}
function clearToast(){$('toast').style.display='none';undo=null}
function undoChange(){if(!undo)return;const prev=undo;commit(prev,'Change undone',false)}
function error(msg){if(dlg.open){$('err').hidden=false;$('err').textContent=msg;$('err').scrollIntoView({block:'nearest'})}else toast(msg);return false}
function commit(d,msg,allow=true){
 const neg=calc(d).bal.findIndex(v=>v<0);
 if(neg>=0)return error(neg>2?'This would overpay '+all[neg]+'. Check the unpaid balance.':all[neg]+' would go below zero. Check your balance and payment method.');
 if(!demo){try{localStorage.setItem(key,JSON.stringify(d))}catch{return error('Unable to save. Check browser storage and export a backup.')}}
 undo=allow?db:null;db=d;if(!demo)window.IponSync?.changed();dlg.close();render();toast(msg,allow);return true
}
function go(i){if(i!==5&&window.location?.hash==="#compre")window.history.replaceState(null,"",window.location.pathname+window.location.search);weekOffset=0;selectedDay='';page=i;period='All dates';filter='';render();window.scrollTo(0,0)}
const btn=(s,act,cls='link')=>`<button type="button" class="${cls}" onclick="${act}">${s}</button>`;
const head=(s,b='')=>`<div class="spread head"><h2>${s}</h2>${b}</div>`;
const box=(s,body,b='',cls='')=>`<section class="panel ${cls}">${head(s,b)}${body}</section>`;
const item=(key,title,sub,amount,act,color='',below='')=>`<button class="item" onclick="${act}"><span class="symbol ${key}">${tiles[key]?sprite(key):icon(key==='income'?'plus':key)}</span><span class="desc"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="end ${color}">${amount}${below?'<small>'+esc(below)+'</small>':''}</span></button>`;
const empty=s=>`<p class="empty">${s}</p>`;
const detail=(a,b,cls='')=>`<div class="spread"><span>${a}</span><strong class="${cls}">${b}</strong></div>`;
const dueText=d=>d?(d<today()?'Overdue · ':d===today()?'Due today · ':'Due ')+pretty(d):'No due date';
const accountIcon=['cash','gcash','bpi','metro','shopee'];



let month=today().slice(0,7)+'-01',weekOffset=0,selectedDay='',showBills=false;
function moveMonth(n){
 month=shift(month,n<0?-1:32).slice(0,7)+'-01';
 calendar();
}
function calendar(){
 const count=Number(shift(shift(month,32).slice(0,7)+'-01',-1).slice(-2));
 const dates=Array.from({length:count},(_,i)=>shift(month,i));
 const label=pretty(month,{month:'long',year:'numeric'});
 modal('Spending calendar',`
  <div class="spread">
    <button type="button" class="icon prev" aria-label="Previous month" onclick="moveMonth(-1)">‹</button>
    <b>${label}</b>
    <button type="button" class="icon prev" aria-label="Next month" onclick="moveMonth(1)">›</button>
  </div>
  <div class="dates">
  ${days.map(x=>'<small>'+x[0]+'</small>').join('')}${'<span></span>'.repeat(day(month))}
  ${dates.map((d,i)=>`<button type="button" class="${d===today()?'today':''} ${spent(d)?'logged':''}" aria-label="${pretty(d)} · ${money(spent(d))} spent" onclick="dlg.close();dayView('${d}')">${i+1}</button>`).join('')}
  </div>
  ${detail('Total spent',money(spent(month,dates[count-1])))}
  <p>Marked days have expenses. Tap any date to view its entries.</p>`);
}
function resetIcon(){
 return `<button type="button" class="icon resetWeek" title="Reset weekly spending" aria-label="Reset weekly spending" onclick="resetWeek()">${icon('reset')}</button>`;
}
function restartWeeklyCounter(d,now){
 d.weekReset={date:now,cycle:(d.weekReset?.cycle||0)+1};
}
function resetWeek(){
 const {used,now,s}=stats();
 if(!db.week)return;
 if(!used)return toast('Your weekly budget is already full');
 modal('Reset weekly spending?',
  note(`Start again with <b>${money(0)} spent</b> and <b>${money(db.week)} left</b> until ${pretty(shift(s,7))}.`)+
  '<p>Your purchases, balances, daily limit and category totals stay the same.</p>',
  'Reset counter',()=>{
   if(today()!==now)return error('The date changed. Reopen the weekly budget to try again.');
   const d=clone();
   restartWeeklyCounter(d,now);
   const draft=$('quick')?.value;
   if(commit(d,'Weekly counter reset')&&draft&&$('quick'))$('quick').value=draft;
  },btn('Cancel','dlg.close()','outline'));
}
function weekly(){
 const {s,now,used:currentUsed,reset:currentReset}=stats(),first=shift(s,7*weekOffset);
 const dates=days.map((_,i)=>shift(first,i));
 const values=dates.map(d=>spent(d)),peak=Math.max(1,...values);
 const reset=!weekOffset&&db.week&&currentReset;
 const actual=sum(values);
 const used=!db.week?actual:weekOffset?weeklyUsage(first,dates[6]):currentUsed;
 const left=db.week-used,usageLabel=reset?'since reset':used!==actual?'used':'spent';
 const picked=dates.includes(selectedDay)?selectedDay:null;
 const summary=picked?btn(`<span>${pretty(picked)} · ${money(spent(picked))} spent</span><b>View day</b>`,`dayView('${picked}')`,'daydetail'):
 `<div class="spread subtotal"><span>${money(used)} ${usageLabel}</span>${db.week?`<span class="weeklyLeft"><b class="${left<0?'red':'green'}">${money(Math.abs(left))} ${left<0?'over':'left'}</b>${weekOffset?'':resetIcon()}</span>`:'<span class="muted">No limit</span>'}</div>`;
 return `<div class="spread charthead">
 <button class="period" onclick="calendar()">${sprite('calendar')} ${weekOffset===0?'This week':range(first)}</button>
 <div class="switchweek"><button aria-label="Previous week" onclick="moveWeek(-1)">‹</button>
 <button aria-label="${weekOffset?'Back to this week':'Edit weekly budget'}" onclick="${weekOffset?'moveWeek(0)':'budgets()'}">${weekOffset?'Today':'Budget'}</button>
 <button aria-label="Next week" onclick="moveWeek(1)" ${weekOffset>=0?'disabled':''}>›</button></div></div>
 <div class="chart" aria-label="Daily spending">
 ${dates.map((d,i)=>`<button aria-label="${pretty(d)} · ${money(values[i])} spent" aria-pressed="${picked===d}" class="${now===d?'today':''}" onclick="pickDay('${d}')"><i style="height:${values[i]?Math.max(8,Math.round(48*values[i]/peak)):4}px"></i><span>${days[day(d)]}</span></button>`).join('')}
 </div><div aria-live="polite">${summary}</div>`;
}
function moveWeek(n){
 weekOffset=n?Math.min(0,weekOffset+n):0;
 selectedDay='';
 $('weekBox').innerHTML=weekly();
}
function pickDay(d){
 selectedDay=selectedDay===d?'':d;
 $('weekBox').innerHTML=weekly();
}
function walletStrip(){
 const {bal}=calc();
 return `<div class="walletStrip">${cash.map((name,i)=>`<button onclick="walletSheet(${i})">
 <span>${sprite(accountIcon[i])}${name}</span>
 <strong>${money(bal[i])}</strong></button>`).join('')}</div>`;
}
function walletSheet(i){
 const w=cash[i],c=calc();
 modal(w,`<div class="walletTotal">${sprite(accountIcon[i])}<b>${money(c.bal[i])}</b></div>
 <div class="row">
 ${btn('Expense',`entry({w:cash[${i}]})`,'primary')}
 ${btn('Income',`entry({type:'Income',w:cash[${i}]})`,'pale')}</div>
 ${btn('Transfer from '+w,`entry({type:'Transfer',w:cash[${i}]})`,'outline')}
 ${btn('View transactions',`dlg.close();wallet(${i})`,'outline')}`)
}
function ledgerFeed(){
 const recent=db.tx.slice(0,5);
 return `<div class="spread feedHead">
  <div class="tabs"><button aria-pressed="${!showBills}" onclick="feedTab(false)">Recent</button>
  <button aria-pressed="${showBills}" onclick="feedTab(true)">Upcoming</button></div>
  ${btn(showBills?'View plans':'View all',showBills?'go(3)':'go(1)')}</div>
  ${showBills?upcoming():transactions(recent)}`;
}
function feedTab(bills){showBills=bills;$('feed').innerHTML=ledgerFeed()}
function cardSwitch(){
 const on=db.deductMetrobank!==false;
 return `<button class="cardSwitch" type="button" role="switch" aria-label="Deduct Metrobank from available to spend" aria-checked="${on}" title="Metrobank deduction ${on?'on':'off'}" onclick="toggleCard(this)">${sprite('metro')}</button>`;
}
function toggleCard(button){
 const inDialog=dlg.contains(button);
 const draft=$('quick')?.value;
 const next={...db,deductMetrobank:db.deductMetrobank===false};
 if(!demo){
  try{localStorage.setItem(key,JSON.stringify(next))}
  catch{return error('Unable to save the switch. Check browser storage.')}
 }
 db=next;
 if(!demo)window.IponSync?.changed();
 // Undoing a recent entry should not change this preference.
 if(undo)undo={...undo,deductMetrobank:db.deductMetrobank};
 render();
 if(draft && $('quick'))$('quick').value=draft;
 if(inDialog)breakdown();
 const target=(inDialog?dlg:app).querySelector('.cardSwitch');
 target?.focus({preventScroll:true});
}
function overview(){
 const c=calc(),{guide}=stats();
 return `<div class="home">
 <div class="summary">
 <div class="scene">
 <button class="hero" onclick="breakdown()" aria-label="Available to spend ${money(c.available)}. Open breakdown">
 <span class="heroLabel">Available to spend <b>›</b></span>
 ${pixelText(money(c.available))}
 <span class="daily"><b>${money(guide)}</b> for today</span>
 </button>
 <button class="bunny" aria-label="View savings goals" onclick="savings()">${sprite('coin')}</button>
 ${cardSwitch()}
 </div>${walletStrip()}</div>
 <form class="quick" onsubmit="event.preventDefault();reviewQuick()">
 <button class="icon" type="button" aria-label="Quick entry examples" onclick="examples()">${sprite('pencil')}</button>
 <input id="quick" aria-label="Quick transaction" type="text" placeholder="Try “120 lunch gcash”" autocomplete="off" enterkeyhint="go" maxlength="500">
 <button class="review">Review</button>
 </form>
 <section class="panel weekBox" id="weekBox">${weekly()}</section>
 <section class="panel feed" id="feed">${ledgerFeed()}</section>
 <section class="panel goals">${head('Savings goals',btn('+ New goal','goal()'))}${goalList()}</section>
 </div>`;
}
function goalList(){
 return db.goals.map((g,i)=>meter(g.name,g.a,g.target,'goal('+i+')',true,goalPace(g))).join('')||empty('Set aside money for a goal.')
}
function savings(){
 modal('Savings goals',`<div class="walletTotal">${sprite('pouch')}<b>${money(calc().saved)}</b></div>
 <div>${goalList()}</div>${btn('New goal','goal()','primary')}`)
}
function examples(){
 const samples=['120 lunch gcash','2500 weekly allowance bpi','5000 scholarship bpi','Transfer 300 BPI to Cash','Pay 500 Metrobank from GCash','350 shoes SPayLater'];
 const recent=db.tx.filter(t=>t.type==='Expense').slice(0,3);
 modal('Quick entry',(recent.length?'<h3>Repeat today</h3>'+recent.map(t=>btn(esc(t.note||t.cat)+' · '+t.w+' · '+money(t.a),`entry({...db.tx[${db.tx.indexOf(t)}],date:today()})`,'outline')).join(''):'')+
 '<p>Enter one amount per transaction, or tap an example to review.</p>'+samples.map(s=>btn(s,`entry(parse('${s}'))`,'outline')).join(''));
}

function wallets(detailed=false){
 const c=calc();return box('My wallets',cash.map((x,i)=>item(accountIcon[i],x,['Physical wallet','E-wallet','Bank account'][i],money(c.bal[i]),'wallet('+i+')')).join('')+(detailed?'<div class="row group">'+btn('Transfer',"entry({type:'Transfer'})",'pale')+btn('Opening balances','setup()','outline')+'</div>':''),detailed?money(c.total):btn('View all','go(2)'));
}
function upcoming(){
 const c=calc(),list=db.plans.map((p,i)=>({...p,key:'Planner',act:'plan('+i+')'}));
 db.due.forEach((d,i)=>{if(c.bal[i+3]) list.push({date:d.date,a:Math.min(d.a||Infinity,c.bal[i+3]),name:credit[i],act:'debt('+i+')',key:accountIcon[i+3]})});
 list.sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'));
 return list.map(p=>item(p.key==='Planner'?'calendar':p.key,p.name,dueText(p.date),money(p.a),p.act,p.date<today()?'red':'')).join('')||empty('No upcoming payments.');
}
function transactions(list){
 return list.map(t=>{
 const i=db.tx.indexOf(t),inc=t.type==='Income',move=t.type==='Transfer',pay=t.type==='Debt payment';
 const key=inc?'coin':move?'swap':pay?(t.to==='SPayLater'?'shopee':'metro'):categoryIcon(t.cat);
 const outside=t.type==='Expense'&&t.inWeeklyBudget===false;
 return item(key,t.note||t.cat||t.type,[pretty(t.date),t.w+(t.to?' to '+t.to:''),t.note?t.cat||t.type:'',outside?'Outside weekly budget':''].filter(Boolean).join(' · '),(inc?'+':move?'':'−')+money(t.a),'editTx('+i+')',inc?'green':'',credit.includes(t.w)?'On credit':'');
 }).join('')||empty('No transactions here yet.');
}
function dayView(d){period=d;filter='';page=1;render();scrollTo(0,0)}
function activity(){
 const list=db.tx.filter(t=>(period==='All dates'||(period==='This week'?t.date>=start():period==='This month'?t.date.slice(0,7)===today().slice(0,7):t.date===period))&&(!filter||[t.w,t.to,t.type,t.cat].includes(filter)));
 const total=type=>sum(list,t=>t.type===type?t.a:0);
 const flows=[['Income',total('Income')],['Expenses',total('Expense')],['Wallet outflow',total('Debt payment')+sum(list,t=>t.type==='Expense'&&cash.includes(t.w)?t.a:0)]];
 return `<section class="panel col"><div class="row">${select('Dates','dateRange',[...new Set(['All dates','This week','This month',period])],period,'onchange="period=this.value;render()"')}${select('Filter','activityFilter',['All entries',...all,...types,...cats],filter||'All entries','onchange="filter=this.selectedIndex?this.value:null;render()"')} </div>
 <div class="note col">${flows.map(([t,n])=>detail(t,money(n))).join('')}<small>Wallet outflow counts purchases paid from wallets and debt payments. Expenses include credit purchases. Transfers stay between your wallets.</small></div><div>${transactions(list)}</div></section>`;
}
function debts(){
 const c=calc();return box('Debts',credit.map((x,i)=>item(accountIcon[i+3],x,c.bal[i+3]?dueText(db.due[i].date):'Paid off',money(c.bal[i+3]),'debt('+i+')')).join(''),btn('Record payment',"entry({type:'Debt payment'})"));
}
function accounts(){return `<div class="grid"><div class="col">${wallets(true)}${debts()}</div>${box('Available to spend',math())}</div>`}
function math(){
 const c=calc(),s=stats();return `<div class="col group">${[['Wallets',c.total],['Metrobank deduction',-c.cardDeduction],['SPayLater',-c.bal[4]],['Planned expenses',-c.reserved],['Protected savings',-c.saved]].map(([a,b])=>detail(a,money(b))).join('')}
 <div class="note ${c.available<0?'bad':''}">${detail(c.available<0?'Shortfall':'Available',money(Math.abs(c.available)))}<br>${detail('Suggested today',money(s.guide))}</div>
 <div class="cardInfo">${cardSwitch()}
 <p>${db.deductMetrobank===false?'Metrobank is excluded from available funds. You still owe the card balance.':'Available funds exclude the full unpaid Metrobank balance.'} SPayLater stays deducted. You can exclude individual purchases from your weekly budget when you log or edit them.</p></div>
 <p>The daily suggestion divides the smaller of available funds and remaining weekly budget across ${s.remaining} day${s.remaining===1?'':'s'}, including today. Your remaining daily limit also applies. Category limits are tracked separately.</p>${btn('Edit spending limits','budgets()','pale')}</div>`;
}
function breakdown(){modal('Balance breakdown',math())}
function categoryIcon(cat){
 return cats.includes(cat)?categoryIcons[cat]:'other';
}
function categoryLabel(cat){
 return `<span class="categoryLabel">${sprite(categoryIcon(cat))}${esc(cat)}</span>`;
}
function meter(label,a,b,act,goal=false,caption=''){
 const title=!goal&&cats.includes(label)?categoryLabel(label):`<span>${esc(label)}</span>`;
 const over=a>b&&!goal;return `<button class="budget" onclick="${act}"><span class="spread">${title}<small class="${over?'red':''}">${money(a)} / ${money(b)}</small></span><div class="bar"><div style="width:${Math.min(100,100*a/b)}%;background:${over?'#bd4625':goal?'#738353':'#d48242'}"></div></div>${caption?'<small class="pace">'+esc(caption)+'</small>':''}</button>`;
}
function planner(){
 const {s,now,used,reset}=stats();
 const caption=reset?'Since reset · '+pretty(reset.date):'';
 const weeklyMeter=db.week?'<div class="weeklyLimit">'+meter('Weekly',used,db.week,'budgets()',false,caption)+resetIcon()+'</div>':'';
 return `<div class="grid"><div class="col">
 ${box('Savings goals',goalList(),btn('+ New goal','goal()'))}
 ${box('Planned expenses',db.plans.map((p,i)=>item('calendar',p.name,dueText(p.date),money(p.a),'plan('+i+')',p.date<now?'red':'')).join('')||empty('Reserve money for upcoming expenses.'),btn('+ New plan','plan()'))}
 ${debts()}
 </div>${box('Spending limits',`<p>${range(s)} · Resets on ${days[db.start]}</p>`+(weeklyMeter+(db.daily?meter('Today',spent(now),db.daily,'budgets()'):'')+cats.filter(k=>db.limits[k]).map(k=>meter(k,spent(s,now,k),db.limits[k],'budgets()')).join('')||empty('Add a daily, weekly or category limit.'))+'<p class="note group">Category limits apply to the week. All limits are optional and never block a transaction.</p>',btn('Edit limits','budgets()'))}</div>`;
}

function toggleAmounts(){
 const draft=$('quick')?.value||'';
 hide=!hide;render();
 if($('quick'))$('quick').value=draft;
}
function render(){moveDate??=today();
 shownDate=today();
 const navitem=i=>`<button aria-current="${i===page?'page':'false'}" onclick="go(${i})">${sprite(['home','book','cash','calendar','lift','pencil'][i])}<span>${i?pages[i]:'Home'}</span></button>`;
 const bar=$('nav');
 if(!bar.querySelector('.navside')){
  bar.innerHTML='<div class="navside">'+navitem(0)+navitem(1)+navitem(2)+'</div>'+btn(icon('plus')+'<span>Add</span>','entry()','add')+'<div class="navside">'+navitem(3)+navitem(4)+navitem(5)+'</div>';
 }
 bar.querySelectorAll('.navside button').forEach((button,i)=>{
  button.setAttribute('aria-current',i===page?'page':'false');
  if(i!==page)return;
  const side=button.parentElement;
  if(side.clientWidth && side.scrollWidth>side.clientWidth){
   const left=button.offsetLeft-side.scrollLeft;
   if(left<0||left+button.offsetWidth>side.clientWidth)side.scrollLeft=button.offsetLeft-(side.clientWidth-button.offsetWidth)/2;
  }
 });
 $('privacy').innerHTML=icon(hide?'hide':'eye');
 $('privacy').setAttribute?.('aria-label',hide?'Show amounts':'Hide amounts');
 $('stamp').innerHTML=`<button onclick="calendar()" aria-label="Open calendar">${pretty(today(),{weekday:'short',month:'short',day:'numeric'})}</button>`;
 app.innerHTML=`${demo?btn('Sample data <span>Set up my balances</span>','setup()','demo'):''}
 ${storageIssue?'<p class="note bad">Storage unavailable. Changes may be temporary. Export a backup before closing.</p>':''}
 ${page?`<div class="spread pagetitle"><h1>${pages[page]}</h1>${page===1?btn('Calendar','calendar()'):''}</div>`:''}
 ${[overview,activity,accounts,planner,movement,studyView][page]()}`;
 if(!page){
  const chart=$('weekBox');
  let origin;
  chart.addEventListener?.('touchstart',e=>{origin=e.touches.length===1?e.touches[0]:null},{passive:true});
  chart.addEventListener?.('touchend',e=>{
   if(!origin)return;
   const end=e.changedTouches[0],dx=end.clientX-origin.clientX;
   if(Math.abs(dx)>55&&Math.abs(dx)>1.7*Math.abs(end.clientY-origin.clientY))moveWeek(dx>0?-1:1);
   origin=null;
  },{passive:true});
 }
}
function useType(n){
 $('type').selectedIndex=n;
 const old=val('w');
 txFields({w:old});
 document.querySelectorAll('#typeBar button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
}
function fillAmount(n){
 $('a').value=String(n);
 if(document.activeElement?.tagName==='INPUT')document.activeElement.blur();
}
function switchWallet(w){
 $('w').value=w;
 document.querySelectorAll('#walletBar button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===w));
 if(val('type')===types[2]&&val('to')===w)$('to').value=cash.find(x=>x!==w);
}

const clone=()=>structuredClone(db);
const input=(label,id,val='',attr='')=>`<label>${label}<input id="${id}" value="${esc(val)}" ${attr}></label>`;
const select=(label,id,options,val,attr='')=>`<label>${label}<select id="${id}" ${attr}>${options.map(x=>`<option ${x===val?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
const num=(label,id,n,required=false,extra='')=>input(label+' (₱)',id,n?n/100:'',`type="number" inputmode="decimal" step=".01" min="${required?'.01':'0'}" max="999999999" placeholder="0" ${required?'required':''} ${extra}`);
const val=k=>$(k).value.trim(),amount=k=>Math.round(Number(val(k))*100);
const note=s=>`<div class="note">${s}</div>`;
function modal(title,body,action,fn,extra=''){
 dlg.innerHTML=head(title,'<button aria-label="Close" class="icon" onclick="dlg.close()">'+icon('close')+'</button>')+
 `<form id="editor" class="col">${body}<p class="note bad" hidden id="err" role="alert"></p>${action?'<button class="primary">'+action+'</button>':''}${extra}</form>`;
 dlg.setAttribute('aria-label',title);$('editor').onsubmit=e=>{e.preventDefault();if(fn)fn()};
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
 // Keep the active form above the Safari keyboard.
 dlg.onfocusin=e=>{if(e.target.matches('input,select'))setTimeout(()=>{if(document.activeElement===e.target)e.target.scrollIntoView({block:'nearest'})},220)};
}
function setup(resumeGoal=false){
 const d=demo?{...blank(),deductMetrobank:db.deductMetrobank!==false}:clone();
 modal(demo?'Start my tracker':'Opening balances',
 note(demo?'Sample entries will disappear. Only enter balances, never account numbers or passwords. You can enable cloud sync from Settings.':'These are starting amounts. All recorded transactions will still apply.')+
 input('Nickname (optional)','name',d.name,'maxlength="20"')+
 '<div class="row">'+all.map((w,i)=>num(w+(i>2?' owed':''),'o'+i,d.open[i])).join('')+(demo?num('Weekly limit','week',0):'')+'</div>'+
 (demo?select('Week starts on','first',days,days[d.start]):''),demo?'Start fresh':'Save changes',()=>{
 d.open=all.map((_,i)=>amount('o'+i));d.name=val('name');
 const starting=demo;
 if(starting){d.week=amount('week');d.start=days.indexOf(val('first'));demo=false;page=0;filter='';period='All dates'}
 if(commit(d,starting?'Your tracker is ready':'Opening balances updated',!starting)){
  if(resumeGoal)openGoalShortcut();
 }else if(starting)demo=true;
 });
}
function budgets(){
 modal('Spending limits',select('Week starts on','first',days,days[db.start])+
 '<div class="row">'+num('Weekly','week',db.week)+num('Daily','daily',db.daily)+'</div><h3>Weekly category limits</h3><div class="row">'+cats.map((c,i)=>num(categoryLabel(c),'c'+i,db.limits[c])).join('')+'</div><p>Leave any limit blank to turn it off.</p>','Save limits',()=>{
 const d=clone();d.week=amount('week');d.daily=amount('daily');d.start=days.indexOf(val('first'));cats.forEach((c,i)=>d.limits[c]=amount('c'+i));commit(d,'Limits saved')
 });
}
function dropItem(key,i){
 const d=clone();const [deleted]=d[key].splice(i,1);commit(d,deleted.type==='Debt payment'?'Removed · Check the next due date in Wallets':'Removed')
}
function validGoalDate(value){
 return typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)&&
  Number.isFinite(+date(value))&&shift(value,0)===value;
}
function goalPace(g,from=today()){
 if(!validGoalDate(g.by))return '';
 const stamp=pretty(g.by,{month:'short',day:'numeric',year:'numeric'});
 const left=g.target-g.a;
 if(left<=0)return stamp+' · Goal reached';
 const daysLeft=(date(g.by)-date(from))/86400000;
 if(daysLeft<0)return stamp+' · Target date passed';
 if(daysLeft===0)return 'Due today · '+money(left)+' left';
 // One contribution today, then every seven days through the target date.
 const weeks=1+Math.floor(daysLeft/7);
 return 'By '+stamp+' · '+money(Math.ceil(left/weeks))+(weeks===1?' left': ' per week');
}
function updateGoalPace(){
 const g={target:amount('target'),a:amount('a'),by:val('by')};
 const output=$('pace');
 output.textContent=g.target>0?goalPace(g):'';
 output.hidden=!output.textContent;
}
function goal(i=-1,suggestion={}){
 const g=db.goals[i]||{};
 const by=suggestion.by||g.by||'';
 modal('Savings goal',
  input('Name','name',g.name||suggestion.name,'required maxlength="45" placeholder="Emergency fund"')+
  num('Target','target',g.target,true)+num('Total set aside','a',g.a)+
  input('Save by (optional)','by',by,'type="date" max="9999-12-31"')+
  '<div class="note" id="pace" role="status" hidden></div>'+
  '<p class="hint">The weekly estimate starts today. Only money you set aside reduces your available balance.</p>',
  'Save goal',()=>{
   const d=clone();if(!val('name'))return error('Give your goal a name.');
   const item={name:val('name'),target:amount('target'),a:amount('a')};
   if(val('by')){
    if(!validGoalDate(val('by')))return error('Choose a valid target date.');
    item.by=val('by');
   }
   d.goals[i<0?d.goals.length:i]=item;
   commit(d,'Savings goal updated');
 },i<0?'':btn('Remove goal',"dropItem('goals',"+i+")",'danger'));
 $('editor').oninput=updateGoalPace;
 updateGoalPace();
}
function plan(i=-1){
 const p=db.plans[i]||{};modal('Planned expense',input('Name','name',p.name,'required maxlength="45" placeholder="Phone bill"')+num('Reserve','a',p.a,true)+input('Due date','date',p.date,'type="date" required')+note('Use Wallets for credit payments. These plans reserve extra money.'),'Save plan',()=>{
 const d=clone();if(!val('name'))return error('Give this plan a name.');
 d.plans[i<0?d.plans.length:i]={name:val('name'),date:val('date'),a:amount('a')};commit(d,'Plan saved')
 },i<0?'':btn('Record as paid','payPlan('+i+')','pale')+btn('Remove plan',"dropItem('plans',"+i+")",'danger'))
}
function payPlan(i){const p=db.plans[i];entry({note:p.name,a:p.a,cat:'Bills'},-1,i)}
function wallet(i){filter=all[i];period='All dates';page=1;render();scrollTo(0,0)}
function debt(i){
 const b=calc().bal[i+3],p=db.due[i];
 modal(credit[i],detail('Outstanding',money(b))+input('Next due date','date',p.date,'type="date"')+
 num('Next payment','a',p.a)+note('Enter the next installment or leave it blank for the full balance. After a payment, update the next due date here. '+(i===0&&db.deductMetrobank===false?'Available funds do not account for this card balance.':'The full debt stays reserved.')),'Save due details',()=>{
 const d=clone();if(amount('a')>b)return error('Next payment exceeds the outstanding balance.');
 d.due[i]={a:amount('a'),date:val('date')};commit(d,'Due details updated')
 },(b?btn('Record payment','payDebt('+i+')','pale'):'')+btn('Log a purchase','entry({w:credit['+i+']})','outline')+btn('View history','dlg.close();wallet('+(i+3)+')'));
}
function payDebt(i){entry({type:types[3],to:credit[i],a:Math.min(db.due[i].a||Infinity,calc().bal[3+i])})}
function editTx(i){entry(db.tx[i],i)}
function isWeeklyAllowance(type,source){
 return type===types[1]&&source===sources[0];
}
function updateAllowanceHint(){
 const hint=$('allowanceHint');
 if(hint)hint.hidden=!isWeeklyAllowance(val('type'),$('cat')?.value);
}
function categoryPicker(value){
 const selected=cats.includes(value)?value:cats[0];
 return `<div class="categoryPicker">
  ${select('Category','cat',cats,selected,'onchange="updateCategoryIcon(this.value)"')}
  <span id="categoryPreview" aria-hidden="true">${sprite(categoryIcon(selected))}</span>
 </div>`;
}
function updateCategoryIcon(value){
 $('categoryPreview').innerHTML=sprite(categoryIcon(value));
}
function txFields(t={}){
 const n=types.indexOf(val('type')),from=n===0?all:cash,w=from.includes(t.w)?t.w:db.last;
 $('weeklyChoice').hidden=n!==0;
 $('fields').innerHTML=`<div class="walletChoices"><h3>${n===1?'Received in':'Paid from'}</h3>
 <div id="walletBar" class="walletBar">${from.map(x=>`<button type="button" aria-pressed="${w===x}" onclick="switchWallet('${x}')">${x}</button>`).join('')}</div>
 <div hidden>${select('Wallet','w',from,w)}</div></div>`+
 (n===0?categoryPicker(t.cat):
  n===1?select('Source','cat',sources,t.cat,'onchange="updateAllowanceHint()"'):
  select(n===2?'Transfer to':'Pay off','to',n===2?cash:credit,t.to||(n===2?cash.find(x=>x!==w):credit[0])))+
 (n===3?note('A payment reduces your wallet and debt together. Record fees separately.'):'');
 updateAllowanceHint();
}
function entry(t={},i=-1,pi=-1){
 const labels=['Expense','Income','Transfer','Pay debt'];
 const n=Math.max(types.indexOf(t.type),0);
 modal(i>=0?'Edit transaction':pi>=0?'Pay planned expense':'Add transaction',
 `<div hidden>${select('Type','type',types,types[n])}</div>`+
 (pi>=0?'':`<div class="typeBar" id="typeBar">${labels.map((l,j)=>`<button type="button" aria-pressed="${n===j}" onclick="useType(${j})">${l}</button>`).join('')}</div>`)+
 `<div>${num('Amount','a',t.a,true,'class="money"')}`+
 (!t.a?`<div class="presets">${[20,50,100,150,200].map(a=>btn('₱'+a,'fillAmount('+a+')','preset')).join('')}</div>`:'')+'</div>'+
 '<div id="fields" class="col"></div>'+
 (i<0&&db.week?`<p class="hint" id="allowanceHint" hidden>Saving this allowance resets your weekly budget to ${money(db.week)}.</p>`:'')+
 `<label class="weeklyChoice" id="weeklyChoice"><input type="checkbox" id="includeWeekly" ${i<0||t.inWeeklyBudget!==false?'checked':''}>Include in weekly budget</label>`+
 `<details ${t.note||i>=0||t.date&&t.date!==today()?'open':''}><summary>Note & date <span>${!t.date||t.date===today()?'Today':pretty(t.date)}</span></summary><div class="row">`+
 input('Note (optional)','memo',t.note,'maxlength="130" placeholder="e.g. Lunch"')+
 input('Date','date',t.date||today(),'required type="date" max="'+today()+'"')+'</div></details>'+
 (demo?'<p class="hint">Sample entries reset on reload.</p>':''),
 
 i>=0?'Save changes':'Save transaction',()=>{
 const d=clone(),x={type:val('type'),a:amount('a'),w:val('w'),to:$('to')?val('to'):'',cat:$('cat')?val('cat'):'',date:val('date'),note:val('memo')};
 if(x.w===x.to)return error('Choose two different wallets.');
 if(x.type==='Expense'&&$('includeWeekly').checked===false)x.inWeeklyBudget=false;
 // Keep edited purchases in their original cycle. Repeats are new entries.
 if(i>=0&&d.tx[i].weekCycle)x.weekCycle=d.tx[i].weekCycle;
 if(i<0&&d.weekReset?.date===x.date)x.weekCycle=d.weekReset.cycle;
 if(i>=0)d.tx.splice(i,1);
 if(pi>=0)d.plans.splice(pi,1);
 if(cash.includes(x.w))d.last=x.w;
 d.tx.unshift(x);d.tx.sort((a,b)=>b.date.localeCompare(a.date));
 if(x.type===types[3]&&i<0){
 const j=credit.indexOf(x.to),p=d.due[j];
 if(!calc(d).bal[j+3]||p.a&&p.a<=x.a)d.due[j]={};
 else if(p.a)p.a-=x.a;
 }
 let msg=i<0?'Transaction saved':'Changes saved';
 // Save income and reset together so Undo, offline saves and sync cover both.
 if(i<0&&d.week&&x.a>0&&isWeeklyAllowance(x.type,x.cat)){
  restartWeeklyCounter(d,today());
  msg='Allowance saved · Weekly budget reset';
 }
 if(x.type===types[3]||db.tx[i]?.type===types[3])msg+=' · Check the next due date in Wallets';
 if(x.type===types[0]&&x.date>=start()&&d.limits[x.cat]&&sum(d.tx,y=>y.cat===x.cat&&y.date>=start()?y.a:0)>d.limits[x.cat])msg+=' · Over '+x.cat.toLowerCase()+' limit';
 commit(d,msg);
 },i<0?'':btn('Delete transaction',"dropItem('tx',"+i+")",'danger'));
 txFields(t);if(!t.a && window.matchMedia('(pointer:fine)').matches)$('a').focus()
}


// Quick entry is a local suggestion only. Saving always uses the regular form.
function parse(text){
 const s=text.toLowerCase().replace(/(\d),(?=\d{3}\b)/g,'$1');
 const matches=s.match(/\d+(?:\.\d+)?/g);
 if(/(?:^|[^\d])\.\d|\d,\d|\d\s*[kK]\b/.test(s)||matches?.length!==1||/-\s*\d/.test(s)||!Number(matches[0])||!/^(\d+)(\.\d{1,2})?$/.test(matches[0]))return null;
 const a=Math.round(Number(matches[0])*100);
 const wallets=[...s.matchAll(/\b(g\s*cash|cash|bpi|metro\s*bank|credit card|s(?:hopee)?\s*pay\s*later)\b/g)].map(m=>m[0][0]==='g'?cash[1]:m[0]==='cash'?cash[0]:m[0]==='bpi'?cash[2]:m[0][0]==='s'?credit[1]:credit[0]);
 const w=wallets.find(x=>cash.includes(x)),cc=wallets.find(x=>credit.includes(x));
 const inc=/\b(received|income|scholarship|stipend|allowance|baon|deposit from)\b/.test(s)||s.startsWith('+');
 const payment=cc&&/\b(pay|paid|payment|repay|bayad)\b/.test(s)&&!/\b(with|using|via|for)\b/.test(s);
 if(/\b(transfer|move|send|sent|withdraw|withdrawal|lipat)\b/.test(s))return {a,type:types[2],w,to:wallets[1]};
 if(payment)return {a,type:types[3],w,to:cc};
 if(inc)return {a,type:types[1],w,cat:/scholarship|stipend/.test(s)?sources[1]:/allowance|baon/.test(s)?sources[0]:sources[2]};
 const cat=cats[[/lunch|dinner|breakfast|food|meal|snack|rice|burger|kain/,/coffee|latte|americano|kape|starbucks|cafe/,/taxi|fare|jeep|grab|bus|ride|tricycle|pamasahe/,/shopping|shoes|clothes|shopee|lazada/,/clerk|scrubs|duty|hospital/,/bill|load|internet|rent/,/health|\bmeds?\b|medicine|medication|pharmacy|gamot|botika/,/movie|date|leisure/,/fee|interest/].findIndex(r=>r.test(s))]||'Other';
 const note=s.replace(/\b(g\s*cash|cash|bpi|metro\s*bank|credit card|s(?:hopee)?\s*pay\s*later|php|pesos?|spent|paid|for|using|via|from|with|on|i)\b|₱|\d+(\.\d+)?/g,' ').trim().replace(/\s+/g,' ');
 return {type:types[0],a,w:cc||w,cat,note:note.slice(0,1).toUpperCase()+note.slice(1,130)}
}
function reviewQuick(){
 const t=parse(val('quick'));if(!t)return examples();
 entry(t)
}
function showSettings(){
 modal('Settings', (db.name?'<h3>'+esc(db.name)+'</h3>':'')+note(demo?'Sample mode resets when you reload. Start fresh to save your own entries.':'Your records are saved in this browser. Cloud sync is optional. Keep backups private. Ganap never connects to your bank.')+
 (window.IponSync?btn(icon('cloud')+'Cloud sync · '+esc(window.IponSync.label()),'IponSync.open()','outline'):'')+
 btn(demo?'Set up my balances':'Name & opening balances','setup()','primary')+btn('Spending limits','budgets()','pale')+
 (demo?'':btn('Download backup','backup()','outline'))+
 '<label>Restore a backup<input type="file" accept=".json,application/json" onchange="restore(this)"></label>');
}
function backup(data=db,prefix='ipon-'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download=prefix+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function valid(d){
 const n=x=>Number.isSafeInteger(x)&&x>=0&&x<=99999999900,txt=x=>typeof x==='string'&&x.length<=150,dt=x=>txt(x)&&/^\d{4}-\d\d-\d\d$/.test(x)&&shift(x,0)===x;
 const cycle=x=>Number.isSafeInteger(x)&&x>0;
 const p=d.studyPlan;
 if(p!==undefined&&!(p&&dt(p.from)&&dt(p.exam)&&p.from<p.exam&&studyDays(p.from,p.exam)<=730&&cycle(p.hours)&&p.hours<=9999&&p.hours<=24*studyDays(p.from,p.exam)&&n(p.saturday)&&p.saturday<=12))return false;
 return (d.reviews===undefined||(Array.isArray(d.reviews)&&d.reviews.every(x=>dt(x.date)&&txt(x.topic)&&txt(x.notes)&&reviewSubjects.includes(x.subject)&&reviewModes.includes(x.mode)&&cycle(x.min)&&typeof x.done==="boolean"&&n(x.correct)&&n(x.total)&&x.correct<=x.total)))&&(d.workouts===undefined||(Array.isArray(d.workouts)&&d.workouts.every(x=>dt(x.date)&&txt(x.name)&&cycle(x.min)&&typeof x.notes==='string'&&typeof x.done==='boolean'&&Array.isArray(x.steps)&&x.steps.every(s=>typeof s.text==='string'&&typeof s.ok==='boolean'))))&&d.v===1&&(d.weekReset===undefined||(d.weekReset&&dt(d.weekReset.date)&&d.weekReset.date<=today()&&cycle(d.weekReset.cycle)))&&(d.deductMetrobank===undefined||typeof d.deductMetrobank==='boolean')&&txt(d.name??'')&&cash.includes(d.last)&&Number.isInteger(d.start)&&days[d.start]&&
 n(d.week)&&n(d.daily)&&d.open.length===5&&d.open.every(n)&&d.due.length===2&&d.due.every(p=>(!p.date||dt(p.date))&&n(p.a??0))&&
 typeof d.limits==='object'&&Object.values(d.limits).every(n)&&
 d.goals.every(g=>n(g.a)&&n(g.target)&&g.target&&txt(g.name)&&(g.by===undefined||validGoalDate(g.by)))&&d.plans.every(p=>n(p.a)&&txt(p.name)&&dt(p.date))&&
 d.tx.every(t=>(t.inWeeklyBudget===undefined||typeof t.inWeeklyBudget==='boolean')&&
 (t.weekCycle===undefined||cycle(t.weekCycle))&&n(t.a)&&t.a&&txt(t.note)&&dt(t.date)&&t.date<=today()&&types.includes(t.type)&&
 (t.type==='Expense'?all.includes(t.w)&&cats.includes(t.cat)&&!t.to:cash.includes(t.w)&&(t.type==='Income'?sources.includes(t.cat)&&!t.to:!t.cat&&t.w!==t.to&&(t.type==='Transfer'?cash:credit).includes(t.to))))&&calc(d).bal.every(x=>x>=0)
}
async function restore(input){
 if(!input.files.length)return;
 try{const d=JSON.parse(await input.files[0].text());if(!valid(d))throw Error();
 modal('Restore backup',note('Replace current entries with '+d.tx.length+' transactions from this backup? If sync is active, this also changes the cloud copy. Download your current data first if you need it.'),'Replace and restore',()=>{const was=demo;demo=false;if(!commit(d,'Backup restored',false))demo=was;else go(0)})
 }catch{error('Choose a valid Ganap or Ipon JSON backup. Your current data is unchanged.')}
}
// Start a downward dismissal only on the handle or sheet title, outside the form.
if(dlg.addEventListener){
 let grip=null;
 dlg.addEventListener('touchstart',e=>{
  const point=e.touches[0];
  grip=e.touches.length===1 && point.clientY-dlg.getBoundingClientRect().top<58 && dlg.scrollTop===0 ? point:null;
 },{passive:true});
 dlg.addEventListener('touchend',e=>{
  if(!grip)return;
  const end=e.changedTouches[0],dy=end.clientY-grip.clientY;
  if(dy>75 && dy>Math.abs(end.clientX-grip.clientX)*1.5)dlg.close();
  grip=null;
 },{passive:true});
}
if(window.visualViewport){
 const fitSheet=()=>{
  const v=window.visualViewport;
  if(!dlg.open||v.scale!==1)return;
  dlg.style.setProperty('--visible',v.height+'px');
  dlg.style.setProperty('--raise',Math.max(0,window.innerHeight-v.offsetTop-v.height)+'px');
 };
 window.visualViewport.addEventListener('resize',fitSheet);
 window.visualViewport.addEventListener('scroll',fitSheet);
 dlg.addEventListener('close',()=>{dlg.style.removeProperty('--visible');dlg.style.removeProperty('--raise')});
}
window.addEventListener('focus',()=>{if(shownDate!==today()&&!dlg.open){month=today().slice(0,7)+'-01';render()}});
window.addEventListener('storage',e=>{if(e.key===key&&e.newValue&&e.newValue===localStorage.getItem(key)){db=JSON.parse(e.newValue);demo=false;dlg.close();clearToast();render();toast('Balances refreshed from another tab')}});
render()


// Goal shortcuts prefill the local editor. Only an explicit save can change the ledger.
function goalRequest(hash){
 const params=new URLSearchParams(hash.slice(1));
 const name=params.get('goal')?.trim(),by=params.get('by');
 if(!name||name.length>45||!validGoalDate(by))return null;
 return {name,by};
}
function openGoalShortcut(){
 if(window.location.hash==="#compre"){go(5);return}
 const request=goalRequest(window.location.hash);
 if(!request)return;
 const {name,by}=request;
 if(!demo)window.history.replaceState(null,'',window.location.pathname+window.location.search);
 const target=name.toLowerCase();
 const matches=db.goals.map((g,i)=>({g,i})).filter(({g})=>g.name.toLowerCase().includes(target));
 const exact=matches.filter(({g})=>g.name.trim().toLowerCase()===target);
 const unique=exact.length===1?exact:matches;
 if(demo){
  modal('Set up your tracker',note('This browser is showing sample data. Set up your balances here, or open this link in the browser with your saved entries.')+
   btn('Set up my balances','setup(true)','primary')+btn('Settings','showSettings()','outline'));
 }else if(unique.length>1){
  modal('Choose a savings goal',unique.map(({g,i})=>btn(esc(g.name),"goal("+i+",{by:'"+by+"'})",'outline')).join(''));
 }else{
  goal(unique[0]?.i??-1,request);
 }
}
if(window.location){
 window.addEventListener('hashchange',openGoalShortcut);
 openGoalShortcut();
}
