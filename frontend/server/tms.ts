// Client for the Dellivery sandbox TMS: 30 req/min, retry on 429/5xx, idempotent writes.
export type Tms = (method: 'GET'|'POST', path: string, body?: object, idem?: string) => Promise<any>
export function tmsClient(base: string, key: string, o: { fetch?: typeof fetch; sleep?: (ms: number) => Promise<unknown>; stamps?: number[] } = {}): Tms {
  const f = o.fetch ?? fetch, sleep = o.sleep ?? (ms => new Promise(r => setTimeout(r, ms))), stamps = o.stamps ?? []
  return async (method, path, body, idem) => {
    for (let attempt = 1; ; attempt++) {
      while (stamps.length >= 30) { const wait = stamps[0] + 60000 - Date.now(); if (wait > 0) await sleep(wait); stamps.shift() }
      stamps.push(Date.now())
      let r: Response | undefined
      try {
        r = await f(base + path, { method, signal: AbortSignal.timeout(8000), body: body && JSON.stringify(body),
          headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', ...(idem ? { 'idempotency-key': idem } : {}) } })
      } catch { /* timeout or lost response: the same Idempotency-Key makes a retry safe */ }
      if (r?.ok) return r.json()
      if (r && r.status < 500 && r.status !== 429) throw new Error('TMS ' + r.status)
      if (attempt === 4) throw new Error('TMS unavailable')
      await sleep(Number(r?.headers.get('retry-after')) * 1000 || 500 * 2 ** attempt)
    }
  }
}
