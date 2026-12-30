import { runMockAnalyze, runMockDiff } from "./mockEngine";
import {
  buildProjectFromCustomPaste,
  buildReplyDiff,
} from "@/data/workspace-projects";
import type {
  WorkspaceClause,
  WorkspaceConflict,
  WorkspaceDiffItem,
  WorkspaceGapCard,
  WorkspaceProject,
  WorkspaceQuarantineItem,
  WorkspaceQuestion,
} from "@/components/workspace/workspaceTypes";
import type {
  AnalyzeResponse,
  ApiAnalyzeResponse,
  ApiDiffResponse,
  ApiErrorResponse,
  ApiHealthResponse,
  ApiLockedBrief,
  ApiQuarantineReason,
  DiffCategory,
  DiffItem,
  DiffResponse,
  LockedBriefSnapshot,
  QuarantineReason,
  RequirementCategory,
  RequirementStatus,
  SourceChannel,
} from "./types";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

export type BackendConnectionState =
  | { state: "checking" }
  | {
      state: "connected-live";
      model: string;
      version: string;
      mode: string;
    }
  | {
      state: "connected-no-key";
      model: string;
      version: string;
      mode: string;
    }
  | { state: "offline" };

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function mapStatus(s: string): RequirementStatus {
  if (s === "confirmed") return "Confirmed";
  if (s === "missing") return "Missing";
  return "Unclear";
}

function mapCategory(c: string): RequirementCategory {
  if (c === "functional") return "feature";
  if (c === "non_functional") return "constraint";
  if (
    c === "design" ||
    c === "integration" ||
    c === "timeline" ||
    c === "budget"
  ) {
    return c;
  }
  return "other";
}

function mapQuarantineReason(r: ApiQuarantineReason): QuarantineReason {
  if (r === "unknown_clause") return "unknown_clause_id";
  if (r === "quote_not_found") return "quote_not_in_clause";
  return "missing_clause_id";
}

function mapWorkspaceQuarantineReason(
  r: ApiQuarantineReason
): WorkspaceQuarantineItem["reason"] {
  if (r === "unknown_clause") return "unknown_clause_id";
  if (r === "quote_not_found") return "quote_not_in_clause";
  return "missing_evidence";
}

async function readErrorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as ApiErrorResponse;
    return body?.error?.message || `Backend returned HTTP ${res.status}.`;
  } catch {
    return `Backend returned HTTP ${res.status}.`;
  }
}

