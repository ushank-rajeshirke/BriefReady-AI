"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  FileStack,
  Hash,
  Lock,
  Mail,
  MessageSquare,
  Radar,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import clsx from "clsx";
import { STATION_CASES } from "@/lib/clarityStationCases";
import { useSession } from "@/lib/sessionStore";
import { FocusBrackets } from "@/components/ui/FocusBrackets";
import { HairlineIconButton } from "@/components/ui/HairlineIconButton";
import { Footer } from "@/components/Footer";

const STEP_WORDS = [
  { id: 0, word: "Paste.", label: "Parse", icon: ScanLine, color: "#2563EB" },
  { id: 1, word: "Verify.", label: "Verify", icon: ShieldCheck, color: "#059669" },
  { id: 2, word: "Flag.", label: "Probe", icon: Radar, color: "#06B6D4" },
  { id: 3, word: "Lock.", label: "Lock", icon: Lock, color: "#1E3A8A" },
  { id: 4, word: "Next.", label: "Next", icon: ArrowRight, color: "#2563EB" },
] as const;

const MODULE_NODES = [
  { step: 0, label: "Parse", icon: ScanLine, pos: "left-[4%] top-[16%]", lineEnd: { x: 112, y: 112 }, color: "#2563EB" },
  { step: 1, label: "Verify", icon: ShieldCheck, pos: "right-[4%] top-[16%]", lineEnd: { x: 308, y: 112 }, color: "#059669" },
  { step: 2, label: "Probe", icon: Radar, pos: "right-[4%] bottom-[16%]", lineEnd: { x: 308, y: 308 }, color: "#06B6D4" },
  { step: 3, label: "Lock", icon: Lock, pos: "left-[4%] bottom-[16%]", lineEnd: { x: 112, y: 308 }, color: "#1E3A8A" },
] as const;

function ChannelIcon({ channel }: { channel: "WhatsApp" | "Email" | "Slack" }) {
  if (channel === "Email") return <Mail className="h-3.5 w-3.5" />;
  if (channel === "Slack") return <Hash className="h-3.5 w-3.5" />;
  return <MessageSquare className="h-3.5 w-3.5" />;
}

// Precomputed 60 calibrated dial tick marks (deterministic — zero Math.random!)
const DIAL_TICKS = Array.from({ length: 60 }, (_, i) => {
  const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
  const major = i % 5 === 0;
  const rOuter = 204;
  const rInner = major ? 190 : 196;
  return {
    i,
    major,
    x1: 210 + Math.cos(angle) * rInner,
    y1: 210 + Math.sin(angle) * rInner,
    x2: 210 + Math.cos(angle) * rOuter,
    y2: 210 + Math.sin(angle) * rOuter,
  };
});

