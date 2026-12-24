// Run with node test.cjs. UI and local storage are stubbed for ledger tests.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const file = fs.existsSync('app.js') ? 'app.js' : 'dist/app.js'
const ctx = vm.createContext({
  document: {getElementById: () => ({}), querySelectorAll: () => []},
  window: {addEventListener() {}},
  localStorage: {getItem() {}},
  assert, console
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
