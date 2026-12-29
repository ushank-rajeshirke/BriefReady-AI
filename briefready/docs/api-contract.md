# BriefReady — API Contract
> **Shared Contract** between Frontend (`[USHANK]`), Backend API/Schemas (`[ATHARVA]`), and Verification/AI Modules (`[PRINCE]`).
> **Stateless Architecture:** Zero database. Every request is self-contained; browser state lives only in memory (or optional `sessionStorage`).
---
## 1. Core Shared Types
### Clause
Returned by `clause_indexer.py` (`[ATHARVA]`) and consumed by `verifier.py`, `conflict_detector.py`, `diff_engine.py`, and `gemini_client.py` (`[PRINCE]`).
```json
{
  "id": "C1",
  "text": "I need a simple website with Stripe payments by next Friday.",
  "start": 0,
  "end": 60
}
```
### RequirementItem
Extracted by Gemini and verified by `verifier.py`. Every non-quarantined item is guaranteed to reference an existing `clause_id` with a quote present in that clause (or explicitly flagged `Missing` when `source: "missing_check"` is used if agreed by the team; by default, `verifier.py` enforces strict quote-in-clause verification for all items).
```json
{
  "id": "R1",
  "category": "feature",
  "summary": "Integrate Stripe payment processing",
  "status": "Confirmed",
  "clause_id": "C1",
  "quote": "Stripe payments",
  "match_type": "exact",
  "quote_span": [29, 44]
}
```
- `category`: `"feature" | "scope" | "timeline" | "budget" | "design" | "integration" | "constraint" | "deliverable" | "other"`
- `status`: `"Confirmed" | "Unclear" | "Missing"`
- `match_type`: `"exact" | "normalized"` (set by `verifier.py`)
- `quote_span`: `[start, end]` character offsets relative to `clause.text` (for click-to-highlight in `ClauseViewer.tsx`)
### QuarantinedItem
Any AI-generated item that fails deterministic Python quote-in-clause verification. Always shown transparently in `QuarantinePanel.tsx`.
```json
{
  "item": {
    "id": "R9",
    "summary": "Add weekly PDF invoices",
    "clause_id": "C1",
    "quote": "automated PDF invoicing"
  },
  "reason": "quote_not_in_clause",
  "clause_id": "C1",
  "quote": "automated PDF invoicing",
  "detail": "Quote was not found verbatim inside clause C1."
}
```
Reason codes:
- `missing_clause_id`
- `unknown_clause_id`
- `empty_quote`
- `quote_too_short`
- `quote_not_in_clause`
- `missing_summary`
- `invalid_item_type`
- `invalid_category` (diff items only)
- ### ExpectationGapCard
```json
{
  "id": "G1",
  "clause_id": "C2",
  "phrase": "make it modern",
  "category": "design",
  "interpretation_a": "Minimalist typography-focused layout with generous whitespace",
  "interpretation_b": "Bold animated dark-mode interface with 3D/glassmorphism visuals",
  "question": "Could you share 2–3 reference websites that match the 'modern' look you have in mind?"
}
```
### ConflictAlert
Produced deterministically by `conflict_detector.py` (`[PRINCE]`).
```json
{
  "id": "CF1",
  "rule_id": "simple_plus_payments",
  "severity": "high",
  "title": "Simple scope vs. payment processing",
  "explanation": "The request describes the project as simple/minimal while also requiring online payments, which add checkout flows, webhooks, refunds, tax/compliance, and security testing.",
  "matched_terms": ["simple", "payments"],
  "clause_ids": ["C1"],
  "evidence": [
    { "clause_id": "C1", "term": "simple", "quote": "simple", "span": [9, 15] },
    { "clause_id": "C1", "term": "payments", "quote": "payments", "span": [36, 44] }
  ],
  "suggested_question": "Should payments be a single hosted checkout link, or a full cart with subscriptions, refunds, and invoices?"
}
```### VagueTermMatch
Produced deterministically by `conflict_detector.py` (`[PRINCE]`).
```json
{
  "clause_id": "C2",
  "term": "modern",
  "matched_text": "modern",
  "category": "design",
  "span": [8, 14],
  "quote": "make it modern",
  "interpretation_a": "Clean, minimal layout with contemporary typography",
  "interpretation_b": "High-impact visual design with custom animations and rich media",
  "question": "What 2–3 existing sites capture the 'modern' style you want?"
}
```
---
## 2. `POST /api/analyze`
Splits raw client request text into clauses, runs deterministic vague-term + conflict checks, extracts structured requirements & expectation gaps via Gemini 2.5 Flash (temp `0.0`, JSON mode), and runs `verifier.py` to quarantine any ungrounded claims.
### Request
```json
{
  "raw_text": "I need a simple website with Stripe payments by next Friday. Make it modern."
}
```
### Response (`200 OK`)
```json
{
  "clauses": [
    { "id": "C1", "text": "I need a simple website with Stripe payments by next Friday.", "start": 0, "end": 60 },
    { "id": "C2", "text": "Make it modern.", "start": 61, "end": 76 }
  ],
  "requirements": [ ...RequirementItem ],
  "expectation_gaps": [ ...ExpectationGapCard ],
  "conflicts": [ ...ConflictAlert ],
  "vague_terms": [ ...VagueTermMatch ],
  "missing_items": [
    { "topic": "budget", "question": "What is your target budget range for this project?" }
  ],
  "quarantined": [ ...QuarantinedItem ],
  "brief_summary": "Short neutral draft brief strictly grounded in verified items."
}
```
---
## 3. `POST /api/diff`
Compares a **Locked Brief** (and optional open questions) against a **Client Reply**, classifies items into `answered`, `new`, or `changed`, and verifies every reply quote against the indexed reply clauses via `verifier.py`.
### Request
```json
{
  "locked_brief": [
    { "id": "R1", "category": "feature", "summary": "Integrate Stripe payment processing", "status": "Confirmed" }
  ],
  "open_questions": [
    { "id": "G1", "clause_id": "C2", "phrase": "make it modern", "question": "Could you share 2–3 reference sites?" }
  ],
  "reply_text": "Let's match stripe.com for style. Also add a blog and push the budget to $3,000."
}
```
### Response (`200 OK`)
```json
{
  "reply_clauses": [
    { "id": "RC1", "text": "Let's match stripe.com for style.", "start": 0, "end": 33 },
    { "id": "RC2", "text": "Also add a blog and push the budget to $3,000.", "start": 34, "end": 80 }
  ],
  "diff_items": [
    {
      "id": "D1",
      "category": "answered",
      "target_id": "G1",
      "summary": "Client referenced stripe.com as design inspiration",
      "previous_value": "Unconfirmed 'modern' style",
      "proposed_value": "Match stripe.com visual style",
      "clause_id": "RC1",
      "quote": "match stripe.com for style",
      "match_type": "exact",
      "quote_span": [6, 32],
      "decision": "pending",
      "source": "ai"
    }
  ],
  "answered": [ ...subset where category == "answered" ],
  "new": [ ...subset where category == "new" ],
  "changed": [ ...subset where category == "changed" ],
  "quarantined": [ ...QuarantinedItem ],
  "warnings": []
}
```
---
## 4. Error Responses
```json
{
  "detail": "Human-readable error message",
  "code": "INVALID_INPUT | RATE_LIMITED | AI_ERROR"
}
```
