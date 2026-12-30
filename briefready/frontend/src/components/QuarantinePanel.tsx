"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, ShieldBan, Trash2, X } from "lucide-react";
import clsx from "clsx";
import type { Clause, QuarantinedItem } from "@/lib/types";

interface QuarantinePanelProps {
  items: QuarantinedItem[];
  clauses: Clause[];
  onDismiss: (id: string) => void;
  onRestore: (id: string, verifiedQuote: string) => void;
  onHighlightClause?: (clauseId: string | null) => void;
}

export function QuarantinePanel({
  items,
  clauses,
  onDismiss,
  onRestore,
  onHighlightClause,
}: QuarantinePanelProps) {
  const [restoreTarget, setRestoreTarget] = useState<QuarantinedItem | null>(null);
  const [customQuote, setCustomQuote] = useState("");

  const openRestore = (item: QuarantinedItem) => {
    setRestoreTarget(item);
    setCustomQuote(item.quote);
  };

  const confirmRestore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restoreTarget) return;
    onRestore(restoreTarget.id, customQuote);
    setRestoreTarget(null);
    setCustomQuote("");
  };

  const pendingCount = items.filter((i) => !i.resolution || i.resolution === "pending").length;

  return (
    <div className="space-y-4">
      {/* Header banner */}
      <div className="rounded-2xl border border-rose-500/25 bg-[#FFF1F2] p-4 ">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-rose-800 ">
            <ShieldBan className="h-5 w-5 shrink-0" />
            <h3 className="font-display text-base font-bold">
              Assumption Quarantine
            </h3>
          </div>
          <span className="rounded-full bg-rose-600 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
            {pendingCount} HELD
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-rose-900/90 ">
          Every AI-extracted claim must match a verbatim substring inside its cited
          clause. Items below failed verification and are{" "}
          <strong>visibly excluded from your draft brief</strong> until you review
          them.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-emerald-500/35 bg-[#ECFDF5]/60 p-8 text-center ">
          <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600 " />
          <p className="mt-2 font-display text-base font-bold text-emerald-900 ">
            Clean run — zero quarantined claims
          </p>
          <p className="mt-1 text-xs text-emerald-800/80 ">
            Every extracted requirement matched an exact quote in your source clauses.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const matchedClause = clauses.find((c) => c.id === item.clause_id);
            const resolved = item.resolution === "dismissed" || item.resolution === "restored";

            return (
              <div
                key={item.id}
                className={clsx(
 "rounded-2xl border-2 border-dashed p-5 transition",
                  item.resolution === "restored"
                    ? "border-emerald-400/50 bg-[#ECFDF5]/60 "
                    : item.resolution === "dismissed"
                      ? "border-slate-300 bg-slate-50 opacity-65 "
                      : "border-rose-400/70 bg-white "
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-rose-700 ">
                      {item.id}
                    </span>
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-rose-800 ">
                      {item.reason}
                    </span>
                    {item.clause_id && (
                      <button
                        type="button"
                        onClick={() => onHighlightClause?.(item.clause_id)}
                        className="rounded bg-[#1E3A8A] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white transition hover:bg-[#2563EB]"
                      >
                        Cited {item.clause_id}
                      </button>
                    )}
                  </div>
                  {resolved && (
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#334155] ">
                      {item.resolution}
                    </span>
                  )}
                </div>

                <p className="mt-3 text-sm font-bold text-[#0F172A] ">
                  {item.item.summary}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#475569] ">
                  {item.detail}
                </p>

                {/* Attempted Quote vs Actual Clause Comparison */}
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-rose-500/25 bg-[#FFF1F2] p-3 text-xs ">
                    <span className="font-mono text-[10px] font-bold uppercase text-rose-700 ">
                      AI Claimed Quote (Failed)
                    </span>
                    <p className="mt-1 font-mono text-[11px] text-rose-950 ">
                      “{item.quote || "(empty)"}”
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#1E3A8A]/12 bg-[#F4F8FC] p-3 text-xs ">
                    <span className="font-mono text-[10px] font-bold uppercase text-[#64748B]">
                      Actual Clause {item.clause_id ?? "—"}
                    </span>
                    <p className="mt-1 text-[#0F172A] ">
                      {matchedClause
                        ? `“${matchedClause.text}”`
                        : "Clause ID does not exist in this client message."}
                    </p>
                  </div>
                </div>

                {!resolved && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openRestore(item)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-[#ECFDF5] px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-600 hover:text-white "
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verify & Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => onDismiss(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#334155] transition hover:border-rose-400 hover:text-rose-700 "
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Dismiss Claim
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* In-page Verify & Restore Modal (no native confirm/alert) */}
      <AnimatePresence>
        {restoreTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
            onClick={() => setRestoreTarget(null)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={confirmRestore}
              className="w-full max-w-md rounded-2xl border border-[#1E3A8A]/18 bg-white p-6 shadow-2xl "
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#0891B2] ">
                    Human Override · {restoreTarget.id}
                  </span>
                  <h4 className="mt-1 font-display text-xl font-bold text-[#0F172A] ">
                    Verify before restoring
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setRestoreTarget(null)}
                  className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 "
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2 text-xs text-[#475569] ">
                Attach the note or verbal confirmation backing{" "}
                <strong>“{restoreTarget.item.summary}”</strong>. It will be tagged{" "}
                <span className="font-semibold text-[#0891B2] ">
                  Human Verified
                </span>{" "}
                in your brief.
              </p>

              <label className="mt-4 block font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#64748B]">
                Supporting quote or call note
              </label>
              <textarea
                rows={3}
                value={customQuote}
                onChange={(e) => setCustomQuote(e.target.value)}
                required
                className="mt-1.5 w-full rounded-xl border border-[#1E3A8A]/18 bg-[#F4F8FC] p-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none "
              />

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRestoreTarget(null)}
                  className="rounded-xl border border-[#1E3A8A]/15 px-4 py-2 text-xs font-semibold text-[#334155] "
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Restore as Confirmed
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
