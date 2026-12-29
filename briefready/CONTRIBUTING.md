# Contributing — Team Caraxes

To keep commit history clean and clearly attributable for Round 2 & Round 3 judging, follow these rules:

## 1. Branch Naming
- **Ushank:** `feat/frontend-<short-name>` (e.g., `feat/frontend-clause-viewer`)
- **Atharva:** `feat/backend-<short-name>` (e.g., `feat/backend-clause-indexer`)
- **Prince:** `feat/ai-<short-name>` (e.g., `feat/ai-quote-verifier`)

## 2. Commit Message Format
Use short, clear prefixes:
- `feat: add Quarantine panel UI`
- `fix: handle empty client request`
- `docs: update API contract`
- `test: add quote verifier edge cases`

## 3. Pull Request Flow
1. Pull the latest `main` before starting work.
2. Commit only files in your assigned area (coordinate first if editing `docs/api-contract.md`).
3. Open a Pull Request into `main` using the PR template and note your changes in `docs/contributions.md`.
4. Never commit `.env`, `.env.local`, or API keys.
