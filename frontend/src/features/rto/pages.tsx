import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Case } from '../../data'
import { inr, isRescued, validCost, type Cost } from './calc'

export function Shipment({ cases, cost, update }: { cases: Case[]; cost: Cost; update: (awb: string, f: (c: Case) => Partial<Case>) => void }) {
  const c = cases.find(x => x.awb === useParams().awb)
  if (!c) return <div className="p-6"><h1>Shipment not found</h1><Link className="btn" to="/shipments">Back to shipments</Link></div>
  const ok = isRescued(c), actions = c.log.filter(l => /Reschedul|Retry|Address|COD|Status|delivered|refusal|Closed/i.test(l) && !l.startsWith('Delivery failed'))
  return <div className="p-6 space-y-3 max-w-3xl"><Link to="/shipments" className="text-sm text-indigo-600">Back to shipments</Link><h1>{c.awb}, {c.name}</h1>
    <dl className="card grid sm:grid-cols-2 gap-4 text-sm">{[['Original NDR reason', c.reason.replace(/_/g, ' ').toLowerCase()], ['Rescue action taken', actions.at(-1) || 'None yet'],
      ['Rescue status', ok ? 'Rescued (delivery recorded)' : c.status === 'Closed' ? 'Not rescued: refused or closed' : 'Not yet rescued'], ['Estimated RTO cost avoided', ok ? `${inr(cost.avg)} (range ${inr(cost.low)} to ${inr(cost.high)})` : 'Not counted'],
      ['Brand', c.brand], ['COD order value (not used in estimate)', inr(c.cod)]].map(([k, v]) => <div key={k}><dt className="text-slate-500 text-xs">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
    <div className="card text-sm"><h2>Timeline</h2><ul className="list-disc pl-4">{c.log.map((l, i) => <li key={i}>{l}</li>)}</ul></div>
    <div className="flex gap-2"><Link className="btn" to={'/chats/' + c.awb}>Open chat</Link>
      {ok && <button className="btn" onClick={() => update(c.awb, x => ({ delivery: 'Failed', deliveredAt: undefined, status: 'Active', log: [...x.log, 'Delivery record undone'] }))}>Undo delivered</button>}</div></div>
}

export function Settings({ cost, save }: { cost: Cost; save: (c: Cost) => void }) {
  const [v, setV] = useState({ low: String(cost.low), avg: String(cost.avg), high: String(cost.high) }), [msg, setMsg] = useState('')
  return <div className="p-6 space-y-3 max-w-xl"><h1>Settings</h1><form className="card space-y-3 text-sm" onSubmit={e => { e.preventDefault()
      const n = { low: +v.low, avg: +v.avg, high: +v.high }
      if (Object.values(v).includes('') || !validCost(n)) return setMsg('Use numbers where low ≤ average ≤ high.')
      save(n); setMsg('Saved') }}><h2>Estimated RTO cost per shipment (₹)</h2>
    {([['low', 'Low'], ['avg', 'Average, used in totals'], ['high', 'High']] as const).map(([k, l]) => <label className="block" key={k}>{l}<input type="number" min="0" className="field block w-full" value={v[k]} onChange={e => setV({ ...v, [k]: e.target.value })} /></label>)}
    <button className="btn primary">Save</button><p role="status">{msg}</p></form></div>
}
