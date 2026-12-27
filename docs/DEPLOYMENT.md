# Deployment

## Frontend (Netlify)
`netlify.toml` sets base `frontend`, command `npm run build && node netlify-redirects.mjs`, publish `dist`, Node 22.

1. Commit `netlify.toml` at the repository root (the folder holding `frontend/`) and push.
2. Netlify: Site configuration, Environment variables: add `BACKEND_URL` (for example `https://your-api.example.com`) once the backend exists.
3. Deploys: Trigger deploy, Clear cache and deploy site.

Without Git: run `npm ci` and `npm run build` in `frontend`, then drag `frontend/dist` onto Deploys. That method has no backend proxy unless you first run `set BACKEND_URL=...` and `node netlify-redirects.mjs`.

## Backend (Render)
1. Push the repository, including `render.yaml`.
2. Render dashboard: New, Blueprint, pick the repository. The disk needs a paid plan; check current pricing.
3. Enter `ADMIN_USER` and `ADMIN_PASSWORD` (10+ characters) when asked. The admin is created only while no user exists. Optionally add `LLM_API_URL`, `LLM_API_KEY`, `LLM_MODEL`, `TMS_API_KEY`.
4. Open `https://<service>.onrender.com/health`. Expect `"database":"connected"`.
5. In Netlify set `BACKEND_URL=https://<service>.onrender.com`, then "Clear cache and deploy site".
6. Open `https://<netlify-site>/health`. The same JSON means the proxy works.

Other hosts: Node 22.13+, persistent disk, root `frontend`, build `npm ci --include=dev`, start `npm run api`, `HOST=0.0.0.0`, `SECURE_COOKIE=1`, `DB_FILE` on the disk.

No CORS setup is needed: the browser only talks to the Netlify domain.

## Test
`npm run smoke` in `frontend` starts the real server with a mock TMS, checks the APIs and restarts it.

## Before exposing publicly
- `/api/eval/*` has no authentication (the challenge contract defines none).
- Behind a proxy the rate limit sees one address, so all users share 120 requests and 10 sign-ins per minute.
- Give the challenge evaluator the backend URL directly; proxied requests can time out on slow TMS calls.
