// Uses a MOCK TMS. Proves our logic, not the live integration.
import assert from 'node:assert/strict'
import { service } from './server/eval'
import { tmsClient } from './server/tms'
import { transition } from './server/workflow'
import { ingest, validate } from './server/ingest'
import { auth } from './server/auth'
import { day, demo } from './src/engine'
let writes: any[] = [], apply = true, reason = 'CUSTOMER_NOT_REACHABLE'
const state: any = {}
const svc = service(':memory:', () => async (m, path, body) => {
  if (m === 'POST') { writes.push([path, body]); if (apply) state[path] = { path, body }; return {} }
  return path.includes('/ndr') ? { data: [{ reason_code: reason, language: 'english' }] } : { cod_amount: 500, city: 'Pune', timeline: Object.values(state) }
})
let n = 0
const open = async () => (await svc.start('A' + ++n, 'k')).conversation_id
const sunday = new Date(Date.now() + 19800000 + 864e5).getUTCDay() === 0, date = day(sunday ? 2 : 1)
let id = await open()
for (const t of [date, 'evening']) await svc.message(id, t)
assert.equal(writes.length, 0)
await Promise.all([svc.message(id, 'yes'), svc.message(id, 'yes')])
assert.equal(writes.length, 1); assert.match(writes[0][0], /reattempt$/)
apply = false; writes = []; for (const k in state) delete state[k]
id = await open(); for (const t of [date, 'evening']) await svc.message(id, t)
assert.match((await svc.message(id, 'yes'))!.messages[0].text, /human agent/)
apply = true; writes = []; id = await open(); await svc.message(id, 'STOP')
assert.match(writes[0][0], /opt-out$/); assert.deepEqual(await svc.message(id, 'hello'), { messages: [] })
assert.equal(await svc.message('nope', 'x'), null)
let calls = 0; const seen: string[] = []
const c = tmsClient('http://x', 'k', { sleep: async () => {}, fetch: (async (_: any, i: any) => { seen.push(i.headers['idempotency-key']); return ++calls < 3 ? new Response('', { status: 500 }) : new Response('{"ok":1}') }) as typeof fetch })
assert.deepEqual(await c('POST', '/w', {}, 'same'), { ok: 1 }); assert.deepEqual(seen, ['same','same','same'])
apply = true; writes = []; id = await open(); await svc.message(id, 'I want to speak to a human'); await svc.message(id, 'STOP'); assert.match(writes[0][0], /opt-out$/)
svc.replace([{ awb: 'A' } as any]); assert.equal(svc.list().length, 1)
assert.throws(() => svc.replace([{ awb: 'B' }, { awb: 'B' }] as any)); assert.equal(svc.list()[0].awb, 'A')
svc.replace([]); id = await open(); await svc.message(id, 'I want to speak to a human')
let item = svc.queue().find(q => q.id === id)!; assert.equal(item.action, 'Human review'); assert.ok(item.history.length)
assert.equal(await svc.review(id, 'approve', 'called'), 200); assert.equal(await svc.review(id, 'reject', ''), 409)
await svc.message(id, 'STOP'); assert.equal(await svc.review(id, 'approve', ''), 409)
item = svc.queue().find(q => q.id === id)!; assert.equal(item.action, 'Do not contact')
assert.equal(transition('ACTION', 'VERIFICATION'), 'VERIFICATION'); assert.throws(() => transition('OUTREACH', 'COMPLETED')); assert.throws(() => transition('OPTED_OUT', 'OUTREACH'))
assert.deepEqual((await svc.start('A' + n, 'k')).messages, [])
const v = validate('{"awb":"1","reason":"X"}\n{"awb":"1","reason":"X"}\nbad\n{"awb":"2","reason":""}')
assert.deepEqual([v.total, v.uniqueAwbs, v.duplicateRecords, v.badLines, v.missing.reason], [3, 2, 1, [3], 1])
assert.throws(() => ingest('/nonexistent'), /Missing official files/)
const { seed } = await import('./src/data')
svc.replace(seed()); writes = []
let r = (await svc.chatUi('RQ10231', date))!.case; assert.deepEqual(r.msgs.map(m => m.from), ['customer','ai']); assert.equal(r.slots.date, date)
assert.equal(svc.list()[0].wf, 'SLOT_COLLECTION'); assert.equal(writes.length, 0)
await svc.chatUi('RQ10231', 'STOP'); assert.equal(svc.optedOut('RQ10231'), true)
assert.deepEqual((await svc.start('RQ10231', 'k')).messages, [])
svc.replace(seed()); assert.equal((await svc.chatUi('RQ10231'))!.case.msgs.length, 0)
id = (await svc.start('RQ10232', 'k')).conversation_id; await svc.message(id, 'STOP')
assert.equal((await svc.chatUi('RQ10232', 'hello'))!.case.msgs.length, 1)
assert.equal(await svc.chatUi('nope', 'x'), null)
for (const t of ['please stop messaging me', 'stop calling me', 'message mat karo', 'मुझे मैसेज मत करो', 'do not contact me again']) assert.equal(demo(seed()[0], t).intent, 'stop', t)
for (const t of ["please don't cancel", "don't call me before 6 pm", 'cancel mat karo']) assert.notEqual(demo(seed()[0], t).intent, 'stop', t)
const a = auth(svc.db); a.setUser('asha', 'long-password-1', 'reviewer')
assert.equal(a.login('asha', 'wrong-password'), null); const sid = a.login('asha', 'long-password-1')!
assert.equal(a.who(sid)!.role, 'reviewer'); a.logout(sid); assert.equal(a.who(sid), undefined)
assert.throws(() => a.setUser('x', 'short', 'admin'))
{ const { step, demo: d, say } = await import('./src/engine'); const { seed: sd } = await import('./src/data')
  for (const lang of ['English','Hindi','Hinglish','Tamil'] as const) {
    const c = { ...sd()[0], lang, confirm: true, slots: { date: day(1), slot: 'evening' }, msgs: [{ from: 'ai' as const, text: 'x', at: '' }] }
    assert.equal(step(c, d(c, 'Where is my order?'), 'Where is my order?').reply, say(c, 'info') + ' ' + say(c, 'pending', `${day(1)}, evening`))
  }
  const c = { ...sd()[0], msgs: [] as any[] }, first = step(c, d(c, 'hmm'), 'hmm'); c.msgs.push({ from: 'ai', text: first.reply, at: '' })
  assert.equal(step(c, d(c, 'hmm'), 'hmm').status, 'Escalated') }
{ const { ndrOf, seed: sd } = await import('./src/data'); svc.replace(sd()); svc.db.exec('DELETE FROM optout')
  await svc.chatUi('RQ10231', 'Please do not cancel'); const k = svc.list()[0]; assert.equal(k.reason, 'FUTURE_DELIVERY_REQUESTED'); assert.equal(ndrOf(k), 'CUSTOMER_NOT_REACHABLE')
  await svc.chatUi('RQ10231', 'I want a human'); const before = svc.list()[0].msgs.length
  await svc.chatUi('RQ10231', 'Deliver tomorrow evening'); assert.equal(svc.list()[0].msgs.length, before + 1) }
console.log('server tests passed (mock TMS)')

const listed = svc.conversations()
assert.ok(listed.length > 0)
assert.ok(listed.every(c => typeof c.id === 'string' && c.message_count >= 0))
assert.ok(Array.isArray(svc.messages(listed[0].id)))
assert.equal(svc.messages('missing'), null)
