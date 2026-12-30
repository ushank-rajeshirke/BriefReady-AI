"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import type { ExpectationGapCard as GapCardType } from "@/lib/types";

interface ExpectationGapCardProps {
  card: GapCardType;
  onHighlightPhrase?: (clauseId: string, phrase: string) => void;
}

export function ExpectationGapCard({
  card,
  onHighlightPhrase,
}: ExpectationGapCardProps) {
  return (
    <div className="rounded-2xl border border-amber-500/28 bg-[#FFFBEB]/85 p-4 transition hover:border-amber-500/50 ">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onHighlightPhrase?.(card.clause_id, card.phrase)}
            className="rounded-md bg-[#1E3A8A] px-2 py-0.5 font-mono text-[10px] font-bold text-white transition hover:bg-[#2563EB]"
          >
            {card.clause_id}
          </button>
          <span className="font-mono text-xs font-bold text-amber-900 ">
            “{card.phrase}”
          </span>
        </div>
        <span className="rounded-full border border-amber-500/35 bg-white/80 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-amber-800 ">
          {card.category} · 2 Unconfirmed
        </span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="rounded-xl border border-amber-500/18 bg-white/90 p-3 ">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#64748B]">
            Interpretation A · Unconfirmed
          </span>
          <p className="mt-1 text-xs leading-relaxed text-[#0F172A] ">
            {card.interpretation_a}
          </p>
        </div>
        <div className="rounded-xl border border-amber-500/18 bg-white/90 p-3 ">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#64748B]">
            Interpretation B · Unconfirmed
          </span>
          <p className="mt-1 text-xs leading-relaxed text-[#0F172A] ">
            {card.interpretation_b}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#1E3A8A]/8 px-3 py-2 text-xs font-semibold text-[#1E3A8A] ">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0891B2] " />
        <span>Ask client: {card.question}</span>
      </div>
    </div>
  );
}
