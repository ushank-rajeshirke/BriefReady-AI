import { CONFLICT_RULES, VAGUE_TERM_RULES } from "./rules";
import { CASE_FILES } from "./sampleRequests";
import type {
  AnalyzeResponse,
  Clause,
  ConflictAlert,
  ConflictEvidence,
  DeliverableItem,
  DiffItem,
  DiffResponse,
  ExpectationGapCard,
  LockedBriefSnapshot,
  MissingItem,
  QuarantinedItem,
  RequirementCategory,
  RequirementItem,
  SourceChannel,
  VagueTermMatch,
} from "./types";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function compileTermRegex(term: string): RegExp {
  const escaped = escapeRegex(term.trim()).replace(/\s+/g, "\\s+");
  const prefix = /^\w/.test(term) ? "(?<!\\w)" : "";
  const suffix = /\w$/.test(term) ? "(?!\\w)" : "";
  return new RegExp(`${prefix}${escaped}${suffix}`, "i");
}

/** Deterministic clause indexer mirroring backend clause_indexer.py */
export function indexClauses(rawText: string, prefix = "C"): Clause[] {
  const text = rawText.replace(/\r\n/g, "\n");
  const clauses: Clause[] = [];
  const regex = /[^.!?\n]+(?:[.!?]+|$)/g;
  let match: RegExpExecArray | null;
  let idx = 1;

  while ((match = regex.exec(text)) !== null) {
    const rawSegment = match[0];
    const trimmed = rawSegment.trim();
    if (!trimmed) continue;
    const leadingSpaces = rawSegment.indexOf(trimmed);
    const start = match.index + leadingSpaces;
    const end = start + trimmed.length;
    clauses.push({
      id: `${prefix}${idx}`,
      text: trimmed,
      start,
      end,
    });
    idx += 1;
  }

  return clauses;
}

/** Deterministic substring verifier mirroring verifier.py */
export function verifyQuoteInClause(
  clause: Clause | undefined,
  quote: string
): {
  valid: boolean;
  match_type?: "exact" | "normalized";
  span?: [number, number];
  reason?:
    | "unknown_clause_id"
    | "empty_quote"
    | "quote_too_short"
    | "quote_not_in_clause";
  detail?: string;
} {
  if (!clause) {
    return {
      valid: false,
      reason: "unknown_clause_id",
      detail: "Referenced clause ID does not exist in this request.",
    };
  }
  const cleanQuote = quote.trim();
  if (!cleanQuote) {
    return {
      valid: false,
      reason: "empty_quote",
      detail: "AI returned an empty quote.",
    };
  }
  if (cleanQuote.length < 3) {
    return {
      valid: false,
      reason: "quote_too_short",
      detail: "Quote is too short to serve as reliable source evidence.",
    };
  }

  const exactIdx = clause.text.indexOf(cleanQuote);
  if (exactIdx !== -1) {
    return {
      valid: true,
      match_type: "exact",
      span: [exactIdx, exactIdx + cleanQuote.length],
    };
  }

  const lowerClause = clause.text.toLowerCase();
  const lowerQuote = cleanQuote.toLowerCase();
  const normIdx = lowerClause.indexOf(lowerQuote);
  if (normIdx !== -1) {
    return {
      valid: true,
      match_type: "normalized",
      span: [normIdx, normIdx + cleanQuote.length],
    };
  }

  return {
    valid: false,
    reason: "quote_not_in_clause",
    detail: `Quote "${cleanQuote}" was not found verbatim inside clause ${clause.id}.`,
  };
}

