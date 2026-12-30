export type RequirementCategory =
  | "feature"
  | "scope"
  | "timeline"
  | "budget"
  | "design"
  | "integration"
  | "constraint"
  | "deliverable"
  | "other";

export type RequirementStatus = "Confirmed" | "Unclear" | "Missing";

export type SourceChannel = "WhatsApp" | "Slack" | "Email" | "Sample";

export interface Clause {
  id: string;
  text: string;
  start: number;
  end: number;
}

export interface RequirementItem {
  id: string;
  category: RequirementCategory;
  summary: string;
  status: RequirementStatus;
  clause_id: string | null;
  quote: string;
  match_type?: "exact" | "normalized" | "missing_check" | "human_verified";
  quote_span?: [number, number] | null;
  origin?: "ai" | "user" | "restored";
}

export type QuarantineReason =
  | "missing_clause_id"
  | "unknown_clause_id"
  | "empty_quote"
  | "quote_too_short"
  | "quote_not_in_clause"
  | "missing_summary"
  | "invalid_item_type"
  | "invalid_category";

export interface QuarantinedItem {
  id: string;
  item: {
    id: string;
    summary: string;
    clause_id: string | null;
    quote: string;
    category?: RequirementCategory;
    suggested_status?: RequirementStatus;
  };
  reason: QuarantineReason;
  clause_id: string | null;
  quote: string;
  detail: string;
  resolution?: "pending" | "dismissed" | "restored";
}

export interface ExpectationGapCard {
  id: string;
  clause_id: string;
  phrase: string;
  category: string;
  interpretation_a: string;
  interpretation_b: string;
  question: string;
  priority?: "high" | "medium" | "low";
  source?: "ai" | "rule";
}

export interface ConflictEvidence {
  clause_id: string;
  term: string;
  quote: string;
  span: [number, number];
}

export interface ConflictAlert {
  id: string;
  rule_id: string;
  severity: "high" | "medium" | "low";
  title: string;
  explanation: string;
  matched_terms: string[];
  clause_ids: string[];
  evidence: ConflictEvidence[];
  suggested_question: string;
}

export interface VagueTermMatch {
  clause_id: string;
  term: string;
  matched_text: string;
  category: string;
  span: [number, number];
  quote: string;
  interpretation_a: string;
  interpretation_b: string;
  question: string;
}

export interface MissingItem {
  topic: string;
  label: string;
  question: string;
  priority: "high" | "medium" | "low";
}

export interface DeliverableItem {
  id: string;
  text: string;
  checked: boolean;
  clause_id?: string | null;
}

export interface AnalyzeResponse {
  raw_text: string;
  channel: SourceChannel;
  clauses: Clause[];
  requirements: RequirementItem[];
  expectation_gaps: ExpectationGapCard[];
  conflicts: ConflictAlert[];
  vague_terms: VagueTermMatch[];
  missing_items: MissingItem[];
  quarantined: QuarantinedItem[];
  deliverables: DeliverableItem[];
  brief_summary: string;
  analyzed_at: string;
  engine: "api" | "in-memory-mock";
}

export interface LockedBriefSnapshot {
  version: string;
  fingerprint: string;
  title: string;
  channel: SourceChannel;
  locked_at: string;
  raw_text: string;
  clauses: Clause[];
  requirements: RequirementItem[];
  open_questions: Array<{
    id: string;
    clause_id: string | null;
    phrase: string;
    question: string;
    priority: "high" | "medium" | "low";
  }>;
  deliverables: DeliverableItem[];
  brief_summary: string;
  sample_reply?: string;
}

export type DiffCategory = "answered" | "new" | "changed";
export type DiffDecision = "pending" | "accepted" | "rejected";

export interface DiffItem {
  id: string;
  category: DiffCategory;
  target_id: string | null;
  summary: string;
  previous_value: string | null;
  proposed_value: string;
  clause_id: string;
  quote: string;
  match_type: "exact" | "normalized";
  quote_span: [number, number] | null;
  decision: DiffDecision;
  source: "ai" | "rule";
}

export interface DiffResponse {
  reply_text: string;
  reply_clauses: Clause[];
  diff_items: DiffItem[];
  answered: DiffItem[];
  new: DiffItem[];
  changed: DiffItem[];
  quarantined: QuarantinedItem[];
  warnings: string[];
  diffed_at: string;
  engine: "api" | "in-memory-mock";
}

export type CaseFilterTag =
  | "ALL"
  | "VAGUE TERMS"
  | "CONFLICTS"
  | "MISSING"
  | "SCOPE CREEP";

