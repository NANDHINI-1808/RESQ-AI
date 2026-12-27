// Real HTTP against the real server and a SQLite file, with a restart. The TMS here is a local MOCK.
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { rmSync } from 'node:fs'
const db = 'node_modules/.smoke.db', base = 'http://127.0.0.1:8799'; rmSync(db, { force: true })
const writes = [], tms = createServer((q, r) => { if (q.method === 'POST') writes.push(q.url); r.end(JSON.stringify(q.url.includes('/ndr') ? { data: [{ reason_code: 'CUSTOMER_NOT_REACHABLE' }] } : { log: writes })) }).listen(8798)
const env = { ...process.env, PORT: '8799', DB_FILE: db, TMS_BASE_URL: 'http://127.0.0.1:8798', ADMIN_USER: 'smoke', ADMIN_PASSWORD: 'smoke-password-1' }
let server, cookie = '', rev = '', last = ''
const start = async () => { server = spawn('node', ['node_modules/.api.mjs'], { env, stdio: 'ignore' }); for (let i = 0; i < 50; i++) { try { await fetch(base + '/health'); return } catch { await new Promise(r => setTimeout(r, 100)) } } throw new Error('server did not start') }
const stop = () => new Promise(r => { server.once('exit', r); server.kill() })
let failed = 0
const check = async (label, want, path, method = 'GET', body) => {
  const r = await fetch(base + path, { method, headers: { cookie, 'x-rev': rev, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }), text = await r.text()
  if (r.headers.get('x-rev')) { last = rev; rev = r.headers.get('x-rev') }
  if (r.status !== want) failed++
  console.log(r.status === want ? 'PASS' : 'FAIL', label, r.status, path === '/health' ? text : '')
  return { r, data: JSON.parse(text || '{}') }
}
await start()
await check('health', 200, '/health')
await check('dashboard needs sign-in', 401, '/api/cases')
await check('wrong password', 401, '/api/login', 'POST', { name: 'smoke', password: 'nope' })
cookie = (await check('login', 200, '/api/login', 'POST', { name: 'smoke', password: env.ADMIN_PASSWORD })).r.headers.get('set-cookie').split(';')[0]
await check('session', 200, '/api/me')
await check('load shipments', 200, '/api/cases')
await check('save shipment', 200, '/api/cases', 'PUT', [{ awb: 'S1', reason: 'ADDRESS_ISSUE', lang: 'English', status: 'Pending', slots: {}, msgs: [], log: [], notes: [], cod: 0 }])
await check('dashboard chat', 200, '/api/cases/S1/messages', 'POST', { text: 'hello' })
const fresh = rev; rev = 'stale'; await check('stale save refused', 409, '/api/cases', 'PUT', []); rev = fresh
await check('review queue', 200, '/api/review')
await check('eval bad request', 400, '/api/eval/conversations', 'POST', {})
await check('eval list signed in', 200, '/api/eval/conversations')
const mine = cookie; cookie = ''
await check('eval list needs sign-in', 401, '/api/eval/conversations')
await check('register', 201, '/api/register', 'POST', { name: 'newop', password: 'operator-pass-1' })
await check('duplicate name', 409, '/api/register', 'POST', { name: 'newop', password: 'operator-pass-1' })
cookie = (await check('new user login', 200, '/api/login', 'POST', { name: 'newop', password: 'operator-pass-1' })).r.headers.get('set-cookie').split(';')[0]
await check('operator blocked from users', 403, '/api/users')
await check('operator blocked from activity', 403, '/api/activity')
await check('logout', 200, '/api/logout', 'POST')
await check('logged out', 401, '/api/me')
cookie = mine
await check('admin lists users', 200, '/api/users')
await check('admin changes role', 200, '/api/users', 'POST', { name: 'newop', role: 'reviewer' })
await check('activity log', 200, '/api/activity')
const id = (await check('eval start', 200, '/api/eval/conversations', 'POST', { awb: 'S2', tms_api_key: 'mock' })).data.conversation_id
await check('eval message', 200, `/api/eval/conversations/${id}/messages`, 'POST', { text: 'STOP' })
await check('eval unknown id', 404, '/api/eval/conversations/none/messages', 'POST', { text: 'hi' })
await stop(); await start()
await check('session survives restart', 200, '/api/me')
const kept = (await check('shipments survive restart', 200, '/api/cases')).data
if (kept[0]?.msgs.length !== 2) { failed++; console.log('FAIL messages lost') } else console.log('PASS messages survive restart')
await check('eval conversation survives restart', 200, `/api/eval/conversations/${id}/messages`, 'POST', { text: 'hi' })
await stop(); tms.close(); rmSync(db, { force: true })
console.log(failed ? `${failed} FAILED` : 'ALL PASSED (mock TMS)'); process.exitCode = failed ? 1 : 0
