"use client";

import React from "react";
import { Check, Quote, RotateCcw, X } from "lucide-react";
import clsx from "clsx";
import type { DiffCategory, DiffDecision, DiffItem } from "@/lib/types";

interface ScopeLockDiffPanelProps {
  items: DiffItem[];
  onDecide: (diffId: string, decision: DiffDecision) => void;
  onHighlightReply: (
    clauseId: string,
    quote: string,
    span?: [number, number] | null
  ) => void;
}

const CAT_META: Record<
  DiffCategory,
  { label: string; pill: string; border: string }
> = {
  answered: {
    label: "Answered",
    pill: "pill-confirmed",
    border: "border-emerald-500/24 ",
  },
  new: {
    label: "New · Creep",
    pill: "pill-new",
    border: "border-cyan-500/28 ",
  },
  changed: {
    label: "Changed",
    pill: "pill-changed",
    border: "border-blue-500/28 ",
  },
};

export function ScopeLockDiffPanel({
  items,
  onDecide,
  onHighlightReply,
}: ScopeLockDiffPanelProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#1E3A8A]/18 bg-[#F4F8FC] p-8 text-center text-sm text-[#64748B] ">
        No reply items matched yet. Paste a client reply and click{" "}
        <strong>Run Scope Diff</strong>.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const meta = CAT_META[item.category];
        return (
          <div
            key={item.id}
            className={clsx(
 "rounded-2xl border p-4 transition-all sm:p-5",
              item.decision === "accepted"
                ? "border-emerald-500/45 bg-[#ECFDF5]/60 "
                : item.decision === "rejected"
                  ? "border-rose-400/40 bg-[#FFF1F2]/55 opacity-80 "
                  : clsx("bg-white ", meta.border)
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-bold text-[#64748B]">
                  {item.id}
                </span>
                <span
                  className={clsx(
 "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em]",
                    meta.pill
                  )}
                >
                  {meta.label}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onHighlightReply(item.clause_id, item.quote, item.quote_span)
                  }
                  className="rounded bg-[#1E3A8A] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white transition hover:bg-[#2563EB]"
                >
                  {item.clause_id}
                </button>
              </div>

              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#475569] ">
                {item.decision === "pending" ? "Awaiting Review" : item.decision}
              </span>
            </div>

            <p
              className={clsx(
 "mt-2.5 text-sm font-bold text-[#0F172A] ",
                item.decision === "rejected" && "line-through opacity-70"
              )}
            >
              {item.summary}
            </p>

            {/* Previous vs Proposed */}
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-[#1E3A8A]/10 bg-[#F4F8FC] p-3 text-xs ">
                <span className="font-mono text-[10px] font-semibold uppercase text-[#64748B]">
                  Locked v1 Baseline
                </span>
                <p className="mt-1 text-[#334155] ">
                  {item.previous_value ?? "Not in locked v1 (brand new addition)"}
                </p>
              </div>
              <div className="rounded-xl border border-[#0891B2]/20 bg-[#ECFEFF]/60 p-3 text-xs ">
                <span className="font-mono text-[10px] font-semibold uppercase text-[#0891B2] ">
                  Client Proposed Update
                </span>
                <p className="mt-1 font-medium text-[#0F172A] ">
                  {item.proposed_value}
                </p>
              </div>
            </div>

            {/* Verified Reply Quote */}
            <button
              type="button"
              onClick={() =>
                onHighlightReply(item.clause_id, item.quote, item.quote_span)
              }
              className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[#0891B2]/25 bg-white px-2.5 py-1 text-left text-xs text-[#0E7490] transition hover:border-[#06B6D4] "
            >
              <Quote className="h-3 w-3 shrink-0" />
              <span className="truncate">
                “{item.quote}” · {item.match_type}
              </span>
            </button>

            {/* Explicit Human Decision Controls */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#1E3A8A]/10 pt-3.5 ">
              <button
                type="button"
                onClick={() => onDecide(item.id, "accepted")}
                className={clsx(
 "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition",
                  item.decision === "accepted"
                    ? "bg-[#059669] text-white shadow-sm"
                    : "border border-emerald-500/40 bg-[#ECFDF5] text-emerald-800 hover:bg-[#059669] hover:text-white "
                )}
              >
                <Check className="h-3.5 w-3.5" />
                Accept
              </button>
              <button
                type="button"
                onClick={() => onDecide(item.id, "rejected")}
                className={clsx(
 "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition",
                  item.decision === "rejected"
                    ? "bg-[#E11D48] text-white shadow-sm"
                    : "border border-rose-500/40 bg-[#FFF1F2] text-rose-800 hover:bg-[#E11D48] hover:text-white "
                )}
              >
                <X className="h-3.5 w-3.5" />
                Reject
              </button>
              {item.decision !== "pending" && (
                <button
                  type="button"
                  onClick={() => onDecide(item.id, "pending")}
                  className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium text-[#64748B] transition hover:text-[#0F172A] "
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset to Pending
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
