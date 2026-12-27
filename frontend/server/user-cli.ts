import { DatabaseSync } from 'node:sqlite'
import { auth, type Role } from './auth'
const [name = '', role = 'operator'] = process.argv.slice(2)
try { auth(new DatabaseSync(process.env.DB_FILE || 'resq.db')).setUser(name, process.env.NEW_PASSWORD ?? '', role as Role); console.log(`Saved ${role} ${name}`) }
catch (e) { console.error((e as Error).message); process.exitCode = 1 }
