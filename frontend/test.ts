import assert from 'node:assert/strict'
import { seed } from './src/data'
import { demo, step, day, validDate } from './src/engine'
const run = (i: number, ...m: string[]) => m.reduce((c, t) => ({ ...c, ...step(c, demo(c, t), t) }), seed()[i] as any)
assert.notEqual(run(0, 'Please do not cancel my order').status, 'Closed')
assert.equal(run(0, 'cancel my order').status, 'Pending')
assert.equal(run(0, "I don't want this order", 'cancel it', 'yes').status, 'Closed')
assert.equal(run(0, 'tomorrow', '6 pm', 'yes please').status, 'Requested')
assert.equal(run(2, 'banana', 'purple', 'yes').status, 'Pending')
assert.equal(run(0, 'I cannot accept tomorrow').slots.date, undefined)
const a = run(1, '44 New Road Jaipur', 'after 2 km from the bus stand', '302001', 'ok')
assert.equal(a.status, 'Requested'); assert.match(a.address, /44 New Road.*302001/)
assert.equal(run(1, '44 New Road Jaipur', 'near temple', '3020').confirm, false)
assert.equal(run(0, 'I want to speak to a human').status, 'Escalated')
assert.equal(validDate('2027-02-30'), false); assert.equal(validDate('2020-01-01'), false); assert.equal(validDate(day(1)), true)
assert.match(run(2, "I don't have cash").reply, /prepaid/)
console.log('engine tests passed')
import { impact, isRescued, filterCases, series, validCost } from './src/features/rto/calc'
import { sample } from './src/features/rto/sample'
assert.deepEqual(impact(100, 30, 175), { potential: 17500, avoided: 5250, remaining: 12250, rate: 30 })
assert.equal(impact(0, 0, 175).rate, 0); assert.equal(impact(2, 9, 100).avoided, 200)
const base = seed()[0]
assert.equal(isRescued({ ...base, status: 'Requested' }), false); assert.equal(isRescued({ ...base, delivery: 'Retry scheduled' }), false)
const s = sample()
assert.equal(s.filter(isRescued).length, 12); assert.equal(series(s, 175, 7).reduce((a, m) => a + m.saved, 0), 2100)
assert.ok(filterCases(s, 'FitNest', '', '').every(c => c.brand === 'FitNest')); assert.equal(filterCases(s, 'All', day(1), '').length, 0)
assert.equal(validCost({ low: 200, avg: 175, high: 150 }), false)
console.log('rto tests passed')
