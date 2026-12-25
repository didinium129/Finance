// Run with node test.cjs. UI and local storage are stubbed for ledger tests.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const file = fs.existsSync('app.js') ? 'app.js' : 'dist/app.js'
const ctx = vm.createContext({
  document: {getElementById: () => ({querySelector(){return null},querySelectorAll(){return []}}), querySelectorAll: () => []},
  window: {addEventListener() {}},
  localStorage: {getItem() {}},
  assert, console, URLSearchParams
})
vm.runInContext(fs.readFileSync(file.replace('app.js','pixels.js'), 'utf8'), ctx)
vm.runInContext(fs.readFileSync(file, 'utf8'), ctx)
vm.runInContext(`
assert.ok(valid(JSON.parse(JSON.stringify(sample()))))
db = blank()
db.open = [50000, 0, 250000, 0, 0]
function record(text) {
  const t = {w:'Cash', note:'', cat:'', to:'', date:today(), ...parse(text)}
  db.tx.push(t)
  return t
}
assert.equal(record('Transfer 300 BPI to GCash').type, 'Transfer')
assert.equal(calc().total, 300000)
assert.equal(calc().bal[1], 30000)
assert.equal(record('120.50 lunch gcash').cat, 'Food')
assert.equal(calc().bal[1], 17950)
assert.equal(record('1,500 allowance BPI').cat, 'Weekly allowance')
assert.equal(record('2000 scholarship bpi').cat, 'Scholarship')
assert.equal(record('350 shoes Metrobank').w, 'Metrobank')
assert.equal(calc().owed, 35000)
const available = calc().available
record('pay 350 Metrobank from BPI')
assert.equal(calc().owed, 0)
assert.equal(calc().available, available)
assert.equal(spent(today()), 47050)
record('800 shopping SPayLater')
record('Pay 300 Shopee Pay Later from BPI')
assert.equal(calc().owed, 50000)
assert.equal(spent(today()), 127050)
db.goals.push({name:'Goal', a:100000, target:150000})
db.plans.push({name:'Bill', a:50000, date:today()})
assert.equal(calc().available, available - 230000)
assert.ok(valid(JSON.parse(JSON.stringify(db))))
assert.equal(parse('12 coffee 54 lunch'), null)
assert.equal(parse('100.355 lunch'), null)
db.daily = 80000
assert.equal(stats().guide, 0)
assert.equal(start('2026-12-24',1), '2026-12-21')
console.log('Ledger, quick entry, date, budget and backup checks passed.')
`, ctx)
vm.runInContext(`
assert.match(overview(), /View savings goals/)
assert.match(overview(), /Quick transaction/)
assert.match(weekly(), /This week/)
selectedDay=today()
assert.match(weekly(), /View day/)
weekOffset=-1
assert.doesNotMatch(weekly(), /View day/)
hide=true
assert.doesNotMatch(overview(), /₱[0-9]/)
hide=false
assert.match(pixelText(fmt(-123456789)), /−₱1,234,567.89/)
assert.match(pixelText('₱0'), /aria-label="₱0"/)
for (const view of [overview,planner,accounts,activity]) {
 assert.doesNotMatch(view(), /undefined|NaN/)
}
console.log('Home, date selection, amount masking and secondary views passed.')
`,ctx)
vm.runInContext(`
db=blank()
db.open=[100000,200000,400000,130000,70000]
db.plans=[{name:'Rent',a:50000,date:today()}]
db.goals=[{name:'Savings',a:20000,target:60000}]
assert.equal(calc().available,430000)
assert.equal(calc().owed,200000)
assert.match(overview(), /aria-checked="true"/)
db.deductMetrobank=false
assert.equal(calc().available,560000)
assert.equal(stats().guide,Math.floor(560000/stats().remaining))
assert.equal(calc().owed,200000)
assert.equal(calc().total,700000)
assert.match(overview(), /aria-checked="false"/)
assert.match(math(), /Metrobank deduction<.span><strong class="">₱0/)
assert.ok(valid(JSON.parse(JSON.stringify(db))))
assert.equal(valid({...db,deductMetrobank:'false'}),false)
record('350 shoes Metrobank')
assert.equal(calc().available,560000)
assert.equal(calc().owed,235000)
record('pay 350 Metrobank from BPI')
assert.equal(calc().available,525000)
assert.equal(calc().owed,200000)
assert.equal(spent(today()),35000)
hide=true
assert.doesNotMatch(overview()+math(),/₱[0-9]/)
hide=false
db.deductMetrobank=true
assert.equal(calc().available,395000)
assert.equal(calc().total,665000)
assert.equal(spent(today()),35000)
console.log('Card switch, old ledgers, repayments, daily estimate and privacy checks passed.')
`,ctx)
let stored
ctx.localStorage.setItem=(key,value)=>{stored=JSON.parse(value)}
ctx.savedLedger=()=>stored
vm.runInContext(`
dlg.contains=()=>false
app.querySelector=()=>null
demo=false
const original=JSON.stringify(db)
toggleCard({})
assert.equal(savedLedger().deductMetrobank,false)
assert.equal(calc(savedLedger()).available,525000)
assert.equal(JSON.stringify({...savedLedger(),deductMetrobank:true}),original)
toggleCard({})
assert.equal(calc(savedLedger()).available,395000)
console.log('Persisted toggle and unchanged transaction data verified.')
`,ctx)
vm.runInContext(`
const switchHtml=cardSwitch()
assert.doesNotMatch(switchHtml.replace(/<[^>]*>/g,''), /Deduct Metrobank/)
assert.match(switchHtml, /aria-label="Deduct Metrobank from available to spend"/)
assert.match(switchHtml, /class="sprite"/)
assert.equal(switchHtml.replace(/<[^>]*>/g,'').trim(),'')
assert.doesNotMatch(switchHtml,/₱|switchTrack|<strong>/)
db.deductMetrobank=false
assert.match(cardSwitch(), /aria-checked="false"/)
assert.equal(cardSwitch().replace(/<[^>]*>/g,'').trim(),'')
assert.doesNotMatch(cardSwitch(),/₱|switchTrack|<strong>/)
console.log('Compact switch and accessible name verified.')
`,ctx)
vm.runInContext(`
const example={name:'Holiday',target:42000,a:2000,by:'2027-03-15'}
assert.equal(goalPace(example,'2027-03-01'),'By Mar 15, 2027 · ₱133.34 per week')
assert.match(goalPace(example,'2027-03-15'),/Due today/)
assert.match(goalPace(example,'2027-03-16'),/passed/)
assert.match(goalPace({...example,a:42000},'2027-03-15'),/reached/)
assert.equal(goalPace({...example,by:undefined}), '')
assert.equal(validGoalDate('2027-02-29'),false)
assert.equal(goalRequest('#goal=Holiday&by=2027-03-15').name, 'Holiday')
assert.equal(goalRequest('#goal=Holiday&by=2027-02-31'),null)
db.goals=[example]
const beforeDateChange=calc().available
assert.ok(valid(JSON.parse(JSON.stringify(db))))
assert.match(goalList(), /Mar 15, 2027/)
example.by='2027-04-30'
assert.equal(calc().available,beforeDateChange)
example.by='bad'
assert.ok(!valid(db))
delete example.by
assert.ok(valid(db))
console.log('Optional deadlines, weekly pace, shortcuts and backup checks passed.')
`,ctx)
vm.runInContext(`
let opened=null
window.location={hash:'#goal=Holiday&by=2027-03-15',pathname:'/Finance/',search:''}
window.history={replaceState(){window.location.hash=''}}
goal=(i,request)=>{opened={i,request}}
const originalGoals=JSON.stringify(db.goals)
openGoalShortcut()
assert.equal(opened.i,0)
assert.equal(opened.request.by,'2027-03-15')
assert.equal(JSON.stringify(db.goals),originalGoals)
window.location.hash='#goal=Other&by=2027-03-15'
openGoalShortcut()
assert.equal(opened.i,-1)
assert.equal(JSON.stringify(db.goals),originalGoals)
console.log('Goal matching and explicit save behavior passed.')
`,ctx)
vm.runInContext(`
db=blank()
db.open[0]=500000
assert.equal(new Set(cats.map(categoryIcon)).size,cats.length)
for(const cat of cats){
 const k=categoryIcon(cat)
 assert.ok(tiles[k],cat)
 assert.ok(tiles[k].every(row=>row.length===tiles[k][0].length&&[...row].every(px=>px==='.'||ink[px])),cat)
 const drawing=sprite(k)
 const purchase={type:'Expense',cat,w:'Cash',date:today(),note:'',a:1000,to:''}
 db.tx=[purchase]
 db.limits={[cat]:5000}
 assert.ok(ledgerFeed().includes(drawing),cat)
 assert.ok(activity().includes(drawing),cat)
 assert.ok(planner().includes(drawing),cat)
 assert.ok(categoryPicker(cat).includes(drawing),cat)
}
for(const term of ['meds','medicine','gamot','botika']){
 assert.equal(categoryIcon(parse('150 '+term+' cash').cat),'health')
}
assert.equal(categoryIcon(parse('120 other cash').cat),'other')
assert.ok(transactions([{type:'Debt payment',date:today(),a:500,w:'Cash',to:'SPayLater'}]).includes(sprite('shopee')))
assert.equal(categoryIcon('Unknown'),'other')
console.log('All 10 category icons, medicine quick entries, Other and repayment icons passed.')
`,ctx)
