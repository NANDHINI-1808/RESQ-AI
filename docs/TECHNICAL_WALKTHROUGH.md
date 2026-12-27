# RESQ AI — 20-minute walkthrough

1. Problem (2 min): failed deliveries create NDRs and potential RTO costs.
2. Solution (2 min): capture customer intent, collect missing details and route exceptions.
3. Architecture (3 min): React/Vite dashboard, Node API, SQLite persistence, optional LLM and TMS adapter.
4. Conversation (4 min): reason-specific slot collection, confirmation, eligibility and escalation; model classifies, templates generate replies.
5. Languages (2 min): English, Hindi, Hinglish and Tamil templates; language detection is heuristic.
6. Data (2 min): JSONL validator exists; official data was not included in this archive.
7. TMS (2 min): rate-limited client, retries and idempotency; demo tests use a mock, live verification remains outstanding.
8. Evaluation (1 min): conversation read endpoints; contract and official dataset scores remain unverified.
9. Demo and limitations (2 min): show dashboard, a conversation and review queue; distinguish dashboard-only changes from TMS actions. Do not claim live deployment or measured RTO savings.
