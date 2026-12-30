"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Lock } from "lucide-react";
import { useSession } from "@/lib/sessionStore";

const OUTCOME_CARDS = [
  {
    id: "c2",
    label: "C2 · Verified",
    detail: "Exact client quote matched verbatim",
    badge: "VERIFIED",
    icon: CheckCircle2,
    iconColor: "#34D399",
    badgeBg: "rgba(16, 185, 129, 0.16)",
    badgeBorder: "rgba(52, 211, 153, 0.35)",
    badgeText: "#6EE7B7",
    delay: 0,
  },
  {
    id: "conflict",
    label: "Simple + Payments",
    detail: "Conflict alert raised before quoting",
    badge: "CONFLICT",
    icon: AlertTriangle,
    iconColor: "#FB923C",
    badgeBg: "rgba(249, 115, 22, 0.16)",
    badgeBorder: "rgba(251, 146, 60, 0.35)",
    badgeText: "#FDBA74",
    delay: 0.7,
  },
  {
    id: "locked",
    label: "v1 · Locked",
    detail: "Late client asks routed to review",
    badge: "LOCKED",
    icon: Lock,
    iconColor: "#22D3EE",
    badgeBg: "rgba(37, 99, 235, 0.28)",
    badgeBorder: "rgba(96, 165, 250, 0.42)",
    badgeText: "#93C5FD",
    delay: 1.4,
  },
] as const;

export function LoginPreviewCard() {
  const { motionPaused } = useSession();
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const still = motionPaused || reducedMotion;

  return (
    <div className="relative flex flex-col justify-between overflow-hidden bg-[#080E1E] p-8 text-white sm:p-10">
      {/* Subtle dot grid + Cobalt/Cyan radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35 [background-image:radial-gradient(rgba(34,211,238,0.22)_1px,transparent_1px)] [background-size:22px_22px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-[340px] w-[340px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.42)_0%,rgba(6,182,212,0.14)_45%,transparent_72%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 h-[280px] w-[280px] rounded-full bg-[radial-gradient(circle,rgba(6,182,212,0.24)_0%,transparent_70%)] blur-2xl"
      />

      {/* Top Mono Live Status + Short Bold Pitch */}
      <div className="relative z-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#22D3EE]">
          <span className={still ? "h-1.5 w-1.5 rounded-full bg-[#22D3EE]" : "br-live-dot h-1.5 w-1.5 rounded-full bg-[#22D3EE]"} />
          Live Workspace Preview
        </div>

        <h2 className="mt-5 max-w-sm font-display text-3xl font-extrabold leading-[1.08] tracking-[-0.04em] text-white sm:text-[34px]">
          Turn messy chats into{" "}
          <span className="bg-gradient-to-r from-[#60A5FA] to-[#22D3EE] bg-clip-text text-transparent">
            locked briefs.
          </span>
        </h2>
      </div>

      {/* Floating Animated Mini-Card Stack */}
      <div className="relative z-10 my-9 space-y-3">
        {OUTCOME_CARDS.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, x: 18 }}
              animate={
                still
                  ? { opacity: 1, x: 0, y: 0 }
                  : {
                      opacity: 1,
                      x: 0,
                      y: [0, idx % 2 === 0 ? -4 : 4, 0],
                    }
              }
              transition={
                still
                  ? { duration: 0.25 }
                  : {
                      opacity: { duration: 0.4, delay: idx * 0.1 },
                      x: { duration: 0.45, delay: idx * 0.1 },
                      y: {
                        duration: 4.4 + idx * 0.6,
                        delay: card.delay,
                        repeat: Infinity,
                        ease: "easeInOut",
                      },
                    }
              }
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-4 shadow-[0_14px_32px_-16px_rgba(0,0,0,0.6)] backdrop-blur-md"
              style={{
                marginLeft: idx === 1 ? "18px" : "0px",
              }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.07]">
                  <Icon className="h-4 w-4" style={{ color: card.iconColor }} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-white">
                    {card.label}
                  </p>
                  <p className="truncate text-[11.5px] text-slate-400">
                    {card.detail}
                  </p>
                </div>
              </div>

              <span
                className="shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.1em]"
                style={{
                  backgroundColor: card.badgeBg,
                  border: `1px solid ${card.badgeBorder}`,
                  color: card.badgeText,
                }}
              >
                {card.badge}
              </span>
            </motion.div>
          );
        })}
      </div>

      {/* Bottom 3-Item Compact Stat Row */}
      <div className="relative z-10 grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
        {[
          { label: "Clause Quotes", value: "Exact" },
          { label: "Conflict Checks", value: "Built-in" },
          { label: "Scope Diff", value: "1-click" },
        ].map((stat) => (
          <div key={stat.label}>
            <span className="block font-mono text-[9.5px] font-medium uppercase tracking-[0.1em] text-slate-400">
              {stat.label}
            </span>
            <span className="mt-1 block font-display text-base font-bold text-white">
              {stat.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
