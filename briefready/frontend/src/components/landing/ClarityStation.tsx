"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Radar,
  ScanLine,
  ShieldBan,
  Sparkles,
} from "lucide-react";
import clsx from "clsx";

const STEPS = [
  {
    id: "parse",
    number: "01",
    label: "Parse",
    title: "Raw chat splits into immutable clauses",
    description:
 "Every sentence gets a fixed ID (C1–C4) with exact character offsets — nothing rewritten or lost.",
    icon: ScanLine,
  },
  {
    id: "check",
    number: "02",
    label: "Check",
    title: "Unverified claims swept into Quarantine",
    description:
 "Every claimed quote is verified verbatim against its cited clause. Anything invented glides visibly out of your brief.",
    icon: ShieldBan,
  },
  {
    id: "probe",
    number: "03",
    label: "Probe",
    title: "Conflicts & vague words surfaced cleanly",
    description:
 "“Simple” + “payments” fires a Conflict Alert. “Modern” unpacks into 2 unconfirmed interpretations and 1 client question.",
    icon: Radar,
  },
  {
    id: "lock",
    number: "04",
    label: "Lock",
    title: "You stamp v1 — nothing changes silently",
    description:
 "Approve your baseline snapshot. Future client replies run against it in Scope Lock with explicit Accept / Reject gates.",
    icon: Lock,
  },
] as const;

