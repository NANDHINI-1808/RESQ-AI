// Schema-agnostic validation: makes no assumption about official field names beyond awb/reason/lang substrings.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
export const FILES = ['ndr_events.jsonl', 'sample_conversations.jsonl']
export function validate(text: string) {
  const rows: Record<string, unknown>[] = [], badLines: number[] = []
  text.split('\n').forEach((l, i) => { if (!l.trim()) return; try { const v = JSON.parse(l); if (!v || typeof v !== 'object' || Array.isArray(v)) throw 0; rows.push(v) } catch { badLines.push(i + 1) } })
  const fields = [...new Set(rows.flatMap(Object.keys))], awbKey = fields.find(f => /^awb/i.test(f))
  const count = (vals: unknown[]) => vals.reduce<Record<string, number>>((a, v) => (a[String(v)] = (a[String(v)] ?? 0) + 1, a), {})
  const awbs = awbKey ? rows.map(r => r[awbKey]).filter(Boolean) : []
  return { total: rows.length, badLines, awbField: awbKey ?? null, uniqueAwbs: new Set(awbs).size, repeatedAwbs: awbs.length - new Set(awbs).size,
    duplicateRecords: rows.length - new Set(rows.map(r => JSON.stringify(r))).size,
    missing: Object.fromEntries(fields.map(f => [f, rows.filter(r => r[f] == null || r[f] === '').length]).filter(x => x[1])),
    distributions: Object.fromEntries(fields.filter(f => /reason|lang/i.test(f)).map(f => [f, count(rows.map(r => r[f]))])) }
}
export function ingest(dir: string) {
  const absent = FILES.filter(f => !existsSync(join(dir, f)))
  if (absent.length) throw new Error(`Missing official files in ${dir}: ${absent.join(', ')}`)
  return Object.fromEntries(FILES.map(f => [f, validate(readFileSync(join(dir, f), 'utf8'))]))
}