export function detectVagueTerms(clauses: Clause[]): VagueTermMatch[] {
  const matches: VagueTermMatch[] = [];
  const seen = new Set<string>();

  for (const clause of clauses) {
    for (const rule of VAGUE_TERM_RULES) {
      const regex = compileTermRegex(rule.term);
      const m = regex.exec(clause.text);
      if (!m) continue;
      const key = `${clause.id}:${rule.term.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const start = m.index;
      const end = start + m[0].length;
      const left = Math.max(0, start - 28);
      const right = Math.min(clause.text.length, end + 28);
      const snippet = clause.text.slice(left, right).trim();

      matches.push({
        clause_id: clause.id,
        term: rule.term,
        matched_text: m[0],
        category: rule.category,
        span: [start, end],
        quote: snippet,
        interpretation_a: rule.interpretation_a,
        interpretation_b: rule.interpretation_b,
        question: rule.question,
      });
    }
  }
  return matches;
}

export function detectConflicts(clauses: Clause[]): ConflictAlert[] {
  const alerts: ConflictAlert[] = [];

  for (const rule of CONFLICT_RULES) {
    const matchesA: ConflictEvidence[] = [];
    const matchesB: ConflictEvidence[] = [];

    for (const term of rule.group_a) {
      const regex = compileTermRegex(term);
      for (const clause of clauses) {
        const m = regex.exec(clause.text);
        if (m) {
          matchesA.push({
            clause_id: clause.id,
            term,
            quote: m[0],
            span: [m.index, m.index + m[0].length],
          });
        }
      }
    }

    if (matchesA.length === 0) continue;

    for (const term of rule.group_b) {
      const regex = compileTermRegex(term);
      for (const clause of clauses) {
        const m = regex.exec(clause.text);
        if (m) {
          matchesB.push({
            clause_id: clause.id,
            term,
            quote: m[0],
            span: [m.index, m.index + m[0].length],
          });
        }
      }
    }

    if (matchesB.length === 0) continue;

    const evidence: ConflictEvidence[] = [];
    const seenEv = new Set<string>();
    for (const entry of [matchesA[0], matchesB[0], ...matchesA.slice(1, 2), ...matchesB.slice(1, 2)]) {
      const key = `${entry.clause_id}:${entry.term.toLowerCase()}`;
      if (!seenEv.has(key)) {
        seenEv.add(key);
        evidence.push(entry);
      }
    }

    alerts.push({
      id: `CF${alerts.length + 1}`,
      rule_id: rule.rule_id,
      severity: rule.severity,
      title: rule.title,
      explanation: rule.explanation,
      matched_terms: Array.from(
        new Set([...matchesA.map((m) => m.term), ...matchesB.map((m) => m.term)])
      ),
      clause_ids: Array.from(new Set(evidence.map((e) => e.clause_id))),
      evidence,
      suggested_question: rule.suggested_question,
    });
  }

  const rank = { high: 0, medium: 1, low: 2 };
  alerts.sort((a, b) => rank[a.severity] - rank[b.severity] || a.rule_id.localeCompare(b.rule_id));
  return alerts.map((a, idx) => ({ ...a, id: `CF${idx + 1}` }));
}

function findSnippet(clause: Clause, keywords: string[]): string | null {
  for (const kw of keywords) {
    const idx = clause.text.toLowerCase().indexOf(kw.toLowerCase());
    if (idx !== -1) {
      return clause.text.slice(idx, idx + kw.length);
    }
  }
  return null;
}

const FEATURE_PATTERNS: Array<{
  regex: RegExp;
  summary: string;
  category: RequirementCategory;
  status: "Confirmed" | "Unclear";
}> = [
  { regex: /\bstripe\s+payments?\b|\bstripe\b/i, summary: "Integrate Stripe payment processing", category: "integration", status: "Confirmed" },
  { regex: /\brazorpay\b/i, summary: "Integrate Razorpay payment gateway", category: "integration", status: "Confirmed" },
  { regex: /\bpaypal\b/i, summary: "Integrate PayPal checkout", category: "integration", status: "Confirmed" },
  { regex: /\bplace orders?\b/i, summary: "Enable online customer ordering flow", category: "feature", status: "Confirmed" },
  { regex: /\bbakery\b/i, summary: "Build customer-facing website for bakery brand", category: "scope", status: "Confirmed" },
  { regex: /\bmarketplace\b|\bairbnb-style marketplace\b/i, summary: "Two-sided listing marketplace architecture", category: "feature", status: "Confirmed" },
  { regex: /\bchat\b/i, summary: "In-app messaging / chat between users", category: "feature", status: "Unclear" },
  { regex: /\badmin dashboard\b|\badmin panel\b/i, summary: "Admin management dashboard", category: "feature", status: "Confirmed" },
  { regex: /\bbooking system\b/i, summary: "Online booking / scheduling system", category: "feature", status: "Confirmed" },
  { regex: /\bai-powered tutor matcher\b|\btutor matcher\b/i, summary: "AI-assisted tutor matching flow", category: "feature", status: "Unclear" },
  { regex: /\bcustom cms\b|\bcms\b/i, summary: "Content management system (CMS)", category: "integration", status: "Confirmed" },
  { regex: /\bsingle page landing page\b|\blanding page\b/i, summary: "Single-page marketing landing page", category: "scope", status: "Confirmed" },
  { regex: /\bblog\b/i, summary: "Blog publishing section", category: "feature", status: "Confirmed" },
  { regex: /\bclient portal\b/i, summary: "Dedicated client portal", category: "feature", status: "Unclear" },
  { regex: /\bbuilt-in crm\b|\bcrm\b/i, summary: "Built-in CRM for tracking leads", category: "feature", status: "Unclear" },
  { regex: /\boffline without wifi\b|\bworks offline\b|\boffline\b/i, summary: "Offline-first mode with local caching", category: "constraint", status: "Confirmed" },
  { regex: /\breal-time live updates\b|\breal-time\b|\blive updates\b/i, summary: "Real-time live updates across devices", category: "feature", status: "Unclear" },
  { regex: /\bcollaborative editing\b/i, summary: "Multi-user collaborative editing", category: "feature", status: "Unclear" },
  { regex: /\bfixed price\b|\ball-inclusive\b/i, summary: "Fixed-price all-inclusive pricing expectation", category: "budget", status: "Unclear" },
  { regex: /\bhomepage,\s*pricing,\s*docs\b/i, summary: "Core pages: Homepage, Pricing, and Docs", category: "deliverable", status: "Confirmed" },
  { regex: /\bunlimited revisions\b/i, summary: "Unlimited revision rounds requested", category: "constraint", status: "Unclear" },
  { regex: /\bby friday\b|\bnext friday\b/i, summary: "Target launch/demo milestone by Friday", category: "timeline", status: "Unclear" },
  { regex: /\b\$[\d,]+(?:k)?\b/i, summary: "Explicit project budget figure stated", category: "budget", status: "Confirmed" },
  { regex: /\bmobile app\b/i, summary: "Mobile application for warehouse staff", category: "scope", status: "Confirmed" },
  { regex: /\bconsulting business\b/i, summary: "Marketing site tailored to consulting business", category: "scope", status: "Confirmed" },
  { regex: /\bnewsletter\b/i, summary: "Newsletter signup integration", category: "integration", status: "Confirmed" },
  { regex: /\brss\b/i, summary: "RSS episode audio playback", category: "integration", status: "Confirmed" },
  { regex: /\bhubspot webhook\b/i, summary: "HubSpot webhook integration", category: "integration", status: "Confirmed" },
  { regex: /\b3d webgl\b/i, summary: "Full-screen 3D WebGL hero scenes", category: "design", status: "Confirmed" },
  { regex: /\bautoplay video\b/i, summary: "Autoplay video reels in hero", category: "design", status: "Confirmed" },
  { regex: /\blogin\b/i, summary: "User authentication / login system", category: "feature", status: "Confirmed" },
  { regex: /\brole-based permissions\b/i, summary: "Role-based access control (RBAC)", category: "feature", status: "Confirmed" },
  { regex: /\baudit logs?\b/i, summary: "Activity audit log tracking", category: "feature", status: "Confirmed" },
];

export function generateDraftBriefText(
  channel: SourceChannel,
  requirements: RequirementItem[],
  conflicts: ConflictAlert[],
  missingItems: MissingItem[]
): string {
  const confirmed = requirements.filter((r) => r.status === "Confirmed");
  const unclear = requirements.filter((r) => r.status === "Unclear");

  const lines: string[] = [
    `# Project Brief Draft (${channel})`,
    `Status: Draft — pending client clarification`,
    "",
    "## Confirmed Scope (Quote-Backed)",
    ...(confirmed.length
      ? confirmed.map((r) => `- [${r.clause_id}] ${r.summary} — "${r.quote}"`)
      : ["- None explicitly confirmed yet."]),
    "",
    "## Needs Clarification (Marked Unclear)",
    ...(unclear.length
      ? unclear.map((r) => `- [${r.clause_id}] ${r.summary} — "${r.quote}"`)
      : ["- None flagged."]),
  ];

  if (conflicts.length > 0) {
    lines.push(
      "",
      "## Scope Conflicts Flagged",
      ...conflicts.map((c) => `- [${c.severity.toUpperCase()}] ${c.title}: ${c.suggested_question}`)
    );
  }

  if (missingItems.length > 0) {
    lines.push(
      "",
      "## Missing Decisions (Excluded Until Confirmed)",
      ...missingItems.map((m) => `- ${m.label}: ${m.question}`)
    );
  }

  lines.push(
    "",
    "Note: No unverified assumptions were inserted into this brief."
  );

  return lines.join("\n");
}

export function runMockAnalyze(
  rawText: string,
  channel: SourceChannel = "WhatsApp"
): AnalyzeResponse {
  const clauses = indexClauses(rawText, "C");
  const vagueTerms = detectVagueTerms(clauses);
  const conflicts = detectConflicts(clauses);

  const requirements: RequirementItem[] = [];
  const usedSummary = new Set<string>();

  for (const clause of clauses) {
    for (const pattern of FEATURE_PATTERNS) {
      const m = pattern.regex.exec(clause.text);
      if (!m) continue;
      if (usedSummary.has(pattern.summary)) continue;
      usedSummary.add(pattern.summary);
      const quote = m[0];
      const check = verifyQuoteInClause(clause, quote);
      if (check.valid) {
        const isBudget = pattern.category === "budget" && /\$[\d,]+/.test(quote);
        requirements.push({
          id: `R${requirements.length + 1}`,
          category: pattern.category,
          summary: isBudget ? `Stated budget: ${quote}` : pattern.summary,
          status: pattern.status,
          clause_id: clause.id,
          quote,
          match_type: check.match_type,
          quote_span: check.span ?? null,
          origin: "ai",
        });
      }
    }
  }

  // Ensure every vague term also appears in Unclear if not already captured
  for (const vt of vagueTerms.slice(0, 4)) {
    const summary = `Clarify "${vt.matched_text}" (${vt.category} expectation)`;
    if (usedSummary.has(summary)) continue;
    usedSummary.add(summary);
    const clause = clauses.find((c) => c.id === vt.clause_id);
    const check = verifyQuoteInClause(clause, vt.matched_text);
    if (check.valid) {
      requirements.push({
        id: `R${requirements.length + 1}`,
        category:
          vt.category === "design"
            ? "design"
            : vt.category === "timeline"
              ? "timeline"
              : vt.category === "budget"
                ? "budget"
                : "scope",
        summary,
        status: "Unclear",
        clause_id: vt.clause_id,
        quote: vt.matched_text,
        match_type: check.match_type,
        quote_span: check.span ?? null,
        origin: "ai",
      });
    }
  }

  // If custom text had no keyword hits, ground the first 1-2 clauses directly so UX stays meaningful
  if (requirements.length === 0 && clauses.length > 0) {
    clauses.slice(0, 3).forEach((clause, i) => {
      const snippet = clause.text.length > 72 ? clause.text.slice(0, 68).trim() : clause.text;
      const check = verifyQuoteInClause(clause, snippet);
      requirements.push({
        id: `R${i + 1}`,
        category: i === 0 ? "scope" : "feature",
        summary: snippet,
        status: i === 0 ? "Confirmed" : "Unclear",
        clause_id: clause.id,
        quote: snippet,
        match_type: check.match_type ?? "exact",
        quote_span: check.span ?? [0, snippet.length],
        origin: "ai",
      });
    });
  }

  // Detect Missing items deterministically
  const fullLower = rawText.toLowerCase();
  const missingItems: MissingItem[] = [];
  if (!/\$\s*\d|\bbudget\s*(?:is|of|around|:)\s*\d|\b₹\s*\d|\beur\s*\d|\b£\s*\d/i.test(rawText)) {
    missingItems.push({
      topic: "budget",
      label: "Budget range not specified",
      question: "What is your target budget range for v1 so scope and tooling match?",
      priority: "high",
    });
  }
  if (!/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|20\d{2}|\d{1,2}\/\d{1,2})\b/i.test(rawText)) {
    missingItems.push({
      topic: "timeline",
      label: "Exact calendar launch date missing",
      question: "What is the exact target calendar date for launch, and who approves milestones?",
      priority: "high",
    });
  }
  if (!/\bcopy|content|brand assets|figma|logo|photos\b/i.test(fullLower)) {
    missingItems.push({
      topic: "content_assets",
      label: "Copywriting & brand asset ownership",
      question: "Will you provide final copy, logos, and imagery, or should those be quoted separately?",
      priority: "medium",
    });
  }
  if (!/\bhost|hosting|domain|vercel|aws|deploy\b/i.test(fullLower)) {
    missingItems.push({
      topic: "hosting",
      label: "Hosting, domain & maintenance",
      question: "Do you already have a domain/hosting account, and do you need post-launch maintenance?",
      priority: "low",
    });
  }

  // Mirror missing items into Requirements Missing bucket
  missingItems.forEach((m) => {
    requirements.push({
      id: `R${requirements.length + 1}`,
      category:
        m.topic === "budget"
          ? "budget"
          : m.topic === "timeline"
            ? "timeline"
            : "other",
      summary: m.label,
      status: "Missing",
      clause_id: null,
      quote: "",
      match_type: "missing_check",
      quote_span: null,
      origin: "ai",
    });
  });

  // Expectation-Gap Cards (deduped by term)
  const expectationGaps: ExpectationGapCard[] = [];
  const seenTerms = new Set<string>();
  for (const vt of vagueTerms) {
    const key = vt.term.toLowerCase();
    if (seenTerms.has(key)) continue;
    seenTerms.add(key);
    expectationGaps.push({
      id: `G${expectationGaps.length + 1}`,
      clause_id: vt.clause_id,
      phrase: vt.matched_text,
      category: vt.category,
      interpretation_a: vt.interpretation_a,
      interpretation_b: vt.interpretation_b,
      question: vt.question,
      priority:
        vt.category === "budget" || vt.category === "timeline" || vt.category === "scope"
          ? "high"
          : "medium",
      source: "rule",
    });
    if (expectationGaps.length >= 6) break;
  }

  // Quarantined ungrounded claims — match known case file OR simulate deterministic verifier catch
  const matchedCase = CASE_FILES.find(
    (c) => c.raw_text.trim().toLowerCase() === rawText.trim().toLowerCase()
  );
  const quarantined: QuarantinedItem[] = [];
  if (matchedCase?.quarantine_demo) {
    quarantined.push({
      id: "QT-1",
      item: {
        id: "R99",
        summary: matchedCase.quarantine_demo.summary,
        clause_id: matchedCase.quarantine_demo.clause_id,
        quote: matchedCase.quarantine_demo.quote,
        category: "feature",
        suggested_status: "Confirmed",
      },
      reason: matchedCase.quarantine_demo.reason,
      clause_id: matchedCase.quarantine_demo.clause_id,
      quote: matchedCase.quarantine_demo.quote,
      detail: matchedCase.quarantine_demo.detail,
      resolution: "pending",
    });
  } else if (clauses.length >= 1) {
    // Demonstrate live verification catch for custom inputs too (e.g., an invented SEO/analytics claim)
    const fallbackClaim = "Add automated weekly PDF report emails to stakeholders";
    const badQuote = "automated PDF stakeholder reports";
    const check = verifyQuoteInClause(clauses[0], badQuote);
    if (!check.valid) {
      quarantined.push({
        id: "QT-1",
        item: {
          id: "R99",
          summary: fallbackClaim,
          clause_id: clauses[0].id,
          quote: badQuote,
          category: "feature",
          suggested_status: "Confirmed",
        },
        reason: check.reason ?? "quote_not_in_clause",
        clause_id: clauses[0].id,
        quote: badQuote,
        detail:
          check.detail ??
          `Quote "${badQuote}" was not found inside clause ${clauses[0].id}. Held in quarantine by verifier.`,
        resolution: "pending",
      });
    }
  }

  // Deliverables checklist strictly from Confirmed verified requirements
  const deliverables: DeliverableItem[] = requirements
    .filter((r) => r.status === "Confirmed")
    .map((r, i) => ({
      id: `DEL-${i + 1}`,
      text: r.summary,
      checked: true,
      clause_id: r.clause_id,
    }));

  if (deliverables.length === 0) {
    deliverables.push({
      id: "DEL-1",
      text: "Confirm v1 feature list with client before implementation",
      checked: false,
      clause_id: null,
    });
  }

  // Add subtle cross-clause check example if none
  if (clauses.length > 0 && requirements.some((r) => r.summary.includes("Stripe"))) {
    deliverables.push({
      id: `DEL-${deliverables.length + 1}`,
      text: "Responsive mobile & desktop QA across core screens",
      checked: true,
      clause_id: clauses[0].id,
    });
  }

  const brief_summary = generateDraftBriefText(
    channel,
    requirements,
    conflicts,
    missingItems
  );

  // Use unused helper reference sanity
  void findSnippet;

  return {
    raw_text: rawText,
    channel,
    clauses,
    requirements,
    expectation_gaps: expectationGaps,
    conflicts,
    vague_terms: vagueTerms,
    missing_items: missingItems,
    quarantined,
    deliverables,
    brief_summary,
    analyzed_at: new Date().toISOString(),
    engine: "in-memory-mock",
  };
}