export async function checkBackendHealth(): Promise<BackendConnectionState> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${API_BASE_URL}/api/health`, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return { state: "offline" };
    const data = (await res.json()) as ApiHealthResponse;
    if (data?.status !== "ok") return { state: "offline" };

    return data.gemini_configured
      ? {
          state: "connected-live",
          model: data.model,
          version: data.version,
          mode: data.mode,
        }
      : {
          state: "connected-no-key",
          model: data.model,
          version: data.version,
          mode: data.mode,
        };
  } catch {
    return { state: "offline" };
  }
}

/** Convert strict FastAPI AnalyzeResponse into the UI AnalyzeResponse contract */
function adaptAnalyzeResponse(
  data: ApiAnalyzeResponse,
  rawText: string,
  channel: SourceChannel
): AnalyzeResponse {
  const clauseMap = new Map(data.clauses.map((c) => [c.clause_id, c]));

  const clauses = data.clauses.map((c) => ({
    id: c.clause_id,
    text: c.original_text,
    start: c.start_offset,
    end: c.end_offset,
  }));

  const requirements = data.requirements.map((r) => {
    const ev = r.evidence[0];
    const clause = ev ? clauseMap.get(ev.clause_id) : undefined;
    const localStart = ev && clause ? ev.start_offset - clause.start_offset : 0;
    const localEnd = ev && clause ? ev.end_offset - clause.start_offset : 0;
    return {
      id: r.requirement_id,
      category: mapCategory(r.category),
      summary: r.statement,
      status: mapStatus(r.status),
      clause_id: ev?.clause_id ?? null,
      quote: ev?.quote ?? "",
      match_type: ev ? ("exact" as const) : ("missing_check" as const),
      quote_span: ev && clause ? ([localStart, localEnd] as [number, number]) : null,
      origin: r.origin,
    };
  });

  const expectation_gaps = data.expectation_gaps.map((g) => ({
    id: g.gap_id,
    clause_id: g.evidence.clause_id,
    phrase: g.evidence.quote,
    category: "scope",
    interpretation_a: g.interpretations[0] ?? "",
    interpretation_b: g.interpretations[1] ?? "",
    question:
      data.questions.find((q) =>
        g.requirement_id ? q.requirement_ids.includes(g.requirement_id) : false
      )?.question ?? g.explanation,
    priority: "medium" as const,
    source: "ai" as const,
  }));

  const conflicts = data.conflicts.map((c) => ({
    id: c.conflict_id,
    rule_id: "cross_requirement_conflict",
    severity: c.severity,
    title: c.explanation.split(":")[0] || "Scope conflict detected",
    explanation: c.explanation,
    matched_terms: c.requirement_ids,
    clause_ids: c.requirement_ids,
    evidence: [],
    suggested_question:
      "Can we align these conflicting requirements before locking v1?",
  }));

  const quarantined = data.quarantined.map((q) => ({
    id: q.quarantine_id,
    item: {
      id: q.quarantine_id,
      summary: q.statement,
      clause_id: q.claimed_clause_id,
      quote: q.claimed_quote ?? "",
    },
    reason: mapQuarantineReason(q.reason),
    clause_id: q.claimed_clause_id,
    quote: q.claimed_quote ?? "",
    detail: `Quote verification rejected this item (${q.reason}).`,
    resolution: "pending" as const,
  }));

  return {
    raw_text: rawText,
    channel,
    clauses,
    requirements,
    expectation_gaps,
    conflicts,
    vague_terms: [],
    missing_items: data.requirements
      .filter((r) => r.status === "missing")
      .map((r) => ({
        topic: r.statement,
        label: r.statement,
        question:
          data.questions.find((q) => q.requirement_ids.includes(r.requirement_id))
            ?.question ?? `Please clarify: ${r.statement}`,
        priority: "high" as const,
      })),
    quarantined,
    deliverables: data.deliverables.map((d) => ({
      id: d.id,
      text: d.text,
      checked: d.checked,
      clause_id: d.clause_id,
    })),
    brief_summary: data.draft_brief,
    analyzed_at: new Date().toISOString(),
    engine: "api",
  };
}

/** Convert strict FastAPI AnalyzeResponse straight into a rich WorkspaceProject */
export function adaptApiToWorkspaceProject(
  data: ApiAnalyzeResponse,
  title: string,
  channel: "WhatsApp" | "Slack" | "Email"
): WorkspaceProject {
  const byClause = new Map<string, typeof data.requirements[number]>();
  for (const r of data.requirements) {
    const cid = r.evidence[0]?.clause_id;
    if (cid && !byClause.has(cid)) byClause.set(cid, r);
  }

  const clauses: WorkspaceClause[] = data.clauses.map((c) => {
    const linked = byClause.get(c.clause_id);
    return {
      id: c.clause_id,
      channel,
      sender: "Client",
      timestamp: "Live API",
      text: c.original_text,
      status: linked ? mapStatus(linked.status) : "Confirmed",
      summary:
        linked?.statement ??
        (c.original_text.length > 62
          ? `${c.original_text.slice(0, 58).trim()}…`
          : c.original_text),
      quote: linked?.evidence[0]?.quote ?? c.original_text.slice(0, 50).trim(),
      category: linked ? mapCategory(linked.category) : "scope",
    };
  });

  for (const r of data.requirements.filter((req) => req.status === "missing")) {
    clauses.push({
      id: `C${clauses.length + 1}`,
      channel,
      sender: "Gemini + Verifier",
      timestamp: "Missing",
      text: r.statement,
      status: "Missing",
      summary: r.statement,
      quote: "",
      category: "budget",
    });
  }

  const quarantined: WorkspaceQuarantineItem[] = data.quarantined.map((q) => ({
    id: q.quarantine_id,
    summary: q.statement,
    claimedClauseId: q.claimed_clause_id ?? "—",
    claimedQuote: q.claimed_quote ?? "",
    reason: mapWorkspaceQuarantineReason(q.reason),
    detail: `Blocked by Python verifier (${q.reason}). Never added to Draft Brief without human verification.`,
    status: "pending",
  }));

  const conflicts: WorkspaceConflict[] = data.conflicts.map((c) => {
    const [head, ...rest] = c.explanation.split(":");
    return {
      id: c.conflict_id,
      ruleId: "rule_conflict",
      severity: c.severity === "high" ? "high" : "medium",
      title: head?.trim() || "Scope conflict",
      leftTerm: c.requirement_ids[0] ?? "REQ",
      rightTerm: c.requirement_ids[1] ?? "REQ",
      clauseIds: c.requirement_ids,
      impact: rest.join(":").trim() || c.explanation,
      question:
        "How should we resolve this scope conflict before locking the quote?",
    };
  });

  const gaps: WorkspaceGapCard[] = data.expectation_gaps.map((g, i) => ({
    id: g.gap_id,
    clauseId: g.evidence.clause_id,
    phrase: g.evidence.quote,
    category: "scope",
    quote: g.evidence.quote,
    interpretationA: g.interpretations[0] ?? "Conservative scope",
    interpretationB: g.interpretations[1] ?? "Expanded scope",
    question:
      data.questions[i]?.question ?? `What specifically do you mean by "${g.evidence.quote}"?`,
    priority: "medium",
  }));

  const questions: WorkspaceQuestion[] = data.questions.map((q) => ({
    id: q.question_id,
    priority: q.priority,
    clauseRef: q.requirement_ids.join(", ") || "General",
    topic: "Clarification",
    question: q.question,
    mustAsk: q.priority === "high",
  }));

  return {
    id: `live-${Date.now()}`,
    name: title,
    subtitle: `Analyzed live via FastAPI · ${data.meta?.model ?? "gemini-2.5-flash"}`,
    channelsLabel: channel,
    rawPaste: data.source_text,
    clauses,
    quarantined,
    conflicts,
    gaps,
    draftBrief: data.draft_brief,
    deliverables: data.deliverables.map((d) => ({
      id: d.id,
      text: d.text,
      checked: d.checked,
      clauseId: d.clause_id,
    })),
    questions,
    lockedAt: null,
    lockedFingerprint: null,
    replyText: "",
    diffItems: [],
    isCustom: true,
    engineSource: "api",
    apiSnapshot: {
      source_text: data.source_text,
      clauses: data.clauses,
      requirements: data.requirements,
      questions: data.questions,
    },
  };
}

/** Legacy /scope-lock page helper calling POST /api/analyze with honest fallback */
export async function analyzeRequest(
  rawText: string,
  channel: SourceChannel
): Promise<AnalyzeResponse> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    const res = await fetch(`${API_BASE_URL}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        request_text: rawText,
        channel: channel === "Sample" ? "WhatsApp" : channel,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = (await res.json()) as ApiAnalyzeResponse;
      return adaptAnalyzeResponse(data, rawText, channel);
    }
  } catch {
    // Fall back transparently to deterministic client-side mock engine.
  }

  await sleep(360);
  return runMockAnalyze(rawText, channel);
}

