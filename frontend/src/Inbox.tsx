import { assess } from '../server/intel'
import { demo } from './engine'
import { ndrOf } from './data'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Bot, Send } from 'lucide-react'
import { STATUSES, type Case, type Lang, type Msg } from './data'

type Update = (awb: string, f: (c: Case) => Partial<Case>) => void
const Av = ({ n }: { n: string }) => <span className="inline-grid place-items-center size-8 shrink-0 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold">{n.split(' ').map(w => w[0]).join('')}</span>
const Badge = ({ s }: { s: string }) => <span className={`pill ${s}`}>{s}</span>
const msg = (from: Msg['from'], text: string): Msg => ({ from, text, at: new Date().toISOString() })

function Box({ label, onSend, busy }: { label: string; onSend: (s: string) => void; busy?: boolean }) {
  const [v, setV] = useState('')
  return <form className="flex gap-2 min-w-0" onSubmit={e => { e.preventDefault(); if (v.trim() && !busy) { onSend(v.trim()); setV('') } }}>
    <input className="field flex-1" value={v} onChange={e => setV(e.target.value)} placeholder={label} aria-label={label} maxLength={500} />
    <button className="btn primary" aria-label={'Send: ' + label} disabled={!v.trim() || busy}><Send size={16} /></button></form>
}

