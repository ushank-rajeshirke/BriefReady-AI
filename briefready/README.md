# BriefReady — Clarity Before Creation

**BriefReady** is a stateless **scope-clarity workspace** built by **Team Caraxes** for solo freelance web developers and designers. Paste messy WhatsApp, Slack, or email threads and turn them into locked, quote-verified project briefs with zero silent assumptions.

---

## Signature Features

1. **Live Assumption Quarantine** — Every extracted `Confirmed` / `Unclear` requirement is checked in Python against the indexed source clause (`C1`, `C2`, ...). Claims whose quotes fail exact substring verification are held visibly in **Quarantine** and excluded from the draft brief until human review.
2. **Expectation-Gap Cards & Conflict Alerts** — Flags vague buzzwords (`"modern"`, `"simple"`, `"ASAP"`, etc.) with **2 `Unconfirmed` interpretations + 1 sharp client question**, and catches contradictory scope combinations (e.g., `"simple"` + `"payments"`, tight budget + SaaS features) with deterministic Python rules.
3. **Scope-Lock Diff & Creep Radar** — Freezes an approved `v1` snapshot inside the browser (`localStorage`), compares post-lock client replies against it via `POST /api/diff`, labels items `Answered` / `New` / `Changed` with exact reply quotes, and updates the brief strictly when you manually click **Accept** or **Reject**.

> **Stateless by design:** Zero database. Client messages are processed in memory and are never persisted or logged on the server. Only optional `Lock Brief` snapshots live in the user's browser `localStorage`.

---

## Architecture Pipeline

```text
Browser (Next.js App Router, light UI)
  │  POST /api/analyze  { request_text, channel }
  │  POST /api/diff     { locked_brief, reply_text }
  ▼
FastAPI Backend (CORS + Rate Limit + Body Limit + Request ID)
  │
  ├─► Clause Indexer (clause_indexer.py) ──► C1, C2, ... with exact offsets
  ├─► Gemini 2.5 Flash (temperature=0.0, strict JSON schema)
  ├─► Python Quote Verifier (verifier.py) ──► Live Assumption Quarantine
  ├─► Conflict Rules (conflict_detector.py) ──► Deterministic alerts + vague terms
  └─► Diff Engine (diff_engine.py) ──► Answered / New / Changed reply items
  │
  ▼
Structured JSON ──► 6-Module Workspace & Source Trace Pane
```

---

## Monorepo Folder Tree

```text
briefready/
├── .gitignore
├── README.md
├── docs/
│   ├── api-contract.md
│   └── contributions.md
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                  # FastAPI factory, CORS, GuardMiddleware
│   │   ├── core/config.py           # Environment config (GEMINI_API_KEY, ALLOWED_ORIGINS, PORT)
│   │   ├── schemas/brief.py         # Strict Pydantic v2 contracts
│   │   ├── api/routes.py            # /api/health, /api/analyze, /api/diff
│   │   ├── ai/
│   │   │   ├── prompts.py           # Structured JSON prompts & schemas
│   │   │   └── gemini_client.py     # Gemini 2.5 Flash temp=0.0 client + route adapter
│   │   └── services/
│   │       ├── clause_indexer.py    # Deterministic C1–Cn / R1–Rn splitter
│   │       ├── verifier.py          # Exact quote-in-clause verifier & Quarantine
│   │       ├── conflict_detector.py # Vague-term & 10 set-combo conflict rules
│   │       └── diff_engine.py       # Scope-Lock reply diff engine + route adapter
│   └── tests/
│       ├── sample_requests.json     # 15 anonymized freelance request fixtures
│       ├── test_api.py              # Endpoint, CORS, rate-limit, safety tests
│       └── test_verifier.py         # Quarantine, conflict, diff, prompt & Gemini unit tests
└── frontend/
    ├── .env.example
    ├── next.config.ts               # devIndicators: false
    ├── package.json
    └── src/
        ├── app/                     # /, /workspace, /scope-lock, /use-cases, /how-it-works, /login
        ├── components/              # Navbar, Footer, ResourcesModal, TraceabilityLoom, ui/, workspace/
        ├── context/AuthContext.tsx
        ├── data/                    # scope-traps.ts, workspace-projects.ts
        └── lib/                     # api.ts, types.ts, mockEngine.ts, rules.ts, sessionStore.tsx
```

