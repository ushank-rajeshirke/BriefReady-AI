import type { ApiLockedBrief } from "@/lib/types";

export type ModuleId = "01" | "02" | "03" | "04" | "05" | "06";

export type ChannelFilter = "All" | "WhatsApp" | "Slack" | "Email";

export interface WorkspaceClause {
  id: string;
  channel: "WhatsApp" | "Slack" | "Email";
  sender: string;
  timestamp: string;
  text: string;
  status: "Confirmed" | "Unclear" | "Missing";
  summary: string;
  quote: string;
  category: string;
}

export interface WorkspaceQuarantineItem {
  id: string;
  summary: string;
  claimedClauseId: string;
  claimedQuote: string;
  reason: "quote_not_in_clause" | "unknown_clause_id" | "missing_evidence";
  detail: string;
  status: "pending" | "attached" | "rejected";
  attachedQuote?: string;
}

export interface WorkspaceConflict {
  id: string;
  ruleId: string;
  severity: "high" | "medium";
  title: string;
  leftTerm: string;
  rightTerm: string;
  clauseIds: string[];
  impact: string;
  question: string;
}

export interface WorkspaceGapCard {
  id: string;
  clauseId: string;
  phrase: string;
  category: string;
  quote: string;
  interpretationA: string;
  interpretationB: string;
  question: string;
  priority: "high" | "medium" | "low";
}

export interface WorkspaceDeliverable {
  id: string;
  text: string;
  checked: boolean;
  clauseId: string | null;
}

export interface WorkspaceQuestion {
  id: string;
  priority: "high" | "medium" | "low";
  clauseRef: string;
  topic: string;
  question: string;
  mustAsk: boolean;
}

export interface WorkspaceDiffItem {
  id: string;
  category: "answered" | "new" | "changed";
  clauseRef: string;
  summary: string;
  previousValue: string | null;
  proposedValue: string;
  replyQuote: string;
  decision: "pending" | "accepted" | "rejected";
}

export interface WorkspaceProject {
  id: string;
  name: string;
  subtitle: string;
  channelsLabel: string;
  rawPaste: string;
  clauses: WorkspaceClause[];
  quarantined: WorkspaceQuarantineItem[];
  conflicts: WorkspaceConflict[];
  gaps: WorkspaceGapCard[];
  draftBrief: string;
  deliverables: WorkspaceDeliverable[];
  questions: WorkspaceQuestion[];
  lockedAt: string | null;
  lockedFingerprint: string | null;
  replyText: string;
  diffItems: WorkspaceDiffItem[];
  isCustom?: boolean;
  /** Unmodified server-verified snapshot required by FastAPI POST /api/diff */
  apiSnapshot?: ApiLockedBrief;
  /** Honest indicator showing whether current data came from live FastAPI or demo engine */
  engineSource?: "api" | "demo";
}

export const MODULE_META: Array<{
  id: ModuleId;
  title: string;
  shortTitle: string;
  subtitle: string;
  ctaLabel: string;
}> = [
  {
    id: "01",
    title: "Intake & Clauses",
    shortTitle: "Intake & Clauses",
    subtitle: "Index every client sentence into traceable C1–Cn clauses with exact spans.",
    ctaLabel: "Analyze chat",
  },
  {
    id: "02",
    title: "Verify & Quarantine",
    shortTitle: "Verify & Quarantine",
    subtitle: "Keep unverified AI claims visibly isolated until backed by a real client quote.",
    ctaLabel: "Re-verify quotes",
  },
  {
    id: "03",
    title: "Gaps & Conflicts",
    shortTitle: "Gaps & Conflicts",
    subtitle: "Unpack vague buzzwords and contradictory scope combos before you quote.",
    ctaLabel: "Run conflict check",
  },
  {
    id: "04",
    title: "Draft Brief",
    shortTitle: "Draft Brief",
    subtitle: "Edit your grounded project brief, verify deliverables, and freeze v1.",
    ctaLabel: "Lock Brief v1",
  },
  {
    id: "05",
    title: "Client Questions",
    shortTitle: "Client Questions",
    subtitle: "Copy crisp, priority-ordered clarification questions straight back to the client.",
    ctaLabel: "Copy Questions",
  },
  {
    id: "06",
    title: "Scope Lock & Diff",
    shortTitle: "Scope Lock & Diff",
    subtitle: "Compare post-lock client replies against v1 with explicit Accept / Reject control.",
    ctaLabel: "Compare Reply",
  },
];
