"use client";

import React from "react";
import { motion } from "framer-motion";
import clsx from "clsx";

export interface SubTabOption {
  id: string;
  label: string;
  count?: number;
}

interface SubTabBarProps {
  layoutId: string;
  tabs: SubTabOption[];
  activeTab: string;
  onChange: (id: string) => void;
}

export function SubTabBar({
  layoutId,
  tabs,
  activeTab,
  onChange,
}: SubTabBarProps) {
  return (
    <div className="no-scrollbar flex items-center gap-5 overflow-x-auto border-b border-[#E2DFD7] ">
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={clsx(
 "relative inline-flex shrink-0 items-center gap-1.5 pb-3 text-[12.5px] font-semibold transition-colors",
              active
                ? "text-[#2563EB] "
                : "text-[#64748B] hover:text-[#0F172A] "
            )}
          >
            {tab.label}
            {typeof tab.count === "number" && (
              <span
                className={clsx(
 "rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-bold tabular-nums",
                  active
                    ? "bg-[#EFF6FF] text-[#2563EB] "
                    : "bg-slate-100 text-[#64748B] "
                )}
              >
                {tab.count}
              </span>
            )}
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#2563EB] "
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
