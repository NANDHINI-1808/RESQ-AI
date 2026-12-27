import { ingest } from './ingest'
try { console.log(JSON.stringify(ingest(process.argv[2] || 'data'), null, 2)) } catch (e) { console.error((e as Error).message); process.exitCode = 1 }
