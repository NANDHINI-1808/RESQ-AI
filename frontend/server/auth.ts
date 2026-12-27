import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
export const ROLES = ['admin','reviewer','operator'] as const
export type Role = typeof ROLES[number]
export function auth(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY, salt TEXT, hash TEXT, role TEXT);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, name TEXT, expires INTEGER)`)
  const sha = (t: string) => createHash('sha256').update(t).digest('hex')
  return {
    /** Creates or resets a user, and ends that user's sessions. */
    setUser(name: string, password: string, role: Role) {
      if (!/^[\w.-]{2,40}$/.test(name) || password.length < 10 || !ROLES.includes(role)) throw new Error('Name 2-40 characters, password 10+, role admin|reviewer|operator')
      const salt = randomBytes(16).toString('hex')
      db.prepare('INSERT OR REPLACE INTO users VALUES(?,?,?,?)').run(name, salt, scryptSync(password, salt, 32).toString('hex'), role)
      db.prepare('DELETE FROM sessions WHERE name=?').run(name)
    },
    /** Public registration never grants privileged roles or replaces users. */
    register(name: string, password: string) {
      if (!/^[\w.-]{2,40}$/.test(name) || password.length < 10 || password.length > 128) return false
      const salt = randomBytes(16).toString('hex')
      const result = db.prepare('INSERT OR IGNORE INTO users VALUES(?,?,?,?)').run(name, salt, scryptSync(password, salt, 32).toString('hex'), 'operator')
      return result.changes === 1
    },
    login(name: string, password: string) {
      const u = db.prepare('SELECT * FROM users WHERE name=?').get(name) as { salt: string; hash: string } | undefined
      const h = scryptSync(password, u?.salt ?? 'none', 32)
      if (!u || !timingSafeEqual(h, Buffer.from(u.hash, 'hex'))) return null
      const token = randomBytes(32).toString('hex')
      db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(sha(token), name, Date.now() + 8 * 36e5)
      return token
    },
    who: (token: string) => db.prepare('SELECT u.name, u.role FROM sessions s JOIN users u ON u.name=s.name WHERE s.token=? AND s.expires>?').get(sha(token), Date.now()) as { name: string; role: Role } | undefined,
    logout: (token: string) => { db.prepare('DELETE FROM sessions WHERE token=?').run(sha(token)) },
  }
}
