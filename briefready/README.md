# BriefReady — Project Brief Review (Team Caraxes)

BriefReady is a privacy-first website for solo freelance web developers and UI/UX designers. Users paste one raw client project request (WhatsApp, Slack, or email) and turn it into an honest, quote-backed brief—separating **Confirmed**, **Unclear**, and **Missing** details with zero silent assumptions and zero database storage.

## Three Signature Features
1. **Live Assumption Quarantine:** Number each sentence (`C1`, `C2`, `C3`); verify quotes verbatim in Python; route failed claims to a visible Quarantine panel; highlight source quotes on click with manual reject.
2. **Expectation-Gap Cards & Conflict Alerts:** Flag vague terms (`"modern"`, `"simple"`, `"ASAP"`) with two `Unconfirmed` interpretations and one question; fire alerts on conflict combos (`"simple"` + `"payments"`); copy prioritized questions.
3. **Scope-Lock Diff & Creep Radar:** Lock the approved brief in browser memory, paste the client's reply, list changes as `Answered`, `New`, or `Changed` with reply quotes, and update only items explicitly accepted by the user.

## Team Caraxes & File Ownership

| Member | Role | Branch Prefix | Owned Paths |
| --- | --- | --- | --- |
| **Ushank Rajeshirke** *(Leader)* | Frontend & System Architecture | `feat/frontend-*` | `frontend/`, `docs/`, `README.md` |
| **Atharva Singh Chouhan** | Backend Developer | `feat/backend-*` | `backend/app/main.py`, `core/`, `schemas/`, `api/`, `services/clause_indexer.py`, `tests/test_api.py` |
| **Prince Kumar** | AI/ML Developer | `feat/ai-*` | `backend/app/ai/`, `services/verifier.py`, `services/conflict_detector.py`, `services/diff_engine.py`, `tests/sample_requests.json`, `tests/test_verifier.py` |

## Getting Started (For Team Members)
1. Clone this repository and create your own branch (see `CONTRIBUTING.md`).
2. **Frontend setup (`frontend/`):** copy `.env.example` to `.env.local`, install packages, start Next.js dev server.
3. **Backend setup (`backend/`):** create a Python virtual environment, copy `.env.example` to `.env`, install dependencies, run FastAPI with Uvicorn.
4. Check `docs/api-contract.md` before changing any request/response JSON field.

## Privacy & Ephemeral Processing
- No database is used. Pasted client messages are processed strictly in memory and are never persisted or logged.

## Tool & AI Disclosures
- TODO [TEAM]: List exact libraries, versions, hosting providers, and AI model APIs used before Round 2/3 submission.
