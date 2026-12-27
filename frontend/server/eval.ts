import { createHash, randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import type { Case, Lang, Reason } from '../src/data'
import { demo, detectLang, opener, say, step, type U } from '../src/engine'
import { tmsClient, type Tms } from './tms'
import { chat } from './llm'
import { assess } from './intel'
import { transition, type State } from './workflow'

export function service(file: string, makeTms: (key: string) => Tms, env: Record<string,string|undefined> = {}) {
  const db = new DatabaseSync(file), keys = new Map<string,string>(), locks = new Map<string,Promise<unknown>>()
  db.exec(`CREATE TABLE IF NOT EXISTS conv(id TEXT PRIMARY KEY, state TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS optout(awb TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS ui(awb TEXT PRIMARY KEY, pos INTEGER, state TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS audit(at TEXT, conv TEXT, event TEXT, detail TEXT)`)
  const save = (id: string, c: Case) => db.prepare('INSERT OR REPLACE INTO conv VALUES(?,?)').run(id, JSON.stringify(c))
  const log = (id: string, e: string, d = '') => db.prepare('INSERT INTO audit VALUES(?,?,?,?)').run(new Date().toISOString(), id, e, d)
  const msg = (from: 'customer'|'ai', text: string) => ({ from, text, at: new Date().toISOString() })

  const move = (id: string, c: Case, to: State) => {
    const from = (c.wf ?? (c.paused ? 'ESCALATED' : 'SLOT_COLLECTION')) as State
    c.wf = transition(from, to); log(id, 'workflow', `${from} -> ${to}`)
  }

  const optedOut = (awb: string) => !!db.prepare('SELECT 1 FROM optout WHERE awb=?').get(awb)
  const optOut = (awb: string) => db.prepare('INSERT OR IGNORE INTO optout VALUES(?)').run(awb)

  async function start(awb: string, key: string) {
    const tms = makeTms(key), path = encodeURIComponent(awb)
    const s = await tms('GET', `/v1/shipments/${path}`), n = await tms('GET', `/v1/ndr?awb=${path}`)
    // Response field names are not in the public docs: verify these against the sandbox.
    const e = n.data?.[0] ?? n.items?.[0] ?? n.events?.[0] ?? n, x = s.shipment ?? s
    const reason = String(e.reason_code ?? x.reason_code).toUpperCase() as Reason
    if (!['CUSTOMER_NOT_REACHABLE','ADDRESS_ISSUE','FUTURE_DELIVERY_REQUESTED','CUSTOMER_REFUSED','COD_NOT_READY'].includes(reason)) throw new Error('Unknown NDR reason')
    const l = String(e.language ?? x.language ?? '').toLowerCase()
    const lang: Lang = l.startsWith('hinglish') ? 'Hinglish' : l.startsWith('hi') ? 'Hindi' : l.startsWith('ta') ? 'Tamil' : 'English'
    const c: Case = { awb, reason, lang, name: x.customer_name ?? e.customer_name ?? '', phone: '', brand: x.brand ?? '', address: x.city ?? x.address?.city ?? '',
      cod: Number(x.cod_amount ?? x.cod ?? 0), status: 'Active', slots: {}, confirm: false, paused: false, msgs: [], notes: [], log: [], failedAt: new Date().toISOString() }
    const id = randomUUID(), text = opener(c)
    if (optedOut(awb)) {
      Object.assign(c, { status: 'Escalated', paused: true, wf: 'OPTED_OUT', log: ['opted-out'] }); save(id, c); log(id, 'outreach.blocked', 'opted out earlier')
      return { conversation_id: id, messages: [] }
    }
    c.wf = 'OUTREACH'; c.log.push(`Delivery failed: ${reason}`)
    c.msgs.push(msg('ai', text)); keys.set(id, key); save(id, c); log(id, 'conversation.started', awb)
    return { conversation_id: id, messages: [{ text }] }
  }

  async function understand(c: Case, text: string): Promise<U> {
    const local = demo(c, text)
    const [code, out] = await chat(JSON.stringify({ context: { cod: c.cod, reason: c.reason, lang: c.lang, collected: c.slots },
      messages: [...c.msgs.slice(-20), ...(c.msgs.at(-1)?.text === text ? [] : [msg('customer', text)])].map(m => ({ role: m.from === 'customer' ? 'user' : 'assistant', content: m.text.replace(/\+?\d[\d\s-]{8,}\d/g, '[phone]') })) }), env)
    if (code !== 200 || ['stop','human','keep'].includes(local.intent)) return local
    try {
      const raw = (out as { text: string }).text, j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1))
      // The model only classifies. Customer-facing text always comes from templates.
      return { intent: String(j.intent), yes: j.yes === true, no: j.no === true, slots: Object.fromEntries(Object.entries(j.slots ?? {}).filter(([, v]) => typeof v === 'string')) as Record<string,string> }
    } catch { return local }
  }

  /** Writes, then re-reads the shipment. True only if the read shows the change. */
  async function writeBack(id: string, tms: Tms, c: Case, action: string, body: object, proof: string) {
    const url = `/v1/shipments/${encodeURIComponent(c.awb)}`, idem = createHash('sha256').update(c.awb + action + JSON.stringify(body)).digest('hex')
    const read = async () => JSON.stringify(await tms('GET', url)).toLowerCase(), count = (s: string) => s.split(proof.toLowerCase()).length
    let before: string
    try { before = await read() } catch (e) { log(id, 'tms.read_error', String(e)); return false }
    try { await tms('POST', `${url}/${action}`, body, idem) } catch (e) { log(id, 'tms.write_error', String(e)) }
    try {
      const ok = count(await read()) > count(before)
      log(id, ok ? 'tms.verified' : 'tms.unverified', action); return ok
    } catch (e) { log(id, 'tms.verify_error', String(e)); return false }
  }

  async function turn(id: string, text: string) {
    const row = db.prepare('SELECT state FROM conv WHERE id=?').get(id) as { state: string } | undefined
    if (!row) return null
    const c: Case = JSON.parse(row.state), key = keys.get(id) ?? env.TMS_API_KEY
    c.lang = detectLang(text, c.lang); c.msgs.push(msg('customer', text))
    if (optedOut(c.awb) || (demo(c, text).intent !== 'stop' && (c.paused || c.status === 'Closed' || c.status === 'Requested'))) { save(id, c); return { messages: [] } }
    if (!key) throw new Error('TMS key unavailable after restart')
    const u = await understand(c, text)
    if (u.intent === 'stop') { c.log.push('opted-out'); optOut(c.awb); move(id, c, 'OPTED_OUT') } else move(id, c, 'INTENT_DETECTION')
    log(id, 'intent', u.intent)
    const patch = step(c, u, text), tms = makeTms(key)
    let { reply, ...p } = patch
    Object.assign(c, p, { address: c.address })
    let write: [string, object, string] | undefined
    if (u.intent === 'stop') write = ['opt-out', {}, 'opt']
    else if (p.status === 'Closed') write = ['rto', { reason: 'Customer refused' }, 'rto']
    else if (p.status === 'Requested' && c.reason === 'ADDRESS_ISSUE') {
      const { address = '', landmark = '', pincode = '' } = c.slots
      write = ['address', { line1: address, landmark, city: c.address, pincode }, pincode]
    } else if (p.status === 'Requested') {
      const t = c.slots.slot ?? '', slot = /morning|\bam\b|सुबह|காலை/i.test(t) ? 'morning' : /evening|शाम|மாலை/i.test(t) ? 'evening' : /afternoon/i.test(t) ? 'afternoon' : ''
      const date = c.slots.date ?? '', ist = (d: number) => new Date(Date.now() + 19800000 + d * 864e5).toISOString().slice(0, 10)
      if (date >= ist(0) && date <= ist(3) && new Date(date).getUTCDay() !== 0) write = ['reattempt', { date, ...(slot && { slot }), note: t }, date]
      else { move(id, c, 'ELIGIBILITY'); c.status = 'Escalated'; c.paused = true; reply = say(c, 'human'); log(id, 'rule.date_rejected', date) }
    }
    const flow = u.intent !== 'stop'
    if (write && flow) { move(id, c, 'ELIGIBILITY'); move(id, c, 'ACTION') }
    const verified = !write || await writeBack(id, tms, c, ...write)
    if (write && flow) move(id, c, 'VERIFICATION')
    if (!verified) { c.status = 'Escalated'; c.paused = true; reply = flow ? say(c, 'human') : reply }
    if (flow) move(id, c, c.status === 'Escalated' ? 'ESCALATED' : write ? 'COMPLETED' : c.confirm ? 'CONFIRMATION' : 'SLOT_COLLECTION')
    c.msgs.push(msg('ai', reply)); save(id, c); log(id, 'turn', `${u.intent} -> ${c.status}`)
    return { messages: [{ text: reply }] }
  }
  // One message at a time per conversation, so a double send cannot write twice.
  const lock = <R>(id: string, fn: () => R | Promise<R>): Promise<R> => {
    const next = (locks.get(id) ?? Promise.resolve()).catch(() => {}).then(fn); locks.set(id, next); return next
  }
  const message = (id: string, text: string) => lock(id, () => turn(id, text))
  /** Dashboard chat. No TMS writes happen here. Without text it starts outreach. */
  const chatUi = (awb: string, text?: string) => lock('ui:' + awb, async () => {
    const find = () => list().find(x => x.awb === awb), c = find()
    if (!c) return null
    let patch: Partial<Case> = {}, reply: string | undefined, info = 'Rules on server. TMS actions are not sent'
    if (text) { c.lang = detectLang(text, c.lang); c.msgs.push(msg('customer', text)) }
    const stop = !!text && demo(c, text).intent === 'stop'
    if (stop) optOut(awb)
    if (!text) { if (!optedOut(awb) && !c.msgs.length) { reply = opener(c); patch = { status: 'Active' } } }
    else if (stop || (!optedOut(awb) && !c.paused && c.status !== 'Closed')) {
      ({ reply, ...patch } = step(c, await understand(c, text), text))
      if (c.status === 'Pending' && !patch.status) patch.status = 'Active'
    }
    // Re-read: a whole-list save may have landed while the model was answering.
    const all = list(), now = all.find(x => x.awb === awb)!
    if (text) now.msgs.push(msg('customer', text))
    if (stop || (!now.paused && now.status !== 'Closed')) {
      Object.assign(now, patch, { lang: c.lang }); if (reply) now.msgs.push(msg('ai', reply))
    }
    if (optedOut(awb)) { Object.assign(now, { paused: true, status: 'Escalated' }); if (!now.log.includes('opted-out')) now.log.push('opted-out') }
    now.wf = optedOut(awb) ? 'OPTED_OUT' : now.paused ? 'ESCALATED' : now.confirm ? 'CONFIRMATION' : ['Requested','Closed','Rescued'].includes(now.status) ? 'COMPLETED' : 'SLOT_COLLECTION'
    replace(all); log(awb, 'workflow', now.wf)
    return { case: now, info }
  })

  const queue = () => [...(db.prepare('SELECT id, state FROM conv').all() as { id: string; state: string }[]).map(r => ({ id: r.id, source: 'api', c: JSON.parse(r.state) as Case })),
    ...list().map(c => ({ id: c.awb, source: 'dashboard', c }))].map(({ id, source, c }) => ({ id, source, awb: c.awb, status: c.status, msgs: c.msgs, notes: c.notes, ...assess(c),
      history: db.prepare('SELECT at, event, detail FROM audit WHERE conv=? ORDER BY rowid').all(id) })).sort((a, b) => b.score - a.score)
  /** Approve hands the chat back to the AI; reject closes it. Neither writes to the TMS. */
  const review = (id: string, action: 'approve'|'reject'|'note', note: string, by = 'system') => lock(id, () => {
    const row = db.prepare('SELECT state FROM conv WHERE id=?').get(id) as { state: string } | undefined
    if (!row) return 404
    const c: Case = JSON.parse(row.state)
    if (action !== 'note' && (c.status !== 'Escalated' || (action === 'approve' && c.log.includes('opted-out')))) return 409
    if (note) c.notes.push(note)
    if (action === 'approve') Object.assign(c, { status: 'Active', paused: false, confirm: false, slots: {} })
    if (action === 'reject') c.status = 'Closed'
    if (action !== 'note') move(id, c, action === 'approve' ? 'OUTREACH' : 'COMPLETED')
    save(id, c); log(id, 'review.' + action, `${by}: ${note}`); return 200
  })
  const list = (): Case[] => (db.prepare('SELECT state FROM ui ORDER BY pos').all() as { state: string }[]).map(r => JSON.parse(r.state))
  function replace(cases: Case[]) {
    db.exec('BEGIN')
    try {
      db.exec('DELETE FROM ui'); const ins = db.prepare('INSERT INTO ui VALUES(?,?,?)')
      cases.forEach((c, i) => ins.run(c.awb, i, JSON.stringify(c))); log('ui', 'cases.saved', String(cases.length)); db.exec('COMMIT')
    } catch (e) { db.exec('ROLLBACK'); throw e }
  }
  // Evaluation reads only API conversations, never dashboard demo records.
  const conversations = () => (db.prepare('SELECT id, state FROM conv ORDER BY rowid').all() as { id: string; state: string }[]).map(({ id, state }) => {
    const c: Case = JSON.parse(state)
    return { id, awb: c.awb, reason: c.reason, language: c.lang, status: c.status, workflow: c.wf, message_count: c.msgs.length }
  })
  const messages = (id: string) => {
    const row = db.prepare('SELECT state FROM conv WHERE id=?').get(id) as { state: string } | undefined
    return row ? (JSON.parse(row.state) as Case).msgs : null
  }
  return { start, message, chatUi, optedOut, queue, review, list, replace, conversations, messages, db }
}