export default function HowItWorksPage() {
  const { motionPaused } = useSession();
  const [caseIndex, setCaseIndex] = useState(0);
  const [activeStep, setActiveStep] = useState<0 | 1 | 2 | 3>(0);
  const [showOriginal, setShowOriginal] = useState(false);
  const [highlightedIssueId, setHighlightedIssueId] = useState<string | null>(null);
  const [lockedCases, setLockedCases] = useState<string[]>([]);
  const [autoPlay, setAutoPlay] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const currentCase = STATION_CASES[caseIndex];
  const isCurrentLocked = lockedCases.includes(currentCase.id);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Track locked case cleanly whenever user hits Step 4 (Lock)
  useEffect(() => {
    if (activeStep === 3) {
      setLockedCases((prev) =>
        prev.includes(currentCase.id) ? prev : [...prev, currentCase.id]
      );
    }
  }, [activeStep, currentCase.id]);

  // Optional gentle auto-play loop respecting navbar Pause & prefers-reduced-motion
  useEffect(() => {
    if (!autoPlay || motionPaused || reducedMotion) return;
    const timer = setInterval(() => {
      setActiveStep((prev) => {
        if (prev < 3) return (prev + 1) as 0 | 1 | 2 | 3;
        setCaseIndex((c) => (c + 1) % STATION_CASES.length);
        setShowOriginal(false);
        setHighlightedIssueId(null);
        return 0;
      });
    }, 3200);
    return () => clearInterval(timer);
  }, [autoPlay, motionPaused, reducedMotion]);

  const handleSelectWord = (stepId: number) => {
    setShowOriginal(false);
    if (stepId === 4) {
      // "Next." smoothly advances to the next sample case
      setCaseIndex((prev) => (prev + 1) % STATION_CASES.length);
      setActiveStep(0);
      setHighlightedIssueId(null);
      return;
    }
    setActiveStep(stepId as 0 | 1 | 2 | 3);
  };

  const handleCaseNav = (nextIdx: number) => {
    const wrapped =
      ((nextIdx % STATION_CASES.length) + STATION_CASES.length) %
      STATION_CASES.length;
    setCaseIndex(wrapped);
    setActiveStep(0);
    setShowOriginal(false);
    setHighlightedIssueId(null);
  };

  const handleIssueClick = (issue: (typeof currentCase.issues)[number]) => {
    setShowOriginal(false);
    setHighlightedIssueId(issue.id);
    setActiveStep(issue.targetStep);
  };

  // Live "GAPS FOUND" progress counter: 0/3 on Paste -> 1/3 on Verify -> 3/3 on Flag & Lock
  const gapsResolved = activeStep === 0 ? 0 : activeStep === 1 ? 1 : 3;

  // Live Engine Activity log lines accumulated up to activeStep
  const visibleLogs = useMemo(() => {
    const list: Array<{ key: string; text: string; tone: "blue" | "emerald" | "amber" | "cyan" }> = [];
    currentCase.logs.step1.forEach((line, i) =>
      list.push({ key: `s1-${i}`, text: line, tone: "blue" })
    );
    if (activeStep >= 1) {
      currentCase.logs.step2.forEach((line, i) =>
        list.push({ key: `s2-${i}`, text: line, tone: "emerald" })
      );
    }
    if (activeStep >= 2) {
      currentCase.logs.step3.forEach((line, i) =>
        list.push({ key: `s3-${i}`, text: line, tone: "amber" })
      );
    }
    if (activeStep >= 3) {
      currentCase.logs.step4.forEach((line, i) =>
        list.push({ key: `s4-${i}`, text: line, tone: "cyan" })
      );
    }
    return list;
  }, [activeStep, currentCase]);

  const dialRotation = activeStep * 90 - 45;
  const activeNode = MODULE_NODES[activeStep];

  return (
    <div className="relative min-h-screen bg-[var(--surface-inner)] pt-[88px]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-inner-grid opacity-80"
      />
      <div className="relative z-10 mx-auto max-w-[1400px] px-5 pb-16 sm:px-6 lg:px-10">
        {/* 1. TOP EYEBROW ROW & GIANT INTERACTIVE STEP WORDS */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DEDAD0] pb-3">
          <span className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#334155] ">
            <span className="text-[#06B6D4]">⊕</span>
            How It Works · The Clarity Station
          </span>

          <div className="flex items-center gap-3">
            <HairlineIconButton
              icon={autoPlay && !motionPaused ? "pause" : "play"}
              label={autoPlay && !motionPaused ? "Pause auto play" : "Start auto play"}
              size="sm"
              accent="cobalt"
              onClick={() => setAutoPlay((v) => !v)}
              className={clsx(
                autoPlay && !motionPaused && "border-[#06B6D4]/70 text-[#0891B2]"
              )}
            />

            <span className="hidden font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#6B6960] sm:inline">
              Illustrative Workflow · Scroll to Scrub
            </span>
          </div>
        </div>

        {/* Giant Horizontal Step Header */}
        <div className="mt-6 flex flex-wrap items-baseline gap-x-5 gap-y-2 sm:gap-x-8">
          {STEP_WORDS.map((item) => {
            const isActive = item.id === activeStep;
            return (
              <button
                key={item.word}
                type="button"
                onClick={() => handleSelectWord(item.id)}
                className={clsx(
 "group relative font-display text-[clamp(2.2rem,5.2vw,4.6rem)] font-extrabold leading-[0.96] tracking-[-0.045em] transition-colors duration-300 focus:outline-none",
                  isActive
                    ? "text-[#2563EB] "
                    : "text-[#CBD5E1] hover:text-[#94A3B8] "
                )}
              >
                {item.word}
                {isActive && (
                  <motion.span
                    layoutId="clarity-word-dot"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute -bottom-2 left-0 h-[3px] w-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#06B6D4]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-sm text-[#475569] sm:text-base">
          An exact client quote. A flagged gap. Your final sign-off.
        </p>

        {/* 2. CLEAN 3-COLUMN INTERACTIVE STAGE */}
        <div className="relative mt-10 grid grid-cols-1 items-center gap-7 pb-10 lg:grid-cols-[290px_1fr_300px] xl:grid-cols-[310px_1fr_320px]">
          <FocusBrackets
            corners="bottom"
            inset="xs"
            size="md"
            animate
            className="inset-x-0 bottom-0 sm:inset-x-1"
          />
          {/* LEFT COLUMN — Live Counter & 3 Clickable Issue Items */}
          <div className="order-2 flex flex-col justify-between gap-6 lg:order-1">
            <div>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#64748B] ">
                Gaps Found
              </span>

              <div className="mt-1 flex items-baseline gap-2">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={`${currentCase.id}-${gapsResolved}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className={clsx(
 "font-display text-5xl font-extrabold leading-none tracking-[-0.05em]",
                      gapsResolved === 3
                        ? "text-[#059669] "
                        : "text-[#0F172A] "
                    )}
                  >
                    {gapsResolved}
                  </motion.span>
                </AnimatePresence>
                <span className="font-display text-2xl font-bold text-[#94A3B8]">
                  / 3
                </span>
                {gapsResolved === 3 && (
                  <span className="ml-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#059669] ">
                    All caught
                  </span>
                )}
              </div>

              {/* 3 Numbered Clickable Issue Rows */}
              <div className="mt-6 space-y-2.5">
                {currentCase.issues.map((issue) => {
                  const isHighlighted = highlightedIssueId === issue.id;
                  const isSurfaced = activeStep >= 2 || isHighlighted;
                  return (
                    <button
                      key={issue.id}
                      type="button"
                      onClick={() => handleIssueClick(issue)}
                      className={clsx(
 "flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-all",
                        isHighlighted
                          ? "border-[#2563EB] bg-white shadow-[0_10px_28px_-14px_rgba(37,99,235,0.35)] "
                          : isSurfaced
                            ? "border-[#E2DFD7] bg-white/95 hover:border-[#2563EB]/40 "
                            : "border-[#E2DFD7] bg-white/60 opacity-80 hover:opacity-100 "
                      )}
                    >
                      <span className="font-mono text-[11px] font-bold text-[#64748B]">
                        {issue.number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold text-[#0F172A] ">
                          {issue.title}
                        </p>
                        <span
                          className={clsx(
 "mt-1.5 inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.08em]",
                            issue.tone === "missing"
                              ? "pill-quarantine"
                              : issue.tone === "alert"
                                ? "pill-unclear"
                                : "pill-changed"
                          )}
                        >
                          {issue.badge}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom-Left Compact Badge: mini paper stack + LOCKED X / 4 */}
            <div className="inline-flex w-fit items-center gap-2.5 rounded-2xl border border-[#E2DFD7] bg-white/95 px-3.5 py-2.5 shadow-sm ">
              <div className="flex h-8 w-8 -rotate-6 items-center justify-center rounded-xl bg-gradient-to-br from-[#1E3A8A] to-[#2563EB] text-white shadow-sm">
                <FileStack className="h-4 w-4" />
              </div>
              <div>
                <span className="block font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#64748B]">
                  Brief Archive
                </span>
                <span className="font-mono text-xs font-bold text-[#0F172A] ">
                  LOCKED {lockedCases.length} / 4
                </span>
              </div>
            </div>
          </div>

          {/* CENTER COLUMN — Elevated Circular Clarity Dial Platform */}
          <div className="order-1 flex flex-col items-center lg:order-2">
            <div className="relative flex aspect-square w-full max-w-[460px] items-center justify-center">
              {/* Soft outer ambient studio shadow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[6%] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.12)_0%,rgba(6,182,212,0.08)_44%,transparent_72%)] "
              />

              {/* Layered white studio turntable */}
              <div className="absolute inset-[5%] rounded-full border border-[#E2DFD7] bg-gradient-to-b from-white via-[#F8FBFF] to-[#E9F1FB] shadow-[0_32px_70px_-28px_rgba(19,37,91,0.24),inset_0_2px_0_rgba(255,255,255,0.95)] " />
              <div className="absolute inset-[13%] rounded-full border border-[#DEDAD0] bg-[#FAF9F6]" />

              {/* Calibrated SVG Dial Ring + 60 Tick Marks + Active Step Pulse Line */}
              <svg
                viewBox="0 0 420 420"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="dial-arc-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#2563EB" />
                    <stop offset="100%" stopColor="#06B6D4" />
                  </linearGradient>
                </defs>

                {DIAL_TICKS.map((tk) => (
                  <line
                    key={tk.i}
                    x1={tk.x1}
                    y1={tk.y1}
                    x2={tk.x2}
                    y2={tk.y2}
                    stroke={tk.major ? "#2563EB" : "#94A3B8"}
                    strokeWidth={tk.major ? 1.8 : 1}
                    strokeOpacity={tk.major ? 0.52 : 0.28}
                  />
                ))}

                {/* Active quadrant indicator ring */}
                <motion.circle
                  cx={210}
                  cy={210}
                  r={182}
                  fill="none"
                  stroke="url(#dial-arc-grad)"
                  strokeWidth={2.6}
                  strokeLinecap="round"
                  strokeDasharray="240 920"
                  animate={{ rotate: dialRotation }}
                  transition={{ type: "spring", stiffness: 120, damping: 20 }}
                  style={{ transformOrigin: "210px 210px" }}
                />

                {/* Crisp 1px cyan pulse line from active module node to center Brief Card */}
                <motion.line
                  key={`pulse-${activeStep}`}
                  x1={activeNode.lineEnd.x}
                  y1={activeNode.lineEnd.y}
                  x2={210}
                  y2={210}
                  stroke={activeNode.color}
                  strokeWidth={1.35}
                  strokeDasharray="4 4"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 0.85 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>

              {/* 4 Minimalist Module Nodes Positioned Around the Circle Edge */}
              {MODULE_NODES.map((node) => {
                const Icon = node.icon;
                const isActive = activeStep === node.step;
                return (
                  <button
                    key={node.label}
                    type="button"
                    onClick={() => handleSelectWord(node.step)}
                    aria-label={`Jump to ${node.label}`}
                    className={clsx(
 "absolute z-20 flex flex-col items-center gap-1 focus:outline-none",
                      node.pos
                    )}
                  >
                    <motion.div
                      animate={{
                        scale: isActive ? 1.14 : 1,
                        y: isActive ? -3 : 0,
                      }}
                      transition={{ type: "spring", stiffness: 360, damping: 26 }}
                      className={clsx(
 "flex h-11 w-11 items-center justify-center rounded-full border transition-all",
                        isActive
                          ? "border-transparent text-white shadow-[0_10px_24px_-6px_rgba(6,182,212,0.55)] ring-4 ring-[#06B6D4]/20"
                          : "border-[#E2DFD7] bg-white text-[#475569] shadow-sm hover:border-[#2563EB]/45 "
                      )}
                      style={isActive ? { backgroundColor: node.color } : undefined}
                    >
                      <Icon className="h-4 w-4" />
                    </motion.div>
                    <span
                      className={clsx(
 "rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em]",
                        isActive
                          ? "bg-white/95 text-[#0F172A] shadow-sm "
                          : "text-[#64748B]"
                      )}
                    >
                      {node.label}
                    </span>
                  </button>
                );
              })}

              {/* Center Floating Morphing Brief Card */}
              <div className="relative z-10 w-[68%] max-w-[295px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${currentCase.id}-${showOriginal ? "orig" : activeStep}`}
                    initial={{ opacity: 0, y: 12, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12, scale: 0.96 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="relative overflow-hidden rounded-2xl border border-[#E2DFD7] bg-white p-4 shadow-[0_22px_50px_-18px_rgba(15,23,42,0.24)] "
                  >
                    {/* Card top header */}
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 ">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#1E3A8A] ">
                        <ChannelIcon channel={currentCase.channel} />
                        {showOriginal ? "Original Chat" : currentCase.shortTitle}
                      </span>
                      <span className="font-mono text-[9px] text-[#64748B]">
                        {showOriginal ? "RAW" : `STEP 0${activeStep + 1}`}
                      </span>
                    </div>

                    {/* Show Original Raw Message Mode */}
                    {showOriginal ? (
                      <div className="mt-3 space-y-2">
                        <p className="font-mono text-[10px] text-[#64748B]">
                          {currentCase.sender}
                        </p>
                        <p className="text-[12.5px] leading-relaxed text-[#0F172A] ">
                          “{currentCase.rawText}”
                        </p>
                        <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[9px] font-semibold text-[#64748B] ">
                          Untouched client input
                        </span>
                      </div>
                    ) : activeStep === 0 ? (
                      /* Step 1: PASTE — Split into numbered clause lines */
                      <div className="mt-3 space-y-1.5">
                        {currentCase.clauses.map((c, idx) => (
                          <motion.div
                            key={c.id}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.06 }}
                            className="flex items-start gap-2 rounded-lg bg-[#F4F8FC] px-2.5 py-1.5 text-[11px] "
                          >
                            <span className="shrink-0 rounded bg-[#1E3A8A] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                              {c.id}
                            </span>
                            <span className="leading-snug text-[#0F172A] ">
                              {c.text}
                            </span>
                          </motion.div>
                        ))}
                      </div>
                    ) : activeStep === 1 ? (
                      /* Step 2: VERIFY — Emerald borders + checkmark ticks */
                      <div className="mt-3 space-y-1.5">
                        {currentCase.clauses.map((c) => {
                          const ok = c.status === "verified";
                          return (
                            <div
                              key={c.id}
                              className={clsx(
 "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px]",
                                ok
                                  ? "border-emerald-400/60 bg-[#ECFDF5] text-emerald-950 "
                                  : "border-[#E2DFD7] bg-[#F8FAFC] text-[#475569] "
                              )}
                            >
                              <span className="truncate font-medium">
                                <span className="mr-1.5 font-mono text-[9px] font-bold">
                                  {c.id}
                                </span>
                                {c.text}
                              </span>
                              {ok && (
                                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#059669] px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-white">
                                  <Check className="h-2.5 w-2.5" />
                                  OK
                                </span>
                              )}
                            </div>
                          );
                        })}
                        <p className="pt-1 font-mono text-[9.5px] font-semibold text-[#059669] ">
                          ✓ Exact client quote verified
                        </p>
                      </div>
                    ) : activeStep === 2 ? (
                      /* Step 3: FLAG — Rose/amber dashed slots + Conflict Alert chip */
                      <div className="mt-3 space-y-2">
                        <div className="rounded-xl border-2 border-dashed border-rose-400/80 bg-[#FFF1F2] p-2.5 ">
                          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-rose-700 ">
                            ● Missing Detail
                          </span>
                          <p className="mt-0.5 text-[11.5px] font-bold text-rose-950 ">
                            {currentCase.missingSlotLabel}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 rounded-xl border border-amber-400/70 bg-[#FFFBEB] px-2.5 py-2 text-[10.5px] font-semibold text-amber-900 ">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                          {currentCase.conflictChipLabel}
                        </div>

                        <div className="flex items-center justify-between rounded-lg bg-[#F4F8FC] px-2.5 py-1.5 text-[10px] text-[#475569] ">
                          <span>Client questions drafted</span>
                          <span className="font-mono font-bold text-[#2563EB] ">
                            3 Ready
                          </span>
                        </div>
                      </div>
                    ) : (
                      /* Step 4: LOCK — Final clean brief settles flat + cyan stamp clicks down */
                      <div className="mt-3 space-y-2">
                        <div className="space-y-1.5">
                          {currentCase.summaryBullets.map((line, i) => (
                            <div
                              key={i}
                              className="flex items-start gap-2 text-[11px] text-[#0F172A] "
                            >
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669] " />
                              <span>{line}</span>
                            </div>
                          ))}
                        </div>

                        <motion.div
                          initial={{ scale: 1.35, opacity: 0, rotate: -6 }}
                          animate={{ scale: 1, opacity: 1, rotate: -2 }}
                          transition={{ type: "spring", stiffness: 380, damping: 20 }}
                          className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#06B6D4] bg-[#ECFEFF] py-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#0891B2] "
                        >
                          <Lock className="h-3.5 w-3.5" />
                          v1 · LOCKED
                        </motion.div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* 3. BOTTOM NAVIGATION BAR */}
            <div className="mt-6 flex flex-col items-center gap-3.5">
              {/* Arrows + Case Counter + Show Original Toggle */}
              <div className="flex flex-wrap items-center justify-center gap-5">
                <div className="inline-flex items-center gap-3.5">
                  <HairlineIconButton
                    icon="prev"
                    label="Previous sample case"
                    size="lg"
                    onClick={() => handleCaseNav(caseIndex - 1)}
                  />
                  <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#6B6960]">
                    CASE {currentCase.number} / 04
                  </span>
                  <HairlineIconButton
                    icon="next"
                    label="Next sample case"
                    size="lg"
                    onClick={() => handleCaseNav(caseIndex + 1)}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowOriginal((v) => !v)}
                  className={clsx(
 "border-b pb-0.5 font-mono text-[11px] font-semibold transition",
                    showOriginal
                      ? "border-[#2563EB] text-[#2563EB] "
                      : "border-[#0F172A]/35 text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] "
                  )}
                >
                  {showOriginal ? "Show station view" : "Show original"}
                </button>
              </div>

              {/* Sleek floating pill with 4 mini module icons */}
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E2DFD7] bg-white/95 p-1.5 shadow-[0_12px_30px_-14px_rgba(15,23,42,0.18)] backdrop-blur-md ">
                {MODULE_NODES.map((node) => {
                  const Icon = node.icon;
                  const active = activeStep === node.step;
                  return (
                    <button
                      key={node.label}
                      type="button"
                      title={node.label}
                      aria-label={`Select ${node.label} step`}
                      onClick={() => handleSelectWord(node.step)}
                      className={clsx(
 "inline-flex h-8 w-8 items-center justify-center rounded-full border transition-all",
                        active
                          ? "border-transparent text-white ring-2 ring-[#06B6D4]/30"
                          : "border-transparent bg-[#F4F8FC] text-[#475569] hover:text-[#1E3A8A] "
                      )}
                      style={active ? { backgroundColor: node.color } : undefined}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN — Reviewer Chip & Dark Live Activity Log */}
          <div className="order-3 space-y-4">
            {/* Compact Frosted Reviewer Chip */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2DFD7] bg-white/95 p-3.5 shadow-sm backdrop-blur-md ">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#1E3A8A] to-[#2563EB] font-display text-sm font-bold text-white">
                  YR
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#0F172A] ">
                    You · Freelancer
                  </p>
                  <p className="font-mono text-[10px] text-[#64748B] ">
                    Scope Owner
                  </p>
                </div>
              </div>

              <span
                className={clsx(
 "rounded-full px-2.5 py-1 font-mono text-[10px] font-bold transition-colors",
                  activeStep === 3 || isCurrentLocked
                    ? "pill-confirmed"
                    : "border border-[#E2DFD7] bg-[#F8FAFC] text-[#64748B] "
                )}
              >
                {activeStep === 3 || isCurrentLocked ? "Approved ✓" : "Waiting"}
              </span>
            </div>

            {/* Sleek Dark Console Card */}
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1224] text-slate-200 shadow-[0_20px_44px_-18px_rgba(8,14,30,0.55)]">
              <div className="flex items-center justify-between border-b border-slate-800/90 px-4 py-3">
                <span className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                  <span className="br-live-dot h-2 w-2 rounded-full bg-[#06B6D4]" />
                  Engine Activity
                </span>
                <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-[#22D3EE]">
                  Demo
                </span>
              </div>

              <div className="min-h-[212px] space-y-2 p-4 font-mono text-[11px] leading-relaxed">
                <AnimatePresence initial={false}>
                  {visibleLogs.map((log, i) => (
                    <motion.div
                      key={`${currentCase.id}-${log.key}`}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.22, delay: i > visibleLogs.length - 3 ? 0.06 : 0 }}
                      className="flex items-start gap-2"
                    >
                      <span
                        className={clsx(
 "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                          log.tone === "emerald"
                            ? "bg-[#34D399]"
                            : log.tone === "amber"
                              ? "bg-[#FBBF24]"
                              : log.tone === "cyan"
                                ? "bg-[#22D3EE]"
                                : "bg-[#60A5FA]"
                        )}
                      />
                      <span className="text-slate-200/95">{log.text}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              <div className="flex items-center justify-between border-t border-slate-800/90 px-4 py-2.5">
                <span className="font-mono text-[9.5px] text-slate-500">
                  {currentCase.channel} · {currentCase.sender}
                </span>
                <Link
                  href={`/workspace?case=case-${currentCase.number}`}
                  className="font-mono text-[10px] font-semibold text-[#22D3EE] transition hover:underline"
                >
                  Open live →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom-right: 4 Tiny Clickable Case Thumbnail Previews */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#DEDAD0] pt-6">
          <Link
            href="/workspace"
            className="group inline-flex items-center gap-2 rounded-full bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1E3A8A] "
          >
            Try with your own chat
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {STATION_CASES.map((c, idx) => {
              const active = idx === caseIndex;
              const locked = lockedCases.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleCaseNav(idx)}
                  className={clsx(
 "group flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all",
                    active
                      ? "border-[#2563EB] bg-white shadow-sm ring-2 ring-[#2563EB]/15 "
                      : "border-[#E2DFD7] bg-white/75 hover:border-[#2563EB]/40 "
                  )}
                >
                  <div
                    className={clsx(
 "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-[10px] font-bold",
                      active
                        ? "bg-[#2563EB] text-white"
                        : "bg-[#F4F8FC] text-[#475569] "
                    )}
                  >
                    {locked ? <Check className="h-3.5 w-3.5" /> : c.number}
                  </div>
                  <div className="pr-1">
                    <span className="block font-mono text-[9px] uppercase text-[#64748B]">
                      {c.channel}
                    </span>
                    <span className="block whitespace-nowrap text-[11px] font-semibold text-[#0F172A] ">
                      {c.shortTitle}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <Footer showClosingBand={false} />
    </div>
  );
}
