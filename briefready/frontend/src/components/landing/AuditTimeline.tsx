"use client";

import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import clsx from "clsx";

const EVENTS = [
  {
    step: "01",
    title: "C1–C5 parsed",
    badge: "PARSE",
    detail: "Raw chat split into immutable clause plates with exact offsets.",
    tone: "cobalt",
  },
  {
    step: "02",
    title: "Quote matched",
    badge: "CHECK",
    detail: "Verified substrings linked straight back to source sentences.",
    tone: "emerald",
  },
  {
    step: "03",
    title: "1 item quarantined",
    badge: "BLOCKED",
    detail: "Unsupported claim routed into Quarantine Tray — excluded from brief.",
    tone: "rose",
  },
  {
    step: "04",
    title: "Brief locked",
    badge: "v1 · LOCK",
    detail: "Baseline snapshot frozen inside your browser with fingerprint.",
    tone: "cyan",
  },
  {
    step: "05",
    title: "Client reply diffed",
    badge: "DIFF",
    detail: "New additions and scope shifts highlighted with reply quotes.",
    tone: "amber",
  },
  {
    step: "06",
    title: "Accepted by you",
    badge: "HUMAN GATE",
    detail: "Approved brief updates strictly from your Accept / Reject clicks.",
    tone: "emerald",
  },
] as const;

const DOT_STYLES = {
  cobalt: "bg-[#2563EB] ring-[#2563EB]/20",
  emerald: "bg-[#059669] ring-[#059669]/20",
  rose: "bg-[#E11D48] ring-[#E11D48]/20",
  amber: "bg-[#D97706] ring-[#D97706]/20",
  cyan: "bg-[#06B6D4] ring-[#06B6D4]/25",
};

const BADGE_STYLES = {
  cobalt: "pill-changed",
  emerald: "pill-confirmed",
  rose: "pill-quarantine",
  amber: "pill-unclear",
  cyan: "pill-new",
};

export function AuditTimeline() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 78%", "end 68%"],
  });
  const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section className="relative border-t border-[#1E3A8A]/10 py-24 sm:py-32">
      <div className="mx-auto max-w-4xl px-6">
        <div className="text-center">
          <span className="eyebrow-pill">
            <span className="text-[#06B6D4]">⊕</span>
            04 — Traceability · Record #BR-001
          </span>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-[-0.04em] text-[#0F172A] sm:text-5xl">
            Every change leaves a{" "}
            <span className="text-[#1E3A8A] ">trail.</span>
          </h2>
        </div>

        <div ref={containerRef} className="relative mt-14 pl-8 sm:pl-12">
          <div className="absolute bottom-2 left-3 top-2 w-px bg-[#1E3A8A]/15 sm:left-[18px]" />
          <motion.div
            style={{ scaleY: lineScale, transformOrigin: "top" }}
            className="absolute bottom-2 left-3 top-2 w-[2px] rounded-full bg-gradient-to-b from-[#1E3A8A] via-[#2563EB] to-[#06B6D4] sm:left-[17.5px]"
          />

          <div className="space-y-4">
            {EVENTS.map((ev, idx) => (
              <motion.div
                key={ev.step}
                initial={{ opacity: 0, x: 16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.38, delay: Math.min(idx * 0.04, 0.2) }}
                className="relative"
              >
                <span
                  className={clsx(
 "absolute -left-[25px] top-5 h-3 w-3 rounded-full ring-4 sm:-left-[35px]",
                    DOT_STYLES[ev.tone]
                  )}
                />
                <div className="surface-card flex flex-col justify-between gap-1.5 rounded-2xl px-5 py-4 transition hover:border-[#2563EB]/30 sm:flex-row sm:items-center sm:gap-6">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[11px] font-semibold text-[#64748B]">
                        {ev.step}
                      </span>
                      <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-[#0F172A] ">
                        {ev.title}
                      </h3>
                    </div>
                    <p className="mt-0.5 text-sm text-[#475569] ">
                      {ev.detail}
                    </p>
                  </div>
                  <span
                    className={clsx(
 "w-fit shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em]",
                      BADGE_STYLES[ev.tone]
                    )}
                  >
                    {ev.badge}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
