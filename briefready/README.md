# BriefReady — Project Brief Review (Team Caraxes)

BriefReady is a website where freelancers and small teams paste a project request received by chat or email and receive an editable draft brief. It separates **Confirmed** requirements from **Unclear** wording and **Missing** decisions, quotes the original request alongside the review, produces a **deliverables checklist** and **short, prioritized questions for the client**, and lets users **edit and copy** the result—without silently inventing assumptions. No integrations are required.
vhgvhhbbbjbvvhvbjvhvjvvjvjvv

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
