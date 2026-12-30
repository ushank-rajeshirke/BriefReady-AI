"use client";

import React, { useMemo, useState } from "react";
import { Check, Lock, RotateCcw, Sparkles, X } from "lucide-react";
import clsx from "clsx";
import { SubTabBar } from "./SubTabBar";
import type { WorkspaceDiffItem, WorkspaceProject } from "../workspaceTypes";

interface ScopeLockModuleProps {
  project: WorkspaceProject;
  searchQuery: string;
  onUpdateReplyText: (text: string) => void;
  onCompareReply: () => void;
  onLockBrief: () => void;
  onDecideDiff: (diffId: string, decision: WorkspaceDiffItem["decision"]) => void;
}

export function ScopeLockModule({
  project,
  searchQuery,
  onUpdateReplyText,
  onCompareReply,
  onLockBrief,
  onDecideDiff,
}: ScopeLockModuleProps) {
  const [tab, setTab] = useState("diff");

  const q = searchQuery.trim().toLowerCase();
  const visibleItems = useMemo(
    () =>
      project.diffItems.filter((item) => {
        if (tab === "new" && item.category !== "new") return false;
        if (tab === "changed" && item.category !== "changed") return false;
        if (tab === "answered" && item.category !== "answered") return false;
        if (q && !`${item.summary} ${item.replyQuote} ${item.proposedValue}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      }),
    [project.diffItems, tab, q]
  );

  const acceptedCount = project.diffItems.filter((d) => d.decision === "accepted").length;

  return (
    <div className="space-y-4">
      <SubTabBar
        layoutId="tab-lock"
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "diff", label: "Diff review", count: project.diffItems.length },
          { id: "approved", label: "Approved v1" },
          { id: "new", label: "New requests", count: project.diffItems.filter((d) => d.category === "new").length },
          { id: "changed", label: "Changed terms", count: project.diffItems.filter((d) => d.category === "changed").length },
          { id: "answered", label: "Answered", count: project.diffItems.filter((d) => d.category === "answered").length },
        ]}
      />

      {/* Reply Input Box */}
      {tab !== "approved" && (
        <div className="rounded-2xl border border-[#E2DFD7] bg-white p-5 ">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#64748B]">
              Client Follow-Up Reply
            </span>
            <div className="flex items-center gap-2">
              {project.lockedAt ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFEFF] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#0891B2] ">
                  <Lock className="h-3 w-3" />
                  v1 Locked · {acceptedCount} Accepted
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onLockBrief}
                  className="inline-flex items-center gap-1 rounded-full border border-[#2563EB]/35 px-3 py-1 font-mono text-[10px] font-bold text-[#2563EB] hover:bg-[#EFF6FF]"
                >
                  <Lock className="h-3 w-3" />
                  Lock v1 first
                </button>
              )}
            </div>
          </div>

          <textarea
            rows={3}
            value={project.replyText}
            onChange={(e) => onUpdateReplyText(e.target.value)}
            placeholder="Paste the client's follow-up WhatsApp, Slack, or email reply..."
            className="mt-3 w-full rounded-xl border border-[#E2DFD7] bg-[#F4F8FC] p-3.5 text-xs leading-relaxed text-[#0F172A] focus:border-[#2563EB] focus:outline-none "
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-[#64748B]">
              Nothing updates automatically — click Accept or Reject on each item.
            </span>
            <button
              type="button"
              onClick={onCompareReply}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Compare Reply
            </button>
          </div>
        </div>
      )}

      {tab === "approved" ? (
        <div className="rounded-2xl border border-[#E2DFD7] bg-white p-5 ">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 ">
            <h4 className="font-display text-base font-bold text-[#0F172A] ">
              Updated Approved Brief ({acceptedCount} accepted revision{acceptedCount === 1 ? "" : "s"})
            </h4>
            {project.lockedAt && (
              <span className="font-mono text-[10px] text-[#0891B2]">
                {project.lockedFingerprint}
              </span>
            )}
          </div>
          <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl bg-[#F4F8FC] p-4 font-mono text-[11.5px] leading-relaxed text-[#0F172A] ">
            {`${project.draftBrief}\n\n## Accepted Reply Changes (${acceptedCount})\n${
              project.diffItems
                .filter((d) => d.decision === "accepted")
                .map((d) => `- [${d.category.toUpperCase()} · ${d.clauseRef}] ${d.proposedValue}`)
                .join("\n") || "- None accepted yet."
            }`}
          </pre>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-[#64748B] ">
              No diff items in this view yet. Click <strong>Compare Reply</strong> above.
            </div>
          ) : (
            visibleItems.map((item) => (
              <div
                key={item.id}
                className={clsx(
 "rounded-2xl border p-4 transition-all sm:p-5",
                  item.decision === "accepted"
                    ? "border-emerald-400/60 bg-[#ECFDF5]/60 "
                    : item.decision === "rejected"
                      ? "border-rose-300/60 bg-[#FFF1F2]/55 opacity-75 "
                      : "border-[#E2DFD7] bg-white "
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={clsx(
 "rounded-full px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase",
                        item.category === "new"
                          ? "pill-new"
                          : item.category === "changed"
                            ? "pill-changed"
                            : "pill-confirmed"
                      )}
                    >
                      {item.category}
                    </span>
                    <span className="rounded bg-[#1E3A8A] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-white">
                      {item.clauseRef}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#64748B]">
                    {item.decision}
                  </span>
                </div>

                <h4
                  className={clsx(
 "mt-2.5 font-display text-base font-bold text-[#0F172A] ",
                    item.decision === "rejected" && "line-through"
                  )}
                >
                  {item.summary}
                </h4>

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-xl bg-[#F8FAFC] p-3 text-xs ">
                    <span className="font-mono text-[9.5px] font-bold uppercase text-[#64748B]">
                      v1 Baseline
                    </span>
                    <p className="mt-1 text-[#334155] ">
                      {item.previousValue ?? "Not in v1 (new addition)"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#EFF6FF] p-3 text-xs ">
                    <span className="font-mono text-[9.5px] font-bold uppercase text-[#1E3A8A] ">
                      Reply Quote
                    </span>
                    <p className="mt-1 font-medium text-[#0F172A] ">
                      “{item.replyQuote}”
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 ">
                  <button
                    type="button"
                    onClick={() => onDecideDiff(item.id, "accepted")}
                    className={clsx(
 "inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold transition",
                      item.decision === "accepted"
                        ? "bg-[#059669] text-white"
                        : "border border-emerald-400/60 bg-[#ECFDF5] text-emerald-800 hover:bg-[#059669] hover:text-white "
                    )}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => onDecideDiff(item.id, "rejected")}
                    className={clsx(
 "inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold transition",
                      item.decision === "rejected"
                        ? "bg-rose-600 text-white"
                        : "border border-rose-400/60 bg-[#FFF1F2] text-rose-800 hover:bg-rose-600 hover:text-white "
                    )}
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </button>
                  {item.decision !== "pending" && (
                    <button
                      type="button"
                      onClick={() => onDecideDiff(item.id, "pending")}
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F172A] "
                    >
                      <RotateCcw className="h-3 w-3" />
                      Undo
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
