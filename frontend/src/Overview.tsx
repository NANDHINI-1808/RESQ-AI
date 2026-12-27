import { ndrOf } from './data'
import { Link } from 'react-router-dom'
import { STATUSES, type Case } from './data'

const nice = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/^./, c => c.toUpperCase())
function Bars({ title, values, total }: { title: string; values: [string, number][]; total: number }) {
  return <section className="card"><h2>{title}</h2>{values.map(([k, n]) => <div key={k} className="mb-3"><div className="flex justify-between text-[13px]"><span>{nice(k)}</span><span className="tabular-nums">{n}</span></div>
    <div className="h-1.5 rounded bg-slate-100 mt-1"><div className="h-full rounded bg-indigo-600" style={{ width: `${total ? n / total * 100 : 0}%` }} /></div></div>)}{!values.length && <p className="empty">No data yet</p>}</section>
}
export function Overview({ cases }: { cases: Case[] }) {
  const group = (k: 'reason'|'lang') => Object.entries(cases.map(x => ({ ...x, reason: ndrOf(x) })).reduce<Record<string,number>>((a, c) => ({ ...a, [c[k]]: (a[c[k]] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1])
  const attention = cases.filter(c => c.status === 'Escalated'), recent = cases.filter(c => c.msgs.length).sort((a, b) => b.msgs.at(-1)!.at.localeCompare(a.msgs.at(-1)!.at)).slice(0, 5)
  const row = (c: Case, text: string) => <Link key={c.awb} to={'/chats/' + c.awb} className="flex items-center gap-3 py-2.5 border-b border-slate-100 last:border-0 hover:bg-slate-50">
    <span className="min-w-0 flex-1"><b className="font-medium">{c.name}</b><span className="block truncate text-slate-500 text-[13px]">{text}</span></span><span className={`pill ${c.status}`}>{c.status}</span></Link>
  return <div className="p-6 space-y-4 max-w-7xl">
    <header><h1>Overview</h1><p className="text-slate-500">{cases.length} failed deliveries in the dashboard records (includes demo data), {attention.length} waiting for a person.</p></header>
    <section className="card !p-0 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 divide-x divide-slate-100" aria-label="Cases by status">
      {STATUSES.map(s => <div key={s} className="p-4"><span className={`pill ${s}`}>{s}</span><strong className="block text-2xl font-semibold tabular-nums mt-2">{cases.filter(c => c.status === s).length}</strong></div>)}</section>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section className="card"><h2>Needs attention</h2>{attention.map(c => row(c, `${c.awb}, ${nice(ndrOf(c))}`))}{!attention.length && <p className="empty">Nothing is escalated.</p>}</section>
      <section className="card"><h2>Recent conversations</h2>{recent.map(c => row(c, c.msgs.at(-1)!.text))}{!recent.length && <p className="empty">No messages yet. <Link className="text-indigo-600 underline" to="/chats">Start outreach</Link></p>}</section>
      <Bars title="Failure reasons" values={group('reason')} total={cases.length} /><Bars title="Customer languages" values={group('lang')} total={cases.length} /></div></div>
}
