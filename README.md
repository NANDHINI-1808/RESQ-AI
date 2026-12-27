# RESQ AI
NDR recovery prototype: React UI, Node backend, SQLite. Needs Node 22.13+.

## Run
    cd frontend
    npm install
Optional settings in `frontend/.env.local`: `LLM_API_URL`, `LLM_API_KEY`, `LLM_MODEL`, `TMS_API_KEY`.

Create the first user (Windows CMD, inside `frontend`; password 10+ characters):

    set NEW_PASSWORD=choose-a-long-password
    npm run user -- yourname admin
    set NEW_PASSWORD=

Then:

    npm run api     # terminal 1
    npm run dev     # terminal 2, http://localhost:5173

Roles: admin and reviewer can approve or reject; operator cannot.

## Commands
`npm test`, `npm run build`, `npm run ingest` (validates official files in `frontend/data/`), `node live-check.mjs` (sandbox field shapes).

## Behaviour
- Dashboard chat runs on the backend and never writes to the TMS. Evaluation API conversations do.
- The model only classifies messages; replies come from templates.
- Sign-in uses scrypt password hashes and 8-hour HttpOnly sessions. Set `SECURE_COOKIE=1` behind HTTPS.

Status and limits: `docs/BUILD_STATUS.md`.

## Submission status
See `docs/BUILD_STATUS.md`, `docs/FINAL_SUBMISSION_CHECKLIST.md` and
`docs/TECHNICAL_WALKTHROUGH.md`. This archive is not yet production-certified.

Evaluation reads: GET `/api/eval/conversations` returns an array of API conversation
summaries; GET `/api/eval/conversations/{id}/messages` returns message objects
(`from`, `text`, `at`). Unknown IDs return 404. The official evaluator schema
was not supplied; confirm compatibility before submission. Dashboard records
are excluded from these reads. Evaluation writes remain POST routes.

## Accounts
Anyone can create an operator account in the UI; set `ALLOW_REGISTRATION=0` to close this. For the first admin, set `ADMIN_USER` and `ADMIN_PASSWORD` in `frontend/.env.local` before the first start.

## Admin access
Put `ADMIN_USER=` and `ADMIN_PASSWORD=` (10+ characters) in `frontend/.env.local` and restart `npm run api`. If no admin exists, that account is created, or has its password reset and becomes admin. Then add users in Team and users.

## Demo mode
There is no sign-in screen. Without a valid backend session the app opens in demo mode: sample data stays in this browser and replies come from the rule engine. Backend login APIs and role checks are unchanged, so backend data and admin pages are not reachable from this interface unless a session already exists.

Netlify: base `frontend`, command `npm run build && node netlify-redirects.mjs`, publish `dist` (set by `netlify.toml`). Leave `BACKEND_URL` unset for a demo-only site.