/** Workspace entrypoint returning honest engine source + optional inline notice */
export async function analyzeForWorkspace(
  rawText: string,
  channel: "WhatsApp" | "Slack" | "Email",
  title: string
): Promise<{
  project: WorkspaceProject;
  engine: "api" | "in-memory-mock";
  notice?: string;
}> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35_000);
    const res = await fetch(`${API_BASE_URL}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ request_text: rawText, channel }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = (await res.json()) as ApiAnalyzeResponse;
      return {
        project: adaptApiToWorkspaceProject(data, title, channel),
        engine: "api",
      };
    }

    const errMsg = await readErrorMessage(res);
    const fallback = buildProjectFromCustomPaste(rawText, channel, title);
    return {
      project: { ...fallback, engineSource: "demo" },
      engine: "in-memory-mock",
      notice: `${errMsg} Showing local demo analysis instead.`,
    };
  } catch {
    const fallback = buildProjectFromCustomPaste(rawText, channel, title);
    return {
      project: { ...fallback, engineSource: "demo" },
      engine: "in-memory-mock",
      notice:
        "FastAPI backend is offline — showing deterministic demo analysis. Start backend on port 8000 for live Gemini 2.5 Flash extraction.",
    };
  }
}

/** Convert strict FastAPI DiffResponse into WorkspaceDiffItem[] */
function adaptApiDiffItems(data: ApiDiffResponse): WorkspaceDiffItem[] {
  return data.items
    .filter((i) => i.change_type !== "unanswered")
    .map((item) => ({
      id: item.diff_id,
      category:
        item.change_type === "new" ||
        item.change_type === "changed" ||
        item.change_type === "answered"
          ? item.change_type
          : "answered",
      clauseRef: item.evidence[0]?.clause_id ?? "R1",
      summary: item.proposed_statement || item.previous_statement || "Reply update",
      previousValue: item.previous_statement,
      proposedValue: item.proposed_statement ?? "",
      replyQuote: item.evidence[0]?.quote ?? "",
      decision: "pending",
    }));
}

/** Workspace Module 06 reply diff calling POST /api/diff when apiSnapshot exists */
export async function diffForWorkspace(
  project: WorkspaceProject,
  replyText: string
): Promise<{
  items: WorkspaceDiffItem[];
  engine: "api" | "in-memory-mock";
  notice?: string;
}> {
  if (project.apiSnapshot && project.apiSnapshot.requirements.length > 0) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 35_000);
      const res = await fetch(`${API_BASE_URL}/api/diff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locked_brief: project.apiSnapshot,
          reply_text: replyText,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = (await res.json()) as ApiDiffResponse;
        return {
          items: adaptApiDiffItems(data),
          engine: "api",
        };
      }

      const errMsg = await readErrorMessage(res);
      return {
        items: buildReplyDiff(replyText),
        engine: "in-memory-mock",
        notice: `${errMsg} Showing local reply diff instead.`,
      };
    } catch {
      return {
        items: buildReplyDiff(replyText),
        engine: "in-memory-mock",
        notice: "Backend unreachable — showing deterministic local reply diff.",
      };
    }
  }

  await sleep(300);
  return {
    items: buildReplyDiff(replyText),
    engine: "in-memory-mock",
    notice:
      "This demo project uses local reply diffing. Analyze a fresh chat with the live API to run Gemini-backed diff verification.",
  };
}

