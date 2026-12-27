import type { Case } from '../../data'
export type Cost = { low: number; avg: number; high: number }
export const DEFAULT_COST: Cost = { low: 150, avg: 175, high: 200 }
/** A rescue counts only after delivery is recorded. Pending, requested and retried shipments never count. */
export const isRescued = (c: Case) => c.delivery === 'Delivered' && !!c.deliveredAt
export const localDay = (iso: string) => new Date(iso).toLocaleDateString('en-CA')
export const validCost = (c: Cost) => [c.low, c.avg, c.high].every(Number.isFinite) && c.low >= 0 && c.low <= c.avg && c.avg <= c.high
export function impact(failed: number, rescued: number, cost: number) {
  const f = Math.max(0, Math.floor(failed) || 0), r = Math.min(f, Math.max(0, Math.floor(rescued) || 0)), c = Math.max(0, cost || 0)
  return { potential: f * c, avoided: r * c, remaining: (f - r) * c, rate: f ? Math.round(r / f * 1000) / 10 : 0 }
}
/** Date range applies to the day the delivery failed, so the rate compares like with like. */
export const filterCases = (cases: Case[], brand: string, from: string, to: string) => cases.filter(c =>
  (brand === 'All' || c.brand === brand) && (!from || localDay(c.failedAt) >= from) && (!to || localDay(c.failedAt) <= to))
export function series(cases: Case[], cost: number, chars: 7 | 10) {
  const m: Record<string, number> = {}
  cases.filter(isRescued).forEach(c => { const k = localDay(c.deliveredAt!).slice(0, chars); m[k] = (m[k] || 0) + 1 })
  return Object.keys(m).sort().map(k => ({ name: k, rescued: m[k], saved: m[k] * cost }))
}
export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')
