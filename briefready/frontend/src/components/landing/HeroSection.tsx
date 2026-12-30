"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  Lock,
  Radar,
  ScanLine,
  ShieldCheck,
  X,
} from "lucide-react";
import clsx from "clsx";
import {
  PEDESTAL_MODULES,
  getModuleById,
  type PedestalModuleId,
} from "@/lib/pedestalModules";
import { useSession } from "@/lib/sessionStore";
import type { PedestalAnchorsRef } from "./ClarityPedestal3D";
import { ClarityPedestalFallback } from "./ClarityPedestalFallback";

const ClarityPedestal3D = dynamic(
  () => import("./ClarityPedestal3D").then((mod) => mod.ClarityPedestal3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full opacity-75">
        <ClarityPedestalFallback
          selectedId={null}
          onSelect={() => {}}
          paused={false}
        />
      </div>
    ),
  }
);

const MODULE_ICONS: Record<
  PedestalModuleId,
  React.ComponentType<{ className?: string }>
> = {
  parse: ScanLine,
  check: ShieldCheck,
  probe: Radar,
  lock: Lock,
};

const EMPTY_ANCHOR = { x: 0, y: 0, visible: false };

export function HeroSection() {
  const { motionPaused } = useSession();
  const centerStageRef = useRef<HTMLDivElement>(null);
  const elbowLineRef = useRef<SVGPolylineElement>(null);
  const elbowDotRef = useRef<SVGCircleElement>(null);
  const elbowHaloRef = useRef<SVGCircleElement>(null);
  const tetherCheckRef = useRef<SVGLineElement>(null);
  const tetherProbeRef = useRef<SVGLineElement>(null);
  const tetherLockRef = useRef<SVGLineElement>(null);

  const anchorsRef = useRef<PedestalAnchorsRef>({
    focused: { ...EMPTY_ANCHOR },
    check: { ...EMPTY_ANCHOR },
    probe: { ...EMPTY_ANCHOR },
    lock: { ...EMPTY_ANCHOR },
  });

  const [selectedId, setSelectedId] = useState<PedestalModuleId | null>(null);
  const [hoveredId, setHoveredId] = useState<PedestalModuleId | null>(null);
  const [stageSize, setStageSize] = useState({ width: 720, height: 420 });

  const activeModule = getModuleById(selectedId);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const el = centerStageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Update the 3 crisp dashed-hairline tethers + focus elbow connector via rAF (zero setState!)
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const a = anchorsRef.current;
      const { width: w, height: h } = stageSize;

      // Exact 3 pill anchor centers matching the reference composition
      const checkPill = { x: w * 0.21, y: h * 0.08 + 14 };
      const probePill = { x: w * 0.72, y: h * 0.08 + 14 };
      const lockPill = { x: w * 0.81, y: h * 0.88 };

      if (tetherCheckRef.current) {
        const show = !selectedId && a.check.visible;
        tetherCheckRef.current.setAttribute("opacity", show ? "0.45" : "0");
        if (show) {
          tetherCheckRef.current.setAttribute("x1", String(checkPill.x));
          tetherCheckRef.current.setAttribute("y1", String(checkPill.y));
          tetherCheckRef.current.setAttribute("x2", String(a.check.x));
          tetherCheckRef.current.setAttribute("y2", String(a.check.y));
        }
      }

      if (tetherProbeRef.current) {
        const show = !selectedId && a.probe.visible;
        tetherProbeRef.current.setAttribute("opacity", show ? "0.45" : "0");
        if (show) {
          tetherProbeRef.current.setAttribute("x1", String(probePill.x));
          tetherProbeRef.current.setAttribute("y1", String(probePill.y));
          tetherProbeRef.current.setAttribute("x2", String(a.probe.x));
          tetherProbeRef.current.setAttribute("y2", String(a.probe.y));
        }
      }

      if (tetherLockRef.current) {
        const show = !selectedId && a.lock.visible;
        tetherLockRef.current.setAttribute("opacity", show ? "0.45" : "0");
        if (show) {
          tetherLockRef.current.setAttribute("x1", String(lockPill.x));
          tetherLockRef.current.setAttribute("y1", String(lockPill.y - 14));
          tetherLockRef.current.setAttribute("x2", String(a.lock.x));
          tetherLockRef.current.setAttribute("y2", String(a.lock.y));
        }
      }

      // Focus-mode 1px elbow connector
      if (elbowLineRef.current && elbowDotRef.current && elbowHaloRef.current) {
        const show = Boolean(activeModule && a.focused.visible);
        elbowLineRef.current.setAttribute("opacity", show ? "0.8" : "0");
        elbowDotRef.current.setAttribute("opacity", show ? "1" : "0");
        elbowHaloRef.current.setAttribute("opacity", show ? "0.35" : "0");

        if (show && activeModule) {
          const targetX = activeModule.calloutSide === "left" ? 26 : w - 26;
          const targetY = Math.max(80, Math.min(h - 80, h * 0.34));
          const midX = a.focused.x + (targetX - a.focused.x) * 0.48;
          elbowLineRef.current.setAttribute(
 "points",
 `${a.focused.x},${a.focused.y} ${midX},${a.focused.y} ${midX},${targetY} ${targetX},${targetY}`
          );
          elbowDotRef.current.setAttribute("cx", String(a.focused.x));
          elbowDotRef.current.setAttribute("cy", String(a.focused.y));
          elbowHaloRef.current.setAttribute("cx", String(a.focused.x));
          elbowHaloRef.current.setAttribute("cy", String(a.focused.y));
        }
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeModule, selectedId, stageSize]);

  const scrollToWork = () => {
    document
      .getElementById("clarity-station")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    /* Exact 3-band single-screen viewport — sized cleanly so bottom dock is 100% visible even on compact laptop screens! */
    <section className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-x-clip bg-[#F4F8FC] pt-[64px] transition-colors duration-300 lg:h-[100svh] lg:overflow-hidden">
      {/* Soft center ambient light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_56%_48%_at_50%_54%,rgba(255,255,255,0.88)_0%,rgba(219,234,254,0.22)_46%,transparent_76%)] "
      />

      {/* BAND A: Eyebrow Pill + Bold Dark Ink BRIEFREADY Watermark fading softly downward (matches reference!) */}
      <div className="relative z-[2] flex flex-col items-center px-3 pt-2 sm:pt-3">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 inline-flex items-center gap-2 rounded-full border border-[#1E3A8A]/12 bg-white/95 px-3.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#334155] shadow-sm backdrop-blur-md "
        >
          <span className="text-[#06B6D4]">⊕</span>
          AI Scope-Clarity Workspace
        </motion.div>

        <div
          aria-hidden="true"
          className={clsx(
 "pointer-events-none mt-1 flex w-full select-none justify-center overflow-hidden transition-opacity duration-500",
            selectedId ? "opacity-15" : "opacity-100"
          )}
        >
          <span
            className="whitespace-nowrap font-display text-[clamp(3.2rem,12.2vw,11.2rem)] font-extrabold leading-[0.86] tracking-[-0.055em] text-[#0F172A] "
            style={{
              maskImage:
 "linear-gradient(to bottom, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.78) 56%, rgba(0,0,0,0.08) 100%)",
              WebkitMaskImage:
 "linear-gradient(to bottom, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.78) 56%, rgba(0,0,0,0.08) 100%)",
            }}
          >
            BRIEFREADY
          </span>
        </div>
      </div>

      {/* BAND B: Balanced 3-Column Content Zone (Left Copy · Center 3D Pedestal + 3 Clean Pills · Right 3 Cards) */}
      <div className="relative z-10 mx-auto -mt-2 grid w-full max-w-[1400px] flex-1 grid-cols-1 items-center gap-4 px-6 lg:-mt-4 lg:grid-cols-[340px_1fr_250px] lg:gap-5 lg:px-10">
        {/* LEFT COLUMN */}
        <motion.div
          animate={{ opacity: selectedId ? 0.35 : 1 }}
          transition={{ duration: 0.28 }}
          className="order-2 flex flex-col items-start lg:order-1"
        >
          <div className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#475569] ">
            <span className="h-1.5 w-1.5 rounded-full bg-[#06B6D4]" />
            Built for freelancers
          </div>

          <h1 className="mt-2.5 font-display text-[30px] font-extrabold leading-[1.1] tracking-[-0.04em] text-[#0F172A] lg:text-[34px]">
            Every clause
            <br />
            verified.
            <br />
            <span className="whitespace-nowrap">
              Every gap{" "}
              <span className="inline-block rounded-lg bg-[#DBEAFE] px-2 py-0.5 text-[#1E3A8A] ">
                flagged.
              </span>
            </span>
            <br />
            <span className="whitespace-nowrap">Every brief locked.</span>
          </h1>

          <p className="mt-3 max-w-[275px] text-[13.5px] leading-relaxed text-[#475569] ">
            Turn messy client chats into structured, ready-to-build briefs.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-5">
            <Link
              href="/workspace"
              className="group inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#1E3A8A] "
            >
              Open Workspace
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <button
              type="button"
              onClick={scrollToWork}
              className="group inline-flex items-center gap-1 border-b border-[#0F172A]/35 pb-0.5 text-[13px] font-medium text-[#0F172A] transition hover:border-[#2563EB] hover:text-[#2563EB] "
            >
              Watch it work
              <ArrowDown className="h-3.5 w-3.5 transition-transform group-hover:translate-y-0.5" />
            </button>
          </div>
        </motion.div>

        {/* CENTER COLUMN: Airy 3D Clarity Pedestal + EXACTLY 3 Clean Dashed-Tethered Pills */}
        <div
          ref={centerStageRef}
          className="relative order-1 h-[320px] w-full sm:h-[380px] lg:order-2 lg:h-[clamp(330px,50svh,440px)]"
        >
          <ClarityPedestal3D
            selectedId={selectedId}
            hoveredId={hoveredId}
            onSelect={setSelectedId}
            onHoverChange={setHoveredId}
            anchorsRef={anchorsRef}
            dark={false}
            paused={motionPaused}
          />

          {/* Straight ultra-thin dashed tethers + focus elbow line */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 hidden h-full w-full lg:block"
          >
            <line
              ref={tetherCheckRef}
              stroke="#0F172A"
              strokeWidth={1}
              strokeDasharray="2 3"
              opacity={0}
            />
            <line
              ref={tetherProbeRef}
              stroke="#0F172A"
              strokeWidth={1}
              strokeDasharray="2 3"
              opacity={0}
            />
            <line
              ref={tetherLockRef}
              stroke="#0F172A"
              strokeWidth={1}
              strokeDasharray="2 3"
              opacity={0}
            />
            <polyline
              ref={elbowLineRef}
              fill="none"
              stroke={activeModule?.accent ?? "#2563EB"}
              strokeWidth={1.2}
              opacity={0}
            />
            <circle
              ref={elbowDotRef}
              r={4}
              fill={activeModule?.accent ?? "#2563EB"}
              opacity={0}
            />
            <circle
              ref={elbowHaloRef}
              r={9}
              fill="none"
              stroke={activeModule?.accent ?? "#2563EB"}
              strokeWidth={1}
              opacity={0}
            />
          </svg>

          {/* EXACTLY 3 ultra-clean pills matching the uploaded photo */}
          <AnimatePresence>
            {!selectedId && (
              <motion.div
                key="three-clean-pills"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24 }}
                className="pointer-events-none absolute inset-0 z-20 hidden lg:block"
              >
                <div className="absolute left-[21%] top-[8%] -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1 font-mono text-[10px] font-semibold text-[#0F172A] shadow-sm backdrop-blur-md ">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                  C2 · Verified
                </div>

                <div className="absolute left-[72%] top-[8%] -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1 font-mono text-[10px] font-semibold text-[#0F172A] shadow-sm backdrop-blur-md ">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
                  Simple + Payments
                </div>

                <div className="absolute left-[81%] top-[88%] -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1 font-mono text-[10px] font-semibold text-[#0F172A] shadow-sm backdrop-blur-md ">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#06B6D4]" />
                  v1 · Locked
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Short Frosted Info Card when clicking any module / dock icon */}
          <AnimatePresence>
            {activeModule && (
              <motion.div
                key={`info-${activeModule.id}`}
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className={clsx(
 "absolute bottom-2 left-1/2 z-30 w-[calc(100%-16px)] max-w-[280px] -translate-x-1/2 rounded-2xl border border-slate-200/90 bg-white/96 p-4 shadow-[0_20px_44px_-16px_rgba(15,23,42,0.20)] backdrop-blur-md lg:bottom-auto lg:top-[18%] lg:translate-x-0",
                  activeModule.calloutSide === "left"
                    ? "lg:left-2 lg:right-auto"
                    : "lg:left-auto lg:right-2"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1E3A8A] ">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: activeModule.accent }}
                    />
                    {activeModule.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    aria-label="Close module info"
                    className="rounded-full p-1 text-[#64748B] transition hover:bg-slate-100 hover:text-[#0F172A] "
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <h3 className="mt-1.5 font-display text-lg font-bold tracking-[-0.03em] text-[#0F172A] ">
                  {activeModule.calloutTitle}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#475569] ">
                  {activeModule.caption}
                </p>

                <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 pt-2.5 ">
                  <span className="font-mono text-[11px] font-bold text-[#0F172A] ">
                    {activeModule.metricValue}
                  </span>
                  <Link
                    href={activeModule.href}
                    className="inline-flex items-center gap-1 rounded-full bg-[#0F172A] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#1E3A8A] "
                  >
                    {activeModule.ctaLabel}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* RIGHT COLUMN: 3 Crisp Near-Solid Opaque Metric Cards */}
        <motion.div
          animate={{ opacity: selectedId ? 0.35 : 1 }}
          transition={{ duration: 0.28 }}
          className="order-3 space-y-2"
        >
          <div className="flex justify-end">
            <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-[#64748B] ">
              Demo Data
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
            <div className="rounded-2xl border border-slate-200/85 bg-white/95 p-3.5 shadow-[0_8px_24px_-10px_rgba(15,23,42,0.09)] backdrop-blur-md ">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <span className="block font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#64748B] ">
                    Clauses Mapped
                  </span>
                  <span className="mt-1 block font-display text-[24px] font-extrabold leading-none tracking-[-0.04em] text-[#0F172A] ">
                    1,480
                  </span>
                </div>
                <svg
                  viewBox="0 0 88 30"
                  className="h-6 w-[72px] shrink-0 overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="hero-spark-ref" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#2563EB" />
                      <stop offset="100%" stopColor="#06B6D4" />
                    </linearGradient>
                  </defs>
                  <motion.path
                    d="M2 24 L16 19 L28 21 L42 12 L56 14 L70 6 L86 4"
                    fill="none"
                    stroke="url(#hero-spark-ref)"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <circle cx={86} cy={4} r={2.8} fill="#06B6D4" />
                </svg>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/85 bg-white/95 p-3.5 shadow-[0_8px_24px_-10px_rgba(15,23,42,0.09)] backdrop-blur-md ">
              <span className="block font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#64748B] ">
                Gaps Caught Today
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-[24px] font-extrabold leading-none tracking-[-0.04em] text-[#0F172A] ">
                  42
                </span>
                <span className="font-mono text-[10px] font-semibold text-[#0891B2] ">
                  before kickoff
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 ">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 0.78 }}
                  transition={{ duration: 1.0, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: "left" }}
                  className="h-full w-full rounded-full bg-gradient-to-r from-[#1E3A8A] via-[#2563EB] to-[#06B6D4]"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/85 bg-white/95 p-3.5 shadow-[0_8px_24px_-10px_rgba(15,23,42,0.09)] backdrop-blur-md ">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="block font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#64748B] ">
                    Avg Brief Time
                  </span>
                  <span className="mt-1 block font-display text-[24px] font-extrabold leading-none tracking-[-0.04em] text-[#0F172A] ">
                    &lt; 2 min
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {["WA", "SL", "EM"].map((ch) => (
                    <span
                      key={ch}
                      className="rounded-full border border-[#1E3A8A]/14 bg-[#F4F8FC] px-2 py-0.5 font-mono text-[9px] font-bold text-[#1E3A8A] "
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* BAND C: Bottom Floating Dock Pill — 100% visible above bottom edge on laptop & desktop */}
      <div className="relative z-30 flex justify-center px-4 pb-4 pt-1">
        <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-slate-200/85 bg-white/95 p-1.5 pl-2 pr-4 shadow-[0_14px_34px_-14px_rgba(15,23,42,0.18)] backdrop-blur-md ">
          <div className="flex items-center gap-1.5">
            {PEDESTAL_MODULES.map((mod) => {
              const Icon = MODULE_ICONS[mod.id];
              const active = selectedId === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  title={`${mod.code} — ${mod.shortLabel}`}
                  aria-label={`Focus ${mod.code} ${mod.shortLabel}`}
                  onMouseEnter={() => setHoveredId(mod.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() =>
                    setSelectedId((prev) => (prev === mod.id ? null : mod.id))
                  }
                  className={clsx(
 "relative inline-flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-200",
                    active
                      ? "scale-105 border-transparent text-white shadow-sm"
                      : "border-slate-200 bg-[#F4F8FC] text-[#334155] hover:border-[#2563EB]/45 hover:text-[#1E3A8A] "
                  )}
                  style={active ? { backgroundColor: mod.accent } : undefined}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>

          <span className="hidden h-4 w-px bg-slate-200 sm:inline-block" />

          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.13em] text-[#334155] ">
            <span
              className={clsx(
 "h-2 w-2 rounded-full bg-[#06B6D4]",
                !activeModule && "br-live-dot"
              )}
            />
            <span className="whitespace-nowrap">
              {activeModule
                ? `${activeModule.code} — ${activeModule.shortLabel}`
                : "Engine Online · 4 Modules Ready"}
            </span>
            {activeModule && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="ml-1 rounded-full bg-[#1E3A8A]/8 px-2 py-0.5 text-[9px] text-[#1E3A8A] transition hover:bg-[#1E3A8A] hover:text-white "
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
