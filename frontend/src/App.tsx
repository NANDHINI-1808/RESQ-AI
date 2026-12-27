import { ndrOf } from './data'
import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, Route, Routes, useNavigate } from 'react-router-dom'
import { seed, STATUSES, type Case } from './data'
import { Inbox } from './Inbox'
import { Customers, Ndr } from './pages'
import { DEFAULT_COST, validCost, type Cost } from './features/rto/calc'
import { Settings, Shipment } from './features/rto/pages'
import { sample } from './features/rto/sample'
import { Review } from './Review'
import { Login } from './Login'
import { Activity, Analytics, Integrations, Team } from './Admin'
import './styles.css'
import { Shell } from './Shell'
import { Overview } from './Overview'
const Rto = lazy(() => import('./features/rto/Rto'))
const loadCost = (): Cost => { try { const c = JSON.parse(localStorage.getItem('resq-rto')!); return c && validCost(c) ? c : DEFAULT_COST } catch { return DEFAULT_COST } }

let queue: Promise<unknown> = Promise.resolve()
let rev = ''
const stale = (r: Response) => { if (r.status === 409) { alert('Someone else changed these records. Reloading; repeat your last change.'); location.reload() } rev = r.headers.get('x-rev') ?? rev }
const api = async (init?: RequestInit) => { const r = await fetch('/api/cases', init); stale(r); if (r.status === 401) location.reload(); if (!r.ok) throw r.status; return r.json() }
type Update = (awb: string, f: (c: Case) => Partial<Case>) => void

function Shipments({ cases }: { cases: Case[] }) {
  const [q, setQ] = useState(''), [s, setS] = useState('All'), go = useNavigate()
  const rows = cases.filter(c => c.awb.toLowerCase().includes(q.toLowerCase()) && (s === 'All' || c.status === s))
  const csv = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([['AWB,Customer,Brand,Reason,Status,COD', ...rows.map(c => [c.awb,c.name,c.brand,ndrOf(c),c.status,c.cod].map(v => '"' + String(v).replace(/"/g, '""') + '"').join(','))].join('\n')], { type: 'text/csv' })); a.download = 'shipments.csv'; a.click() }
  return <div className="p-6 space-y-3"><h1 className="text-2xl font-semibold">Shipments</h1>
    <div className="flex flex-wrap gap-2"><input className="field" placeholder="Search AWB" value={q} onChange={e => setQ(e.target.value)} /><select className="field" value={s} onChange={e => setS(e.target.value)}>{['All', ...STATUSES].map(x => <option key={x}>{x}</option>)}</select><button className="btn" onClick={csv} disabled={!rows.length}>Export CSV</button></div>
    <div className="card overflow-x-auto"><table className="w-full text-sm text-left"><thead><tr>{['AWB','Customer','Brand','Reason','Status',''].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(c => <tr key={c.awb}>{[c.awb, c.name, c.brand, ndrOf(c), c.status].map((v, i) => <td className="p-2" key={i}>{i === 4 ? <span className={`pill ${v}`}>{v}</span> : i === 3 ? String(v).replace(/_/g, ' ').toLowerCase() : i ? v : <Link className="text-indigo-600 underline" to={'/shipments/' + c.awb}>{v}</Link>}</td>)}<td><button className="btn" onClick={() => go('/chats/' + c.awb)}>Open chat</button></td></tr>)}</tbody></table>{!rows.length && <p>No shipments match.</p>}</div></div>
}

function App() {
  const [cases, setCases] = useState<Case[]>([]), [ready, setReady] = useState(false), [err, setErr] = useState(''), [cost, setCost] = useState(loadCost)
  useEffect(() => { try { localStorage.setItem('resq-rto', JSON.stringify(cost)) } catch { setErr('Could not save in this browser') } }, [cost])
  useEffect(() => { api().then((v: Case[]) => { setCases(v.length ? v : seed()); setReady(true) }).catch(() => setErr('Cannot reach the backend. Start it with npm run api, then reload.')) }, [])
  // Saves only after a successful load, so a failed load never overwrites stored data. Writes stay in order.
  useEffect(() => { if (ready) queue = queue.then(() => api({ method: 'PUT', headers: { 'content-type': 'application/json', 'x-rev': rev }, body: JSON.stringify(cases) })).then(() => setErr(''), () => setErr('Not saved: backend error')) }, [cases])
  const update: Update = (awb, f) => setCases(a => a.map(c => c.awb === awb ? { ...c, ...f(c) } : c))
  if (!ready) return <p className="p-6" role="status">{err || 'Loading shipments…'}</p>
  // Queued behind pending saves so the server sees current data. Notes stay as the browser has them.
  const chat = (awb: string, text?: string) => {
    const p = queue.then(() => fetch(`/api/cases/${awb}/messages`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-rev': rev }, body: JSON.stringify({ text }) })).then(async r => {
      stale(r)
      if (r.status === 401) location.reload()
      if (!r.ok) throw r.status
      const out: { case: Case; info: string } = await r.json()
      update(awb, x => ({ ...out.case, notes: x.notes, unread: location.hash.endsWith(awb) ? 0 : (x.unread || 0) + 1 })); return out.info
    })
    queue = p.catch(() => {}); return p
  }
  return <HashRouter><Shell error={err} onReset={() => confirm('Delete all saved chats and changes?') && setCases(seed())}><Routes><Route path="/" element={<Overview cases={cases} />} /><Route path="/chats/:awb?" element={<Inbox cases={cases} update={update} chat={chat} />} /><Route path="/review" element={<Review />} /><Route path="/analytics" element={<Analytics cases={cases} />} /><Route path="/team" element={<Team />} /><Route path="/activity" element={<Activity />} /><Route path="/integrations" element={<Integrations />} /><Route path="/ndr" element={<Ndr cases={cases} update={update} />} /><Route path="/customers" element={<Customers cases={cases} />} /><Route path="/rto" element={<Suspense fallback={<p className="p-6 animate-pulse" role="status">Loading savings data…</p>}><Rto cases={cases} cost={cost} onSample={() => setCases(a => [...a, ...sample()])} /></Suspense>} /><Route path="/shipments/:awb" element={<Shipment cases={cases} cost={cost} update={update} />} /><Route path="/settings" element={<Settings cost={cost} save={setCost} />} /><Route path="*" element={<Shipments cases={cases} />} /></Routes></Shell></HashRouter>
}
createRoot(document.getElementById('root')!).render(<Login><App /></Login>)