/** Deterministic Scope-Lock diff engine mirroring diff_engine.py */
export function runMockDiff(
  lockedBrief: LockedBriefSnapshot,
  replyText: string
): DiffResponse {
  const replyClauses = indexClauses(replyText, "RC");
  const diffItems: DiffItem[] = [];

  const addItem = (
    category: "answered" | "new" | "changed",
    summary: string,
    previous: string | null,
    proposed: string,
    clause: Clause,
    quote: string,
    targetId: string | null = null
  ) => {
    const check = verifyQuoteInClause(clause, quote);
    if (!check.valid) return;
    diffItems.push({
      id: `D${diffItems.length + 1}`,
      category,
      target_id: targetId,
      summary,
      previous_value: previous,
      proposed_value: proposed,
      clause_id: clause.id,
      quote,
      match_type: check.match_type ?? "exact",
      quote_span: check.span ?? null,
      decision: "pending",
      source: "rule",
    });
  };

  for (const clause of replyClauses) {
    const text = clause.text;

    // Budget answered/changed
    const budgetMatch = /\$\s*[\d,]+(?:k)?/i.exec(text);
    if (budgetMatch) {
      const existingBudget = lockedBrief.requirements.find(
        (r) => r.category === "budget" && r.status === "Confirmed"
      );
      addItem(
        existingBudget ? "changed" : "answered",
        `Client specified budget: ${budgetMatch[0]}`,
        existingBudget ? existingBudget.summary : "Budget range not specified (Missing)",
        `Target budget locked at ${budgetMatch[0]}`,
        clause,
        budgetMatch[0],
        existingBudget?.id ?? null
      );
    }

    // Timeline / date answered
    const dateMatch =
      /\b(next month|next week|by friday|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2})\b/i.exec(
        text
      );
    if (dateMatch) {
      addItem(
        "answered",
        `Target launch timeline clarified (${dateMatch[0]})`,
        "Exact calendar launch date missing",
        `Target launch window: ${dateMatch[0]}`,
        clause,
        dateMatch[0]
      );
    }

    // Design reference answered
    const refMatch =
      /(?:reference site:\s*[^.!?]+|match\s+[\w.-]+\s+for\s+style|love\s+the\s+look\s+of\s+[\w.-]+)/i.exec(
        text
      );
    if (refMatch) {
      addItem(
        "answered",
        "Design reference supplied for visual direction",
        "Subjective design term ('modern' / 'clean') unconfirmed",
        refMatch[0].trim(),
        clause,
        refMatch[0].trim()
      );
    }

    // Payment simplification / scope change
    const paymentLinkMatch =
      /stripe payment link(?: for \d+ [a-z]+)?/i.exec(text);
    if (paymentLinkMatch) {
      addItem(
        "changed",
        "Payment flow scoped down to hosted Stripe payment link",
        "Custom on-site Stripe checkout & cart",
        `Use ${paymentLinkMatch[0]}`,
        clause,
        paymentLinkMatch[0]
      );
    }

    // Drop / narrow scope
    const dropMatch = /(?:drop|remove|skip)\s+[^,.!?]+(?:for v1)?/i.exec(text);
    if (dropMatch) {
      addItem(
        "changed",
        "Client proposed removing scope item from v1",
        "Included in initial draft request",
        dropMatch[0].trim(),
        clause,
        dropMatch[0].trim()
      );
    }

    // Revision cap answered
    const revMatch = /max\s+\d+\s+rounds?\s+of\s+revisions/i.exec(text);
    if (revMatch) {
      addItem(
        "answered",
        "Revision limit confirmed",
        "Unlimited revisions requested",
        revMatch[0].trim(),
        clause,
        revMatch[0].trim()
      );
    }

    // Page count answered
    const pageMatch = /\d+\s+total\s+pages:[^.!?]+/i.exec(text);
    if (pageMatch) {
      addItem(
        "answered",
        "Exact page list defined",
        "Open-ended 'etc.' pages",
        pageMatch[0].trim(),
        clause,
        pageMatch[0].trim()
      );
    }

    // Conflict resolution policy answered
    const conflictMatch = /newest timestamp should win[^.!?]*/i.exec(text);
    if (conflictMatch) {
      addItem(
        "answered",
        "Offline conflict resolution rule confirmed",
        "Merge conflict policy unspecified",
        conflictMatch[0].trim(),
        clause,
        conflictMatch[0].trim()
      );
    }

    // Notion / mocked CMS scope change
    const notionMatch = /link out to notion[^.!?]*/i.exec(text);
    if (notionMatch) {
      addItem(
        "changed",
        "Blog moved to external Notion link (keeps v1 single page)",
        "Built-in blog inside application",
        notionMatch[0].trim(),
        clause,
        notionMatch[0].trim()
      );
    }

    const mockCmsMatch = /mocked cms with real cal\.com booking embeds/i.exec(text);
    if (mockCmsMatch) {
      addItem(
        "changed",
        "Swapped custom CMS & scheduler for mocked CMS + Cal.com embeds",
        "Custom CMS and bespoke booking system",
        mockCmsMatch[0].trim(),
        clause,
        mockCmsMatch[0].trim()
      );
    }

    // New scope creep additions
    const addMatches = text.match(/(?:also\s+add|please\s+add|add\s+a?)\s+[^.!?,]+/gi);
    if (addMatches) {
      for (const rawAdd of addMatches) {
        const cleanAdd = rawAdd.trim();
        addItem(
          "new",
          `New requested addition: ${cleanAdd.replace(/^(also|please)\s+/i, "")}`,
          null,
          cleanAdd,
          clause,
          cleanAdd
        );
      }
    }
  }

  // Fallback so any arbitrary client reply yields useful inspectable items
  if (diffItems.length === 0 && replyClauses.length > 0) {
    replyClauses.slice(0, 3).forEach((clause, idx) => {
      const lower = clause.text.toLowerCase();
      const category =
        /\badd|also|plus|bonus|new|include\b/.test(lower)
          ? "new"
          : /\bchange|instead|drop|push|move|update\b/.test(lower)
            ? "changed"
            : "answered";
      addItem(
        category,
        clause.text,
        category === "new" ? null : "Previous brief item",
        clause.text,
        clause,
        clause.text
      );
      void idx;
    });
  }

  return {
    reply_text: replyText,
    reply_clauses: replyClauses,
    diff_items: diffItems,
    answered: diffItems.filter((i) => i.category === "answered"),
    new: diffItems.filter((i) => i.category === "new"),
    changed: diffItems.filter((i) => i.category === "changed"),
    quarantined: [],
    warnings: [],
    diffed_at: new Date().toISOString(),
    engine: "in-memory-mock",
  };
}

