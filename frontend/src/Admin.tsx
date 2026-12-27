import { ndrOf } from './data'
import { useEffect, useState } from 'react'
import type { Case } from './data'

function useApi(url: string) {
  const [data, setData] = useState<any>(), [error, setError] = useState('')
  const load = () => fetch(url).then(async r => { if (!r.ok) throw r.status; setData(await r.json()); setError('') }).catch(s => setError(s === 403 ? 'You do not have access to this page. Ask an administrator to change your role.' : 'Could not load. Check the backend.'))
  useEffect(() => { load() }, [url])
  return { data, error, load }
}
const Page = ({ title, note, error, loading, children }: any) => <div className="p-6 space-y-4 max-w-5xl"><header><h1>{title}</h1><p className="text-slate-500">{note}</p></header>
  {error ? <p role="alert" className="card text-red-700">{error}</p> : loading ? <p role="status">Loading…</p> : children}</div>
const Table = ({ head, rows }: { head: string[]; rows: any[][] }) => <div className="card overflow-x-auto"><table className="w-full"><thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody></table>{!rows.length && <p className="empty">Nothing recorded yet.</p>}</div>

export function Team() {
  const { data, error, load } = useApi('/api/users'), [msg, setMsg] = useState(''), [n, setN] = useState({ name: '', password: '', role: 'operator' })
  const add = async () => {
    const r = await fetch('/api/users', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(n) }).catch(() => null)
    setMsg(r?.ok ? `${n.name} added` : 'Not added. Use a new name and a password of 10 or more characters.'); if (r?.ok) { setN({ name: '', password: '', role: 'operator' }); load() }
  }
  const change = async (name: string, role: string) => {
    const r = await fetch('/api/users', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, role }) }).catch(() => null)
    setMsg(r?.ok ? `${name} is now ${role} and must sign in again` : 'Not changed. You cannot change your own role.'); load()
  }
  return <Page title="Team and users" note="Admins can change roles. New accounts start as operator." error={error} loading={!data}><p role="status">{msg}</p>
    <div className="card flex flex-wrap gap-2"><input className="field" placeholder="New user name" aria-label="New user name" value={n.name} onChange={e => setN({ ...n, name: e.target.value })} /><input className="field" type="password" autoComplete="new-password" placeholder="Password (10+)" aria-label="Password" value={n.password} onChange={e => setN({ ...n, password: e.target.value })} />
      <select className="field" aria-label="Role" value={n.role} onChange={e => setN({ ...n, role: e.target.value })}>{['operator', 'reviewer', 'admin'].map(r => <option key={r}>{r}</option>)}</select><button className="btn primary" disabled={!n.name || n.password.length < 10} onClick={add}>Add user</button></div>
    <Table head={['Name', 'Role']} rows={(data ?? []).map((u: any) => [u.name, <select className="field" aria-label={'Role for ' + u.name} value={u.role} onChange={e => change(u.name, e.target.value)}>{['admin', 'reviewer', 'operator'].map(r => <option key={r}>{r}</option>)}</select>])} /></Page>
}
export function Activity() {
  const { data, error } = useApi('/api/activity'), [q, setQ] = useState('')
  return <Page title="Activity log" note="Latest 200 recorded events." error={error} loading={!data}><input className="field" placeholder="Filter events" aria-label="Filter events" value={q} onChange={e => setQ(e.target.value)} />
    <Table head={['Time', 'Record', 'Event', 'Detail']} rows={(data ?? []).filter((a: any) => `${a.conv} ${a.event} ${a.detail}`.toLowerCase().includes(q.toLowerCase())).map((a: any) => [new Date(a.at).toLocaleString(), a.conv.slice(0, 12), a.event, a.detail])} /></Page>
}
export function Integrations() {
  const { data, error, load } = useApi('/health')
  const yes = (v: boolean) => v ? 'Configured' : 'Not configured'
  return <Page title="Integrations" note="Shows configuration only. It does not test the TMS or AI provider." error={error} loading={!data}>
    <Table head={['Service', 'State']} rows={data ? [['Database', data.database], ['AI provider key', yes(data.llmConfigured)], ['Server TMS key', yes(data.tmsKeyConfigured)]] : []} /><button className="btn" onClick={load}>Check again</button></Page>
}
export function Analytics({ cases }: { cases: Case[] }) {
  const by = (k: 'reason'|'lang') => { const data = cases.map(c => ({ ...c, reason: ndrOf(c) })); return [...new Set(data.map(c => c[k]))].map(v => { const g = data.filter(c => c[k] === v); return [v.replace(/_/g, ' '), g.length, g.filter(c => c.status === 'Requested').length, g.filter(c => c.status === 'Escalated').length, g.filter(c => c.delivery === 'Delivered').length] }) }
  return <Page title="Analytics" note="Counts from dashboard records, including any demo records. Delivered means an operator marked it; it is not courier verified.">
    {(['reason', 'lang'] as const).map(k => <section key={k}><h2>{k === 'reason' ? 'By failure reason' : 'By language'}</h2><Table head={[k === 'reason' ? 'Reason' : 'Language', 'Cases', 'Requested', 'Escalated', 'Delivered']} rows={by(k)} /></section>)}</Page>
}