export function ClarityStation() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [lockedDemo, setLockedDemo] = useState(false);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  const progressScale = useTransform(scrollYProgress, [0, 1], [0.06, 1]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const idx = Math.min(3, Math.max(0, Math.floor(latest * 4)));
    setActiveStep(idx);
  });

  useEffect(() => {
    if (activeStep !== 3) {
      setLockedDemo(false);
    }
  }, [activeStep]);

  const jumpToStep = (idx: number) => {
    setActiveStep(idx);
    const el = trackRef.current;
    if (!el || window.innerWidth < 1024) return;
    const rect = el.getBoundingClientRect();
    const docTop = rect.top + window.scrollY;
    const scrollable = el.offsetHeight - window.innerHeight;
    if (scrollable > 0) {
      window.scrollTo({
        top: docTop + (idx / 3.2) * scrollable + 20,
        behavior: "smooth",
      });
    }
  };

  const current = STEPS[activeStep];

  return (
    <section
      id="clarity-station"
      className="relative border-t border-[#1E3A8A]/10 bg-white/55 "
    >
      <div ref={trackRef} className="relative lg:h-[240vh]">
        <div className="mx-auto flex max-w-[1400px] flex-col justify-center px-6 py-20 lg:sticky lg:top-0 lg:h-screen lg:px-10 lg:py-0">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="eyebrow-pill">
                <span className="text-[#06B6D4]">⊕</span>
                03 — The Clarity Station
              </span>
              <h2 className="mt-4 font-display text-3xl font-extrabold tracking-[-0.04em] text-[#0F172A] sm:text-5xl">
                Parse → Check → Probe →{" "}
                <span className="text-[#0891B2] ">Lock.</span>
              </h2>
            </div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#64748B] ">
              {current.number} / 04 · {current.label}
            </p>
          </div>

          {/* 4 Module Step Tabs */}
          <div className="mt-6 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isActive = idx === activeStep;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => jumpToStep(idx)}
                  className={clsx(
 "relative inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition",
                    isActive
                      ? "border-transparent text-white"
                      : "border-[#1E3A8A]/12 bg-white/80 text-[#334155] hover:border-[#2563EB]/35 "
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="station-tab-bg"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-[#1E3A8A] to-[#2563EB]"
                    />
                  )}
                  <Icon className="h-3.5 w-3.5" />
                  <span className="font-mono text-[10px] opacity-80">
                    {step.number}
                  </span>
                  {step.label}
                </button>
              );
            })}
          </div>

          {/* Progress Rail */}
          <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-[#1E3A8A]/10 ">
            <motion.div
              style={{ scaleX: progressScale, transformOrigin: "left" }}
              className="hidden h-full w-full bg-gradient-to-r from-[#1E3A8A] via-[#2563EB] to-[#06B6D4] lg:block"
            />
            <div
              className="h-full bg-gradient-to-r from-[#1E3A8A] via-[#2563EB] to-[#06B6D4] transition-all duration-300 lg:hidden"
              style={{ width: `${((activeStep + 1) / 4) * 100}%` }}
            />
          </div>

          {/* Split Stage */}
          <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="flex flex-col justify-between rounded-[24px] border border-[#1E3A8A]/10 bg-[#F4F8FC] p-7 lg:col-span-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                >
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0891B2] ">
                    Module {current.number} · {current.label}
                  </span>
                  <h3 className="mt-3 font-display text-2xl font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-3xl">
                    {current.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#475569] ">
                    {current.description}
                  </p>
                </motion.div>
              </AnimatePresence>

              <div className="mt-8 rounded-2xl border border-[#1E3A8A]/10 bg-white p-4 ">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#64748B]">
                  WhatsApp Input
                </span>
                <p className="mt-2 text-xs leading-relaxed text-[#334155] ">
                  “Hey I need a{" "}
                  <span
                    className={clsx(
 "rounded px-1 transition-colors",
                      activeStep === 2
                        ? "bg-amber-200/80 text-amber-950 "
                        : ""
                    )}
                  >
                    simple
                  </span>{" "}
                  website for my bakery with{" "}
                  <span
                    className={clsx(
 "rounded px-1 transition-colors",
                      activeStep >= 1
                        ? "bg-emerald-100 text-emerald-900 "
                        : ""
                    )}
                  >
                    Stripe payments
                  </span>
                  . Make it{" "}
                  <span
                    className={clsx(
 "rounded px-1 transition-colors",
                      activeStep === 2
                        ? "bg-amber-200/80 text-amber-950 "
                        : ""
                    )}
                  >
                    modern
                  </span>
                  . Launch Friday?”
                </p>
              </div>
            </div>

            <div className="relative flex min-h-[340px] flex-col justify-center overflow-hidden rounded-[24px] border border-[#1E3A8A]/12 bg-white p-7 shadow-[0_24px_56px_-24px_rgba(19,37,91,0.18)] lg:col-span-7">
              <AnimatePresence mode="wait">
                {activeStep === 0 && (
                  <motion.div
                    key="st-parse"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="space-y-3"
                  >
                    {[
                      { id: "C1", text: "Hey I need a simple website for my bakery.", span: "0–42" },
                      { id: "C2", text: "With Stripe payments right on the site.", span: "43–82" },
                      { id: "C3", text: "Make it modern.", span: "83–98" },
                      { id: "C4", text: "Launch Friday?", span: "99–113" },
                    ].map((c, i) => (
                      <motion.div
                        key={c.id}
                        initial={{ opacity: 0, x: -14 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.08 }}
                        className="flex items-center gap-3 rounded-xl border border-[#1E3A8A]/12 bg-[#F4F8FC] px-4 py-3 "
                      >
                        <span className="rounded-md bg-[#1E3A8A] px-2 py-0.5 font-mono text-[11px] font-bold text-white ">
                          {c.id}
                        </span>
                        <span className="flex-1 text-sm text-[#0F172A] ">
                          {c.text}
                        </span>
                        <span className="hidden font-mono text-[10px] text-[#64748B] sm:inline">
                          [{c.span}]
                        </span>
                      </motion.div>
                    ))}
                  </motion.div>
                )}

                {activeStep === 1 && (
                  <motion.div
                    key="st-check"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-[#ECFDF5] px-4 py-3 text-xs ">
                      <span className="font-semibold text-emerald-900 ">
                        ✓ “Stripe payments” verified in C2
                      </span>
                      <span className="font-mono text-[10px] font-bold text-emerald-700 ">
                        PASS
                      </span>
                    </div>

                    <motion.div
                      initial={{ x: -12, opacity: 0.4 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="rounded-2xl border-2 border-dashed border-rose-400/75 bg-[#FFF1F2] p-5 "
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-rose-700 ">
                          <ShieldBan className="h-4 w-4" />
                          Quarantine Tray · QT-1
                        </span>
                        <span className="rounded-full bg-rose-600 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                          quote_not_in_clause
                        </span>
                      </div>
                      <p className="mt-3 text-sm font-bold text-rose-950 ">
                        “Automated weekly PDF invoices”
                      </p>
                      <p className="mt-1 text-xs text-rose-800/90 ">
                        Quote absent inside C2 — intercepted and excluded until you decide.
                      </p>
                    </motion.div>
                  </motion.div>
                )}

                {activeStep === 2 && (
                  <motion.div
                    key="st-probe"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="space-y-4"
                  >
                    <div className="rounded-2xl border border-rose-500/30 bg-[#FFF1F2] p-4 ">
                      <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-rose-700 ">
                        <AlertTriangle className="h-4 w-4" />
                        Conflict · simple_plus_payments
                      </div>
                      <p className="mt-1 text-xs text-rose-950 ">
                        “Simple” (C1) collides with “Stripe payments” (C2) — webhooks, refunds, and tax flows aren’t trivial.
                      </p>
                    </div>
                    <div className="rounded-2xl border border-amber-500/30 bg-[#FFFBEB] p-5 ">
                      <span className="font-mono text-[11px] font-bold text-amber-800 ">
                        Expectation-Gap · “modern” (C3)
                      </span>
                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div className="rounded-xl bg-white/90 p-3 text-xs ">
                          <span className="font-mono text-[10px] font-semibold text-[#64748B]">A · Unconfirmed</span>
                          <p className="mt-1 text-[#0F172A] ">Minimal editorial layout</p>
                        </div>
                        <div className="rounded-xl bg-white/90 p-3 text-xs ">
                          <span className="font-mono text-[10px] font-semibold text-[#64748B]">B · Unconfirmed</span>
                          <p className="mt-1 text-[#0F172A] ">Bold dark UI + custom motion</p>
                        </div>
                      </div>
                      <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#1E3A8A] ">
                        <Sparkles className="h-3.5 w-3.5 text-[#0891B2]" />
                        Ask: “Share 2–3 reference sites matching ‘modern’?”
                      </p>
                    </div>
                  </motion.div>
                )}

                {activeStep === 3 && (
                  <motion.div
                    key="st-lock"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="flex flex-col items-center justify-center py-4 text-center"
                  >
                    <motion.div
                      animate={lockedDemo ? { scale: [1, 1.12, 1] } : {}}
                      className={clsx(
 "flex h-16 w-16 items-center justify-center rounded-2xl transition-colors",
                        lockedDemo
                          ? "bg-gradient-to-br from-[#22D3EE] to-[#0891B2] text-white shadow-glow"
                          : "bg-[#EFF6FF] text-[#1E3A8A] "
                      )}
                    >
                      {lockedDemo ? (
                        <CheckCircle2 className="h-8 w-8" />
                      ) : (
                        <Lock className="h-7 w-7" />
                      )}
                    </motion.div>

                    <span className="mt-4 rounded-full border border-[#06B6D4]/35 bg-[#ECFEFF] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#0891B2] ">
                      {lockedDemo ? "v1 · LOCKED · BR-001" : "Ready to Lock"}
                    </span>
                    <h4 className="mt-3 font-display text-2xl font-extrabold text-[#0F172A] ">
                      {lockedDemo ? "Snapshot frozen." : "Stamp your baseline brief."}
                    </h4>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setLockedDemo(true)}
                        className="rounded-full bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1E3A8A] "
                      >
                        {lockedDemo ? "Locked ✓" : "Stamp v1 Brief"}
                      </button>
                      <Link
                        href="/scope-lock"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#1E3A8A]/20 px-4 py-2.5 text-xs font-semibold text-[#1E3A8A] "
                      >
                        Open Scope Lock <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
