'use strict';
const $=id=>document.getElementById(id), app=$('app'),dlg=$('dialog');
const icons={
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
swap:'M3 8h18l-4-4M21 16H3l4 4'};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[k]||icons.Activity}"/></svg>`;
$('settings').innerHTML=icon('settings')+'Settings';
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
const cash=['Cash','GCash','BPI'],credit=['Metrobank','SPayLater'],all=[...cash,...credit],cats=['Food','Coffee','Transport','Shopping','Clerkship','Bills','Health','Leisure','Fees','Other'],sources=['Weekly allowance','Scholarship','Other income'],types=['Expense','Income','Transfer','Debt payment'],days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],pages=['Overview','Activity','Wallets','Planner'];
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
 return {bal,total,owed,reserved,saved,available:total-owed-reserved-saved};
}
const spent=(from,to=from,cat)=>sum(db.tx,t=>t.type==='Expense'&&t.date>=from&&t.date<=to&&(!cat||cat===t.cat)?t.a:0);
function stats(){
 const s=start(),now=today(),used=spent(s,now),remaining=7-((day(now)-db.start+7)%7),left=db.week?db.week-used:null;
 const a=calc().available,guide=Math.max(0,Math.min(Math.floor(Math.min(a,left??a)/remaining),db.daily?db.daily-spent(now):Infinity));
 return {s,now,used,remaining,left,guide};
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
 undo=allow?db:null;db=d;dlg.close();render();toast(msg,allow);return true
}
function go(i){page=i;period='All dates';filter='';render();window.scrollTo(0,0)}
const btn=(s,act,cls='link')=>`<button type="button" class="${cls}" onclick="${act}">${s}</button>`;
const head=(s,b='')=>`<div class="spread head"><h2>${s}</h2>${b}</div>`;
const box=(s,body,b='',cls='')=>`<section class="panel ${cls}">${head(s,b)}${body}</section>`;
const item=(key,title,sub,amount,act,color='',below='')=>`<button class="item" onclick="${act}"><span class="symbol ${key}">${key==='bpi'?'BPI':icon(key==='income'?'plus':key)}</span><span class="desc"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="end ${color}">${amount}${below?'<small>'+esc(below)+'</small>':''}</span></button>`;
const empty=s=>`<p class="empty">${s}</p>`;
const detail=(a,b,cls='')=>`<div class="spread"><span>${a}</span><strong class="${cls}">${b}</strong></div>`;
const dueText=d=>d?(d<today()?'Overdue · ':d===today()?'Due today · ':'Due ')+pretty(d):'No due date';
const accountIcon=['cash','gcash','bpi','metro','shopee'];


