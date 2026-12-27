import { writeFileSync } from 'node:fs'
const url = process.env.BACKEND_URL
if (!url) console.warn('BACKEND_URL is not set: the site will load, but sign-in and data will not work.')
else {
  const u = new URL(url)
  if (u.protocol !== 'https:' || /^(localhost|127\.|0\.0\.0\.0)/.test(u.hostname)) throw new Error('BACKEND_URL must be a public https address')
  writeFileSync('dist/_redirects', `/api/* ${u.origin}/api/:splat 200!\n/health ${u.origin}/health 200!\n`)
  console.log('API requests are proxied to ' + u.origin)
}