/** Legacy /scope-lock page helper */
export async function computeScopeDiff(
  lockedBrief: LockedBriefSnapshot,
  replyText: string
): Promise<DiffResponse> {
  // Build valid ApiLockedBrief only when clauses/quotes satisfy exact server offset checks
  const validClauses = lockedBrief.clauses.map((c) => ({
    clause_id: c.id,
    original_text: c.text,
    start_offset: c.start,
    end_offset: c.end,
  }));
  const validReqs = lockedBrief.requirements
    .map((r, idx) => {
      const cl = lockedBrief.clauses.find((c) => c.id === r.clause_id);
      if (r.status === "Missing") {
        return {
          requirement_id: `REQ-${idx + 1}`,
          statement: r.summary,
          category: "other" as const,
          status: "missing" as const,
          origin: "ai" as const,
          evidence: [],
        };
      }
      if (!cl || !r.quote) return null;
      const local = cl.text.indexOf(r.quote);
      if (local === -1) return null;
      return {
        requirement_id: `REQ-${idx + 1}`,
        statement: r.summary,
        category: "functional" as const,
        status: r.status === "Confirmed" ? ("confirmed" as const) : ("unclear" as const),
        origin: "ai" as const,
        evidence: [
          {
            clause_id: cl.id,
            quote: r.quote,
            start_offset: cl.start + local,
            end_offset: cl.start + local + r.quote.length,
          },
        ],
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (validClauses.length > 0 && validReqs.length > 0) {
    try {
      const lockedPayload: ApiLockedBrief = {
        source_text: lockedBrief.raw_text,
        clauses: validClauses,
        requirements: validReqs,
        questions: [],
      };
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30_000);
      const res = await fetch(`${API_BASE_URL}/api/diff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locked_brief: lockedPayload,
          reply_text: replyText,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = (await res.json()) as ApiDiffResponse;
        const diff_items: DiffItem[] = data.items
          .filter((i) => i.change_type !== "unanswered")
          .map((i) => ({
            id: i.diff_id,
            category: i.change_type as DiffCategory,
            target_id: i.requirement_id,
            summary: i.proposed_statement || i.previous_statement || "Reply update",
            previous_value: i.previous_statement,
            proposed_value: i.proposed_statement ?? "",
            clause_id: i.evidence[0]?.clause_id ?? "R1",
            quote: i.evidence[0]?.quote ?? "",
            match_type: "exact",
            quote_span: null,
            decision: "pending",
            source: "ai",
          }));

        return {
          reply_text: data.reply_text,
          reply_clauses: data.reply_clauses.map((c) => ({
            id: c.clause_id,
            text: c.original_text,
            start: c.start_offset,
            end: c.end_offset,
          })),
          diff_items,
          answered: diff_items.filter((i) => i.category === "answered"),
          new: diff_items.filter((i) => i.category === "new"),
          changed: diff_items.filter((i) => i.category === "changed"),
          quarantined: data.quarantined.map((q) => ({
            id: q.quarantine_id,
            item: {
              id: q.quarantine_id,
              summary: q.statement,
              clause_id: q.claimed_clause_id,
              quote: q.claimed_quote ?? "",
            },
            reason: mapQuarantineReason(q.reason),
            clause_id: q.claimed_clause_id,
            quote: q.claimed_quote ?? "",
            detail: `Rejected (${q.reason}).`,
            resolution: "pending",
          })),
          warnings: [],
          diffed_at: new Date().toISOString(),
          engine: "api",
        };
      }
    } catch {
      // Transparent local fallback
    }
  }

  await sleep(360);
  return runMockDiff(lockedBrief, replyText);
}
