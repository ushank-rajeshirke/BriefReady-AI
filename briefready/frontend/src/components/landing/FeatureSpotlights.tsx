"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  GitCompareArrows,
  ShieldBan,
  X,
} from "lucide-react";
import clsx from "clsx";

const VAGUE_SAMPLES = [
  {
    term: "modern",
    clause: "C3",
    a: "Clean minimalist layout with crisp typography",
    b: "Bold animated dark-mode UI with rich media",
    question: "Share 2–3 reference sites matching the 'modern' look you want?",
    conflict: null,
  },
  {
    term: "simple",
    clause: "C1",
    a: "1–3 static screens with off-the-shelf components",
    b: "Simple-looking UI hiding complex payment workflows",
    question: "Can payments use a hosted link, or full cart + refunds?",
    conflict: "simple_plus_payments",
  },
  {
    term: "ASAP",
    clause: "C4",
    a: "Ship a template prototype within 48–72 hours",
    b: "Full custom production build within 2–3 weeks",
    question: "What is the exact calendar date you need this live?",
    conflict: "urgent_timeline_plus_complex_scope",
  },
];

const INITIAL_DIFF_DEMO = [
  {
    id: "d1",
    type: "NEW" as const,
    text: "Add PDF invoice auto-email to accounting",
    quote: "also send PDF invoices",
    decision: "pending" as "pending" | "accepted" | "rejected",
  },
  {
    id: "d2",
    type: "CHANGED" as const,
    text: "Swap custom cart for Stripe payment link",
    quote: "start with a Stripe payment link",
    decision: "pending" as "pending" | "accepted" | "rejected",
  },
  {
    id: "d3",
    type: "ANSWERED" as const,
    text: "Budget confirmed at $1,500 for v1",
    quote: "Budget is $1,500",
    decision: "pending" as "pending" | "accepted" | "rejected",
  },
];