export function Inbox({ cases, update, chat }: { cases: Case[]; update: Update; chat: (awb: string, text?: string) => Promise<string> }) {
  const { awb } = useParams(), go = useNavigate()
  const c = cases.find(x => x.awb === awb) || cases[0]
  const [q, setQ] = useState(''), [filter, setFilter] = useState('All'), [busy, setBusy] = useState<string[]>([]), [info, setInfo] = useState('AI mode shows after the first reply')
  const end = useRef<HTMLDivElement>(null), pending = busy.includes(c.awb)
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [c.awb, c.msgs.length, pending])
  useEffect(() => { if (awb && c.unread) update(c.awb, () => ({ unread: 0 })) }, [awb, c.unread])
  const act = (p: Partial<Case>, e: string) => update(c.awb, x => ({ ...p, log: [...x.log, e] }))

  async function send(text?: string) {
    const id = c.awb
    setBusy(x => [...x, id])
    try { setInfo(await chat(id, text)) } catch { setInfo('Message not sent: backend error. Please send it again.') }
    setBusy(x => x.filter(i => i !== id))
  }
  const [lang, setLang] = useState('All'), lastSaid = [...(c?.msgs ?? [])].reverse().find(m => m.from === 'customer')?.text
  const list = cases.filter(x => (filter === 'All' || x.status === filter) && (lang === 'All' || x.lang === lang) && `${x.name} ${x.awb} ${x.brand} ${ndrOf(x)} ${x.lang}`.toLowerCase().includes(q.toLowerCase()))

  return <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)_280px] gap-3 p-3">
    <aside className={`card min-w-0 overflow-auto space-y-2 lg:h-[calc(100vh-24px)] ${awb ? 'hidden lg:block' : ''}`}>
      <input className="field w-full" placeholder="Search name, AWB, brand" value={q} onChange={e => setQ(e.target.value)} />
      <select className="field w-full" aria-label="Language filter" value={lang} onChange={e => setLang(e.target.value)}>{['All','English','Hindi','Hinglish','Tamil'].map(s => <option key={s} value={s}>{s === 'All' ? 'All languages' : s}</option>)}</select>
      <select className="field w-full" aria-label="Status filter" value={filter} onChange={e => setFilter(e.target.value)}>{['All', ...STATUSES].map(s => <option key={s}>{s}</option>)}</select>
      {!list.length && <p className="text-sm">No conversations match.</p>}
      {list.map(x => <button key={x.awb} onClick={() => go('/chats/' + x.awb)} className={`flex w-full gap-2 text-left rounded-lg p-2 text-sm ${x.awb === c.awb ? 'bg-indigo-50' : 'hover:bg-slate-50'}`}><Av n={x.name} /><span className="min-w-0 flex-1">
        <b>{x.name}</b>{!!x.unread && <span className="float-right rounded-full bg-emerald-600 text-white text-xs px-2">{x.unread}</span>}
        <span className="block truncate text-slate-600">{x.msgs.at(-1)?.text || 'No messages yet'}</span><span className="block text-xs text-slate-500">{x.awb}, {x.brand}, {x.lang}<br />{x.reason.replace(/_/g, ' ').toLowerCase()}</span><Badge s={x.status} /></span></button>)}</aside>

    <section className={`card min-w-0 flex-col gap-2 h-[calc(100dvh-130px)] lg:h-[calc(100vh-24px)] ${awb ? 'flex' : 'hidden lg:flex'}`}>
      <header className="flex items-center gap-2 border-b border-slate-100 pb-2"><Link to="/chats" className="lg:hidden" aria-label="Back to list"><ArrowLeft size={18} /></Link><Av n={c.name} />
        <div className="min-w-0 flex-1"><b className="block truncate">{c.name}</b><span className="text-xs text-slate-500" role="status">{info}</span></div>
        <select className="field" aria-label="Language" value={c.lang} onChange={e => update(c.awb, () => ({ lang: e.target.value as Lang }))}>{['English','Hindi','Hinglish','Tamil'].map(s => <option key={s}>{s}</option>)}</select></header>
      <div className="wall flex-1 min-h-0 overflow-auto space-y-2 p-3 rounded-lg">
        {!c.msgs.length && <button className="btn" disabled={pending} onClick={() => send()}>Start outreach</button>}
        {c.msgs.map((m, i) => { const out = m.from !== 'customer'; return <div key={i} className={`flex gap-2 items-end ${out ? 'flex-row-reverse' : ''}`}>{m.from === 'ai' ? <Bot size={20} className="text-indigo-600 shrink-0" /> : <Av n={out ? 'Op' : c.name} />}
          <div className={`bubble ${out ? 'out' : ''}`}>{m.text}<div className="text-[10px] text-slate-500 text-right">{new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div></div></div> })}
        {pending && <p className="text-sm animate-pulse">Sending…</p>}<div ref={end} /></div>
      <div className="flex gap-2 overflow-x-auto min-w-0 shrink-0">{['Where is my order?','Deliver tomorrow evening','My address is incorrect','Please do not cancel','I want a human'].map(m => <button key={m} disabled={pending} className="btn whitespace-nowrap" onClick={() => send(m)}>{m}</button>)}</div>
      {c.paused && <p role="status" className="text-sm rounded-md bg-amber-50 text-amber-800 p-2">AI is paused. Customer messages are saved but get no automatic reply until you choose Resume AI.</p>}
      {c.paused && <div key={'op' + c.awb}><Box label="Reply as operator" onSend={t => update(c.awb, x => ({ msgs: [...x.msgs, msg('agent', t)] }))} /></div>}
      <div key={c.awb}><Box label="Type as the customer (simulator)" busy={pending} onSend={send} /></div>
    </section>

    <aside className={`card min-w-0 overflow-auto space-y-3 text-sm break-words lg:col-start-2 xl:col-start-auto xl:h-[calc(100vh-24px)] ${awb ? '' : 'hidden lg:block'}`}>
      <div><b>{c.name}</b> <Badge s={c.status} /><p>{c.phone}<br />{c.address}</p></div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-y border-slate-100 py-3">{[['AWB', c.awb], ['Brand', c.brand], ['COD', '₹' + c.cod.toLocaleString('en-IN')], ['NDR reason', ndrOf(c).replace(/_/g, ' ').toLowerCase()], ['Detected intent (rules)', lastSaid ? demo(c, lastSaid).intent : 'none yet'], ['Next action', assess(c).action], ['TMS action', 'Not sent (simulation)']].map(([k, v]) => <div key={k} className="contents"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}</dl>
      {Object.keys(c.slots).length > 0 && <p><b>Collected</b><br />{Object.entries(c.slots).map(([k, v]) => <span className="block" key={k}>{k}: {v}</span>)}</p>}
      <div className="flex flex-wrap gap-2"><button className="btn" onClick={() => act({ paused: !c.paused, status: c.paused && c.status === 'Escalated' ? 'Active' : c.status }, c.paused ? 'AI resumed' : 'Operator took over')}>{c.paused ? 'Resume AI' : 'Take over'}</button>
        {c.status === 'Closed' || c.status === 'Rescued' ? <button className="btn" onClick={() => act({ status: 'Active', slots: {}, confirm: false, paused: false }, 'Reopened')}>Reopen</button>
          : <button className="btn" onClick={() => act({ status: 'Closed', confirm: false }, 'Closed by operator')}>Close conversation</button>}</div>
      <div><b>Internal notes</b>{c.notes.map((n, i) => <p key={i} className="bg-amber-50 rounded p-2 my-1">{n}</p>)}<div key={'n' + c.awb}><Box label="Add note" onSend={n => update(c.awb, x => ({ notes: [...x.notes, n] }))} /></div></div>
      <div><b>Timeline</b><ol className="mt-2 border-l border-slate-200 space-y-3">{c.log.map((l, i) => <li key={i} className="relative pl-4 before:absolute before:-left-1 before:top-1.5 before:size-2 before:rounded-full before:bg-indigo-600">{l}</li>)}</ol></div></aside></div>
}
