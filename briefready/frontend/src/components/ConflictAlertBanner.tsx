"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import clsx from "clsx";
import type { ConflictAlert } from "@/lib/types";

interface ConflictAlertBannerProps {
  conflicts: ConflictAlert[];
  onHighlightEvidence?: (
    clauseId: string,
    quote: string,
    span?: [number, number]
  ) => void;
}

export function ConflictAlertBanner({
  conflicts,
  onHighlightEvidence,
}: ConflictAlertBannerProps) {
  if (conflicts.length === 0) return null;

  return (
    <div className="space-y-3">
      {conflicts.map((conflict) => (
        <div
          key={conflict.id}
          className={clsx(
 "rounded-2xl border p-4 sm:p-5",
            conflict.severity === "high"
              ? "border-rose-500/35 bg-[#FFF1F2] "
              : "border-amber-500/35 bg-[#FFFBEB] "
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={clsx(
 "inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em]",
                conflict.severity === "high"
                  ? "text-rose-700 "
                  : "text-amber-800 "
              )}
            >
              <AlertTriangle className="h-4 w-4" />
              Conflict Alert · {conflict.rule_id}
            </span>
            <span
              className={clsx(
 "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase",
                conflict.severity === "high"
                  ? "bg-rose-600 text-white"
                  : "bg-amber-600 text-white"
              )}
            >
              {conflict.severity}
            </span>
          </div>

          <h4 className="mt-2 font-display text-lg font-bold text-[#0F172A] ">
            {conflict.title}
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-[#334155] ">
            {conflict.explanation}
          </p>

          {/* Evidence chips */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {conflict.evidence.map((ev, i) => (
              <button
                key={`${conflict.id}-${i}`}
                type="button"
                onClick={() =>
                  onHighlightEvidence?.(ev.clause_id, ev.quote, ev.span)
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#1E3A8A]/18 bg-white/90 px-2 py-1 font-mono text-[11px] font-semibold text-[#1E3A8A] transition hover:border-[#2563EB] hover:bg-[#EFF6FF] "
              >
                <span className="rounded bg-[#1E3A8A] px-1 text-[9px] text-white ">
                  {ev.clause_id}
                </span>
                “{ev.quote}”
              </button>
            ))}
          </div>

          <p className="mt-3 rounded-xl bg-white/80 px-3 py-2 text-xs font-medium text-[#1E3A8A] ">
            Suggested question: {conflict.suggested_question}
          </p>
        </div>
      ))}
    </div>
  );
}
