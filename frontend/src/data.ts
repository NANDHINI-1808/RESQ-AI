export type Lang = 'English'|'Hindi'|'Hinglish'|'Tamil'
export type Reason = 'CUSTOMER_NOT_REACHABLE'|'ADDRESS_ISSUE'|'FUTURE_DELIVERY_REQUESTED'|'CUSTOMER_REFUSED'|'COD_NOT_READY'
export type Msg = { from: 'customer'|'ai'|'agent'; text: string; at: string }
export const STATUSES = ['Pending','Active','Requested','Escalated','Rescued','Closed'] as const
export type Case = { awb: string; name: string; phone: string; brand: string; address: string; cod: number; reason: Reason; lang: Lang; wf?: string
  status: typeof STATUSES[number]; slots: Record<string,string>; confirm: boolean; paused: boolean; msgs: Msg[]; notes: string[]; log: string[]; failedAt: string; deliveredAt?: string; sample?: boolean; unread?: number; delivery?: 'Failed'|'Retry scheduled'|'Delivered' }
const rows: [string,string,string,string,number,Reason,Lang][] = [
  ['Aarav Sharma','Urban Loom','14 MG Road, Pune 411001',  'RQ10231',1499,'CUSTOMER_NOT_REACHABLE','English'],
  ['Priya Verma','Glow Kart','22 Civil Lines, Jaipur 302006','RQ10232',899,'ADDRESS_ISSUE','Hindi'],
  ['Rohit Mehta','Urban Loom','5 Link Road, Mumbai 400064','RQ10233',0,'FUTURE_DELIVERY_REQUESTED','Hinglish'],
  ['Kavya Raman','Glow Kart','8 Anna Salai, Chennai 600002','RQ10234',2199,'COD_NOT_READY','Tamil'],
  ['Neha Iyer','FitNest','31 Indiranagar, Bengaluru 560038','RQ10235',3299,'CUSTOMER_REFUSED','English'],
]
export const seed = (): Case[] => rows.map(([name,brand,address,awb,cod,reason,lang], i) => ({ awb,name,brand,address,cod,reason,lang,
  phone: `+91 90000 0000${i}`, status: 'Pending', slots: {}, confirm: false, failedAt: new Date(Date.now() - (i + 1) * 864e5).toISOString(), paused: false, msgs: [], notes: [], log: ['Shipped (demo)', 'Out for delivery', 'Delivery failed: ' + reason] }))

/** Why delivery failed. `reason` is the conversation's working state and can change; this does not. */
export const ndrOf = (c: Case): Reason => (c.log.find(l => l.startsWith('Delivery failed: '))?.slice(17) as Reason | undefined) ?? c.reason