export function FeatureSpotlights() {
  // Feature 1: Live Quarantine Simulator
  const [qtMode, setQtMode] = useState<"hallucinated" | "verified">("hallucinated");

  // Feature 2: Vague term selector
  const [selectedVague, setSelectedVague] = useState(0);
  const currentVague = VAGUE_SAMPLES[selectedVague];

  // Feature 3: Interactive Accept/Reject Diff Demo
  const [diffItems, setDiffItems] = useState(INITIAL_DIFF_DEMO);

  const decide = (id: string, decision: "accepted" | "rejected") => {
    setDiffItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, decision } : item))
    );
  };

  const acceptedCount = diffItems.filter((d) => d.decision === "accepted").length;
  const rejectedCount = diffItems.filter((d) => d.decision === "rejected").length;
  const pendingCount = diffItems.filter((d) => d.decision === "pending").length;

  return (
    <section className="relative border-t border-[#1E3A8A]/10 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="eyebrow-pill">
              <span className="text-[#06B6D4]">⊕</span>
              04 — Signature Features
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-[-0.04em] text-[#0F172A] sm:text-5xl">
              Three safeguards you can{" "}
              <span className="text-[#2563EB] ">
                test right here.
              </span>
            </h2>
          </div>
          <Link
            href="/workspace"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#1E3A8A] transition hover:text-[#0891B2] "
          >
            Open full studio <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Bento Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Card 1: Live Assumption Quarantine */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            className="surface-card flex flex-col justify-between rounded-[26px] p-6 shadow-sm lg:col-span-6 sm:p-7"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="pill-quarantine inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
                  <ShieldBan className="h-3.5 w-3.5" />
                  Feature 01
                </span>
                <span className="font-mono text-[10px] text-[#64748B]">
                  verifier.py
                </span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-extrabold tracking-[-0.03em] text-[#0F172A] ">
                Live Assumption Quarantine
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] ">
                Toggle between a real quote and a hallucinated claim to see how
                BriefReady blocks ungrounded AI output before it touches your brief.
              </p>

              {/* Interactive toggle */}
              <div className="mt-5 inline-flex rounded-xl border border-[#1E3A8A]/12 bg-[#F4F8FC] p-1 ">
                <button
                  type="button"
                  onClick={() => setQtMode("hallucinated")}
                  className={clsx(
 "rounded-lg px-3.5 py-1.5 font-mono text-[11px] font-semibold transition",
                    qtMode === "hallucinated"
                      ? "bg-[#E11D48] text-white shadow-sm"
                      : "text-[#475569] "
                  )}
                >
                  Unsourced Claim
                </button>
                <button
                  type="button"
                  onClick={() => setQtMode("verified")}
                  className={clsx(
 "rounded-lg px-3.5 py-1.5 font-mono text-[11px] font-semibold transition",
                    qtMode === "verified"
                      ? "bg-[#059669] text-white shadow-sm"
                      : "text-[#475569] "
                  )}
                >
                  Verified Quote
                </button>
              </div>

              <div className="mt-4 rounded-2xl border border-[#1E3A8A]/10 bg-[#F4F8FC] p-4 ">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
                  Clause C2
                </p>
                <p className="mt-1.5 text-sm text-[#0F172A] ">
                  “Customers should place orders and pay with{" "}
                  <span
                    className={clsx(
 "rounded px-1 font-semibold transition",
                      qtMode === "verified"
                        ? "bg-emerald-200/80 text-emerald-950 "
                        : ""
                    )}
                  >
                    Stripe payments
                  </span>{" "}
                  right on the site.”
                </p>
              </div>

              <div
                className={clsx(
 "mt-3 rounded-2xl border p-4 transition-all",
                  qtMode === "hallucinated"
                    ? "border-dashed border-rose-400 bg-[#FFF1F2] "
                    : "border-emerald-500/35 bg-[#ECFDF5] "
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={clsx(
 "font-mono text-[10px] font-bold uppercase tracking-[0.12em]",
                      qtMode === "hallucinated"
                        ? "text-rose-700 "
                        : "text-emerald-700 "
                    )}
                  >
                    {qtMode === "hallucinated"
                      ? "BLOCKED · quote_not_in_clause"
                      : "PASS · exact match [43, 58]"}
                  </span>
                  {qtMode === "hallucinated" ? (
                    <ShieldBan className="h-4 w-4 text-rose-600 " />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 " />
                  )}
                </div>
                <p className="mt-2 text-xs font-semibold text-[#0F172A] ">
                  {qtMode === "hallucinated"
                    ? 'Claim: "Automated weekly PDF invoices" — quote absent from C2.'
                    : 'Claim: "Integrate Stripe payment processing" — quote verified.'}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Card 2: Expectation-Gap Cards & Conflict Alerts */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.06 }}
            className="surface-card flex flex-col justify-between rounded-[26px] p-6 shadow-sm lg:col-span-6 sm:p-7"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="pill-unclear inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Feature 02
                </span>
                <span className="font-mono text-[10px] text-[#64748B]">
                  conflict_detector.py
                </span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-extrabold tracking-[-0.03em] text-[#0F172A] ">
                Expectation-Gap Cards & Conflicts
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] ">
                Click a client buzzword to preview the two unconfirmed interpretations
                and the exact clarifying question BriefReady drafts.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {VAGUE_SAMPLES.map((s, idx) => (
                  <button
                    key={s.term}
                    type="button"
                    onClick={() => setSelectedVague(idx)}
                    className={clsx(
 "rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold transition",
                      selectedVague === idx
                        ? "bg-[#1E3A8A] text-white "
                        : "border border-[#1E3A8A]/14 bg-[#F4F8FC] text-[#334155] hover:border-[#D97706]/50 "
                    )}
                  >
                    “{s.term}”
                  </button>
                ))}
              </div>

              <div className="mt-4 rounded-2xl border border-amber-500/28 bg-[#FFFBEB] p-4 ">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-amber-800 ">
                    {currentVague.clause} · “{currentVague.term}”
                  </span>
                  {currentVague.conflict && (
                    <span className="rounded-full bg-rose-600 px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                      CONFLICT: {currentVague.conflict}
                    </span>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-xl bg-white/90 p-3 text-xs ">
                    <span className="font-mono text-[10px] font-semibold text-[#64748B]">
                      Unconfirmed A
                    </span>
                    <p className="mt-1 text-[#0F172A] ">
                      {currentVague.a}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/90 p-3 text-xs ">
                    <span className="font-mono text-[10px] font-semibold text-[#64748B]">
                      Unconfirmed B
                    </span>
                    <p className="mt-1 text-[#0F172A] ">
                      {currentVague.b}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs font-semibold text-[#1E3A8A] ">
                  → Ask: {currentVague.question}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Card 3: Full-width Scope-Lock Diff & Creep Radar */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.1 }}
            className="surface-card rounded-[26px] p-6 shadow-sm lg:col-span-12 sm:p-8"
          >
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <span className="pill-new inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
                  <GitCompareArrows className="h-3.5 w-3.5" />
                  Feature 03 · diff_engine.py
                </span>
                <h3 className="mt-3 font-display text-2xl font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-3xl">
                  Scope-Lock Diff & Creep Radar
                </h3>
                <p className="mt-1.5 max-w-2xl text-sm text-[#475569] ">
                  Nothing enters your locked brief automatically. Test accepting or
                  rejecting each client reply item below — watch the Creep Radar counters
                  update in real time.
                </p>
              </div>

              {/* Live Creep Radar counters */}
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold">
                <span className="rounded-lg border border-emerald-500/30 bg-[#ECFDF5] px-3 py-1.5 text-emerald-800 ">
                  ACCEPTED: {acceptedCount}
                </span>
                <span className="rounded-lg border border-rose-500/30 bg-[#FFF1F2] px-3 py-1.5 text-rose-800 ">
                  REJECTED: {rejectedCount}
                </span>
                <span className="rounded-lg border border-slate-300 bg-[#F4F8FC] px-3 py-1.5 text-[#334155] ">
                  PENDING: {pendingCount}
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-3">
              {diffItems.map((item) => (
                <div
                  key={item.id}
                  className={clsx(
 "flex flex-col justify-between rounded-2xl border p-4 transition-all",
                    item.decision === "accepted"
                      ? "border-emerald-500/45 bg-[#ECFDF5]/60 "
                      : item.decision === "rejected"
                        ? "border-rose-400/40 bg-[#FFF1F2]/50 opacity-75 "
                        : "border-[#1E3A8A]/12 bg-[#F4F8FC] "
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={clsx(
 "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold",
                          item.type === "NEW"
                            ? "pill-new"
                            : item.type === "CHANGED"
                              ? "pill-changed"
                              : "pill-confirmed"
                        )}
                      >
                        {item.type}
                      </span>
                      {item.decision !== "pending" && (
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#334155] ">
                          {item.decision}
                        </span>
                      )}
                    </div>
                    <p
                      className={clsx(
 "mt-3 text-sm font-semibold text-[#0F172A] ",
                        item.decision === "rejected" && "line-through opacity-70"
                      )}
                    >
                      {item.text}
                    </p>
                    <p className="mt-1.5 font-mono text-[11px] text-[#64748B] ">
                      Quote: “{item.quote}”
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => decide(item.id, "accepted")}
                      className={clsx(
 "inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                        item.decision === "accepted"
                          ? "bg-[#059669] text-white"
                          : "border border-emerald-500/35 bg-white text-emerald-700 hover:bg-[#ECFDF5] "
                      )}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => decide(item.id, "rejected")}
                      className={clsx(
 "inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                        item.decision === "rejected"
                          ? "bg-[#E11D48] text-white"
                          : "border border-rose-500/35 bg-white text-rose-700 hover:bg-[#FFF1F2] "
                      )}
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
