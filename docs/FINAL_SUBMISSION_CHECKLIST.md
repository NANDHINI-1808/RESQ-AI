# Final submission checklist

- [x] Existing project retained; evaluation read routes added.
- [x] Mock-based engine/server tests executed with transpile-only loader.
- [x] SQLite backend startup and health smoke check.
- [ ] Install dependencies with Node 22.13+; run npm test and npm run build.
- [ ] Obtain official datasets and evaluation contract; validate schemas and run full evaluation.
- [ ] Verify real TMS sandbox action responses and rate limits.
- [ ] Configure and test LLM with all four languages.
- [ ] Resolve dashboard concurrency and simulated-action limitations.
- [ ] Complete production review, deploy persistent backend and verify Netlify routing.
- [ ] Verify evaluator access and live endpoints before submitting.

## Before submitting
- [ ] Change the admin password and set ALLOW_REGISTRATION=0 on any public server
- [ ] Run the live TMS sandbox test
- [ ] Evaluate with the official dataset
