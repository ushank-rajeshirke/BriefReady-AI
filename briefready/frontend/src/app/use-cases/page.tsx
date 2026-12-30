"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Lock,
  Radar,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import clsx from "clsx";
import {
  CATEGORY_META,
  FILTER_OPTIONS,
  SCOPE_TRAPS,
  type CatchModule,
  type ScopeTrap,
  type TrapCategory,
} from "@/data/scope-traps";
import { useSession } from "@/lib/sessionStore";
import { FolderRack3D } from "@/components/use-cases/FolderRack3D";
import { ScopeTrapDrawer } from "@/components/use-cases/ScopeTrapDrawer";
import { FocusBrackets } from "@/components/ui/FocusBrackets";
import { HairlineIconButton } from "@/components/ui/HairlineIconButton";
import { Footer } from "@/components/Footer";

const MODULE_DOCK: Array<{
  id: CatchModule;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  { id: "Parse", label: "Parse", icon: ScanLine, accent: "#2563EB" },
  { id: "Verify", label: "Verify", icon: ShieldCheck, accent: "#EF4444" },
  { id: "Probe", label: "Probe", icon: Radar, accent: "#06B6D4" },
  { id: "Lock", label: "Lock", icon: Lock, accent: "#1E3A8A" },
];

export default function UseCasesPage() {
  const { motionPaused } = useSession();
  const [filter, setFilter] = useState<"ALL" | TrapCategory>("ALL");
  const [activeIndex, setActiveIndex] = useState(0);
  const [inspectedTrap, setInspectedTrap] = useState<ScopeTrap | null>(null);

  const visibleTraps = useMemo(() => {
    if (filter === "ALL") return SCOPE_TRAPS;
    return SCOPE_TRAPS.filter((t) => t.category === filter);
  }, [filter]);

  const safeIndex = Math.min(activeIndex, Math.max(0, visibleTraps.length - 1));
  const activeTrap = visibleTraps[safeIndex] ?? SCOPE_TRAPS[0];
  const activeMeta = CATEGORY_META[activeTrap.category];

  // Auto-focus first match when filter changes
  const handleFilterChange = (next: "ALL" | TrapCategory) => {
    setFilter(next);
    setActiveIndex(0);
  };

  // Keyboard ← / → navigation (disabled while drawer modal is open)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (inspectedTrap) return;
      if (e.key === "ArrowRight") {
        setActiveIndex((prev) => Math.min(visibleTraps.length - 1, prev + 1));
      } else if (e.key === "ArrowLeft") {
        setActiveIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspectedTrap, visibleTraps.length]);

  // Module dock jumps cleanly to the next trap caught by that module
  const handleModuleJump = (mod: CatchModule) => {
    const matchesInCurrent = visibleTraps
      .map((t, idx) => ({ t, idx }))
      .filter((entry) => entry.t.caughtBy === mod);

    if (matchesInCurrent.length > 0) {
      const next =
        matchesInCurrent.find((e) => e.idx > safeIndex) ?? matchesInCurrent[0];
      setActiveIndex(next.idx);
      return;
    }

    // If current filter excludes that module, reset filter to ALL and jump there
    setFilter("ALL");
    const targetGlobalIdx = SCOPE_TRAPS.findIndex((t) => t.caughtBy === mod);
    setActiveIndex(targetGlobalIdx >= 0 ? targetGlobalIdx : 0);
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--surface-inner)] pt-[88px]">
      {/* Subtle architectural grid backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 bg-inner-grid opacity-80" />

      <div className="relative z-10 mx-auto max-w-[1400px] px-5 pb-12 sm:px-6 lg:px-10">
        {/* 1. TOP SUB-HEADER ROW */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DEDAD0] pb-3">
          <span className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#334155] ">
            <span className="text-[#06B6D4]">⊕</span>
            02 — What breaks a freelance brief
          </span>
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#64748B] ">
            Scope Traps 01–10
          </span>
        </div>

        {/* 2. CENTERED DISPLAY HEADLINE */}
        <div className="mx-auto mt-8 max-w-3xl text-center">
          <h1 className="font-display text-[clamp(2.2rem,5vw,4.1rem)] leading-[1.03] tracking-[-0.04em]">
            <span className="block font-extrabold text-[#0F172A] ">
              Ten quiet scope traps.
            </span>
            <span className="mt-1 block bg-gradient-to-r from-[#334155] via-[#2563EB] to-[#06B6D4] bg-clip-text font-semibold italic text-transparent ">
              One engine that catches them.
            </span>
          </h1>
        </div>

        {/* 3. SEGMENTED CATEGORY FILTER BAR (shared-element sliding Royal Cobalt pill) */}
        <div className="mt-7 flex justify-center">
          <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-full border border-[#DEDAD0] bg-white p-1 shadow-sm">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleFilterChange(opt)}
                  className={clsx(
 "relative rounded-full px-3.5 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] transition-colors sm:px-4",
                    active
                      ? "text-white"
                      : "text-[#475569] hover:text-[#0F172A] "
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="trap-filter-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-[#2563EB] shadow-sm"
                    />
                  )}
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. THE 3D SCOPE TRAP FOLDER RACK */}
        <div className="relative mt-3 pb-6">
          <FolderRack3D
            traps={visibleTraps}
            activeIndex={safeIndex}
            onSelectIndex={setActiveIndex}
            onInspect={setInspectedTrap}
            motionPaused={motionPaused}
          />
          <FocusBrackets
            corners="bottom"
            inset="xs"
            size="md"
            animate
            className="inset-x-0 bottom-0 sm:inset-x-2"
          />
        </div>

        {/* 5. BOTTOM NAVIGATION, CAPTION & MODULE DOCK BAR */}
        <div className="mt-4 flex flex-col items-center gap-5">
          {/* Hairline Arrows + Active Caption */}
          <div className="flex w-full max-w-2xl items-center justify-between gap-4">
            <HairlineIconButton
              icon="prev"
              label="Previous scope trap"
              size="lg"
              onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
              disabled={safeIndex <= 0}
            />

            <div className="min-w-0 text-center">
              <span
                className="block font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                style={{ color: activeMeta.softText }}
              >
                {activeTrap.category} · Caught by {activeTrap.caughtBy}
              </span>
              <h2 className="mt-1 truncate font-display text-xl font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-2xl">
                {activeTrap.title}
              </h2>
            </div>

            <HairlineIconButton
              icon="next"
              label="Next scope trap"
              size="lg"
              onClick={() =>
                setActiveIndex((prev) =>
                  Math.min(visibleTraps.length - 1, prev + 1)
                )
              }
              disabled={safeIndex >= visibleTraps.length - 1}
            />
          </div>

          {/* Bottom Strip: Hint (left) · Module Dock (center) · Tabular Counter (right) */}
          <div className="flex w-full flex-col items-center justify-between gap-4 border-t border-[#DEDAD0] pt-5 md:flex-row">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#6B6960]">
              Scroll to browse · Drag to explore
            </span>

            {/* Floating white rounded-full Module Dock */}
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DEDAD0] bg-white p-1.5 shadow-[0_14px_34px_-14px_rgba(15,23,42,0.14)]">
              {MODULE_DOCK.map((mod) => {
                const Icon = mod.icon;
                const active = activeTrap.caughtBy === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleModuleJump(mod.id)}
                    title={`Jump to trap caught by ${mod.label}`}
                    aria-label={`Jump to trap caught by ${mod.label}`}
                    className={clsx(
 "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all",
                      active
                        ? "bg-[#EFF6FF] text-[#1E3A8A] ring-2 ring-[#06B6D4]/55 "
                        : "text-[#475569] hover:bg-[#F4F8FC] "
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{mod.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="font-mono text-[11px] font-semibold tabular-nums tracking-[0.14em] text-[#6B6960]">
              {String(safeIndex + 1).padStart(2, "0")} /{" "}
              {String(visibleTraps.length).padStart(2, "0")}
            </span>
          </div>
        </div>
      </div>

      {/* Inspection Slide-Over Modal */}
      <ScopeTrapDrawer
        trap={inspectedTrap}
        onClose={() => setInspectedTrap(null)}
      />

      <Footer showClosingBand={false} />
    </div>
  );
}
