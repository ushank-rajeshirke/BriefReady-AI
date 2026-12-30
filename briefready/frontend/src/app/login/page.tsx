"use client";

import React from "react";
import { motion } from "framer-motion";
import { AuthCard } from "@/components/auth/AuthCard";
import { LoginPreviewCard } from "@/components/auth/LoginPreviewCard";
import { FocusBrackets } from "@/components/ui/FocusBrackets";

export default function LoginPage() {
  return (
    <div className="relative flex min-h-[100svh] items-center justify-center overflow-x-clip bg-[var(--surface-inner)] px-4 pb-12 pt-24 sm:px-6 lg:px-10">
      {/* Subtle architectural grid texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-inner-grid opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_55%_48%_at_50%_46%,rgba(37,99,235,0.06)_0%,rgba(6,182,212,0.03)_36%,transparent_72%)]"
      />

      {/* Outer architectural four-corner focus brackets (below fixed navbar) */}
      <FocusBrackets
        corners="all"
        size="md"
        animate
        className="inset-x-4 bottom-4 top-[84px] z-[5] sm:inset-x-8 sm:bottom-8 sm:top-[92px]"
      />

      {/* Centered Split Architectural Card */}
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[980px]"
      >
        <div className="grid grid-cols-1 overflow-hidden rounded-[28px] border border-[#E2DFD7] bg-white shadow-[0_32px_70px_-28px_rgba(15,23,42,0.16)] lg:grid-cols-[1.02fr_0.98fr]">
          <AuthCard />
          <LoginPreviewCard />
        </div>
      </motion.div>
    </div>
  );
}
