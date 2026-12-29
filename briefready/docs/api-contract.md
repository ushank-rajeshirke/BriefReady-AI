# BriefReady Shared API Contract

<!-- TODO [USHANK + ATHARVA + PRINCE]: Finalize exact JSON request/response schemas for POST /api/analyze and POST /api/diff before coding in parallel. -->

## Endpoints to Define
1. `POST /api/analyze` — accepts `{ "request_text": string }`, returns clauses (`C1`, `C2`, ...), requirements (`Confirmed` / `Unclear` / `Missing`), `quarantine`, `expectation_gaps`, `conflicts`, `brief`, and prioritized `questions`.
2. `POST /api/diff` — accepts `{ "locked_brief": object, "reply_text": string }`, returns `reply_clauses` and `changes` (`Answered` / `New` / `Changed` with reply quotes).
