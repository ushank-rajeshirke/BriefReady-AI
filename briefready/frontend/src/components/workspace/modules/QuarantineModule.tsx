"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Link2, ShieldBan, Trash2, X } from "lucide-react";
import clsx from "clsx";
import { SubTabBar } from "./SubTabBar";
import type { WorkspaceProject, WorkspaceQuarantineItem } from "../workspaceTypes";

interface QuarantineModuleProps {
  project: WorkspaceProject;
  searchQuery: string;
  onReject: (id: string) => void;
  onAttachQuote: (id: string, quote: string) => void;
}

export function QuarantineModule({
  project,
  searchQuery,
  onReject,
  onAttachQuote,
}: QuarantineModuleProps) {
  const [tab, setTab] = useState("quarantine");
  const [modalTarget, setModalTarget] = useState<WorkspaceQuarantineItem | null>(null);
  const [quoteInput, setQuoteInput] = useState("");

  const q = searchQuery.trim().toLowerCase();
  const pending = project.quarantined.filter(
    (item) =>
      item.status === "pending" &&
      (!q || `${item.summary} ${item.claimedQuote} ${item.reason}`.toLowerCase().includes(q))
  );
  const rejected = project.quarantined.filter((item) => item.status === "rejected");
  const verified = project.clauses.filter(
    (c) =>
      c.status === "Confirmed" &&
      c.quote &&
      (!q || `${c.id} ${c.summary} ${c.quote}`.toLowerCase().includes(q))
  );

  return (
    <div className="space-y-4">
      <SubTabBar
        layoutId="tab-quarantine"
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "quarantine", label: "Quarantine", count: pending.length },
          { id: "verified", label: "Verified quotes", count: verified.length },
          { id: "trace", label: "Clause trace", count: project.clauses.length },
          { id: "rejected", label: "Rejected log", count: rejected.length },
        ]}
      />

      {tab === "quarantine" && (
        <div className="space-y-3">
          {pending.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-500/40 bg-[#ECFDF5]/60 p-8 text-center ">
              <CheckCircle2 className="mx-auto h-7 w-7 text-[#059669]" />
              <p className="mt-2 font-display text-base font-bold text-emerald-900 ">
                Quarantine is clear
              </p>
              <p className="mt-1 text-xs text-emerald-800/80 ">
                No unverified AI claims are currently waiting for human review.
              </p>
            </div>
          ) : (
            pending.map((item) => {
              const sourceClause = project.clauses.find(
                (c) => c.id === item.claimedClauseId
              );
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border-2 border-dashed border-rose-400/70 bg-white p-5 "
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        <ShieldBan className="h-3 w-3" />
                        {item.id} · HELD
                      </span>
                      <span className="rounded-full border border-rose-300 bg-[#FFF1F2] px-2.5 py-0.5 font-mono text-[10px] font-bold text-rose-700 ">
                        {item.reason}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[#64748B]">
                      Excluded from Draft Brief
                    </span>
                  </div>

                  <h4 className="mt-3 font-display text-base font-bold text-[#0F172A] ">
                    {item.summary}
                  </h4>
                  <p className="mt-1 text-xs text-[#475569] ">
                    {item.detail}
                  </p>

                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-xl border border-rose-200 bg-[#FFF1F2] p-3 text-xs ">
                      <span className="font-mono text-[9.5px] font-bold uppercase text-rose-700 ">
                        Failed Quote
                      </span>
                      <p className="mt-1 font-mono text-[11px] text-rose-950 ">
                        “{item.claimedQuote}”
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E2DFD7] bg-[#F8FAFC] p-3 text-xs ">
                      <span className="font-mono text-[9.5px] font-bold uppercase text-[#64748B]">
                        Actual Clause {item.claimedClauseId}
                      </span>
                      <p className="mt-1 text-[#0F172A] ">
                        {sourceClause
                          ? `“${sourceClause.text}”`
                          : "Clause ID does not exist in source thread."}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setModalTarget(item);
                        setQuoteInput(sourceClause?.text ?? item.claimedQuote);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Attach quote
                    </button>
                    <button
                      type="button"
                      onClick={() => onReject(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#334155] transition hover:border-rose-400 hover:text-rose-700 "
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "verified" && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {verified.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-emerald-500/25 bg-white p-4 "
            >
              <div className="flex items-center justify-between">
                <span className="rounded bg-[#059669] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                  {c.id} · VERIFIED
                </span>
                <span className="font-mono text-[9.5px] uppercase text-[#64748B]">
                  {c.channel}
                </span>
              </div>
              <p className="mt-2.5 text-sm font-bold text-[#0F172A] ">
                {c.summary}
              </p>
              <p className="mt-1.5 rounded-lg bg-[#ECFDF5] px-2.5 py-1.5 font-mono text-[11px] text-emerald-900 ">
                “{c.quote}”
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === "trace" && (
        <div className="divide-y divide-slate-100 rounded-2xl border border-[#E2DFD7] bg-white ">
          {project.clauses.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
              <div className="min-w-0">
                <span className="mr-2 rounded bg-[#1E3A8A] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  {c.id}
                </span>
                <span className="text-[#0F172A] ">{c.text}</span>
              </div>
              <span
                className={clsx(
 "shrink-0 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold",
                  c.status === "Confirmed"
                    ? "pill-confirmed"
                    : c.status === "Unclear"
                      ? "pill-unclear"
                      : "pill-quarantine"
                )}
              >
                {c.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === "rejected" && (
        <div className="space-y-2.5">
          {rejected.length === 0 ? (
            <div className="rounded-2xl border border-[#E2DFD7] bg-white p-6 text-center text-xs text-[#64748B] ">
              No rejected quarantine claims yet.
            </div>
          ) : (
            rejected.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#E2DFD7] bg-white p-4 opacity-75 "
              >
                <span className="font-mono text-[10px] font-bold text-rose-600">
                  {item.id} · REJECTED
                </span>
                <p className="mt-1 text-sm font-semibold text-[#0F172A] line-through ">
                  {item.summary}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Attach Quote Modal */}
      <AnimatePresence>
        {modalTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalTarget(null)}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080E1E]/60 p-4 backdrop-blur-sm"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={(e) => {
                e.preventDefault();
                onAttachQuote(modalTarget.id, quoteInput);
                setModalTarget(null);
              }}
              className="w-full max-w-md rounded-2xl border border-[#E2DFD7] bg-white p-6 shadow-2xl "
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase text-[#2563EB] ">
                    Attach Verifying Quote · {modalTarget.id}
                  </span>
                  <h4 className="mt-1 font-display text-lg font-bold text-[#0F172A] ">
                    Move into Draft Brief
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setModalTarget(null)}
                  className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <textarea
                rows={3}
                required
                value={quoteInput}
                onChange={(e) => setQuoteInput(e.target.value)}
                className="mt-3 w-full rounded-xl border border-[#E2DFD7] bg-[#F8FAFC] p-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none "
              />
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalTarget(null)}
                  className="rounded-full border border-[#E2DFD7] px-4 py-2 text-xs font-semibold text-[#334155] "
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Verify & Attach
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
