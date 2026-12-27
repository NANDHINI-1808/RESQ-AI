import { ndrOf } from './data'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Case } from './data'
import { validDate } from './engine'

export function Ndr({ cases, update }: { cases: Case[]; update: (awb: string, f: (c: Case) => Partial<Case>) => void }) {
  const [q, setQ] = useState(''), [r, setR] = useState('All'), [val, setVal] = useState<Record<string,string>>({}), [msg, setMsg] = useState(''), [pick, setPick] = useState('')
  const rows = cases.filter(c => (r === 'All' || ndrOf(c) === r) && `${c.awb} ${c.name}`.toLowerCase().includes(q.toLowerCase()))
  const act = (c: Case, p: Partial<Case>, e: string) => { update(c.awb, x => ({ ...p, log: [...x.log, e] })); setMsg(`${c.awb}: ${e}`) }
  const sel = rows.find(c => c.awb === pick) || rows[0], v = sel ? (val[sel.awb] || '').trim() : ''
  const nice = (x: string) => x.replace(/_/g, ' ').toLowerCase()
  return <div className="p-6 space-y-4"><header><h1>NDR management</h1><p className="text-slate-500">Changes are saved to the dashboard records. No courier is notified.</p></header>
    <div className="flex flex-wrap gap-2">{['All', ...new Set(cases.map(ndrOf))].map(x => <button key={x} aria-pressed={r === x} className={`btn ${r === x ? 'primary' : ''}`} onClick={() => setR(x)}>{x === 'All' ? 'All' : nice(x)} {cases.filter(c => x === 'All' || ndrOf(c) === x).length}</button>)}<input className="field md:ml-auto" placeholder="Search AWB or name" aria-label="Search AWB or name" value={q} onChange={e => setQ(e.target.value)} /></div>
    <p role="status" className="text-emerald-700">{msg}</p>
    {!sel ? <p className="card empty">No failed deliveries match. Clear the search or choose All.</p> : <div className="grid xl:grid-cols-[minmax(0,1fr)_340px] gap-4 items-start">
      <div className="card overflow-x-auto"><table className="w-full"><thead><tr>{['Shipment', 'Reason', 'Delivery', 'Status'].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(c => <tr key={c.awb} className={c.awb === sel.awb ? 'bg-indigo-50' : ''}>
        <td><button className="text-left cursor-pointer" aria-pressed={c.awb === sel.awb} onClick={() => { setPick(c.awb); setMsg('') }}><b className="font-medium text-indigo-700">{c.awb}</b><span className="block text-slate-500">{c.name}</span></button></td><td>{nice(ndrOf(c))}</td><td>{c.delivery || 'Failed'}</td><td><span className={`pill ${c.status}`}>{c.status}</span></td></tr>)}</tbody></table></div>
      <aside className="card space-y-3 xl:sticky xl:top-4" aria-label="Actions"><div><b>{sel.name}</b> <span className={`pill ${sel.status}`}>{sel.status}</span><p className="text-slate-500">{sel.awb}, COD ₹{sel.cod}<br />{sel.address}<br />Customer {sel.msgs.some(m => m.from === 'customer') ? 'has replied' : 'has not replied'}</p></div>
        <input className="field w-full" aria-label="New date or corrected address" placeholder="Date (YYYY-MM-DD) or address with pincode" value={val[sel.awb] || ''} onChange={e => setVal({ ...val, [sel.awb]: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <button disabled={sel.delivery === 'Delivered'} className="btn primary" onClick={() => validDate(v) ? act(sel, { delivery: 'Retry scheduled' }, 'Rescheduled for ' + v) : setMsg('Enter today or a future date as YYYY-MM-DD')}>Reschedule</button>
          <button className="btn" onClick={() => v.length > 10 && /\b\d{6}\b/.test(v) ? act(sel, { address: v }, 'Address corrected') : setMsg('Enter the full address with a 6-digit pincode')}>Correct address</button>
          <button disabled={sel.delivery === 'Delivered'} className="btn" onClick={() => act(sel, { delivery: 'Retry scheduled' }, 'Retry queued')}>Retry delivery</button>
          <button className="btn" disabled={!sel.cod} onClick={() => act(sel, {}, 'Customer confirmed COD cash is ready')}>COD ready</button>
          <button className="btn" disabled={sel.status === 'Closed' || sel.delivery === 'Delivered'} onClick={() => act(sel, { delivery: 'Delivered', deliveredAt: new Date().toISOString(), status: 'Rescued' }, 'Marked delivered')}>Mark delivered</button>
          <button disabled={sel.delivery === 'Delivered'} className="btn" onClick={() => act(sel, { status: 'Closed' }, 'Refusal recorded')}>Record refusal</button></div>
        <Link className="btn w-full text-center" to={'/chats/' + sel.awb}>Open chat</Link></aside></div>}</div>
}

export function Customers({ cases }: { cases: Case[] }) {
  const [q, setQ] = useState('')
  const rows = cases.filter(c => `${c.name} ${c.phone} ${c.awb}`.toLowerCase().includes(q.toLowerCase()))
  return <div className="p-6 space-y-4 max-w-5xl"><header className="flex flex-wrap items-end gap-3"><div className="mr-auto"><h1>Customers</h1><p className="text-slate-500">{rows.length} of {cases.length} shown. Select a row for history.</p></div><input className="field" placeholder="Search name, phone, AWB" aria-label="Search name, phone, AWB" value={q} onChange={e => setQ(e.target.value)} /></header>
    {!rows.length && <p className="card empty">No customers match this search.</p>}<div className="space-y-2">{rows.map(c => <details className="card" key={c.awb}><summary className="cursor-pointer flex flex-wrap items-center gap-3"><b className="font-medium mr-auto">{c.name}</b><span className="text-slate-500">{c.phone}</span><span className="text-slate-500">{c.awb}</span><span className={`pill ${c.status}`}>{c.status}</span></summary>
      <p className="my-3">{c.address}<br />{c.brand}, COD ₹{c.cod}, {c.delivery || 'Failed'}, {c.msgs.length} messages</p><ul className="list-disc pl-4 mb-3 text-slate-600">{c.log.map((l, i) => <li key={i}>{l}</li>)}</ul><Link className="btn" to={'/chats/' + c.awb}>Conversation history</Link></details>)}</div></div>
}
