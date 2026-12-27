import { createContext, useState, type ReactNode } from 'react'
import { useEffect } from 'react'

export const UserCtx = createContext<{ name: string; role: string; signOut: () => void } | null>(null)

export function Login({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<{ name: string; role: string } | null>(), [f, setF] = useState({ name: '', password: '' }), [err, setErr] = useState(''), [register, setRegister] = useState(false), [busy, setBusy] = useState(false)
  const me = () => fetch('/api/me').then(async r => { if (r.status === 404 || r.status >= 500) setErr('The backend is not connected, so sign-in is unavailable.'); setUser(r.ok ? await r.json() : null) }, () => { setUser(null); setErr('Cannot reach the backend. Run npm run api.') })
  useEffect(() => { me() }, [])
  if (user === undefined) return <p className="p-6" role="status">Loading…</p>
  if (!user) return <form className="card max-w-sm mx-auto mt-24 space-y-3" onSubmit={async e => { e.preventDefault(); if (busy) return; setErr(''); setBusy(true)
      const r = await fetch(register ? '/api/register' : '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(f) }).catch(() => null)
      setBusy(false); if (r?.ok) me(); else setErr(r?.status === 409 ? 'Name already taken' : r?.status === 400 ? 'Use a 2–40 character name (letters, numbers, _, . or -) and a password of 10–128 characters.' : r?.status === 401 ? 'Wrong name or password' : r?.status === 429 ? 'Too many attempts. Wait a minute.' : 'Cannot reach the backend') }}>
    <h1 className="text-xl font-semibold">{register ? 'Create RESQ AI account' : 'Sign in to RESQ AI'}</h1>
    <input className="field w-full" placeholder="Name" autoComplete="username" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
    <input className="field w-full" type="password" placeholder="Password" autoComplete={register ? "new-password" : "current-password"} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
    {register && <p className="text-sm">New accounts have operator access. Password: 10–128 characters.</p>}
    <button className="btn primary w-full" disabled={busy}>{register ? 'Create account' : 'Sign in'}</button>
    <button type="button" className="btn w-full" disabled={busy} onClick={() => { setRegister(!register); setErr(''); setF({ name: '', password: '' }) }}>{register ? 'Already have an account? Sign in' : 'Create an account'}</button><p role="alert" className="text-sm text-red-600">{err}</p></form>
  return <UserCtx.Provider value={{ ...user, signOut: () => { fetch('/api/logout', { method: 'POST' }).then(() => location.reload()) } }}>{children}</UserCtx.Provider>
}
