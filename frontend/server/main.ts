import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { auth } from './auth'
import { service } from './eval'
import { tmsClient } from './tms'
const base = process.env.TMS_BASE_URL || 'https://d2fx6o52qv8n2b.cloudfront.net', stamps = new Map<string, number[]>()
const s = service(process.env.DB_FILE || 'resq.db', key => {
  if (!stamps.has(key)) stamps.set(key, [])
  return tmsClient(base, key, { stamps: stamps.get(key) })
}, process.env)
const users = auth(s.db)
// First start only: creates the admin from the environment, so hosts without a shell work.
const userCount = () => (s.db.prepare('SELECT COUNT(*) n FROM users').get() as { n: number }).n
if (!s.db.prepare("SELECT 1 FROM users WHERE role='admin'").get() && process.env.ADMIN_USER && process.env.ADMIN_PASSWORD) users.setUser(process.env.ADMIN_USER, process.env.ADMIN_PASSWORD, 'admin')
console.log(s.db.prepare("SELECT name FROM users WHERE role='admin'").all().map((u: any) => u.name).join(', ').replace(/^(.+)$/, 'Admin accounts: $1') || 'No admin exists. Set ADMIN_USER and ADMIN_PASSWORD in frontend/.env.local, then restart.')
// Revision of the dashboard records: a save based on older data is refused.
const rev = () => createHash('sha1').update(JSON.stringify(s.list())).digest('hex')
const hits = new Map<string, number[]>()
createServer(async (req, res) => {
  const send = (code: number, body: object) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)) }
  try {
    if (req.method === 'GET' && req.url === '/health') {
      try {
        s.db.prepare('SELECT COUNT(*) FROM conv').get()
        return send(200, { status: 'ok', database: 'connected', usersConfigured: userCount() > 0, llmConfigured: !!process.env.LLM_API_KEY, tmsKeyConfigured: !!process.env.TMS_API_KEY })
      } catch { return send(503, { status: 'error', database: 'unavailable' }) }
    }
    const ip = req.socket.remoteAddress ?? '', recent = (hits.get(ip) ?? []).filter(t => t > Date.now() - 60000)
    if (recent.length >= 120) return send(429, { error: 'Rate limited' })
    hits.set(ip, [...recent, Date.now()])
    const rv = req.url?.match(/^\/api\/review(?:\/([\w-]+))?$/)
    const cm = req.url?.match(/^\/api\/cases\/([\w-]+)\/messages$/)
    const json = async (max: number) => { let body = ''; for await (const c of req) { body += c; if (body.length > max) return undefined } try { return JSON.parse(body) } catch { return undefined } }
    const token = req.headers.cookie?.match(/(?:^|;\s*)sid=([a-f0-9]{64})/)?.[1] ?? '', cookie = (v: string, age: number) => res.setHeader('set-cookie', `sid=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${process.env.SECURE_COOKIE ? '; Secure' : ''}`)
    if (req.url === '/api/register' && req.method === 'POST') {
      if (process.env.ALLOW_REGISTRATION === '0') return send(403, { error: 'Registration is closed' })
      const tries = (hits.get('register:' + ip) ?? []).filter(t => t > Date.now() - 60000)
      if (tries.length >= 5) return send(429, { error: 'Too many attempts' })
      hits.set('register:' + ip, [...tries, Date.now()])
      const v = await json(2000)
      if (typeof v?.name !== 'string' || typeof v?.password !== 'string' || !/^[\w.-]{2,40}$/.test(v.name) || v.password.length < 10 || v.password.length > 128) return send(400, { error: 'Use a 2–40 character name and a 10–128 character password' })
      if (!users.register(v.name, v.password)) return send(409, { error: 'Name already taken' })
      const sid = users.login(v.name, v.password)
      if (!sid) return send(500, { error: 'Could not sign in' })
      cookie(sid, 28800); return send(201, {})
    }
    if (req.url === '/api/login' && req.method === 'POST') {
      const tries = (hits.get('login:' + ip) ?? []).filter(t => t > Date.now() - 60000)
      if (tries.length >= 10) return send(429, { error: 'Too many attempts' })
      hits.set('login:' + ip, [...tries, Date.now()])
      const v = await json(2000), sid = typeof v?.name === 'string' && typeof v?.password === 'string' ? users.login(v.name, v.password) : null
      if (!sid) return send(401, { error: 'Wrong name or password' })
      cookie(sid, 28800); return send(200, {})
    }
    if (req.url === '/api/activity' || req.url === '/api/users' || req.url === '/api/me' || req.url === '/api/logout' || req.url === '/api/cases' || rv || cm) {
      const user = users.who(token)
      if (!user) return send(401, { error: 'Sign in required' })
      if (req.url === '/api/me') return send(200, user)
      if (req.url === '/api/activity') {
        if (user.role === 'operator') return send(403, { error: 'Reviewer role required' })
        return send(200, s.db.prepare('SELECT at, conv, event, detail FROM audit ORDER BY rowid DESC LIMIT 200').all())
      }
      if (req.url === '/api/users') {
        if (user.role !== 'admin') return send(403, { error: 'Admin role required' })
        if (req.method === 'GET') return send(200, s.db.prepare('SELECT name, role FROM users ORDER BY name').all())
        const v = await json(500)
        if (req.method === 'POST' && typeof v?.password === 'string') {
          if (!['admin','reviewer','operator'].includes(v.role) || typeof v.name !== 'string') return send(400, { error: 'Invalid user' })
          if (!users.register(v.name, v.password)) return send(409, { error: 'Name taken, or name/password not allowed' })
          s.db.prepare('UPDATE users SET role=? WHERE name=?').run(v.role, v.name)
          s.db.prepare('INSERT INTO audit VALUES(?,?,?,?)').run(new Date().toISOString(), 'users', 'user.created', `${user.name}: ${v.name} (${v.role})`)
          return send(201, {})
        }
        if (req.method !== 'POST' || !['admin','reviewer','operator'].includes(v?.role) || typeof v?.name !== 'string' || v.name === user.name) return send(400, { error: 'Invalid change' })
        if (!s.db.prepare('UPDATE users SET role=? WHERE name=?').run(v.role, v.name).changes) return send(404, { error: 'Unknown user' })
        s.db.prepare('DELETE FROM sessions WHERE name=?').run(v.name)
        s.db.prepare('INSERT INTO audit VALUES(?,?,?,?)').run(new Date().toISOString(), 'users', 'role.changed', `${user.name}: ${v.name} -> ${v.role}`)
        return send(200, {})
      }
      if (req.url === '/api/logout') { users.logout(token); cookie('', 0); return send(200, {}) }
      if (cm && req.headers['x-rev'] !== rev()) return send(409, { error: 'Records changed. Reload.' })
      if (cm) {
        if (req.method !== 'POST') return send(405, { error: 'Method not allowed' })
        let body = ''; for await (const c of req) { body += c; if (body.length > 5000) return send(413, { error: 'Too large' }) }
        let v: any; try { v = JSON.parse(body) } catch { return send(400, { error: 'Invalid JSON' }) }
        if (v?.text !== undefined && typeof v.text !== 'string') return send(400, { error: 'Invalid text' })
        const out = await s.chatUi(cm[1], v?.text?.trim() || undefined); res.setHeader('x-rev', rev()); return out ? send(200, out) : send(404, { error: 'Unknown shipment' })
      }
      if (rv) {
        if (req.method === 'GET' && !rv[1]) return send(200, s.queue())
        if (req.method !== 'POST' || !rv[1]) return send(405, { error: 'Method not allowed' })
        let body = ''; for await (const c of req) { body += c; if (body.length > 5000) return send(413, { error: 'Too large' }) }
        let v: any; try { v = JSON.parse(body) } catch { return send(400, { error: 'Invalid JSON' }) }
        if (!['approve','reject','note'].includes(v?.action)) return send(400, { error: 'Invalid action' })
        if (v.action !== 'note' && user.role === 'operator') return send(403, { error: 'Reviewer role required' })
        return send(await s.review(rv[1], v.action, String(v.note ?? '').slice(0, 500), user.name), {})
      }
      if (req.method === 'GET') { res.setHeader('x-rev', rev()); return send(200, s.list()) }
      if (req.method !== 'PUT') return send(405, { error: 'Method not allowed' })
      let body = ''; for await (const c of req) { body += c; if (body.length > 5e6) return send(413, { error: 'Too large' }) }
      let v: any; try { v = JSON.parse(body) } catch { return send(400, { error: 'Invalid JSON' }) }
      if (!Array.isArray(v) || !v.every(c => typeof c?.awb === 'string' && c.slots && c.msgs && c.log && c.reason) || new Set(v.map(c => c.awb)).size !== v.length) return send(400, { error: 'Invalid cases' })
      if (req.headers['x-rev'] !== rev()) return send(409, { error: 'Records changed. Reload.' })
      s.replace(v); res.setHeader('x-rev', rev()); return send(200, { saved: v.length })
    }
    const m = req.url?.match(/^\/api\/eval\/conversations(?:\/([\w-]+)\/messages)?$/)
    if (req.method === 'GET' && m) {
      if (!users.who(req.headers.cookie?.match(/(?:^|;\s*)sid=([a-f0-9]{64})/)?.[1] ?? '')) return send(401, { error: 'Sign in required' })
      if (!m[1]) return send(200, s.conversations())
      const messages = s.messages(m[1])
      return messages ? send(200, messages) : send(404, { error: 'Unknown conversation' })
    }
    if (req.method !== 'POST' || !m) return send(404, { error: 'Not found' })
    let raw = ''; for await (const c of req) { raw += c; if (raw.length > 20000) return send(413, { error: 'Too large' }) }
    let b: any; try { b = JSON.parse(raw) } catch { return send(400, { error: 'Invalid JSON' }) }
    if (m[1]) {
      if (typeof b?.text !== 'string' || !b.text.trim()) return send(400, { error: 'text required' })
      const out = await s.message(m[1], b.text); return out ? send(200, out) : send(404, { error: 'Unknown conversation' })
    }
    if (typeof b?.awb !== 'string' || typeof b?.tms_api_key !== 'string') return send(400, { error: 'awb and tms_api_key required' })
    send(200, await s.start(b.awb, b.tms_api_key))
  } catch { send(502, { error: 'Upstream failure' }) }
}).listen(Number(process.env.PORT) || 8787, process.env.HOST || '127.0.0.1', () => console.log('RESQ eval API ready'))
