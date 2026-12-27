# Code audit (2026-12-26)

## Fixed in this pass
| Problem | Cause | Files | Test |
|---|---|---|---|
| "please stop messaging me", Hinglish and Hindi opt-outs ignored | Pattern only matched text starting with "stop" | src/engine.ts | server.test.ts |
| "Tomorrow" could be the wrong day on a non-IST machine | Local time used | src/engine.ts | existing tests (no midnight case) |
| Two conversations for one AWB could send the same write with different keys | Key included conversation id | server/eval.ts | not tested |
| No user identity; proxy granted access to anyone | Shared tokens | server/auth.ts, main.ts, src/Login.tsx | unit and HTTP |

## Open
| Item | State | Needed |
|---|---|---|
| Official dataset ingestion, evaluation | Missing | the two JSONL files |
| TMS verification | Text comparison | sandbox response field names |
| Live TMS | Untested | sandbox access |
| Whole-list save: two tabs or users overwrite each other | Broken | per-record updates with versions |
| Dashboard and API conversations | Separate tables | one schema |
| Workflow | Enforced for API only | apply to dashboard |
| Decision confidence, delivery history, outcome analysis | Missing | outcome data |
| Analytics, evaluation lab, brands, reminders, integrations, activity log and user screens | Missing | new screens and APIs |
| Tanglish | Missing | detection and templates |
| Role permissions | Only approve/reject is restricted | admin-only actions as screens are added |
| Evaluation APIs | No authentication (contract has none) | network restriction when deployed |
