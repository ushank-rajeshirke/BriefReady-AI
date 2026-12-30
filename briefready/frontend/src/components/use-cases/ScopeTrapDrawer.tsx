"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  GitCompareArrows,
  ShieldBan,
  Sparkles,
} from "lucide-react";
import { CATEGORY_META, type ScopeTrap } from "@/data/scope-traps";
import { HairlineIconButton } from "@/components/ui/HairlineIconButton";
import { useSession } from "@/lib/sessionStore";

interface ScopeTrapDrawerProps {
  trap: ScopeTrap | null;
  onClose: () => void;
}

export function ScopeTrapDrawer({ trap, onClose }: ScopeTrapDrawerProps) {
  const { pushToast } = useSession();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [trap?.id]);

  useEffect(() => {
    if (!trap) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [trap, onClose]);

  const handleCopyQuestion = async () => {
    if (!trap) return;
    try {
      await navigator.clipboard.writeText(trap.clientQuestion);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = trap.clientQuestion;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    pushToast("Client question copied to clipboard.", "success");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {trap && (
        <motion.div
          key="trap-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-[120] flex items-center justify-end bg-[#080E1E]/55 backdrop-blur-sm sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={`Inspect trap ${trap.number}: ${trap.title}`}
        >
          <motion.aside
            key={trap.id}
            initial={{ x: "100%", opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0.7 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-[490px] flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[92vh] sm:rounded-[28px] sm:border sm:border-[#E2DFD7]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#E2DFD7] px-6 py-5 ">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-white"
                    style={{ backgroundColor: CATEGORY_META[trap.category].tabHex }}
                  >
                    {trap.category}
                  </span>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748B] ">
                    Trap № {trap.number} · Caught by {trap.caughtBy}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.03em] text-[#0F172A] ">
                  {trap.title}
                </h2>
              </div>

              <HairlineIconButton
                icon="close"
                label="Close trap inspector"
                size="md"
                accent="cobalt"
                onClick={onClose}
              />
            </div>

            {/* Body: 3 Crisp Blocks */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
              {/* Block 1: Source Clause */}
              <div className="rounded-2xl border border-[#E2DFD7] bg-[#FAF9F6] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#64748B] ">
                    01 · Source Clause
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded bg-[#1E3A8A] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    {trap.clauseLabel} · {trap.channel}
                  </span>
                </div>

                <p className="mt-3 text-[13.5px] leading-relaxed text-[#0F172A] ">
                  “{trap.rawBefore}
                  <mark
                    className="rounded px-1.5 py-0.5 font-semibold"
                    style={{
                      backgroundColor: CATEGORY_META[trap.category].softBg,
                      color: CATEGORY_META[trap.category].softText,
                    }}
                  >
                    {trap.riskyPhrase}
                  </mark>
                  {trap.rawAfter}”
                </p>
                <p className="mt-2 font-mono text-[10px] text-[#64748B]">
                  From: {trap.sender}
                </p>
              </div>

              {/* Block 2: Why It's Risky */}
              <div className="rounded-2xl border border-[#E2DFD7] bg-white p-4 shadow-sm ">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#64748B] ">
                  {trap.riskBlock.mode === "quarantine" ? (
                    <ShieldBan className="h-3.5 w-3.5 text-[#EF4444]" />
                  ) : trap.riskBlock.mode === "diff" ? (
                    <GitCompareArrows className="h-3.5 w-3.5 text-[#1E3A8A] " />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-[#F97316]" />
                  )}
                  02 · Why It’s Risky
                </span>
                <h3 className="mt-2 font-display text-base font-bold text-[#0F172A] ">
                  {trap.riskBlock.heading}
                </h3>

                {trap.riskBlock.mode === "interpretations" && (
                  <div className="mt-3 space-y-2">
                    <div className="rounded-xl border border-[#E2DFD7] bg-[#F8FAFC] p-3 text-xs ">
                      <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#2563EB] ">
                        Unconfirmed A
                      </span>
                      <p className="mt-1 leading-relaxed text-[#334155] ">
                        {trap.riskBlock.optionA}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E2DFD7] bg-[#F8FAFC] p-3 text-xs ">
                      <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#0891B2] ">
                        Unconfirmed B
                      </span>
                      <p className="mt-1 leading-relaxed text-[#334155] ">
                        {trap.riskBlock.optionB}
                      </p>
                    </div>
                  </div>
                )}

                {trap.riskBlock.mode === "conflict" && (
                  <div className="mt-3 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold">
                      <span className="rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-[#1E3A8A] ">
                        “{trap.riskBlock.leftTerm}”
                      </span>
                      <span className="text-[#F97316]">⚡</span>
                      <span className="rounded-lg bg-[#FFF7ED] px-2.5 py-1 text-[#EA580C] ">
                        “{trap.riskBlock.rightTerm}”
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#475569] ">
                      {trap.riskBlock.explanation}
                    </p>
                  </div>
                )}

                {trap.riskBlock.mode === "diff" && (
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#E2DFD7] bg-[#F8FAFC] p-3 text-xs ">
                      <span className="font-mono text-[9.5px] font-bold uppercase text-[#64748B]">
                        {trap.riskBlock.beforeLabel}
                      </span>
                      <p className="mt-1 text-[#334155] ">
                        {trap.riskBlock.beforeValue}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#1E3A8A]/25 bg-[#EFF6FF] p-3 text-xs ">
                      <span className="font-mono text-[9.5px] font-bold uppercase text-[#1E3A8A] ">
                        {trap.riskBlock.afterLabel}
                      </span>
                      <p className="mt-1 font-medium text-[#0F172A] ">
                        {trap.riskBlock.afterValue}
                      </p>
                    </div>
                  </div>
                )}

                {trap.riskBlock.mode === "quarantine" && (
                  <div className="mt-3 space-y-2">
                    <div className="rounded-xl border border-dashed border-rose-400 bg-[#FFF1F2] p-3 text-xs ">
                      <span className="font-mono text-[9.5px] font-bold uppercase text-[#DC2626] ">
                        {trap.riskBlock.reason}
                      </span>
                      <p className="mt-1 font-semibold text-rose-950 ">
                        {trap.riskBlock.claimed}
                      </p>
                    </div>
                    <p className="text-xs leading-relaxed text-[#475569] ">
                      {trap.riskBlock.explanation}
                    </p>
                  </div>
                )}
              </div>

              {/* Block 3: One Client Question */}
              <div className="rounded-2xl border border-[#06B6D4]/30 bg-[#0B1224] p-4 text-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#22D3EE]">
                    <Sparkles className="h-3.5 w-3.5" />
                    03 · One Client Question
                  </span>
                </div>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-white">
                  “{trap.clientQuestion}”
                </p>

                <button
                  type="button"
                  onClick={handleCopyQuestion}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied ✓
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Question
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Footer Action */}
            <div className="flex items-center justify-between border-t border-[#E2DFD7] px-6 py-4 ">
              <span className="font-mono text-[10px] text-[#64748B]">
                Zero silent assumptions
              </span>
              <Link
                href={`/workspace?case=${trap.workspaceCaseId}`}
                onClick={onClose}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] transition hover:text-[#1D4ED8] "
              >
                Open in Workspace
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
