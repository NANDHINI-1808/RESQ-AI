import { seed, type Case } from '../../data'
export const sample = (): Case[] => Array.from({ length: 18 }, (_, i) => {
  const b = seed()[i % 5], failedAt = new Date(Date.now() - (i * 5 + 3) * 864e5).toISOString(), ok = i % 3 !== 0
  return { ...b, awb: 'SMP' + (100 + i), name: 'Sample customer ' + (i + 1), sample: true, failedAt, status: ok ? 'Rescued' : 'Closed', delivery: ok ? 'Delivered' : 'Failed',
    deliveredAt: ok ? new Date(Date.parse(failedAt) + 2 * 864e5).toISOString() : undefined, log: [...b.log, ok ? 'Marked delivered' : 'Refusal recorded'] }
})
