"use client";

import React, { useEffect, useRef } from "react";
import clsx from "clsx";
import type { Clause } from "@/lib/types";

interface ClauseViewerProps {
  clauses: Clause[];
  activeClauseId: string | null;
  activeQuote: string | null;
  activeSpan?: [number, number] | null;
  onSelectClause?: (clauseId: string) => void;
  title?: string;
}

function renderHighlightedText(
  text: string,
  quote: string | null,
  span?: [number, number] | null
) {
  if (span && span[0] >= 0 && span[1] > span[0] && span[1] <= text.length) {
    return (
      <>
        {text.slice(0, span[0])}
        <mark className="br-quote-highlight rounded-md bg-cyan-200/85 px-1 py-0.5 font-medium text-[#082F49] ">
          {text.slice(span[0], span[1])}
        </mark>
        {text.slice(span[1])}
      </>
    );
  }
  if (quote && quote.trim().length > 0) {
    const idx = text.toLowerCase().indexOf(quote.toLowerCase());
    if (idx !== -1) {
      return (
        <>
          {text.slice(0, idx)}
          <mark className="br-quote-highlight rounded-md bg-cyan-200/85 px-1 py-0.5 font-medium text-[#082F49] ">
            {text.slice(idx, idx + quote.length)}
          </mark>
          {text.slice(idx + quote.length)}
        </>
      );
    }
  }
  return text;
}

export function ClauseViewer({
  clauses,
  activeClauseId,
  activeQuote,
  activeSpan,
  onSelectClause,
  title = "Indexed Clauses",
}: ClauseViewerProps) {
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!activeClauseId) return;
    const node = itemRefs.current[activeClauseId];
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeClauseId, activeQuote]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#64748B] ">
          {title} ({clauses.length})
        </h3>
        <span className="font-mono text-[10px] text-[#0891B2] ">
          Click any item to trace source
        </span>
      </div>

      <div className="space-y-2">
        {clauses.map((clause) => {
          const isActive = activeClauseId === clause.id;
          return (
            <div
              key={clause.id}
              ref={(el) => {
                itemRefs.current[clause.id] = el;
              }}
              onClick={() => onSelectClause?.(clause.id)}
              className={clsx(
 "cursor-pointer rounded-2xl border p-3.5 transition-all",
                isActive
                  ? "border-[#06B6D4] bg-[#ECFEFF]/65 shadow-sm ring-2 ring-[#06B6D4]/20 "
                  : "border-[#1E3A8A]/12 bg-[#F4F8FC] hover:border-[#2563EB]/35 "
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={clsx(
 "inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[11px] font-bold",
                    isActive
                      ? "bg-[#0891B2] text-white "
                      : "bg-[#1E3A8A] text-white "
                  )}
                >
                  {clause.id}
                </span>
                <span className="font-mono text-[10px] text-[#64748B] ">
                  chars {clause.start}–{clause.end}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#0F172A] ">
                {isActive
                  ? renderHighlightedText(clause.text, activeQuote, activeSpan)
                  : clause.text}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
