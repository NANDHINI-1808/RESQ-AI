import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Case } from '../../data'
import { filterCases, impact, inr, isRescued, localDay, series, type Cost } from './calc'

const Chart = ({ title, data, keys }: { title: string; data: object[]; keys: [string, string, string][] }) =>
  <div className="card min-w-0"><h2>{title}</h2>{!data.length ? <p className="empty">No data for these filters yet. Mark a shipment delivered in NDR management.</p> :
    <div className="h-60"><ResponsiveContainer><BarChart data={data}><CartesianGrid vertical={false} stroke="#e7e9f0" /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} width={48} allowDecimals={false} />
      <Tooltip cursor={{ fill: '#eef0ff' }} contentStyle={{ borderRadius: 10, border: '1px solid #e2e5ee', fontSize: 12 }} />{keys.length > 1 && <Legend />}
      {keys.map(([k, name, fill]) => <Bar key={k} dataKey={k} name={name} fill={fill} radius={[5, 5, 0, 0]} maxBarSize={44} />)}</BarChart></ResponsiveContainer></div>}</div>

export default function Rto({ cases, cost, onSample }: { cases: Case[]; cost: Cost; onSample: () => void }) {
  const [brand, setBrand] = useState('All'), [from, setFrom] = useState(''), [to, setTo] = useState('')
  const bad = !!from && !!to && from > to
  const rows = bad ? [] : filterCases(cases, brand, from, to), rescued = rows.filter(isRescued).length
  const x = impact(rows.length, rescued, cost.avg), range = (n: number) => `${inr(n * cost.low)} to ${inr(n * cost.high)}`
  const month = localDay(new Date().toISOString()).slice(0, 7)
  const thisMonth = cases.filter(c => (brand === 'All' || c.brand === brand) && isRescued(c) && localDay(c.deliveredAt!).startsWith(month)).length
  const [calc, setCalc] = useState({ failed: '100', ok: '30', avg: String(cost.avg) })
  const n = [+calc.failed, +calc.ok, +calc.avg], calcBad = Object.values(calc).some(v => v === '') || n.some(v => v < 0) || !Number.isInteger(n[0]) || !Number.isInteger(n[1]) || n[1] > n[0]
  const y = impact(n[0], n[1], n[2])
  const brands = [...new Set(rows.map(c => c.brand))].map(b => { const r = rows.filter(c => c.brand === b), i = impact(r.length, r.filter(isRescued).length, cost.avg); return { name: b, saved: i.avoided, remaining: i.remaining } })
  return <div className="p-6 space-y-4">
    <div><h1>RTO Prevention & Financial Impact</h1><p className="text-sm text-slate-500">Estimates at {inr(cost.avg)} per shipment, not guaranteed savings. A failed delivery is not automatically an RTO. COD order value is never used. <Link className="text-indigo-600 underline" to="/settings">Change cost</Link></p></div>
    <div className="flex flex-wrap items-end gap-2 text-xs">
      <label>Brand<select className="field block" value={brand} onChange={e => setBrand(e.target.value)}>{['All', ...new Set(cases.map(c => c.brand))].map(b => <option key={b}>{b}</option>)}</select></label>
      <label>Failed from<input type="date" className="field block" value={from} onChange={e => setFrom(e.target.value)} /></label>
      <label>to<input type="date" className="field block" value={to} onChange={e => setTo(e.target.value)} /></label>
      <button className="btn" onClick={() => { setBrand('All'); setFrom(''); setTo('') }}>Clear filters</button>
      {!cases.some(c => c.sample) && <button className="btn" onClick={onSample}>Add sample history</button>}</div>
    {bad && <p role="alert" className="text-sm text-red-600">The start date is after the end date.</p>}
    {cases.some(c => c.sample) && <p className="text-xs text-amber-700">Includes made-up sample records (AWB starting SMP). Use Reset demo data to remove them.</p>}
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">{[
      ['Estimated RTO cost avoided', inr(x.avoided), range(rescued)], ['Potential RTO loss', inr(x.potential), `If all ${rows.length} failed deliveries returned`], ['Financial impact this month', inr(thisMonth * cost.avg), `${thisMonth} delivered this month (ignores dates)`],
      ['RTO attempts prevented (estimated)', rescued, 'Failed deliveries later delivered'], ['Successful delivery rescues', rescued, 'Delivery recorded by an operator'], ['Rescue success rate', x.rate + '%', `${rescued} of ${rows.length}`]]
      .map(([l, v, s], i) => <div className={`card kpi ${i === 0 ? 'hero' : ''}`} key={l}><span>{l}</span><strong>{v}</strong><small>{s}</small></div>)}</div>
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
      <Chart title="Potential loss before and after rescue" data={rows.length ? [{ name: 'Before rescue', loss: x.potential }, { name: 'After rescue', loss: x.remaining }] : []} keys={[['loss', 'Potential loss (₹)', '#3b49df']]} />
      <Chart title="Daily rescued shipments" data={series(rows, cost.avg, 10)} keys={[['rescued', 'Rescued', '#6366f1']]} />
      <Chart title="Monthly estimated savings" data={series(rows, cost.avg, 7)} keys={[['saved', 'Estimated saved (₹)', '#3b49df']]} />
      <Chart title="Brand financial impact" data={brands} keys={[['saved', 'Avoided (₹)', '#3b49df'], ['remaining', 'Remaining exposure (₹)', '#c7cbf7']]} /></div>
    <div className="card"><h2>Financial impact calculator</h2>
      <div className="grid sm:grid-cols-3 gap-3 text-xs">{([['failed', 'Failed delivery attempts'], ['ok', 'Successfully rescued shipments'], ['avg', 'Average RTO cost (₹)']] as const).map(([k, l]) => <label key={k}>{l}<input type="number" min="0" className="field block w-full" value={calc[k]} onChange={e => setCalc({ ...calc, [k]: e.target.value })} /></label>)}</div>
      {calcBad ? <p role="alert" className="text-sm text-red-600 mt-3">Enter whole counts of zero or more. Rescued cannot exceed failed.</p> :
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-3">{[['Potential cost without RESQ AI', inr(y.potential)], ['Estimated cost avoided', inr(y.avoided)], ['Remaining exposure', inr(y.remaining)], ['Rescue percentage', y.rate + '%']].map(([l, v]) => <div key={l}><dt className="text-xs text-slate-500">{l}</dt><dd className="text-xl font-semibold">{v}</dd></div>)}</dl>}</div></div>
}
