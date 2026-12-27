import { useEffect, useState } from 'react'

export function Review() {
  const [items, setItems] = useState<any[]>(), [msg, setMsg] = useState(''), [note, setNote] = useState<Record<string,string>>({}), [all, setAll] = useState(false)
  const load = () => fetch('/api/review').then(r => r.ok ? r.json() : Promise.reject()).then(setItems, () => setMsg('Cannot load the queue. Check that the backend is running.'))
  useEffect(() => { load() }, [])
  async function act(id: string, action: string) {
    const r = await fetch('/api/review/' + id, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, note: note[id] ?? '' }) }).catch(() => null)
    setMsg(r?.ok ? 'Saved' : r?.status === 403 ? 'Your role cannot approve or reject' : r?.status === 409 ? 'Not allowed for this case' : 'Could not save')
    if (r?.ok) { setNote(n => ({ ...n, [id]: '' })); load() }
  }
  const rows = items?.filter(i => all || i.status === 'Escalated')
  return <div className="p-6 space-y-3"><h1>Review and risk</h1><p className="text-sm text-slate-500">Rule-based scores, not a trained model. Approve returns a chat to the AI, reject closes it. Neither changes the TMS.</p>
    <div className="flex flex-wrap gap-3 text-sm items-center"><label><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} /> Show all cases</label><button className="btn" onClick={load}>Refresh</button><span role="status">{msg}</span></div>
    {!items && !msg && <p>Loading…</p>}{rows && !rows.length && <p className="empty">Nothing is waiting for review. Tick “Show all cases” to see risk scores.</p>}
    {rows?.map(i => <details className="card text-sm" key={i.source + i.id}><summary className="cursor-pointer"><b>{i.awb}</b>, {i.priority} risk ({i.score}/100), {i.status}: {i.action}</summary>
      <p className="my-2">{i.why}. Factors: {i.factors.map((f: [string, number]) => `${f[0]} +${f[1]}`).join(', ')}. Score-weighted RTO cost: ₹{i.weightedCost}.</p>
      {i.msgs.map((m: any, k: number) => <p key={k}><b>{m.from}:</b> {m.text}</p>)}
      {i.notes.map((n: string, k: number) => <p key={k} className="bg-amber-50 rounded p-2 my-1">{n}</p>)}
      <ul className="list-disc pl-4 my-2 text-xs">{i.history.map((h: any, k: number) => <li key={k}>{new Date(h.at).toLocaleString()}: {h.event} {h.detail}</li>)}</ul>
      {i.source === 'dashboard' ? <a className="btn" href={'#/chats/' + i.awb}>Open chat</a> : <div className="flex flex-wrap gap-2"><input className="field flex-1" placeholder="Note" value={note[i.id] ?? ''} onChange={e => setNote({ ...note, [i.id]: e.target.value })} />
        <button className="btn" disabled={!note[i.id]} onClick={() => act(i.id, 'note')}>Add note</button>{i.status === 'Escalated' && <><button className="btn primary" onClick={() => act(i.id, 'approve')}>Approve</button><button className="btn" onClick={() => act(i.id, 'reject')}>Reject</button></>}</div>}</details>)}</div>
}