---

## Environment Variables

### Backend (`briefready/backend/.env`)
Copy `backend/.env.example` → `backend/.env`:
```env
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.5-flash
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
PORT=8000
ENVIRONMENT=development
LOG_LEVEL=INFO
```

### Frontend (`briefready/frontend/.env.local`)
Copy `frontend/.env.example` → `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

> Never commit `.env` or `.env.local`. Both are listed in `.gitignore`. If `GEMINI_API_KEY` is omitted or the backend is offline, `/workspace` explicitly displays an honest status pill (`API Online · Key Missing` or `Demo Fallback · Offline`) and lets users keep exploring sample projects locally.

---

## Quick Start

### Windows PowerShell

**Terminal 1 — Backend (FastAPI)**
```powershell
cd briefready\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env   # then edit .env with your GEMINI_API_KEY
pytest -v
uvicorn app.main:create_app --factory --reload --port 8000
```

**Terminal 2 — Frontend (Next.js)**
```powershell
cd briefready\frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```

### macOS / Linux

**Terminal 1 — Backend (FastAPI)**
```bash
cd briefready/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # then edit .env with your GEMINI_API_KEY
pytest -v
uvicorn app.main:create_app --factory --reload --port 8000
```

**Terminal 2 — Frontend (Next.js)**
```bash
cd briefready/frontend
cp .env.example .env.local
npm install
npm run dev
```

### Local URLs
- **Frontend App:** http://localhost:3000
- **Workspace Studio:** http://localhost:3000/workspace
- **FastAPI Swagger Docs:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/api/health

---

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns `{ status, version, gemini_configured, model, mode }` |
| `GET` | `/health` | Basic liveness check (`{ status, version }`) |
| `POST` | `/api/analyze` | Accepts `{ request_text, channel }` → clauses, verified requirements, expectation gaps, conflicts, questions, quarantined items, draft brief, deliverables, and meta |
| `POST` | `/api/diff` | Accepts `{ locked_brief, reply_text }` → `answered` / `new` / `changed` / `unanswered` diff items with verified reply quotes and `requires_approval` |
| `GET` | `/docs` | Interactive OpenAPI / Swagger UI (development mode) |

---

## Verification Checklist
- [x] `python -m pytest -v` in `briefready/backend` passes all tests (offline, mocked Gemini + all 15 sample fixtures)
- [x] `GET /api/health` returns `200 OK` with `gemini_configured`, `model`, and `mode: "stateless-in-memory"`
- [x] `POST /api/analyze` rejects blank/extra-field payloads (`422`), invalid JSON (`400`), oversized input (`413`), and returns safe `503` when `GEMINI_API_KEY` is missing
- [x] `POST /api/diff` verifies the locked brief fingerprint/offsets before diffing and quarantines ungrounded reply quotes
- [x] `npx tsc --noEmit` and `npm run build` pass in `briefready/frontend`

---

## Team Caraxes

| Member | Role | Owned Paths |
| --- | --- | --- |
| **Ushank Rajeshirke** *(Leader)* | Frontend & System Architecture | `frontend/`, `docs/`, `README.md` |
| **Atharva Singh Chouhan** | Backend Developer | `backend/app/main.py`, `core/`, `schemas/`, `api/`, `services/clause_indexer.py`, `tests/test_api.py` |
| **Prince Kumar** | AI / ML Developer | `backend/app/ai/`, `services/verifier.py`, `services/conflict_detector.py`, `services/diff_engine.py`, `tests/sample_requests.json`, `tests/test_verifier.py` |
