// Run on your machine. Creates a sandbox tenant and test NDR, then prints field names only.
const base = 'https://d2fx6o52qv8n2b.cloudfront.net'
const call = async (path, body, key) => { const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(key && { authorization: 'Bearer ' + key }) }, body: body && JSON.stringify(body) }); console.log(path.split('?')[0], r.status); return r.json() }
const shape = v => Array.isArray(v) ? [shape(v[0])] : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)])) : typeof v
const t = await call('/v1/sandbox/tenants', { name: 'resq-check' }); console.log(shape(t))
const key = t.api_key ?? t.key ?? t.token
if (!key) process.exit(1)
const n = await call('/v1/sandbox/ndr', { reason_code: 'CUSTOMER_NOT_REACHABLE', language: 'english', customer_name: 'Test' }, key); console.log(shape(n))
const awb = n.awb ?? n.shipment?.awb
if (awb) for (const p of [`/v1/ndr?awb=${awb}`, `/v1/shipments/${awb}`]) console.log(shape(await call(p, null, key)))
