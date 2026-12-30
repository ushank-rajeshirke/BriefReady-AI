"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Hash,
  Mail,
  MessageSquare,
  RotateCcw,
} from "lucide-react";
import clsx from "clsx";
import { CATEGORY_META, type ScopeTrap } from "@/data/scope-traps";

interface FolderRack3DProps {
  traps: ScopeTrap[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onInspect: (trap: ScopeTrap) => void;
  motionPaused: boolean;
}

function ChannelIcon({ channel }: { channel: ScopeTrap["channel"] }) {
  if (channel === "Email") return <Mail className="h-3 w-3" />;
  if (channel === "Slack") return <Hash className="h-3 w-3" />;
  if (channel === "Post-Lock Reply") return <RotateCcw className="h-3 w-3" />;
  return <MessageSquare className="h-3 w-3" />;
}

export function FolderRack3D({
  traps,
  activeIndex,
  onSelectIndex,
  onInspect,
  motionPaused,
}: FolderRack3DProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const wheelLockRef = useRef(0);
  const dragStartRef = useRef<number | null>(null);
  const dragMovedRef = useRef(false);

  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Reset tilt whenever active card switches
  useEffect(() => {
    setTilt({ x: 0, y: 0 });
  }, [activeIndex]);

  const activeIndexRef = useRef(activeIndex);
  const trapsLenRef = useRef(traps.length);
  const onSelectRef = useRef(onSelectIndex);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
    trapsLenRef.current = traps.length;
    onSelectRef.current = onSelectIndex;
  }, [activeIndex, traps.length, onSelectIndex]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const delta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 12) return;
      const idx = activeIndexRef.current;
      const maxIdx = trapsLenRef.current - 1;
      const canMove = (delta > 0 && idx < maxIdx) || (delta < 0 && idx > 0);
      if (!canMove) return;
      e.preventDefault();
      const now = performance.now();
      if (now - wheelLockRef.current < 260) return;
      wheelLockRef.current = now;
      if (delta > 0 && idx < maxIdx) onSelectRef.current(idx + 1);
      else if (delta < 0 && idx > 0) onSelectRef.current(idx - 1);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button[data-inspect='true']")) return;
    dragStartRef.current = e.clientX;
    dragMovedRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    // Pointer drag scrubbing across the 3D rail
    if (dragStartRef.current !== null) {
      const dx = e.clientX - dragStartRef.current;
      if (Math.abs(dx) > 48) {
        dragMovedRef.current = true;
        if (dx < 0 && activeIndex < traps.length - 1) {
          onSelectIndex(activeIndex + 1);
        } else if (dx > 0 && activeIndex > 0) {
          onSelectIndex(activeIndex - 1);
        }
        dragStartRef.current = e.clientX;
      }
      return;
    }

    // Subtle ±6° tilt parallax on the active open folder
    if (reducedMotion || motionPaused || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({
      x: Math.max(-6, Math.min(6, -ny * 5.5)),
      y: Math.max(-6, Math.min(6, nx * 6)),
    });
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        dragStartRef.current = null;
        setTilt({ x: 0, y: 0 });
      }}
      style={{ perspective: "1400px" }}
      className="relative flex h-[430px] w-full cursor-grab select-none items-center justify-center overflow-hidden active:cursor-grabbing sm:h-[465px]"
    >
      {/* Subtle cyan-to-slate glowing drafting rail reflection underneath */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-1/2 h-[3px] w-[92%] max-w-[1180px] -translate-x-1/2 rounded-full bg-gradient-to-r from-transparent via-[#06B6D4]/55 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-5 left-1/2 h-8 w-[84%] max-w-[1040px] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(37,99,235,0.16)_0%,rgba(6,182,212,0.08)_40%,transparent_72%)] blur-md "
      />

      {/* 3D Preserve-3D Folder Track */}
      <div
        style={{ transformStyle: "preserve-3d" }}
        className="relative flex h-full w-full items-center justify-center"
      >
        {traps.map((trap, idx) => {
          const offset = idx - activeIndex;
          const abs = Math.abs(offset);
          const isActive = offset === 0;
          const meta = CATEGORY_META[trap.category];

          // Symmetrical 3D fan geometry keeping center wide and airy
          const x =
            offset === 0
              ? 0
              : offset < 0
                ? -215 + (offset + 1) * 92
                : 215 + (offset - 1) * 92;
          const z = isActive ? 80 : -Math.min(abs, 5) * 42;
          const rotateY = isActive
            ? tilt.y
            : offset < 0
              ? -18
              : 18;
          const rotateX = isActive ? tilt.x : 0;
          const opacity = abs > 5 ? 0 : isActive ? 1 : Math.max(0.32, 0.94 - abs * 0.14);
          const scale = isActive ? 1 : Math.max(0.84, 0.95 - abs * 0.028);

          return (
            <motion.div
              key={trap.id}
              data-cursor="interactive"
              onClick={() => {
                if (dragMovedRef.current) return;
                if (!isActive) onSelectIndex(idx);
              }}
              animate={{
                x,
                z,
                rotateY,
                rotateX,
                scale,
                opacity,
              }}
              transition={
                reducedMotion
                  ? { duration: 0.12 }
                  : {
                      type: "spring",
                      stiffness: 250,
                      damping: 26,
                      mass: 0.85,
                    }
              }
              style={{
                transformStyle: "preserve-3d",
                zIndex: isActive ? 40 : 30 - abs,
                pointerEvents: abs > 5 ? "none" : "auto",
              }}
              className={clsx(
 "absolute flex items-center justify-center",
                isActive ? "h-[332px] w-[308px] sm:w-[344px]" : "h-[304px] w-[78px] cursor-pointer"
              )}
            >
              {/* ============ INACTIVE / COLLAPSED 3D DOSSIER SPINE ============ */}
              {!isActive && (
                <div className="group relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-2xl border border-[#E2DFD7] bg-white/78 py-4 shadow-[0_18px_36px_-18px_rgba(19,37,91,0.22)] backdrop-blur-md transition-colors hover:border-[#2563EB]/45 hover:bg-white/95 ">
                  {/* Color-coded top index tab edge */}
                  <span
                    className="absolute inset-x-0 top-0 h-[5px]"
                    style={{ backgroundColor: meta.tabHex }}
                  />
                  {/* Thin acrylic specular edge */}
                  <span className="pointer-events-none absolute inset-y-2 left-[2px] w-px bg-white/80 " />

                  <span className="font-mono text-[10px] font-bold tracking-[0.06em] text-[#64748B] ">
                    № {trap.number}
                  </span>

                  {/* Vertical rotated dossier title */}
                  <div className="flex flex-1 items-center justify-center overflow-hidden px-1">
                    <span
                      style={{ writingMode: "vertical-rl" }}
                      className="max-h-[175px] rotate-180 truncate font-display text-[12.5px] font-bold tracking-[-0.02em] text-[#0F172A] "
                    >
                      {trap.title}
                    </span>
                  </div>

                  {/* Category micro label + circular catching-module icon badge (P, V, R, L) */}
                  <div className="flex flex-col items-center gap-2">
                    <span
                      className="font-mono text-[7.5px] font-bold uppercase tracking-[0.12em]"
                      style={{ color: meta.softText }}
                    >
                      {trap.category.slice(0, 6)}
                    </span>
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-full font-mono text-[10px] font-bold text-white shadow-sm"
                      style={{ backgroundColor: meta.tabHex }}
                      title={`Caught by ${trap.caughtBy}`}
                    >
                      {trap.moduleCode}
                    </span>
                  </div>
                </div>
              )}

              {/* ============ ACTIVE / OPEN 3D DOSSIER FOLDER ============ */}
              {isActive && (
                <div
                  style={{ transformStyle: "preserve-3d" }}
                  className="relative h-full w-full"
                >
                  {/* Folder Back Acrylic Panel */}
                  <div className="absolute inset-0 overflow-hidden rounded-[26px] border border-[#E2DFD7] bg-white/96 shadow-[0_34px_64px_-22px_rgba(19,37,91,0.32)] backdrop-blur-xl ">
                    {/* Color-coded Top Folder Tab Bar */}
                    <div
                      className="flex h-9 items-center justify-between px-5"
                      style={{
                        background: `linear-gradient(90deg, ${meta.tabHex} 0%, ${meta.tabHex}DD 100%)`,
                      }}
                    >
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-white">
                        № {trap.number} · {trap.category}
                      </span>
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/22 font-mono text-[9.5px] font-bold text-white">
                        {trap.moduleCode}
                      </span>
                    </div>

                    {/* Inside Open Folder: Crisp Mini Client-Message Preview Card */}
                    <div className="flex h-[calc(100%-36px)] flex-col justify-between p-5 pb-9">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2DFD7] bg-[#F4F8FC] px-2.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#334155] ">
                            <ChannelIcon channel={trap.channel} />
                            {trap.channel}
                          </span>
                          <span className="font-mono text-[9.5px] text-[#64748B]">
                            {trap.clauseLabel}
                          </span>
                        </div>

                        <h3 className="mt-3 font-display text-[19px] font-extrabold leading-tight tracking-[-0.03em] text-[#0F172A] ">
                          {trap.title}
                        </h3>

                        {/* Realistic client message bubble with animated SVG marker ring */}
                        <div className="relative mt-3.5 rounded-2xl border border-[#E2DFD7] bg-[#F4F8FC] p-3.5 text-[12.5px] leading-relaxed text-[#0F172A] ">
                          <p className="relative z-10">
                            “{trap.rawBefore}
                            <span className="relative inline-block px-0.5 font-semibold">
                              {trap.riskyPhrase}
                              {/* Animated hand-drawn SVG marker ring */}
                              <svg
                                aria-hidden="true"
                                viewBox="0 0 180 42"
                                preserveAspectRatio="none"
                                className="pointer-events-none absolute -inset-x-2 -inset-y-1.5 h-[calc(100%+12px)] w-[calc(100%+16px)] overflow-visible"
                              >
                                <motion.path
                                  key={`ring-${trap.id}`}
                                  d="M 10 24 C 6 8, 52 2, 102 4 C 154 6, 178 14, 172 26 C 166 38, 106 41, 56 38 C 16 36, 4 30, 14 14"
                                  fill="none"
                                  stroke={meta.color}
                                  strokeWidth={2.2}
                                  strokeLinecap="round"
                                  initial={{ pathLength: reducedMotion ? 1 : 0, opacity: 0.2 }}
                                  animate={{ pathLength: 1, opacity: 0.92 }}
                                  transition={{
                                    duration: reducedMotion ? 0 : 0.72,
                                    delay: 0.12,
                                    ease: [0.22, 1, 0.36, 1],
                                  }}
                                />
                              </svg>
                            </span>
                            {trap.rawAfter}”
                          </p>

                          {/* Tiny handwritten-style annotation */}
                          <motion.span
                            key={`note-${trap.id}`}
                            initial={{ opacity: 0, y: 4, rotate: -4 }}
                            animate={{ opacity: 1, y: 0, rotate: -3 }}
                            transition={{ delay: reducedMotion ? 0 : 0.45, duration: 0.28 }}
                            style={{ color: meta.softText }}
                            className="mt-2 inline-block font-mono text-[10px] font-bold italic tracking-[-0.02em]"
                          >
                            ↑ {trap.annotation}
                          </motion.span>
                        </div>
                      </div>

                      {/* Bottom status pill chip */}
                      <div className="flex items-center justify-between pt-2">
                        <span
                          className="rounded-full px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.1em]"
                          style={{
                            backgroundColor: meta.softBg,
                            color: meta.softText,
                            border: `1px solid ${meta.border}`,
                          }}
                        >
                          {trap.statusPill}
                        </span>
                        <span className="font-mono text-[9.5px] text-[#64748B]">
                          Caught by {trap.caughtBy}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Subtle unhinged translucent acrylic cover flap hint on left spine */}
                  <motion.div
                    aria-hidden="true"
                    initial={{ rotateY: 0, opacity: 0.55 }}
                    animate={{ rotateY: -22, opacity: 0.22 }}
                    transition={{ type: "spring", stiffness: 200, damping: 24 }}
                    style={{ transformOrigin: "left center" }}
                    className="pointer-events-none absolute inset-y-2 left-0 w-4 rounded-l-[24px] border-l border-white/90 bg-gradient-to-r from-[#2563EB]/25 to-transparent"
                  />

                  {/* Overlapping Floating Royal Cobalt CTA Pill */}
                  <button
                    type="button"
                    data-inspect="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspect(trap);
                    }}
                    className="group absolute -bottom-5 left-1/2 z-30 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#2563EB] px-5 py-2.5 text-[12.5px] font-semibold text-white shadow-[0_14px_30px_-10px_rgba(37,99,235,0.65)] transition hover:scale-105 hover:bg-[#1D4ED8]"
                  >
                    Inspect this trap
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </button>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
