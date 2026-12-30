"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import clsx from "clsx";

interface FocusBracketsProps {
  /** Which corners to render: all four (┌ ┐ └ ┘) or bottom pair only (└ ┘) */
  corners?: "all" | "bottom";
  /** Inset spacing from container edges */
  inset?: "xs" | "sm" | "md" | "lg";
  /** Bracket arm length */
  size?: "sm" | "md";
  /** Subtle mount fade + scale animation */
  animate?: boolean;
  /** Tighten brackets 4px inward when a parent `.group` is hovered */
  hoverSnap?: boolean;
  /** Optional tone override for border color */
  tone?: "ink" | "subtle";
  /** Extra classes for the wrapper (e.g. custom top offset below fixed nav) */
  className?: string;
}

const INSET_CLASS = {
  xs: "inset-2",
  sm: "inset-3 sm:inset-4",
  md: "inset-4 sm:inset-6",
  lg: "inset-5 sm:inset-8",
};

const SIZE_CLASS = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
};

const TONE_CLASS = {
  ink: "border-slate-900/35",
  subtle: "border-slate-900/20",
};

export function FocusBrackets({
  corners = "all",
  inset = "md",
  size = "md",
  animate = false,
  hoverSnap = false,
  tone = "ink",
  className,
}: FocusBracketsProps) {
  const prefersReduced = useReducedMotion();
  const shouldAnimate = animate && !prefersReduced;
  const stroke = TONE_CLASS[tone];
  const arm = SIZE_CLASS[size];

  const inner = (
    <>
      {corners === "all" && (
        <>
          <span
            className={clsx(
              "absolute left-0 top-0 border-l border-t transition-transform duration-200 ease-out",
              arm,
              stroke,
              hoverSnap && "group-hover:translate-x-1 group-hover:translate-y-1"
            )}
          />
          <span
            className={clsx(
              "absolute right-0 top-0 border-r border-t transition-transform duration-200 ease-out",
              arm,
              stroke,
              hoverSnap && "group-hover:-translate-x-1 group-hover:translate-y-1"
            )}
          />
        </>
      )}

      <span
        className={clsx(
          "absolute bottom-0 left-0 border-b border-l transition-transform duration-200 ease-out",
          arm,
          stroke,
          hoverSnap && "group-hover:translate-x-1 group-hover:-translate-y-1"
        )}
      />
      <span
        className={clsx(
          "absolute bottom-0 right-0 border-b border-r transition-transform duration-200 ease-out",
          arm,
          stroke,
          hoverSnap && "group-hover:-translate-x-1 group-hover:-translate-y-1"
        )}
      />
    </>
  );

  if (shouldAnimate) {
    return (
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className={clsx(
          "pointer-events-none absolute",
          INSET_CLASS[inset],
          className
        )}
      >
        {inner}
      </motion.div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={clsx(
        "pointer-events-none absolute",
        INSET_CLASS[inset],
        className
      )}
    >
      {inner}
    </div>
  );
}
