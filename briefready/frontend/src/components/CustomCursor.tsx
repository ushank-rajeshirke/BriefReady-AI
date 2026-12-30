"use client";

import React, { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

const INTERACTIVE_SELECTOR = [
  "a",
  "button",
  "[role='button']",
  "input",
  "select",
  "textarea",
  "label",
  "[data-cursor='interactive']",
  "[data-cursor-hover='true']",
].join(",");

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressing, setPressing] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // Smooth damped reticle ring + snappier inner center dot
  const ringX = useSpring(mouseX, { stiffness: 320, damping: 28, mass: 0.45 });
  const ringY = useSpring(mouseY, { stiffness: 320, damping: 28, mass: 0.45 });
  const dotX = useSpring(mouseX, { stiffness: 900, damping: 42, mass: 0.15 });
  const dotY = useSpring(mouseY, { stiffness: 900, damping: 42, mass: 0.15 });

  useEffect(() => {
    const fineMq = window.matchMedia("(pointer: fine)");
    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncEnabled = () => {
      setEnabled(fineMq.matches && !reducedMq.matches);
    };
    syncEnabled();

    fineMq.addEventListener("change", syncEnabled);
    reducedMq.addEventListener("change", syncEnabled);
    return () => {
      fineMq.removeEventListener("change", syncEnabled);
      reducedMq.removeEventListener("change", syncEnabled);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);

      const target = e.target as HTMLElement | null;
      const onInteractive = Boolean(target?.closest(INTERACTIVE_SELECTOR));
      const on3DStation = document.body.dataset.cursorStation === "true";
      setHovering(onInteractive || on3DStation);
    };

    const onLeave = () => setVisible(false);
    const onDown = () => setPressing(true);
    const onUp = () => setPressing(false);

    // Sync immediately when hovering 3D WebGL meshes inside Canvas
    const observer = new MutationObserver(() => {
      if (document.body.dataset.cursorStation === "true") {
        setHovering(true);
      }
    });
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["data-cursor-station"],
    });

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);

    return () => {
      observer.disconnect();
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
    };
  }, [enabled, mouseX, mouseY]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999]"
    >
      {/* Crisp 1px outer reticle ring (~28px idle -> ~44px hover with Electric Cyan tint) */}
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          opacity: visible ? 1 : 0,
          width: hovering ? 44 : 28,
          height: hovering ? 44 : 28,
          scale: pressing ? 0.88 : 1,
          borderColor: hovering
            ? "rgba(6, 182, 212, 0.9)"
            : "rgba(30, 58, 138, 0.36)",
          backgroundColor: hovering
            ? "rgba(6, 182, 212, 0.11)"
            : "rgba(255, 255, 255, 0.04)",
        }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="fixed left-0 top-0 rounded-full border border-solid"
      />

      {/* Tiny precision center dot */}
      <motion.div
        style={{
          x: dotX,
          y: dotY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          opacity: visible ? 1 : 0,
          scale: hovering ? 1.35 : 1,
          backgroundColor: hovering ? "#06B6D4" : "#2563EB",
        }}
        transition={{ duration: 0.16 }}
        className="fixed left-0 top-0 h-1.5 w-1.5 rounded-full"
      />
    </div>
  );
}