export interface CaseFileSample {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  channel: SourceChannel;
  domain: string;
  tags: Exclude<CaseFilterTag, "ALL">[];
  risk: "high" | "medium" | "low";
  sender: string;
  timestamp: string;
  raw_text: string;
  sample_reply: string;
  highlight_quote: string;
  quarantine_demo?: {
    summary: string;
    clause_id: string;
    quote: string;
    reason: QuarantineReason;
    detail: string;
  };
  stats: {
    vague: number;
    conflicts: number;
    missing: number;
  };
}

// =========================================================================
// Exact 1-to-1 TypeScript mirror of backend/app/schemas/brief.py (Pydantic v2)
// =========================================================================

export type ApiRequirementStatus = "confirmed" | "unclear" | "missing";

export type ApiRequirementCategory =
  | "functional"
  | "non_functional"
  | "design"
  | "content"
  | "integration"
  | "timeline"
  | "budget"
  | "other";

export type ApiLevel = "low" | "medium" | "high";

export type ApiChangeType = "answered" | "new" | "changed" | "unanswered";

export type ApiQuarantineItemType =
  | "requirement"
  | "expectation_gap"
  | "diff_item";

export type ApiQuarantineReason =
  | "unknown_clause"
  | "quote_not_found"
  | "missing_evidence"
  | "invalid_reference";

export interface ApiClause {
  clause_id: string;
  original_text: string;
  start_offset: number;
  end_offset: number;
}

export interface ApiEvidence {
  clause_id: string;
  quote: string;
  start_offset: number;
  end_offset: number;
}

export interface ApiRequirement {
  requirement_id: string;
  statement: string;
  category: ApiRequirementCategory;
  status: ApiRequirementStatus;
  origin: "ai" | "user";
  evidence: ApiEvidence[];
}

export interface ApiExpectationGap {
  gap_id: string;
  requirement_id: string | null;
  evidence: ApiEvidence;
  explanation: string;
  interpretations: string[];
}

export interface ApiConflictAlert {
  conflict_id: string;
  requirement_ids: string[];
  severity: ApiLevel;
  explanation: string;
}

export interface ApiClarificationQuestion {
  question_id: string;
  question: string;
  priority: ApiLevel;
  requirement_ids: string[];
}

export interface ApiDeliverableItem {
  id: string;
  text: string;
  checked: boolean;
  clause_id: string | null;
}

export interface ApiQuarantinedItem {
  quarantine_id: string;
  item_type: ApiQuarantineItemType;
  statement: string;
  claimed_clause_id: string | null;
  claimed_quote: string | null;
  reason: ApiQuarantineReason;
}

export interface ApiResponseMeta {
  model: string;
  mode: "stateless-in-memory";
  gemini_configured: boolean;
  clause_count: number;
  quarantined_count: number;
  conflict_count?: number;
}

export interface ApiHealthResponse {
  status: "ok";
  version: string;
  gemini_configured: boolean;
  model: string;
  mode: "stateless-in-memory";
}

export interface ApiAnalyzeRequest {
  request_text: string;
  channel?: SourceChannel;
}

export interface ApiAnalyzeResponse {
  source_text: string;
  channel: SourceChannel;
  clauses: ApiClause[];
  requirements: ApiRequirement[];
  expectation_gaps: ApiExpectationGap[];
  conflicts: ApiConflictAlert[];
  questions: ApiClarificationQuestion[];
  quarantined: ApiQuarantinedItem[];
  draft_brief: string;
  deliverables: ApiDeliverableItem[];
  meta?: ApiResponseMeta | null;
}

export interface ApiLockedBrief {
  source_text: string;
  clauses: ApiClause[];
  requirements: ApiRequirement[];
  questions: ApiClarificationQuestion[];
}

export interface ApiDiffRequest {
  locked_brief: ApiLockedBrief;
  reply_text: string;
}

export interface ApiDiffItem {
  diff_id: string;
  change_type: ApiChangeType;
  requirement_id: string | null;
  previous_statement: string | null;
  proposed_statement: string | null;
  evidence: ApiEvidence[];
  requires_approval: boolean;
}

export interface ApiDiffResponse {
  brief_fingerprint: string;
  reply_text: string;
  reply_clauses: ApiClause[];
  items: ApiDiffItem[];
  quarantined: ApiQuarantinedItem[];
  meta?: ApiResponseMeta | null;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details: Array<{ field: string; issue: string }>;
    request_id: string;
  };
}
