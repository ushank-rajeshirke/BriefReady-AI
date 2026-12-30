"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  GitCompareArrows,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";
import { computeScopeDiff } from "@/lib/api";
import { buildDemoLockedBrief } from "@/lib/mockEngine";
import { useSession } from "@/lib/sessionStore";
import { ClauseViewer } from "@/components/ClauseViewer";
import { ScopeLockDiffPanel } from "@/components/ScopeLockDiffPanel";
import { CopyButton } from "@/components/CopyButtons";
import { Footer } from "@/components/Footer";

export default function ScopeLockPage() {
  const {
    lockedBrief,
    setLockedBrief,
    diffResult,
    setDiffResult,
    updateDiffDecision,
    pushToast,
  } = useSession();

  const [replyText, setReplyText] = useState(
    lockedBrief?.sample_reply ??
 "We can start with a Stripe payment link for 5 signature cakes. Target budget is $1,500 and launch next month. Reference site: Tartine Bakery. Also add automated PDF invoice emails."
  );
  const [isDiffing, setIsDiffing] = useState(false);
  const [activeClauseId, setActiveClauseId] = useState<string | null>(null);
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [activeSpan, setActiveSpan] = useState<[number, number] | null>(null);

  const handleLoadDemo = () => {
    const demo = buildDemoLockedBrief("case-01");
    setLockedBrief(demo);
    setDiffResult(null);
    setReplyText(
      demo.sample_reply ??
 "We can start with a Stripe payment link for 5 cakes. Budget is $1,500 and launch next month. Also add automated PDF invoice emails."
    );
    pushToast("Loaded demo locked brief (v1) for Case № 01.", "info");
  };

  const handleRunDiff = async () => {
    if (!lockedBrief) {
      pushToast("Lock a brief or load the demo snapshot first.", "warning");
      return;
    }
    if (!replyText.trim()) {
      pushToast("Paste the client's reply before running Scope Diff.", "warning");
      return;
    }
    setIsDiffing(true);
    try {
      const res = await computeScopeDiff(lockedBrief, replyText.trim());
      setDiffResult(res);
      setActiveClauseId(res.reply_clauses[0]?.id ?? null);
      pushToast(
 `Scope diff complete: ${res.diff_items.length} item(s) detected — awaiting your Accept/Reject.`,
 "success"
      );
    } finally {
      setIsDiffing(false);
    }
  };

  const stats = useMemo(() => {
    const items = diffResult?.diff_items ?? [];
    return {
      answered: items.filter((i) => i.category === "answered").length,
      newItems: items.filter((i) => i.category === "new").length,
      changed: items.filter((i) => i.category === "changed").length,
      pending: items.filter((i) => i.decision === "pending").length,
      accepted: items.filter((i) => i.decision === "accepted").length,
      rejected: items.filter((i) => i.decision === "rejected").length,
    };
  }, [diffResult]);

  // Updated brief copy ONLY includes Locked v1 + Explicitly ACCEPTED items
  const updatedBriefText = useMemo(() => {
    if (!lockedBrief) return "";
    const accepted = diffResult?.diff_items.filter((i) => i.decision === "accepted") ?? [];
    const rejected = diffResult?.diff_items.filter((i) => i.decision === "rejected") ?? [];

    const lines = [
 `# Approved Brief (${lockedBrief.version}${accepted.length > 0 ? " + Accepted Revisions" : ""})`,
 `Fingerprint: ${lockedBrief.fingerprint}`,
 "",
      lockedBrief.brief_summary,
    ];

    if (accepted.length > 0) {
      lines.push(
 "",
 "## Explicitly Accepted Reply Updates",
        ...accepted.map(
          (i) => `- [${i.category.toUpperCase()} · ${i.clause_id}] ${i.proposed_value} ("${i.quote}")`
        )
      );
    }

    if (rejected.length > 0) {
      lines.push(
 "",
 "## Excluded / Rejected Items (Out of Scope)",
        ...rejected.map((i) => `- [REJECTED] ${i.summary}`)
      );
    }

    return lines.join("\n");
  }, [lockedBrief, diffResult]);

  const creepPercent = useMemo(() => {
    const total = diffResult?.diff_items.length ?? 0;
    if (total === 0) return 0;
    return Math.round(((stats.newItems + stats.changed) / total) * 100);
  }, [diffResult, stats]);

  return (
    <div className="min-h-screen bg-[var(--surface-inner)] pt-24 sm:pt-28">
      <div className="mx-auto max-w-7xl px-6 pb-16">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="eyebrow-pill">
              <span className="text-[#06B6D4]">⊕</span>
              Creep Radar & Human Gate
            </span>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-[-0.04em] text-[#0F172A] sm:text-5xl">
              Scope Lock<span className="text-[#06B6D4]">.</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#475569] sm:text-base">
              Compare your immutable locked brief against a client reply. Every item is
              categorized as <strong>Answered</strong>, <strong>New</strong>, or{" "}
              <strong>Changed</strong> — nothing updates without your explicit Accept.
            </p>
          </div>
          <Link
            href="/workspace"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E3A8A]/18 bg-white px-4 py-2 text-xs font-semibold text-[#1E3A8A] transition hover:bg-[#EFF6FF] "
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Workspace
          </Link>
        </div>

        {/* Creep Radar Summary Strip */}
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "ANSWERED", value: stats.answered, cls: "text-[#059669] " },
            { label: "NEW (CREEP)", value: stats.newItems, cls: "text-[#0891B2] " },
            { label: "CHANGED", value: stats.changed, cls: "text-[#2563EB] " },
            { label: "PENDING", value: stats.pending, cls: "text-[#D97706] " },
            { label: "ACCEPTED", value: stats.accepted, cls: "text-[#059669] " },
            { label: "REJECTED", value: stats.rejected, cls: "text-[#E11D48] " },
          ].map((tile) => (
            <div
              key={tile.label}
              className="rounded-2xl border border-[#E2DFD7] bg-white p-4 shadow-sm"
            >
              <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#64748B] ">
                {tile.label}
              </span>
              <p className={`mt-1 font-display text-3xl font-extrabold ${tile.cls}`}>
                {tile.value}
              </p>
            </div>
          ))}
        </div>

        {/* Main Split Layout */}
        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: Locked Brief v1 Snapshot */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-[24px] border border-[#E2DFD7] bg-white p-5 shadow-sm sm:p-6">
              {!lockedBrief ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DEDAD0] bg-[#FAF9F6] p-8 text-center">
                  <Lock className="h-8 w-8 text-[#1E3A8A] " />
                  <h2 className="mt-3 font-display text-xl font-bold text-[#0F172A] ">
                    No locked brief yet
                  </h2>
                  <p className="mt-1.5 text-xs text-[#64748B] ">
                    Lock a brief in Workspace, or load our ready-to-test bakery case
                    snapshot (<code className="rounded bg-white px-1 font-mono text-[11px] ">v1</code>) to try Scope-Lock Diff right now.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleLoadDemo}
                      className="rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#2563EB]"
                    >
                      Load Demo Locked Brief
                    </button>
                    <Link
                      href="/workspace"
                      className="rounded-xl border border-[#1E3A8A]/20 px-4 py-2 text-xs font-semibold text-[#1E3A8A] "
                    >
                      Go to Workspace
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="pill-new inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
                      <Lock className="h-3 w-3" />
                      {lockedBrief.version} · LOCKED
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#64748B]">
                      {lockedBrief.fingerprint}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F172A] ">
                      {lockedBrief.title}
                    </h2>
                    <p className="mt-0.5 font-mono text-[10px] text-[#64748B]">
                      Locked {new Date(lockedBrief.locked_at).toLocaleString()} ·{" "}
                      {lockedBrief.clauses.length} source clauses
                    </p>
                  </div>

                  {/* Scope items snapshot */}
                  <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
                    {lockedBrief.requirements.map((req) => (
                      <div
                        key={req.id}
                        className="rounded-xl border border-[#E2DFD7] bg-[#FAF9F6] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold text-[#1E3A8A] ">
                            {req.id} {req.clause_id ? `· ${req.clause_id}` : ""}
                          </span>
                          <span
                            className={
                              req.status === "Confirmed"
                                ? "pill-confirmed rounded-full px-2 py-0.5 font-mono text-[9px] font-bold"
                                : req.status === "Unclear"
                                  ? "pill-unclear rounded-full px-2 py-0.5 font-mono text-[9px] font-bold"
                                  : "pill-quarantine rounded-full px-2 py-0.5 font-mono text-[9px] font-bold"
                            }
                          >
                            {req.status}
                          </span>
                        </div>
                        <p className="mt-1 font-medium text-[#0F172A] ">
                          {req.summary}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between border-t border-[#1E3A8A]/10 pt-3 ">
                    <button
                      type="button"
                      onClick={handleLoadDemo}
                      className="font-mono text-[11px] font-semibold text-[#2563EB] hover:underline "
                    >
                      Load Demo Case Snapshot
                    </button>
                    <span className="font-mono text-[10px] text-[#64748B]">
                      Read-only baseline
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Reply Clauses trace view once diffed */}
            {diffResult && (
              <div className="rounded-[24px] border border-[#E2DFD7] bg-white p-5 shadow-sm sm:p-6">
                <ClauseViewer
                  title="Reply Clauses (Traceable)"
                  clauses={diffResult.reply_clauses}
                  activeClauseId={activeClauseId}
                  activeQuote={activeQuote}
                  activeSpan={activeSpan}
                  onSelectClause={(id) => {
                    setActiveClauseId(id);
                    setActiveQuote(null);
                    setActiveSpan(null);
                  }}
                />
              </div>
            )}
          </div>

          {/* RIGHT: Paste Reply + Diff Results + Approved Updated Brief */}
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-[24px] border border-[#E2DFD7] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#334155] ">
                  <GitCompareArrows className="h-4 w-4 text-[#0891B2] " />
                  Client Reply Diff
                </h2>
                {lockedBrief?.sample_reply && (
                  <button
                    type="button"
                    onClick={() => setReplyText(lockedBrief.sample_reply ?? "")}
                    className="font-mono text-[10px] font-semibold text-[#2563EB] hover:underline "
                  >
                    Fill sample reply
                  </button>
                )}
              </div>

              <textarea
                rows={4}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Paste the client's follow-up email, Slack message, or WhatsApp reply..."
                className="mt-3 w-full rounded-2xl border border-[#DEDAD0] bg-[#FAF9F6] p-4 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={isDiffing}
                  onClick={() => void handleRunDiff()}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1E3A8A] to-[#0891B2] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-65"
                >
                  {isDiffing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Scanning Reply…
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Run Scope Diff
                    </>
                  )}
                </button>

                {diffResult && (
                  <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[#475569] ">
                    <span>Creep Ratio:</span>
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-[#1E3A8A]/12 ">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#06B6D4] transition-all duration-300"
                        style={{ width: `${creepPercent}%` }}
                      />
                    </div>
                    <span>{creepPercent}%</span>
                  </div>
                )}
              </div>

              <div className="mt-6">
                <ScopeLockDiffPanel
                  items={diffResult?.diff_items ?? []}
                  onDecide={(id, decision) => {
                    updateDiffDecision(id, decision);
                    pushToast(
                      decision === "accepted"
                        ? `${id} accepted into updated brief.`
                        : decision === "rejected"
                          ? `${id} rejected and excluded from scope.`
                          : `${id} reset to pending review.`,
                      decision === "accepted" ? "success" : "info"
                    );
                  }}
                  onHighlightReply={(clauseId, quote, span) => {
                    setActiveClauseId(clauseId);
                    setActiveQuote(quote);
                    setActiveSpan(span ?? null);
                  }}
                />
              </div>
            </div>

            {/* Approved Updated Brief Output */}
            {lockedBrief && (
              <div className="rounded-[24px] border border-[#E2DFD7] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#0F172A] ">
                      Updated Approved Brief
                    </h3>
                    <p className="text-xs text-[#64748B] ">
                      Combines Locked v1 + <strong>only Accepted</strong> reply items.
                    </p>
                  </div>
                  <CopyButton
                    text={updatedBriefText}
                    label="Copy Updated Brief"
                    variant="primary"
                    toastMessage="Updated approved brief copied!"
                  />
                </div>
                <pre className="mt-4 max-h-72 overflow-auto whitespace-pre-wrap rounded-2xl border border-[#E2DFD7] bg-[#FAF9F6] p-4 font-mono text-[12px] leading-relaxed text-[#0F172A]">
                  {updatedBriefText}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer showClosingBand={false} />
    </div>
  );
}
