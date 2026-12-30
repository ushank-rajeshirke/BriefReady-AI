"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BriefReadyLogo } from "./BriefReadyLogo";

const INTRO_KEY = "briefready_intro_seen_v1";

export function Preloader() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const seen = sessionStorage.getItem(INTRO_KEY);
      if (reduced || seen) return;
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        sessionStorage.setItem(INTRO_KEY, "1");
      }, 2250);
      return () => clearTimeout(timer);
    } catch {
      setVisible(false);
    }
  }, []);

  const skipIntro = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      // ignore
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="briefready-preloader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F4F8FC] text-[#0F172A]"
          role="dialog"
          aria-label="BriefReady intro animation"
        >
          {/* Ambient radial glow */}
          <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-70" />
          <div className="pointer-events-none absolute h-[440px] w-[440px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.14)_0%,rgba(6,182,212,0.08)_40%,transparent_72%)]" />

          {/* Construction-grid corner brackets (tl, tr, bl, br) */}
          <div className="pointer-events-none absolute inset-5 sm:inset-8">
            <span className="absolute left-0 top-0 h-6 w-6 border-l-2 border-t-2 border-[#1E3A8A]/35" />
            <span className="absolute right-0 top-0 h-6 w-6 border-r-2 border-t-2 border-[#1E3A8A]/35" />
            <span className="absolute bottom-0 left-0 h-6 w-6 border-b-2 border-l-2 border-[#1E3A8A]/35" />
            <span className="absolute bottom-0 right-0 h-6 w-6 border-b-2 border-r-2 border-[#1E3A8A]/35" />
            <span className="absolute left-8 top-1 font-mono text-[10px] font-medium tracking-[0.16em] text-[#64748B]">
              BR-SYS · INIT
            </span>
            <span className="absolute bottom-1 right-8 font-mono text-[10px] font-medium tracking-[0.16em] text-[#64748B]">
              QUOTE VERIFIER · ONLINE
            </span>
          </div>

          <button
            type="button"
            onClick={skipIntro}
            className="absolute right-7 top-7 z-10 rounded-full border border-[#1E3A8A]/20 bg-white/80 px-4 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1E3A8A] backdrop-blur transition hover:border-[#2563EB] hover:bg-white"
          >
            Skip intro
          </button>

          <div className="relative z-10 flex flex-col items-center">
            <BriefReadyLogo
              size="hero"
              variant="light"
              showWordmark
              showTagline
              animate
              className="flex-col text-center sm:flex-row sm:text-left"
            />
          </div>

          {/* Subtle progress bar */}
          <div className="absolute bottom-12 left-1/2 h-[2px] w-44 -translate-x-1/2 overflow-hidden rounded-full bg-[#1E3A8A]/12">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 2.05, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: "left" }}
              className="h-full w-full bg-gradient-to-r from-[#2563EB] to-[#06B6D4]"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
