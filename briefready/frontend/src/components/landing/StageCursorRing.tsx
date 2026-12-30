"use client";

import React, { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

interface StageCursorRingProps {
  active: boolean;
  hoveringModule: boolean;
  label?: string;
}

export function StageCursorRing({
  active,
  hoveringModule,
  label,
}: StageCursorRingProps) {
  const [finePointer, setFinePointer] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 360, damping: 28, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 360, damping: 28, mass: 0.4 });

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    setFinePointer(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setFinePointer(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!finePointer) return;
    const onMove = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [finePointer, x, y]);

  if (!finePointer) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[70]"
      style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }}
      animate={{
        opacity: active ? 1 : 0,
        scale: hoveringModule ? 1.45 : 1,
      }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      <div
        className="flex h-10 w-10 items-center justify-center rounded-full border transition-colors"
        style={{
          borderColor: hoveringModule
            ? "rgba(6, 182, 212, 0.85)"
            : "rgba(30, 58, 138, 0.32)",
          backgroundColor: hoveringModule
            ? "rgba(6, 182, 212, 0.12)"
            : "rgba(255, 255, 255, 0.16)",
          backdropFilter: "blur(2px)",
        }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full transition-colors"
          style={{
            backgroundColor: hoveringModule ? "#06B6D4" : "#2563EB",
          }}
        />
      </div>
      {hoveringModule && label && (
        <span className="absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0F172A]/90 px-2 py-0.5 font-mono text-[8px] font-semibold uppercase tracking-[0.12em] text-white shadow">
          {label}
        </span>
      )}
    </motion.div>
  );
}
