"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { HairlineIconButton } from "@/components/ui/HairlineIconButton";

interface ResourcesModalProps {
  open: boolean;
  onClose: () => void;
}

const RESOURCE_LINKS = [
  {
    label: "Inspect the ten scope traps",
    href: "/use-cases",
  },
  {
    label: "Watch the Clarity Station flow",
    href: "/how-it-works",
  },
  {
    label: "Open the sample workspace",
    href: "/workspace",
  },
  {
    label: "Review a Scope Lock diff",
    href: "/scope-lock",
  },
];

export function ResourcesModal({ open, onClose }: ResourcesModalProps) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="resources-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.08 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="resources-modal-title"
          className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/30 p-4 backdrop-blur-md sm:p-6"
        >
          <motion.div
            key="resources-modal-card"
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 10 }
            }
            transition={
              prefersReduced
                ? { duration: 0.08 }
                : { type: "spring", stiffness: 360, damping: 30, mass: 0.9 }
            }
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl rounded-3xl border border-[#E2DFD7] bg-white p-7 shadow-[0_32px_80px_-24px_rgba(15,23,42,0.24)] sm:p-10 md:p-12"
          >
            {/* Top-right hairline circular close button */}
            <HairlineIconButton
              icon="close"
              label="Close resources modal"
              size="md"
              accent="cobalt"
              onClick={onClose}
              className="absolute right-5 top-5 sm:right-7 sm:top-7"
            />

            {/* Eyebrow */}
            <p className="pr-12 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2563EB]">
              BriefReady / Resources
            </p>

            {/* Headline */}
            <h2
              id="resources-modal-title"
              className="mt-3 pr-10 font-display text-3xl font-extrabold tracking-[-0.04em] text-[#0F172A] sm:text-4xl"
            >
              Follow the brief.
            </h2>

            {/* Subtitle */}
            <p className="mt-3 text-[14.5px] leading-relaxed text-[#64748B]">
              Explore the ten scope traps, watch the live Clarity Station, or test a sample brief right away.
            </p>

            {/* Hairline-separated link stack */}
            <nav
              aria-label="BriefReady resources"
              className="mt-8 border-t border-[#E2DFD7]"
            >
              {RESOURCE_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className="group flex items-center justify-between gap-4 border-b border-[#E2DFD7] py-4 text-[15.5px] font-medium text-[#0F172A] transition-colors duration-200 hover:text-[#2563EB] focus:outline-none focus-visible:text-[#2563EB] sm:py-[18px] sm:text-[16.5px]"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight
                    strokeWidth={1.25}
                    className="h-4 w-4 shrink-0 text-[#64748B] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#2563EB]"
                  />
                </Link>
              ))}
            </nav>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
