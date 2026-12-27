import { ndrOf } from '../src/data'
// Rule-based, not ML. Weights are hand-chosen and uncalibrated.
import type { Case } from '../src/data'
const WEIGHT = { CUSTOMER_REFUSED: 50, COD_NOT_READY: 35, CUSTOMER_NOT_REACHABLE: 30, ADDRESS_ISSUE: 25, FUTURE_DELIVERY_REQUESTED: 15 }
export function assess(c: Case, rtoCost = 175) {
  const optedOut = c.log.includes('opted-out'), silent = !c.msgs.some(m => m.from === 'customer')
  const factors = ([[`NDR reason ${ndrOf(c)}`, WEIGHT[ndrOf(c)]], ['COD order', c.cod > 0 ? 15 : 0], ['COD above ₹2000', c.cod > 2000 ? 10 : 0],
    ['No customer reply', silent ? 15 : 0], ['Escalated', c.status === 'Escalated' ? 10 : 0], ['Opted out', optedOut ? 25 : 0]] as [string, number][]).filter(f => f[1])
  const score = c.delivery === 'Delivered' ? 0 : Math.min(100, factors.reduce((a, f) => a + f[1], 0))
  const [action, why] = c.delivery === 'Delivered' ? ['None', 'Delivery is recorded']
    : optedOut ? ['Do not contact', 'Customer asked to stop']
    : c.status === 'Escalated' ? ['Human review', 'Automation is paused for this case']
    : c.status === 'Closed' ? ['None', 'Case is closed']
    : c.status === 'Requested' ? ['Track delivery', 'A request is recorded; delivery is not confirmed']
    : c.confirm ? ['Await confirmation', 'Details collected; customer must say yes']
    : silent ? ['Contact customer', 'No reply yet'] : ['Collect details', 'Required information is incomplete']
  return { score, priority: score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low', factors, action, why, collected: c.slots, weightedCost: Math.round(score / 100 * rtoCost) }
}
