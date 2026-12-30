"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Play, RotateCcw, Sparkles } from "lucide-react";
import clsx from "clsx";
import { FocusBrackets } from "@/components/ui/FocusBrackets";
import {
  MODULE_META,
  type ChannelFilter,
  type ModuleId,
  type WorkspaceProject,
} from "./workspaceTypes";

interface GuidedDemoBannerProps {
  project: WorkspaceProject;
  channelFilter: ChannelFilter;
  onChangeChannel: (ch: ChannelFilter) => void;
  activeModule: ModuleId;
  completedModules: ModuleId[];
  onNextModule: () => void;
  onStartQuickTour: () => void;
  quickTourActive: boolean;
  onResetDemo: () => void;
}

const CHANNELS: ChannelFilter[] = ["All", "WhatsApp", "Slack", "Email"];

export function GuidedDemoBanner({
  project,
  channelFilter,
  onChangeChannel,
  activeModule,
  completedModules,
  onNextModule,
  onStartQuickTour,
  quickTourActive,
  onResetDemo,
}: GuidedDemoBannerProps) {
  const activeIdx = MODULE_META.findIndex((m) => m.id === activeModule);
  const nextMod = MODULE_META[(activeIdx + 1) % MODULE_META.length];
  const pendingQt = project.quarantined.filter((q) => q.status === "pending").length;
  const highConflicts = project.conflicts.filter((c) => c.severity === "high").length;
  const doneCount = Math.max(1, completedModules.length);

  return (
    <div className="group relative rounded-2xl border-[1.5px] border-[#2563EB] bg-white p-4 shadow-[0_12px_30px_-20px_rgba(37,99,235,0.32)] sm:p-5">
      <FocusBrackets corners="all" inset="xs" size="sm" tone="subtle" hoverSnap />
      {/* Top Row */}
      <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] ">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-[15px] font-bold tracking-[-0.02em] text-[#0F172A] ">
              Interactive demo · {project.name}
            </h2>
            <p className="text-[11.5px] text-[#64748B] ">
              Sample workspace saved locally in your browser · edits persist on refresh
            </p>
          </div>
        </div>

        {/* Right: Source Channel Filter + Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-full border border-[#E2DFD7] bg-[#FAF9F6] p-1">
            <span className="px-2 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-[#94A3B8]">
              Viewing Source
            </span>
            {CHANNELS.map((ch) => {
              const active = channelFilter === ch;
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => onChangeChannel(ch)}
                  className={clsx(
 "relative rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors",
                    active
                      ? "text-white"
                      : "text-[#475569] hover:text-[#0F172A] "
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="ws-channel-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-0 rounded-full bg-[#2563EB]"
                    />
                  )}
                  <span className="relative z-10">{ch}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onStartQuickTour}
            className={clsx(
 "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition",
              quickTourActive
                ? "border-[#06B6D4] bg-[#ECFEFF] text-[#0891B2] "
                : "border-[#E2DFD7] bg-white text-[#334155] hover:border-[#2563EB] "
            )}
          >
            <Play className="h-3 w-3" />
            {quickTourActive ? "Touring…" : "Quick tour"}
          </button>

          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1 rounded-full border border-[#E2DFD7] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#334155] transition hover:border-[#2563EB] "
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>

          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-full border border-[#E2DFD7] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#334155] transition hover:border-[#2563EB] "
          >
            <ArrowRight className="h-3 w-3" />
            Exit demo
          </Link>
        </div>
      </div>

      {/* Dynamic Inner Context Callout Strip */}
      <div className="mt-3.5 rounded-xl border border-[#E2DFD7] bg-[#FAF9F6] px-4 py-2.5 text-xs leading-relaxed text-[#334155]">
        <strong className="font-semibold text-[#0F172A] ">
          {project.name}
        </strong>{" "}
        — {project.clauses.length} sentences indexed (C1–C{project.clauses.length}).{" "}
        {pendingQt} unverified claim{pendingQt === 1 ? "" : "s"} held in Quarantine,{" "}
        {highConflicts} high-severity conflict{highConflicts === 1 ? "" : "s"} flagged
        before kickoff.
      </div>

      {/* Bottom Walkthrough Row */}
      <div className="mt-3.5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-3">
          <span className="whitespace-nowrap font-mono text-[10.5px] font-semibold text-[#475569] ">
            Guided walkthrough · {doneCount}/6 done
          </span>
          <div className="h-1.5 max-w-[240px] flex-1 overflow-hidden rounded-full bg-slate-200/80 ">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#06B6D4] transition-all duration-300"
              style={{ width: `${(doneCount / 6) * 100}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onNextModule}
          className="group inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_-8px_rgba(37,99,235,0.6)] transition hover:bg-[#1D4ED8]"
        >
          Next: {nextMod.title}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
}
