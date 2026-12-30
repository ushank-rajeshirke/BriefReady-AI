"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  MessageSquare,
  Mail,
  Hash,
} from "lucide-react";
import clsx from "clsx";
import { CASE_FILES } from "@/lib/sampleRequests";
import { useSession } from "@/lib/sessionStore";
import type { CaseFilterTag, CaseFileSample } from "@/lib/types";

const FILTER_TAGS: Array<{ label: string; value: CaseFilterTag }> = [
  { label: "ALL", value: "ALL" },
  { label: "VAGUE", value: "VAGUE TERMS" },
  { label: "CONFLICTS", value: "CONFLICTS" },
  { label: "MISSING", value: "MISSING" },
  { label: "CREEP", value: "SCOPE CREEP" },
];

function ChannelIcon({ channel }: { channel: CaseFileSample["channel"] }) {
  if (channel === "Email") return <Mail className="h-3.5 w-3.5" />;
  if (channel === "Slack") return <Hash className="h-3.5 w-3.5" />;
  return <MessageSquare className="h-3.5 w-3.5" />;
}

export function CaseFilesCarousel() {
  const router = useRouter();
  const { setPendingWorkspaceText, pushToast } = useSession();
  const [activeFilter, setActiveFilter] = useState<CaseFilterTag>("ALL");
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);

  const filteredCases = useMemo(() => {
    if (activeFilter === "ALL") return CASE_FILES;
    return CASE_FILES.filter((c) => c.tags.includes(activeFilter));
  }, [activeFilter]);

  const safeIndex = Math.min(activeIndex, Math.max(0, filteredCases.length - 1));

  const scrollToIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(index, filteredCases.length - 1));
    setActiveIndex(clamped);
    const track = trackRef.current;
    if (!track) return;
    const card = track.children[clamped] as HTMLElement | undefined;
    if (card) {
      track.scrollTo({ left: card.offsetLeft - 4, behavior: "smooth" });
    }
  };

  const handleOpenInWorkspace = (sample: CaseFileSample) => {
    setPendingWorkspaceText({
      text: sample.raw_text,
      channel: sample.channel,
      title: sample.title,
    });
    pushToast(`Loaded "${sample.title}" into Workspace.`, "info");
    router.push(`/workspace?case=${sample.id}`);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const track = trackRef.current;
    if (!track) return;
    isDraggingRef.current = true;
    startXRef.current = e.pageX - track.offsetLeft;
    scrollLeftRef.current = track.scrollLeft;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !trackRef.current) return;
    const x = e.pageX - trackRef.current.offsetLeft;
    const walk = (x - startXRef.current) * 1.15;
    trackRef.current.scrollLeft = scrollLeftRef.current - walk;
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || filteredCases.length === 0) return;
    const center = track.scrollLeft + 120;
    let best = 0;
    let bestDist = Infinity;
    Array.from(track.children).forEach((child, idx) => {
      const el = child as HTMLElement;
      const dist = Math.abs(el.offsetLeft - center);
      if (dist < bestDist) {
        bestDist = dist;
        best = idx;
      }
    });
    setActiveIndex(best);
  };

  return (
    <section
      id="case-files"
      className="relative border-t border-[#1E3A8A]/10 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-6">
        {/* Header Row */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <span className="eyebrow-pill">
              <span className="text-[#06B6D4]">⊕</span>
              02 — Case Files
            </span>
            <h2 className="mt-5 font-display text-3xl font-extrabold tracking-[-0.04em] text-[#0F172A] sm:text-5xl">
              Messy inputs.{" "}
              <span className="text-[#2563EB] ">
                Caught early.
              </span>
            </h2>
          </div>

          {/* Counter + Arrow Controls */}
          <div className="flex items-center gap-3 self-start lg:self-end">
            <span className="font-mono text-xs font-semibold tracking-[0.14em] text-[#64748B] ">
              {String(safeIndex + 1).padStart(2, "0")} /{" "}
              {String(filteredCases.length).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => scrollToIndex(safeIndex - 1)}
              disabled={safeIndex <= 0}
              aria-label="Previous case file"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#1E3A8A]/18 bg-white text-[#0F172A] transition hover:border-[#2563EB] hover:text-[#2563EB] disabled:cursor-not-allowed disabled:opacity-40 "
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(safeIndex + 1)}
              disabled={safeIndex >= filteredCases.length - 1}
              aria-label="Next case file"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#1E3A8A]/18 bg-white text-[#0F172A] transition hover:border-[#2563EB] hover:text-[#2563EB] disabled:cursor-not-allowed disabled:opacity-40 "
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="mt-8 flex flex-wrap gap-2">
          {FILTER_TAGS.map((tag) => {
            const active = activeFilter === tag.value;
            return (
              <button
                key={tag.value}
                type="button"
                onClick={() => {
                  setActiveFilter(tag.value);
                  setActiveIndex(0);
                  trackRef.current?.scrollTo({ left: 0, behavior: "smooth" });
                }}
                className={clsx(
 "relative rounded-full px-4 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.11em] transition-colors",
                  active
                    ? "text-white"
                    : "border border-[#1E3A8A]/14 bg-white/80 text-[#334155] hover:border-[#2563EB]/40 "
                )}
              >
                {active && (
                  <motion.span
                    layoutId="case-filter-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-[#1E3A8A] shadow-sm "
                  />
                )}
                {tag.label}
              </button>
            );
          })}
        </div>

        {/* Draggable Horizontal Editorial Card Track */}
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onScroll={handleTrackScroll}
          className="no-scrollbar mt-8 flex cursor-grab snap-x snap-mandatory gap-5 overflow-x-auto pb-4 active:cursor-grabbing"
        >
          {filteredCases.map((sample, idx) => (
            <motion.article
              key={sample.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.25) }}
              className="group flex w-[86vw] shrink-0 snap-start flex-col justify-between rounded-[24px] border border-[#1E3A8A]/14 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#2563EB]/35 hover:shadow-card sm:w-[400px]"
            >
              <div>
                {/* Card top metadata */}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold tracking-[0.08em] text-[#2563EB] ">
                    № {sample.number}
                  </span>
                  <span
                    className={clsx(
 "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em]",
                      sample.risk === "high"
                        ? "pill-quarantine"
                        : sample.risk === "medium"
                          ? "pill-unclear"
                          : "pill-confirmed"
                    )}
                  >
                    {sample.risk} risk
                  </span>
                </div>

                <h3 className="mt-4 font-display text-xl font-bold tracking-[-0.03em] text-[#0F172A] ">
                  {sample.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] ">
                  {sample.subtitle}
                </p>

                {/* Realistic client snippet */}
                <div className="mt-5 rounded-2xl border border-[#1E3A8A]/10 bg-[#F4F8FC] p-4 ">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#64748B] ">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E3A8A] ">
                      <ChannelIcon channel={sample.channel} />
                      {sample.channel} · {sample.sender}
                    </span>
                    <span className="shrink-0">{sample.timestamp}</span>
                  </div>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-[#1E293B] ">
                    “{sample.raw_text}”
                  </p>
                </div>

                {/* Semantic tags */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {sample.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-[#1E3A8A]/10 bg-[#F4F8FC] px-2 py-0.5 font-mono text-[10px] font-medium text-[#334155] "
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Footer stats + Open in Workspace action */}
              <div className="mt-6 flex items-center justify-between border-t border-[#1E3A8A]/10 pt-4 ">
                <div className="flex items-center gap-3 font-mono text-[11px] text-[#64748B] ">
                  <span>{sample.stats.vague} vague</span>
                  <span>·</span>
                  <span>{sample.stats.conflicts} conflict{sample.stats.conflicts === 1 ? "" : "s"}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenInWorkspace(sample)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] transition hover:bg-[#1E3A8A] hover:text-white "
                >
                  Open in Workspace
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