let month=today().slice(0,7)+'-01';
function moveMonth(n){month=shift(month,n<0?-1:32).slice(0,7)+'-01';render()}
function calendar(){
 const leading=day(month),count=Number(shift(shift(month,32).slice(0,7)+'-01',-1).slice(-2));
 const dates=Array.from({length:count},(_,i)=>shift(month,i));
 const {s,left,now,used}=stats(),vals=days.map((_,i)=>spent(shift(s,i))),peak=Math.max(1,...vals);
 return `<section class="panel calendar">${head('Spending calendar')}
 <div class="spread month">${btn('‹','moveMonth(-1)','prev')}<b>${pretty(month,{month:'long',year:'numeric'})}</b>${btn('›','moveMonth(1)','prev')}</div>
 <div class="dates">${days.map(x=>'<small>'+x[0]+'</small>').join('')}${'<span></span>'.repeat(leading)}
 ${dates.map((d,i)=>`<button class="${d===now?'today':''} ${spent(d)?'logged':''}" title="${pretty(d)} · ${money(spent(d))} spent" onclick="dayView('${d}')">${i+1}</button>`).join('')}</div>
 <div class="weekly">${head('This week',btn('Edit budget','budgets()'))}
 <div class="totals"><b>${money(used)}</b> <span class="muted">${db.week?'of '+money(db.week):''} spent</span></div>
 <div class="chart">${vals.map((v,i)=>{const d=shift(s,i);return `<button class="${d===now?'today':d>now?'future':''}" title="${money(v)}" onclick="dayView('${d}')"><i style="height:${v?Math.max(6,v*55/peak):4}px"></i>${days[day(d)]}</button>`}).join('')}</div>
 <p class="${left<0?'red':''}">${left===null?'No weekly limit':money(Math.abs(left))+(left<0?' over budget':' left this week')}</p></div></section>`;
}
function wallets(detailed=false){
 const c=calc();return box('My wallets',cash.map((x,i)=>item(accountIcon[i],x,['Physical wallet','E-wallet','Bank account'][i],money(c.bal[i]),'wallet('+i+')')).join('')+(detailed?'<div class="row group">'+btn('Transfer',"entry({type:'Transfer'})",'pale')+btn('Opening balances','setup()','outline')+'</div>':''),detailed?money(c.total):btn('View all','go(2)'));
}
function upcoming(){
 const c=calc(),list=db.plans.map((p,i)=>({...p,key:'Planner',act:'plan('+i+')'}));
 db.due.forEach((d,i)=>{if(c.bal[i+3]) list.push({date:d.date,a:Math.min(d.a||Infinity,c.bal[i+3]),name:credit[i],act:'debt('+i+')',key:accountIcon[i+3]})});
 list.sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'));
 return box('Upcoming',list.slice(0,3).map(p=>item(p.key,p.name,dueText(p.date),money(p.a),p.act,p.date<today()?'red':'')).join('')||empty('No upcoming payments.'),btn('View plans','go(3)'));
}
function overview(){
 const c=calc(),{guide}=stats(),hr=(new Date().getUTCHours()+8)%24;
 return `<div class="banner"><div><h1>Good ${hr<12?'morning':hr<18?'afternoon':'evening'}${db.name?', '+esc(db.name):''}!</h1><p>${pretty(today(),{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</p></div></div>
 <div class="home">${calendar()}
 <section class="panel balance">${head('Available to spend',btn(icon(hide?'hide':'eye'),'hide=!hide;render()','icon'))}
 <div class="amount">${money(c.available)}</div>
 <div class="daily">${money(guide)} suggested today</div>
 ${btn('See breakdown','breakdown()')}</section>
 <section class="panel fast">${head('Quick entry',btn(icon('settings'),'entry()','icon'))}
 <form onsubmit="event.preventDefault();reviewQuick()"><textarea id="quick" aria-label="Quick transaction" placeholder="Try “120 lunch gcash”" maxlength="500"></textarea>
 <div class="spread">${btn('Use form','entry()')}<button class="primary">Review</button></div></form></section>
 ${wallets()}${upcoming()}
 ${box('Recent activity',transactions(db.tx.slice(0,5)),btn('View all','go(1)'),'full')}</div>`;
}
function transactions(list){
 return list.map(t=>{
 const i=db.tx.indexOf(t),inc=t.type==='Income',move=t.type==='Transfer',pay=t.type==='Debt payment',key=inc?'income':move?'swap':pay?'metro':({Food:'food',Coffee:'coffee',Transport:'car',Shopping:'shopee'}[t.cat]||'other');
 return item(key,t.note||t.cat||t.type,[pretty(t.date),t.w+(t.to?' to '+t.to:''),t.note?t.cat||t.type:''].filter(Boolean).join(' · '),(inc?'+':move?'':'−')+money(t.a),'editTx('+i+')',inc?'green':'',credit.includes(t.w)?'On credit':'');
 }).join('')||empty('No transactions here yet.');
}
function dayView(d){period=d;filter='';page=1;render();scrollTo(0,0)}
function activity(){
 const list=db.tx.filter(t=>(period==='All dates'||(period==='This week'?t.date>=start():period==='This month'?t.date.slice(0,7)===today().slice(0,7):t.date===period))&&(!filter||[t.w,t.to,t.type,t.cat].includes(filter)));
 const total=type=>sum(list,t=>t.type===type?t.a:0);
 const flows=[['Income',total('Income')],['Expenses',total('Expense')],['Wallet outflow',total('Debt payment')+sum(list,t=>t.type==='Expense'&&cash.includes(t.w)?t.a:0)]];
 return `<section class="panel col"><div class="row">${select('Dates','period',[...new Set(['All dates','This week','This month',period])],period,'onchange="period=this.value;render()"')}${select('Filter','activityFilter',['All entries',...all,...types,...cats],filter||'All entries','onchange="filter=this.selectedIndex?this.value:null;render()"')} </div>
 <div class="note col">${flows.map(([t,n])=>detail(t,money(n))).join('')}<small>Wallet outflow counts purchases paid from wallets and debt payments. Expenses include credit purchases. Transfers stay between your wallets.</small></div><div>${transactions(list)}</div></section>`;
}
function debts(){
 const c=calc();return box('Debts',credit.map((x,i)=>item(accountIcon[i+3],x,c.bal[i+3]?dueText(db.due[i].date):'Paid off',money(c.bal[i+3]),'debt('+i+')')).join(''),btn('Record payment',"entry({type:'Debt payment'})"));
}
function accounts(){return `<div class="grid"><div class="col">${wallets(true)}${debts()}</div>${box('Available to spend',math())}</div>`}
function math(){
 const c=calc(),s=stats();return `<div class="col group">${[['Wallets',c.total],['Outstanding debt',-c.owed],['Planned expenses',-c.reserved],['Protected savings',-c.saved]].map(([a,b])=>detail(a,money(b))).join('')}
 <div class="note ${c.available<0?'bad':''}">${detail(c.available<0?'Shortfall':'Available',money(Math.abs(c.available)))}<br>${detail('Suggested today',money(s.guide))}</div>
 <p>All unpaid debt is reserved, including future installments. Savings and planned expenses stay in your wallets until you use them.</p>
 <p>The daily suggestion divides the smaller of available funds and remaining weekly budget across ${s.remaining} day${s.remaining===1?'':'s'}, including today. Your remaining daily limit also applies. Category limits are tracked separately.</p>${btn('Edit spending limits','budgets()','pale')}</div>`;
}
function breakdown(){modal('Balance breakdown',math())}
function meter(label,a,b,act,goal=false){
 const over=a>b&&!goal;return `<button class="budget" onclick="${act}"><span class="spread"><span>${esc(label)}</span><small class="${over?'red':''}">${money(a)} / ${money(b)}</small></span><div class="bar"><div style="width:${Math.min(100,100*a/b)}%;background:${over?'#bd4625':goal?'#738353':'#d48242'}"></div></div></button>`;
}
function planner(){
 let {s,now,used}=stats();return `<div class="grid"><div class="col">
 ${box('Savings goals',db.goals.map((g,i)=>meter(g.name,g.a,g.target,'goal('+i+')',true)).join('')||empty('Set aside money for a goal.'),btn('+ New goal','goal()'))}
 ${box('Planned expenses',db.plans.map((p,i)=>item('Planner',p.name,dueText(p.date),money(p.a),'plan('+i+')',p.date<now?'red':'')).join('')||empty('Reserve money for upcoming expenses.'),btn('+ New plan','plan()'))}
 ${debts()}
 </div>${box('Spending limits',`<p>${range(s)} · Resets on ${days[db.start]}</p>`+((db.week?meter('Weekly',used,db.week,'budgets()'):'')+(db.daily?meter('Today',spent(now),db.daily,'budgets()'):'')+cats.filter(k=>db.limits[k]).map(k=>meter(k,spent(s,now,k),db.limits[k],'budgets()')).join('')||empty('Add a daily, weekly or category limit.'))+'<p class="note group">Category limits apply to the week. All limits are optional and never block a transaction.</p>',btn('Edit limits','budgets()'))}</div>`;
}
function render(){
 shownDate=today();$('nav').innerHTML=pages.map((p,i)=>btn(icon(p)+p,'go('+i+')',i===page?'active':'')).join('')+btn(icon('plus')+'Add','entry()','mobileadd');
 app.innerHTML=`<div class="spread title"><h2>${pages[page]}</h2><div class="line">
 ${demo?btn('Sample data <span>Set up my balances</span>','setup()','demo'):''}
 ${btn(icon('plus')+'Add transaction','entry()','primary add')}</div></div>
 ${storageIssue?'<p class="note bad">Storage unavailable. Changes may be temporary. Export a backup before closing.</p>':''}
 ${[overview,activity,accounts,planner][page]()}`;
 document.querySelectorAll('.balance .icon,.fast .icon,.prev').forEach((b,i)=>b.setAttribute('aria-label',['Previous month','Next month','Toggle amounts','Transaction form'][i]));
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
}
function setup(){
 const d=demo?blank():clone();
 modal(demo?'Start my tracker':'Opening balances',
 note(demo?'Sample entries will disappear. Only enter balances, never account numbers or passwords. Your entries stay in this browser.':'These are starting amounts. All recorded transactions will still apply.')+
 input('Nickname (optional)','name',d.name,'maxlength="20"')+
 '<div class="row">'+all.map((w,i)=>num(w+(i>2?' owed':''),'o'+i,d.open[i])).join('')+(demo?num('Weekly limit','week',0):'')+'</div>'+
 (demo?select('Week starts on','first',days,days[d.start]):''),demo?'Start fresh':'Save changes',()=>{
 d.open=all.map((_,i)=>amount('o'+i));d.name=val('name');
 const starting=demo;
 if(starting){d.week=amount('week');d.start=days.indexOf(val('first'));demo=false;page=0;filter='';period='All dates'}
 if(!commit(d,starting?'Your tracker is ready':'Opening balances updated',!starting)&&starting)demo=true;
 });
}
function budgets(){
 modal('Spending limits',select('Week starts on','first',days,days[db.start])+
 '<div class="row">'+num('Weekly','week',db.week)+num('Daily','daily',db.daily)+'</div><h3>Weekly category limits</h3><div class="row">'+cats.map((c,i)=>num(c,'c'+i,db.limits[c])).join('')+'</div><p>Leave any limit blank to turn it off.</p>','Save limits',()=>{
 const d=clone();d.week=amount('week');d.daily=amount('daily');d.start=days.indexOf(val('first'));cats.forEach((c,i)=>d.limits[c]=amount('c'+i));commit(d,'Limits saved')
 });
}
function dropItem(key,i){
 const d=clone();const [deleted]=d[key].splice(i,1);commit(d,deleted.type==='Debt payment'?'Removed · Check the next due date in Wallets':'Removed')
}
function goal(i=-1){
 const g=db.goals[i]||{};modal('Savings goal',input('Name','name',g.name,'required maxlength="45" placeholder="Emergency fund"')+num('Target','target',g.target,true)+num('Total set aside','a',g.a)+note('Update the total to add or release savings. This amount stays in your wallets.'),'Save goal',()=>{
 const d=clone();if(!val('name'))return error('Give your goal a name.');
 d.goals[i<0?d.goals.length:i]={name:val('name'),target:amount('target'),a:amount('a')};
 commit(d,'Savings goal updated')
 },i<0?'':btn('Remove goal',"dropItem('goals',"+i+")",'danger'))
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
 num('Next payment','a',p.a)+note('Enter the next installment or leave it blank for the full balance. After a payment, update the next due date here. The full debt stays reserved.'),'Save due details',()=>{
 const d=clone();if(amount('a')>b)return error('Next payment exceeds the outstanding balance.');
 d.due[i]={a:amount('a'),date:val('date')};commit(d,'Due details updated')
 },(b?btn('Record payment','payDebt('+i+')','pale'):'')+btn('Log a purchase','entry({w:credit['+i+']})','outline')+btn('View history','dlg.close();wallet('+(i+3)+')'));
}
function payDebt(i){entry({type:types[3],to:credit[i],a:Math.min(db.due[i].a||Infinity,calc().bal[3+i])})}
function txFields(t={}){
 const n=types.indexOf(val('type')),from=n===0?all:cash,w=from.includes(t.w)?t.w:db.last;
 $('fields').innerHTML=(n<2?select(n?'Source':'Category','cat',n?sources:cats,t.cat):'')+
 select(n===1?'Received in':'Paid from','w',from,w)+
 (n>1?select(n===2?'Transfer to':'Pay off','to',n===2?cash:credit,t.to||(n===2?cash.find(x=>x!==w):credit[0])):'')+
 (n===3?note('This reduces debt and wallet cash together. Log interest and fees separately as expenses.'):'');
}
function editTx(i){entry(db.tx[i],i)}
function entry(t={},i=-1,pi=-1){
 modal(i>=0?'Edit transaction':pi>=0?'Pay planned expense':'Add transaction',
 select('Type','type',pi>=0?['Expense']:types,t.type,'onchange="txFields()"')+
 num('Amount','a',t.a,true,'class="money"')+'<div id="fields" class="col"></div>'+
 input('Note (optional)','memo',t.note,'maxlength="130" placeholder="e.g. Lunch"')+
 input('Date','date',t.date||today(),'required type="date" max="'+today()+'"')+
 (demo?note('Sample mode resets on reload. Choose Set up my balances to keep personal entries.'):''),
 i>=0?'Save changes':'Save transaction',()=>{
 const d=clone(),x={type:val('type'),a:amount('a'),w:val('w'),to:$('to')?val('to'):'',cat:$('cat')?val('cat'):'',date:val('date'),note:val('memo')};
 if(x.w===x.to)return error('Choose two different wallets.');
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
 if(x.type===types[3]||db.tx[i]?.type===types[3])msg+=' · Check the next due date in Wallets';
 if(x.type===types[0]&&x.date>=start()&&d.limits[x.cat]&&sum(d.tx,y=>y.cat===x.cat&&y.date>=start()?y.a:0)>d.limits[x.cat])msg+=' · Over '+x.cat.toLowerCase()+' limit';
 commit(d,msg);
 },i<0?'':btn('Delete transaction',"dropItem('tx',"+i+")",'danger'));
 txFields(t);if(!t.a)$('a').focus()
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
 const cat=cats[[/lunch|dinner|breakfast|food|meal|snack|rice|burger|kain/,/coffee|latte|americano|kape|starbucks|cafe/,/taxi|fare|jeep|grab|bus|ride|tricycle|pamasahe/,/shopping|shoes|clothes|shopee|lazada/,/clerk|scrubs|duty|hospital/,/bill|load|internet|rent/,/health|meds|medicine|pharmacy/,/movie|date|leisure/,/fee|interest/].findIndex(r=>r.test(s))]||'Other';
 const note=s.replace(/\b(g\s*cash|cash|bpi|metro\s*bank|credit card|s(?:hopee)?\s*pay\s*later|php|pesos?|spent|paid|for|using|via|from|with|on|i)\b|₱|\d+(\.\d+)?/g,' ').trim().replace(/\s+/g,' ');
 return {type:types[0],a,w:cc||w,cat,note:note.slice(0,1).toUpperCase()+note.slice(1,130)}
}
function reviewQuick(){
 const t=parse(val('quick'));if(!t)return modal('Quick entry',note('Enter one transaction at a time with one positive amount. Tap an example to review it.')+['120 lunch gcash','2500 weekly allowance bpi','5000 scholarship bpi','Transfer 300 BPI to Cash','Pay 500 Metrobank from GCash','350 shoes SPayLater'].map(s=>btn(s,"entry(parse('"+s+"'))",'outline')).join(''));
 entry(t)
}
function showSettings(){
 modal('Settings',note(demo?'Sample mode resets when you reload. Start fresh to save your own entries.':'Data is stored only in this browser on this device. Clearing site data removes your entries. Keep backups private. No bank connection or sync.')+
 btn(demo?'Set up my balances':'Name & opening balances','setup()','primary')+btn('Spending limits','budgets()','pale')+
 (demo?'':btn('Download backup','backup()','outline'))+
 '<label>Restore a backup<input type="file" accept=".json,application/json" onchange="restore(this)"></label>');
}
function backup(){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='ipon-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function valid(d){
 const n=x=>Number.isSafeInteger(x)&&x>=0&&x<=99999999900,txt=x=>typeof x==='string'&&x.length<=150,dt=x=>txt(x)&&/^\d{4}-\d\d-\d\d$/.test(x)&&shift(x,0)===x;
 return d.v===1&&txt(d.name??'')&&cash.includes(d.last)&&Number.isInteger(d.start)&&days[d.start]&&
 n(d.week)&&n(d.daily)&&d.open.length===5&&d.open.every(n)&&d.due.length===2&&d.due.every(p=>(!p.date||dt(p.date))&&n(p.a??0))&&
 typeof d.limits==='object'&&Object.values(d.limits).every(n)&&
 d.goals.every(g=>n(g.a)&&n(g.target)&&g.target&&txt(g.name))&&d.plans.every(p=>n(p.a)&&txt(p.name)&&dt(p.date))&&
 d.tx.every(t=>n(t.a)&&t.a&&txt(t.note)&&dt(t.date)&&t.date<=today()&&types.includes(t.type)&&
 (t.type==='Expense'?all.includes(t.w)&&cats.includes(t.cat)&&!t.to:cash.includes(t.w)&&(t.type==='Income'?sources.includes(t.cat)&&!t.to:!t.cat&&t.w!==t.to&&(t.type==='Transfer'?cash:credit).includes(t.to))))&&calc(d).bal.every(x=>x>=0)
}
async function restore(input){
 if(!input.files.length)return;
 try{const d=JSON.parse(await input.files[0].text());if(!valid(d))throw Error();
 modal('Restore backup',note('Replace current entries with '+d.tx.length+' transactions from this backup? Download your current data first if you need it.'),'Replace and restore',()=>{const was=demo;demo=false;if(!commit(d,'Backup restored',false))demo=was;else go(0)})
 }catch{error('Choose a valid Ipon JSON backup. Your current data is unchanged.')}
}
window.addEventListener('focus',()=>{if(shownDate!==today()&&!dlg.open){month=today().slice(0,7)+'-01';render()}});
window.addEventListener('storage',e=>{if(e.key===key&&e.newValue){db=JSON.parse(e.newValue);demo=false;dlg.close();clearToast();render();toast('Balances refreshed from another tab')}});
render()

