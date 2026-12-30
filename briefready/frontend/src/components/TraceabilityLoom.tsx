"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  Lock,
  MessageSquare,
  ScanLine,
  ShieldBan,
  Sparkles,
} from "lucide-react";
import clsx from "clsx";
import { useSession } from "@/lib/sessionStore";

type ThreadCategory = "verified" | "quarantine" | "conflict";
type FilterId = "all" | ThreadCategory;

interface LoomClause {
  id: "C1" | "C2" | "C3" | "C4" | "C5";
  category: ThreadCategory;
  sourceQuote: string;
  sourceNote: string;
  briefLabel: string;
  briefMeta: string;
  prismLabel: string;
}

const LOOM_CLAUSES: LoomClause[] = [
  {
    id: "C1",
    category: "verified",
    sourceQuote: "Build a launch landing page",
    sourceNote: "WhatsApp · 10:12 AM",
    briefLabel: "Responsive launch landing page",
    briefMeta: "C1 · Verified quote",
    prismLabel: "Exact substring match",
  },
  {
    id: "C2",
    category: "verified",
    sourceQuote: "Add Stripe checkout on the site",
    sourceNote: "WhatsApp · 10:12 AM",
    briefLabel: "Stripe checkout integration",
    briefMeta: "C2 · Verified quote",
    prismLabel: "Exact substring match",
  },
  {
    id: "C3",
    category: "quarantine",
    sourceQuote: 'AI guessed: "Dark mode included"',
    sourceNote: "No source quote in chat",
    briefLabel: "Held in Quarantine tray",
    briefMeta: "Excluded from Draft Brief",
    prismLabel: "Deflected · quote_not_in_clause",
  },
  {
    id: "C4",
    category: "verified",
    sourceQuote: "Email receipts right after payment",
    sourceNote: "Slack · 10:22 AM",
    briefLabel: "Automated payment email receipts",
    briefMeta: "C4 · Verified quote",
    prismLabel: "Exact substring match",
  },
  {
    id: "C5",
    category: "conflict",
    sourceQuote: "Keep it simple and launch ASAP",
    sourceNote: "WhatsApp · 10:46 AM",
    briefLabel: 'Needs clarification: "simple" + ASAP',
    briefMeta: "Ask client before quoting",
    prismLabel: "CONFLICT · simple + payments",
  },
];

const FILTERS: Array<{ id: FilterId; label: string }> = [
  { id: "all", label: "All threads" },
  { id: "verified", label: "Verified" },
  { id: "quarantine", label: "Quarantine bounce" },
  { id: "conflict", label: "Conflict spark" },
];

const BRIEF_ITEMS = LOOM_CLAUSES.filter((c) => c.id !== "C3");

function bezierPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  curveBias = 0.5
) {
  const dx = (x2 - x1) * curveBias;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dx).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function bouncePath(
  x1: number,
  y1: number,
  hitX: number,
  hitY: number,
  trayX: number,
  trayY: number
) {
  const seg1X = x1 + (hitX - x1) * 0.6;
  const bounceCtrlX = hitX - 38;
  const bounceCtrlY = hitY + 34;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${seg1X.toFixed(1)} ${y1.toFixed(1)}, ${(hitX - 18).toFixed(1)} ${hitY.toFixed(1)}, ${hitX.toFixed(1)} ${hitY.toFixed(1)} Q ${bounceCtrlX.toFixed(1)} ${bounceCtrlY.toFixed(1)}, ${trayX.toFixed(1)} ${trayY.toFixed(1)}`;
}

export function TraceabilityLoom() {
  const { motionPaused } = useSession();
  const prefersReduced = useReducedMotion();
  const animationsOff = motionPaused || Boolean(prefersReduced);

  const [filter, setFilter] = useState<FilterId>("all");
  const [exploded, setExploded] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [lockedId, setLockedId] = useState<string | null>(null);
  const [quarantineHover, setQuarantineHover] = useState(false);

  const activeFocusId = lockedId ?? (quarantineHover ? "C3" : hoveredId);

  const stageRef = useRef<HTMLDivElement>(null);
  const sourceRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const targetRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const prismLeftRef = useRef<HTMLDivElement>(null);
  const prismRightRef = useRef<HTMLDivElement>(null);
  const prismDiamondRef = useRef<HTMLDivElement>(null);
  const quarantinePortRef = useRef<HTMLDivElement>(null);

  const leftPathRefs = useRef<Record<string, SVGPathElement | null>>({});
  const leftPulseRefs = useRef<Record<string, SVGPathElement | null>>({});
  const rightPathRefs = useRef<Record<string, SVGPathElement | null>>({});
  const rightPulseRefs = useRef<Record<string, SVGPathElement | null>>({});
  const bounceDotRef = useRef<SVGCircleElement | null>(null);
  const hitRingRef = useRef<SVGCircleElement | null>(null);
  const bouncePathRef = useRef<SVGPathElement | null>(null);

  // Subtle pointer-driven 3D tilt parallax (±7°)
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltX = useSpring(rawTiltX, { stiffness: 160, damping: 24, mass: 0.6 });
  const tiltY = useSpring(rawTiltY, { stiffness: 160, damping: 24, mass: 0.6 });

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (animationsOff || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rawTiltY.set(px * 14); // ±7°
    rawTiltX.set(-py * 10); // ±5°
  };

  const handlePointerLeave = () => {
    rawTiltX.set(0);
    rawTiltY.set(0);
    setHoveredId(null);
    setQuarantineHover(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLockedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const syncPaths = useCallback(() => {
    const stage = stageRef.current;
    const pLeft = prismLeftRef.current;
    const pRight = prismRightRef.current;
    const pDiamond = prismDiamondRef.current;
    const qPort = quarantinePortRef.current;
    if (!stage || !pLeft || !pRight || !qPort) return;

    const sRect = stage.getBoundingClientRect();
    if (sRect.width === 0 || sRect.height === 0) return;

    const plRect = pLeft.getBoundingClientRect();
    const prRect = pRight.getBoundingClientRect();
    const qRect = qPort.getBoundingClientRect();

    const prismInX = plRect.left - sRect.left;
    const prismOutX = prRect.right - sRect.left;
    const prismTop = plRect.top - sRect.top;
    const prismHeight = plRect.height;

    const trayX = qRect.left - sRect.left + qRect.width * 0.5;
    const trayY = qRect.top - sRect.top;

    const diamondY = pDiamond
      ? pDiamond.getBoundingClientRect().top - sRect.top + pDiamond.getBoundingClientRect().height * 0.5
      : prismTop + prismHeight * 0.78;

    LOOM_CLAUSES.forEach((clause, idx) => {
      const srcEl = sourceRefs.current[clause.id];
      if (!srcEl) return;
      const aRect = srcEl.getBoundingClientRect();
      const x1 = aRect.left - sRect.left + aRect.width * 0.5;
      const y1 = aRect.top - sRect.top + aRect.height * 0.5;

      const slotRatio = [0.16, 0.34, 0.54, 0.68, 0.84][idx] ?? 0.5;
      const hitY =
        clause.id === "C5" ? diamondY : prismTop + prismHeight * slotRatio;

      if (clause.id === "C3") {
        const d = bouncePath(x1, y1, prismInX + 2, hitY, trayX, trayY);
        leftPathRefs.current.C3?.setAttribute("d", d);
        leftPulseRefs.current.C3?.setAttribute("d", d);
        if (hitRingRef.current) {
          hitRingRef.current.setAttribute("cx", String((prismInX + 2).toFixed(1)));
          hitRingRef.current.setAttribute("cy", String(hitY.toFixed(1)));
        }
        return;
      }

      const dLeft = bezierPath(x1, y1, prismInX + 3, hitY, 0.52);
      leftPathRefs.current[clause.id]?.setAttribute("d", dLeft);
      leftPulseRefs.current[clause.id]?.setAttribute("d", dLeft);

      const tgtEl = targetRefs.current[clause.id];
      if (tgtEl) {
        const tRect = tgtEl.getBoundingClientRect();
        const x2 = tRect.left - sRect.left + tRect.width * 0.5;
        const y2 = tRect.top - sRect.top + tRect.height * 0.5;
        const dRight = bezierPath(prismOutX - 3, hitY, x2, y2, 0.52);
        rightPathRefs.current[clause.id]?.setAttribute("d", dRight);
        rightPulseRefs.current[clause.id]?.setAttribute("d", dRight);
      }
    });
  }, []);

  // Re-sync threads pixel-perfectly on every animation frame while 3D planes tilt or explode (zero React re-renders!)
  useAnimationFrame((time) => {
    syncPaths();

    const dot = bounceDotRef.current;
    const bp = bouncePathRef.current;
    if (dot && bp) {
      const len = bp.getTotalLength();
      if (len > 0) {
        const t = animationsOff ? 0.52 : (time * 0.00042) % 1;
        const pt = bp.getPointAtLength(t * len);
        dot.setAttribute("cx", pt.x.toFixed(1));
        dot.setAttribute("cy", pt.y.toFixed(1));
        dot.setAttribute("opacity", animationsOff ? "0.95" : t < 0.04 || t > 0.96 ? "0" : "1");
      }
    }
  });

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    syncPaths();
    const ro = new ResizeObserver(syncPaths);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [syncPaths]);

  const isHighlighted = (clause: LoomClause) => {
    if (activeFocusId) return clause.id === activeFocusId;
    if (filter === "all") return true;
    return clause.category === filter;
  };

  const toggleLock = (id: string) => {
    setLockedId((prev) => (prev === id ? null : id));
  };

  const focusedClause = activeFocusId
    ? LOOM_CLAUSES.find((c) => c.id === activeFocusId)
    : undefined;

  return (
    <section
      id="traceability-loom"
      className="relative overflow-hidden bg-[#F4F8FC] py-20 transition-colors duration-300 sm:py-28"
    >
      {/* Ambient architectural backdrop */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(37,99,235,0.08),transparent_58%),radial-gradient(circle_at_22%_70%,rgba(6,182,212,0.09),transparent_42%),radial-gradient(circle_at_78%_30%,rgba(30,58,138,0.07),transparent_42%)] " />
      <div className="pointer-events-none absolute inset-0 bg-fine-grid opacity-55" />

      <div className="relative mx-auto max-w-[1360px] px-5 sm:px-6 lg:px-10">
        {/* Centered Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow-pill">
            <span className="br-live-dot h-2 w-2 rounded-full bg-[#06B6D4]" />
            ⊕ Live Traceability · Zero Silent Assumptions
          </span>
          <h2 className="mt-5 font-display text-4xl font-extrabold leading-[1.03] tracking-[-0.04em] text-[#0F172A] sm:text-5xl">
            Every line traced.
            <br />
            <span className="bg-gradient-to-r from-[#2563EB] via-[#06B6D4] to-[#0891B2] bg-clip-text text-transparent ">
              Nothing invented.
            </span>
          </h2>
          <p className="mt-4 text-[14.5px] leading-relaxed text-[#475569] sm:text-[15.5px]">
            Hover or click any clause to follow its exact quote straight into your draft brief—or watch unverified claims deflect into Quarantine.
          </p>
        </div>

        {/* Desktop 3D Evidence Loom Stage */}
        <div
          ref={stageRef}
          onMouseMove={handlePointerMove}
          onMouseLeave={handlePointerLeave}
          style={{ perspective: "1500px" }}
          className="relative mt-14 hidden lg:block"
        >
          {/* Screen-space SVG Fiber-Optic Thread Overlay */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
          >
            <defs>
              <linearGradient id="loom-verified-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#06B6D4" />
                <stop offset="55%" stopColor="#22D3EE" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
              <linearGradient id="loom-conflict-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
              <filter id="loom-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {LOOM_CLAUSES.map((clause) => {
              const lit = isHighlighted(clause);
              const opacity = lit ? 1 : 0.16;

              if (clause.id === "C3") {
                return (
                  <g
                    key={clause.id}
                    style={{ opacity, transition: "opacity 220ms ease" }}
                  >
                    <path
                      ref={(el) => {
                        leftPathRefs.current.C3 = el;
                        bouncePathRef.current = el;
                      }}
                      fill="none"
                      stroke="#E11D48"
                      strokeWidth={lit ? 2.1 : 1.5}
                      strokeDasharray="6 5"
                      strokeLinecap="round"
                    />
                    <path
                      ref={(el) => {
                        leftPulseRefs.current.C3 = el;
                      }}
                      fill="none"
                      stroke="#FB7185"
                      strokeWidth={lit ? 3 : 2}
                      strokeLinecap="round"
                      filter="url(#loom-glow)"
                      className={animationsOff ? "" : "br-loom-pulse-slow"}
                    />
                    <circle
                      ref={hitRingRef}
                      r={lit ? 6 : 4.5}
                      fill="#FFF1F2"
                      stroke="#E11D48"
                      strokeWidth="2"
                    />
                    <circle
                      ref={bounceDotRef}
                      r={lit ? 5 : 4}
                      fill="#E11D48"
                      filter="url(#loom-glow)"
                    />
                  </g>
                );
              }

              const baseStroke =
                clause.category === "conflict"
                  ? "rgba(217, 119, 6, 0.34)"
                  : "rgba(6, 182, 212, 0.28)";
              const pulseStroke =
                clause.category === "conflict"
                  ? "url(#loom-conflict-grad)"
                  : "url(#loom-verified-grad)";

              return (
                <g
                  key={clause.id}
                  style={{ opacity, transition: "opacity 220ms ease" }}
                >
                  {/* Left segment: Source -> Prism */}
                  <path
                    ref={(el) => {
                      leftPathRefs.current[clause.id] = el;
                    }}
                    fill="none"
                    stroke={baseStroke}
                    strokeWidth={lit ? 2 : 1.4}
                    strokeDasharray={clause.category === "conflict" ? "5 4" : undefined}
                    strokeLinecap="round"
                  />
                  <path
                    ref={(el) => {
                      leftPulseRefs.current[clause.id] = el;
                    }}
                    fill="none"
                    stroke={pulseStroke}
                    strokeWidth={lit ? 2.8 : 2}
                    strokeLinecap="round"
                    filter={lit ? "url(#loom-glow)" : undefined}
                    className={animationsOff ? "" : "br-loom-pulse"}
                  />

                  {/* Right segment: Prism -> Draft Brief */}
                  <path
                    ref={(el) => {
                      rightPathRefs.current[clause.id] = el;
                    }}
                    fill="none"
                    stroke={baseStroke}
                    strokeWidth={lit ? 2 : 1.4}
                    strokeDasharray={clause.category === "conflict" ? "5 4" : undefined}
                    strokeLinecap="round"
                  />
                  <path
                    ref={(el) => {
                      rightPulseRefs.current[clause.id] = el;
                    }}
                    fill="none"
                    stroke={pulseStroke}
                    strokeWidth={lit ? 2.8 : 2}
                    strokeLinecap="round"
                    filter={lit ? "url(#loom-glow)" : undefined}
                    className={animationsOff ? "" : "br-loom-pulse"}
                  />
                </g>
              );
            })}
          </svg>

          {/* 3D Tilted Preserve-3D Plane Assembly */}
          <motion.div
            style={{
              rotateX: animationsOff ? 0 : tiltX,
              rotateY: animationsOff ? 0 : tiltY,
              transformStyle: "preserve-3d",
            }}
            className="relative z-10 grid grid-cols-[1.08fr_0.54fr_1.08fr] items-center gap-10 py-6"
          >
            {/* LEFT 3D PLANE — SOURCE CHAT · C1–C5 */}
            <motion.div
              animate={{
                rotateY: exploded ? 19 : 10,
                x: exploded ? -26 : 0,
                z: exploded ? -22 : 10,
              }}
              transition={{ type: "spring", stiffness: 220, damping: 24 }}
              style={{ transformStyle: "preserve-3d" }}
              className="rounded-3xl border border-slate-200/90 bg-white/80 p-5 shadow-[0_28px_60px_-24px_rgba(15,23,42,0.18)] backdrop-blur-xl "
            >
              <div className="mb-3.5 flex items-center justify-between border-b border-slate-200/80 pb-3 ">
                <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1E3A8A] ">
                  <MessageSquare className="h-3.5 w-3.5 text-[#06B6D4]" />
                  Source Chat · C1–C5
                </span>
                <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 font-mono text-[9.5px] font-semibold text-[#2563EB] ">
                  WhatsApp
                </span>
              </div>

              <div className="space-y-2.5">
                {LOOM_CLAUSES.map((clause) => {
                  const lit = isHighlighted(clause);
                  const isLocked = lockedId === clause.id;
                  return (
                    <button
                      key={clause.id}
                      type="button"
                      onMouseEnter={() => setHoveredId(clause.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => toggleLock(clause.id)}
                      style={{ opacity: lit ? 1 : 0.24 }}
                      className={clsx(
 "group relative flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all duration-200",
                        clause.category === "quarantine"
                          ? "border-rose-300/70 bg-[#FFF1F2]/85 "
                          : clause.category === "conflict"
                            ? "border-amber-300/75 bg-[#FFFBEB]/85 "
                            : "border-slate-200/80 bg-[#F8FAFC]/90 hover:border-[#06B6D4]/60 ",
                        isLocked && "ring-2 ring-[#2563EB] "
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={clsx(
 "rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-white",
                              clause.category === "quarantine"
                                ? "bg-rose-600"
                                : clause.category === "conflict"
                                  ? "bg-amber-600"
                                  : "bg-[#1E3A8A] "
                            )}
                          >
                            {clause.id}
                          </span>
                          <span className="truncate font-mono text-[9.5px] text-[#64748B] ">
                            {clause.sourceNote}
                          </span>
                        </div>
                        <p className="mt-1 text-[12.5px] font-semibold text-[#0F172A] ">
                          {clause.category === "quarantine"
                            ? clause.sourceQuote
                            : `“${clause.sourceQuote}”`}
                        </p>
                      </div>

                      {/* Right edge anchor dot for pixel-locked SVG thread */}
                      <span
                        ref={(el) => {
                          sourceRefs.current[clause.id] = el;
                        }}
                        className={clsx(
 "h-2.5 w-2.5 shrink-0 rounded-full ring-4 transition-transform",
                          lit && "scale-125",
                          clause.category === "quarantine"
                            ? "bg-rose-500 ring-rose-500/20"
                            : clause.category === "conflict"
                              ? "bg-amber-500 ring-amber-500/20"
                              : "bg-[#06B6D4] ring-[#06B6D4]/20"
                        )}
                      />
                    </button>
                  );
                })}
              </div>
            </motion.div>

            {/* CENTER 3D MODULE — QUOTE VERIFIER PRISM + QUARANTINE TRAY */}
            <motion.div
              animate={{
                z: exploded ? 115 : 42,
                scale: exploded ? 1.04 : 1,
              }}
              transition={{ type: "spring", stiffness: 210, damping: 24 }}
              style={{ transformStyle: "preserve-3d" }}
              className="relative flex flex-col items-center"
            >
              {/* Glass Scanner Prism */}
              <div
                ref={prismLeftRef}
                className="relative w-full max-w-[190px] overflow-hidden rounded-3xl border border-[#1E3A8A]/25 bg-gradient-to-b from-white/88 via-[#EFF6FF]/78 to-[#ECFEFF]/82 p-4 shadow-[0_30px_65px_-18px_rgba(30,58,138,0.28)] backdrop-blur-xl "
              >
                <div ref={prismRightRef} className="pointer-events-none absolute inset-0" />

                {/* Vertical pulsing cyan scanline */}
                <div
                  className={clsx(
 "pointer-events-none absolute inset-x-3 top-1/2 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#06B6D4] to-transparent shadow-[0_0_16px_rgba(34,211,238,0.85)]",
                    animationsOff ? "opacity-55" : "br-loom-scanline"
                  )}
                />

                <div className="relative z-10 flex min-h-[290px] flex-col items-center justify-between py-2 text-center">
                  <div>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1E3A8A] to-[#2563EB] text-white shadow-md">
                      <ScanLine className="h-5 w-5" />
                    </span>
                    <p className="mt-2.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#1E3A8A] ">
                      Quote Verifier
                      <br />
                      Prism
                    </p>
                  </div>

                  {/* Verified tick badge */}
                  <div className="rounded-xl border border-emerald-400/35 bg-[#ECFDF5]/90 px-3 py-1.5 font-mono text-[9.5px] font-bold text-[#059669] ">
                    3 VERIFIED · EXACT
                  </div>

                  {/* Conflict diamond spark node (C5) */}
                  <div
                    ref={prismDiamondRef}
                    onMouseEnter={() => setHoveredId("C5")}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => toggleLock("C5")}
                    data-cursor="interactive"
                    className={clsx(
 "cursor-pointer rounded-xl border border-amber-400/60 bg-[#FFFBEB] px-2.5 py-2 shadow-sm transition-all ",
                      activeFocusId && activeFocusId !== "C5" && "opacity-25",
                      lockedId === "C5" && "ring-2 ring-amber-500"
                    )}
                  >
                    <div className="flex items-center justify-center gap-1 font-mono text-[9px] font-bold uppercase text-amber-800 ">
                      <span className="inline-block h-2 w-2 rotate-45 bg-amber-500" />
                      Conflict
                    </div>
                    <p className="mt-0.5 font-mono text-[8.5px] font-semibold text-amber-700 ">
                      simple + payments
                    </p>
                  </div>
                </div>
              </div>

              {/* Hanging Quarantine Tray */}
              <motion.button
                type="button"
                animate={{
                  y: exploded ? 24 : 14,
                  z: exploded ? -25 : -10,
                  rotateX: exploded ? 16 : 8,
                }}
                transition={{ type: "spring", stiffness: 210, damping: 24 }}
                onMouseEnter={() => setQuarantineHover(true)}
                onMouseLeave={() => setQuarantineHover(false)}
                onClick={() => toggleLock("C3")}
                className={clsx(
 "relative mt-4 w-full max-w-[196px] rounded-2xl border-2 border-dashed border-rose-400/75 bg-[#FFF1F2]/95 px-3.5 py-2.5 text-center shadow-[0_16px_34px_-16px_rgba(225,29,72,0.35)] transition-opacity ",
                  activeFocusId && activeFocusId !== "C3" && "opacity-25",
                  lockedId === "C3" && "ring-2 ring-rose-500"
                )}
              >
                <div
                  ref={quarantinePortRef}
                  className="pointer-events-none mx-auto -mt-4 mb-1.5 h-2 w-8 rounded-full bg-rose-500/20"
                />
                <div className="flex items-center justify-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] text-rose-700 ">
                  <ShieldBan className="h-3.5 w-3.5" />
                  Quarantine
                </div>
                <p className="mt-0.5 font-mono text-[10px] font-semibold text-rose-900 ">
                  1 held · C3 blocked
                </p>
              </motion.button>
            </motion.div>

            {/* RIGHT 3D PLANE — DRAFT BRIEF · v1 */}
            <motion.div
              animate={{
                rotateY: exploded ? -19 : -10,
                x: exploded ? 26 : 0,
                z: exploded ? -12 : 10,
              }}
              transition={{ type: "spring", stiffness: 220, damping: 24 }}
              style={{ transformStyle: "preserve-3d" }}
              className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_28px_60px_-24px_rgba(15,23,42,0.18)] "
            >
              <div className="mb-3.5 flex items-center justify-between border-b border-slate-200/80 pb-3 ">
                <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0F172A] ">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                  Draft Brief · v1
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#06B6D4]/30 bg-[#ECFEFF] px-2.5 py-0.5 font-mono text-[9.5px] font-bold text-[#0891B2] ">
                  <Lock className="h-2.5 w-2.5" />
                  Ready to Lock
                </span>
              </div>

              <div className="space-y-3">
                {BRIEF_ITEMS.map((clause) => {
                  const lit = isHighlighted(clause);
                  const isLocked = lockedId === clause.id;
                  return (
                    <button
                      key={clause.id}
                      type="button"
                      onMouseEnter={() => setHoveredId(clause.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => toggleLock(clause.id)}
                      style={{ opacity: lit ? 1 : 0.24 }}
                      className={clsx(
 "flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3.5 text-left transition-all duration-200",
                        clause.category === "conflict"
                          ? "border-amber-300/75 bg-[#FFFBEB]/80 "
                          : "border-emerald-400/35 bg-[#ECFDF5]/55 hover:border-emerald-500/60 ",
                        isLocked && "ring-2 ring-[#2563EB] "
                      )}
                    >
                      {/* Left edge anchor dot for SVG thread */}
                      <span
                        ref={(el) => {
                          targetRefs.current[clause.id] = el;
                        }}
                        className={clsx(
 "h-2.5 w-2.5 shrink-0 rounded-full ring-4 transition-transform",
                          lit && "scale-125",
                          clause.category === "conflict"
                            ? "bg-amber-500 ring-amber-500/20"
                            : "bg-[#059669] ring-[#059669]/20"
                        )}
                      />

                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-bold text-[#0F172A] ">
                          {clause.briefLabel}
                        </p>
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <span
                            className={clsx(
 "font-mono text-[9.5px] font-semibold",
                              clause.category === "conflict"
                                ? "text-amber-700 "
                                : "text-[#059669] "
                            )}
                          >
                            {clause.briefMeta}
                          </span>
                          {clause.category === "conflict" && (
                            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-amber-800 ">
                              Ask client
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3.5 rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] px-3 py-2 text-center font-mono text-[9.5px] text-[#64748B] ">
                C3 never enters this brief — blocked by Quote Verifier Prism
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Mobile / Tablet Vertical Stack (< lg) */}
        <div className="mt-10 space-y-4 lg:hidden">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1E3A8A] ">
              01 · Source Chat (C1–C5)
            </p>
            <div className="mt-3 space-y-2">
              {LOOM_CLAUSES.map((clause) => {
                const lit = isHighlighted(clause);
                return (
                  <button
                    key={clause.id}
                    type="button"
                    onClick={() => toggleLock(clause.id)}
                    style={{ opacity: lit ? 1 : 0.3 }}
                    className={clsx(
 "flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs",
                      clause.category === "quarantine"
                        ? "border-rose-300 bg-[#FFF1F2] "
                        : clause.category === "conflict"
                          ? "border-amber-300 bg-[#FFFBEB] "
                          : "border-slate-200 bg-[#F8FAFC] "
                    )}
                  >
                    <span
                      className={clsx(
 "shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold text-white",
                        clause.category === "quarantine"
                          ? "bg-rose-600"
                          : clause.category === "conflict"
                            ? "bg-amber-600"
                            : "bg-[#1E3A8A]"
                      )}
                    >
                      {clause.id}
                    </span>
                    <span className="font-medium text-[#0F172A] ">
                      {clause.sourceQuote}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mx-auto flex h-8 w-px flex-col items-center justify-center bg-gradient-to-b from-[#06B6D4] to-[#2563EB]" />

          <div className="rounded-2xl border border-[#1E3A8A]/25 bg-gradient-to-r from-[#EFF6FF] to-[#ECFEFF] p-4 ">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase text-[#1E3A8A] ">
                <ScanLine className="h-4 w-4" />
                Quote Verifier Prism
              </span>
              <span className="rounded-full bg-rose-600 px-2 py-0.5 font-mono text-[9.5px] font-bold text-white">
                1 Quarantined (C3)
              </span>
            </div>
          </div>

          <div className="mx-auto flex h-8 w-px flex-col items-center justify-center bg-gradient-to-b from-[#2563EB] to-[#059669]" />

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#059669] ">
              03 · Draft Brief v1 (Ready to Lock)
            </p>
            <div className="mt-3 space-y-2">
              {BRIEF_ITEMS.map((clause) => (
                <div
                  key={clause.id}
                  style={{ opacity: isHighlighted(clause) ? 1 : 0.3 }}
                  className={clsx(
 "flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs",
                    clause.category === "conflict"
                      ? "border-amber-300 bg-[#FFFBEB] "
                      : "border-emerald-400/35 bg-[#ECFDF5]/65 "
                  )}
                >
                  <span className="font-semibold text-[#0F172A] ">
                    {clause.briefLabel}
                  </span>
                  <span className="shrink-0 font-mono text-[9.5px] font-bold text-[#64748B] ">
                    {clause.id}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Focused Clause Quote Readout */}
        <AnimatePresence mode="wait">
          {focusedClause && (
            <motion.div
              key={focusedClause.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-2.5 text-xs shadow-sm backdrop-blur-md "
            >
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#1E3A8A] ">
                {focusedClause.category === "quarantine" ? (
                  <ShieldBan className="h-3.5 w-3.5 text-rose-500" />
                ) : focusedClause.category === "conflict" ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-[#06B6D4]" />
                )}
                {focusedClause.id} · {focusedClause.prismLabel}
              </span>
              <span className="text-slate-300 ">|</span>
              <span className="text-[#334155] ">
                {focusedClause.sourceQuote}
              </span>
              {lockedId && (
                <button
                  type="button"
                  onClick={() => setLockedId(null)}
                  className="font-mono text-[10px] font-semibold text-[#2563EB] hover:underline "
                >
                  Clear
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Filter Pills + Explode 3D Toggle */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-full border border-slate-200/90 bg-white/95 p-1 shadow-sm backdrop-blur-md ">
            {FILTERS.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setFilter(item.id);
                    setLockedId(null);
                  }}
                  className={clsx(
 "relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "text-white"
                      : "text-[#475569] hover:text-[#0F172A] "
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="loom-filter-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-0 rounded-full bg-[#2563EB] shadow-[0_6px_14px_-6px_rgba(37,99,235,0.65)]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setExploded((v) => !v)}
            aria-pressed={exploded}
            className={clsx(
 "hidden items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition lg:inline-flex",
              exploded
                ? "border-[#06B6D4] bg-[#ECFEFF] text-[#0891B2] shadow-[0_8px_20px_-10px_rgba(6,182,212,0.55)] "
                : "border-slate-200/90 bg-white/95 text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] "
            )}
          >
            <Layers className="h-3.5 w-3.5" />
            {exploded ? "Flatten 3D" : "Explode 3D"}
          </button>
        </div>
      </div>
    </section>
  );
}
