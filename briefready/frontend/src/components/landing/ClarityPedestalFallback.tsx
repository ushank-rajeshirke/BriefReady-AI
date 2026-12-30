"use client";

import React from "react";
import { motion } from "framer-motion";
import clsx from "clsx";
import {
  PEDESTAL_MODULES,
  type PedestalModuleId,
} from "@/lib/pedestalModules";

interface FallbackProps {
  selectedId: PedestalModuleId | null;
  onSelect: (id: PedestalModuleId | null) => void;
  paused: boolean;
}

export function ClarityPedestalFallback({
  selectedId,
  onSelect,
  paused,
}: FallbackProps) {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div className="relative aspect-[16/11] w-full max-w-[600px]">
        <div className="absolute inset-x-[8%] bottom-[12%] top-[24%] rounded-[50%] border border-[#1E3A8A]/18 bg-gradient-to-b from-white/95 via-[#EFF6FF]/90 to-[#DCE8FA]/75 shadow-[0_32px_60px_-28px_rgba(19,37,91,0.22)] " />
        <div className="absolute inset-x-[16%] bottom-[19%] top-[30%] rounded-[50%] border border-dashed border-[#2563EB]/28" />
        <div className="absolute left-1/2 top-1/2 h-14 w-24 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-[#06B6D4]/40 bg-gradient-to-br from-[#2F6FF0]/18 to-[#06B6D4]/18" />

        {[
          { id: "parse" as const, cls: "left-[10%] top-[48%]" },
          { id: "check" as const, cls: "left-[27%] top-[18%]" },
          { id: "probe" as const, cls: "right-[22%] top-[20%]" },
          { id: "lock" as const, cls: "right-[10%] top-[48%]" },
        ].map((pos, idx) => {
          const mod = PEDESTAL_MODULES.find((m) => m.id === pos.id)!;
          const active = selectedId === mod.id;
          return (
            <motion.button
              key={mod.id}
              type="button"
              onClick={() => onSelect(active ? null : mod.id)}
              animate={paused ? {} : { y: [0, -4, 0] }}
              transition={{
                duration: 3.4 + idx * 0.4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className={clsx(
 "absolute flex flex-col items-center rounded-2xl border px-3.5 py-2.5 backdrop-blur-md transition-all",
                pos.cls,
                active
                  ? "scale-105 border-[#06B6D4] bg-white shadow-glow "
                  : "border-slate-200/90 bg-white/95 shadow-md hover:border-[#2563EB] "
              )}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: mod.accent }}
              />
              <span className="mt-1.5 font-mono text-[9px] font-bold tracking-[0.12em] text-[#64748B]">
                {mod.code}
              </span>
              <span className="font-display text-xs font-bold text-[#0F172A] ">
                {mod.shortLabel}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
