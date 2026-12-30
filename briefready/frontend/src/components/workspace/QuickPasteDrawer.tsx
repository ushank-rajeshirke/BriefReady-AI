"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ClipboardPaste,
  Hash,
  Mail,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import clsx from "clsx";
import { HairlineIconButton } from "@/components/ui/HairlineIconButton";

type PasteChannel = "WhatsApp" | "Slack" | "Email";

interface QuickPasteDrawerProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    channel: PasteChannel;
    text: string;
  }) => void;
}

const SAMPLE_PASTE =
 "Hey! Need a simple landing page for our studio launch.\nPeople should book a discovery call and pay a deposit with Stripe payments.\nMake it look modern and clean.\nCan we get it live ASAP before next Friday?\nI'll send the final copy and logo later.";

const CHANNELS: Array<{
  id: PasteChannel;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "WhatsApp", label: "WhatsApp", icon: MessageSquare },
  { id: "Slack", label: "Slack", icon: Hash },
  { id: "Email", label: "Email", icon: Mail },
];

export function QuickPasteDrawer({
  open,
  onClose,
  onSubmit,
}: QuickPasteDrawerProps) {
  const [title, setTitle] = useState("");
  const [channel, setChannel] = useState<PasteChannel>("WhatsApp");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const focusTimer = setTimeout(() => {
      textareaRef.current?.focus();
    }, 120);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || trimmed.length < 8) {
      setError("Paste at least one sentence from a client chat to index.");
      textareaRef.current?.focus();
      return;
    }
    onSubmit({
      title: title.trim() || "Pasted Request · Draft",
      channel,
      text: trimmed,
    });
    setTitle("");
    setText("");
    setError(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="quick-paste-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[130] flex justify-end bg-[#080E1E]/55 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-paste-title"
        >
          <motion.form
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            className="flex h-full w-full max-w-lg flex-col border-l border-[#E2DFD7] bg-white shadow-2xl "
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#E2DFD7] px-6 py-5 ">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] ">
                  <ClipboardPaste className="h-5 w-5" />
                </span>
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#2563EB] ">
                    Quick Intake · C1–Cn
                  </span>
                  <h2
                    id="quick-paste-title"
                    className="mt-0.5 font-display text-xl font-extrabold tracking-[-0.03em] text-[#0F172A] "
                  >
                    Paste a messy client chat
                  </h2>
                </div>
              </div>
              <HairlineIconButton
                icon="close"
                label="Close paste drawer"
                size="md"
                accent="cobalt"
                onClick={onClose}
              />
            </div>

            {/* Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Project title */}
              <div>
                <label
                  htmlFor="quick-paste-name"
                  className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748B] "
                >
                  Project label <span className="normal-case opacity-75">(optional)</span>
                </label>
                <input
                  id="quick-paste-name"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Acme Studio · Landing + Booking"
                  className="mt-1.5 w-full rounded-xl border border-[#E2DFD7] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition focus:border-[#2563EB] focus:bg-white focus:outline-none "
                />
              </div>

              {/* Channel Selector */}
              <div>
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748B] ">
                  Source channel
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-2 rounded-2xl border border-[#E2DFD7] bg-[#F8FAFC] p-1 ">
                  {CHANNELS.map((item) => {
                    const Icon = item.icon;
                    const active = channel === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setChannel(item.id)}
                        className={clsx(
 "relative flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors",
                          active
                            ? "text-white"
                            : "text-[#475569] hover:text-[#0F172A] "
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="quick-paste-channel"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute inset-0 -z-0 rounded-xl bg-[#2563EB] shadow-[0_6px_14px_-6px_rgba(37,99,235,0.65)]"
                          />
                        )}
                        <Icon className="relative z-10 h-3.5 w-3.5" />
                        <span className="relative z-10">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Raw message textarea */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="quick-paste-textarea"
                    className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748B] "
                  >
                    Client message thread
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setText(SAMPLE_PASTE);
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#2563EB] hover:underline "
                  >
                    <Sparkles className="h-3 w-3" />
                    Try sample
                  </button>
                </div>

                <textarea
                  ref={textareaRef}
                  id="quick-paste-textarea"
                  rows={10}
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={`Paste your raw ${channel} thread here...\nBriefReady splits every sentence into C1, C2, C3... and flags vague terms & conflicts.`}
                  className={clsx(
 "mt-1.5 w-full resize-none rounded-2xl border bg-[#F4F8FC] p-4 font-mono text-[12px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] transition focus:bg-white focus:outline-none ",
                    error
                      ? "border-rose-400 focus:border-rose-500"
                      : "border-[#E2DFD7] focus:border-[#2563EB] "
                  )}
                />

                {error && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600 ">
                    {error}
                  </p>
                )}

                <p className="mt-2 font-mono text-[10px] text-[#64748B] ">
                  Processed in memory · kept only in your local browser session.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-[#E2DFD7] bg-[#F8FAFC] px-6 py-4 ">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-[#E2DFD7] bg-white px-4 py-2 text-xs font-semibold text-[#334155] transition hover:border-slate-300 "
              >
                Cancel
              </button>
              <button
                type="submit"
                className="group inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_10px_22px_-10px_rgba(37,99,235,0.65)] transition hover:bg-[#1D4ED8]"
              >
                Analyze &amp; Index
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