export function computeBriefFingerprint(text: string): string {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `BR-${(hash >>> 0).toString(16).toUpperCase().padStart(8, "0")}`;
}

export function buildDemoLockedBrief(caseId = "case-01"): LockedBriefSnapshot {
  const sample = CASE_FILES.find((c) => c.id === caseId) ?? CASE_FILES[0];
  const analysis = runMockAnalyze(sample.raw_text, sample.channel);
  return {
    version: "v1",
    fingerprint: computeBriefFingerprint(sample.raw_text),
    title: sample.title,
    channel: sample.channel,
    locked_at: new Date().toISOString(),
    raw_text: sample.raw_text,
    clauses: analysis.clauses,
    requirements: analysis.requirements,
    open_questions: [
      ...analysis.conflicts.map((c, idx) => ({
        id: `CQ-${idx + 1}`,
        clause_id: c.clause_ids[0] ?? null,
        phrase: c.title,
        question: c.suggested_question,
        priority: c.severity,
      })),
      ...analysis.expectation_gaps.map((g) => ({
        id: g.id,
        clause_id: g.clause_id,
        phrase: g.phrase,
        question: g.question,
        priority: g.priority ?? "medium",
      })),
    ],
    deliverables: analysis.deliverables,
    brief_summary: analysis.brief_summary,
    sample_reply: sample.sample_reply,
  };
}
