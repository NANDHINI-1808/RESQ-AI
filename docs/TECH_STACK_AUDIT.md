# Tech stack audit

## Stack
React 18.3, TypeScript 5.6, Vite 6, Tailwind 4, React Router 6, Recharts 2, Lucide. Exact versions are in package-lock.json. State: browser LocalStorage. API: one LLM proxy (dev middleware and `api/chat.ts`). Tests: one assert script.

## Works (baseline: tests and build passed before changes)
Inbox with take-over, notes, language override; rule-based and optional LLM understanding; code-controlled status changes; NDR queue; shipments search and CSV; RTO estimate.

## Partial
- Languages: script and keyword detection only; no Tanglish.
- LLM: one provider call, falls back to pattern matching.
- NDR actions are local only. "COD ready" just logs; "Mark delivered" is unverified operator input.

## Missing (at audit)
Backend, database, auth/roles, evaluation APIs, TMS integration, dataset ingestion, evaluation lab, risk engine, workflow view, review queue, brands, reminders, integrations, activity logs, users.

## Problems
- Dates use local time, not IST, and allow any future day; the TMS allows today to +3, no Sunday.
- `api/chat.ts` checks Origin only, which is not authentication.
- `tsc` covers `src` only, so server code is not type-checked.
- One 609 kB JS chunk.

## New dependencies
None. The backend uses `node:http` and `node:sqlite` (Node 22.13+).

## Plan
1. Evaluation API, persistence, TMS adapter (this pass). 2. Dataset ingestion. 3. Auth and move the UI onto the API. 4. UI upgrade and remaining modules.
