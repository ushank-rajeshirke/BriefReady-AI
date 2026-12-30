"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, HelpCircle, MinusCircle, Plus, Quote, Trash2 } from "lucide-react";
import clsx from "clsx";
import type { RequirementItem, RequirementStatus } from "@/lib/types";

interface RequirementListProps {
  requirements: RequirementItem[];
  onHighlightQuote: (
    clauseId: string | null,
    quote: string,
    span?: [number, number] | null
  ) => void;
  onAddManual?: (summary: string, status: RequirementStatus) => void;
  onRemove?: (id: string) => void;
}

const BUCKET_META: Record<
  RequirementStatus,
  {
    label: string;
    subtitle: string;
    pillClass: string;
    borderClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  Confirmed: {
    label: "Confirmed",
    subtitle: "Explicitly stated & quote-verified",
    pillClass: "pill-confirmed",
    borderClass: "border-emerald-500/22 ",
    icon: CheckCircle2,
  },
  Unclear: {
    label: "Unclear",
    subtitle: "Ambiguous wording — needs client confirmation",
    pillClass: "pill-unclear",
    borderClass: "border-amber-500/24 ",
    icon: HelpCircle,
  },
  Missing: {
    label: "Missing",
    subtitle: "Critical decision omitted from request",
    pillClass: "pill-quarantine",
    borderClass: "border-rose-500/24 ",
    icon: MinusCircle,
  },
};

export function RequirementList({
  requirements,
  onHighlightQuote,
  onAddManual,
  onRemove,
}: RequirementListProps) {
  const [filter, setFilter] = useState<"All" | RequirementStatus>("All");
  const [newSummary, setNewSummary] = useState("");
  const [newStatus, setNewStatus] = useState<RequirementStatus>("Unclear");

  const visibleStatuses: RequirementStatus[] =
    filter === "All" ? ["Confirmed", "Unclear", "Missing"] : [filter];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSummary.trim() || !onAddManual) return;
    onAddManual(newSummary.trim(), newStatus);
    setNewSummary("");
  };

  return (
    <div className="space-y-4">
      {/* Filter strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(["All", "Confirmed", "Unclear", "Missing"] as const).map((status) => {
            const count =
              status === "All"
                ? requirements.length
                : requirements.filter((r) => r.status === status).length;
            const active = filter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={clsx(
 "rounded-full px-3 py-1 font-mono text-[11px] font-semibold transition",
                  active
                    ? "bg-[#1E3A8A] text-white "
                    : "border border-[#1E3A8A]/14 bg-[#F4F8FC] text-[#334155] hover:border-[#2563EB]/40 "
                )}
              >
                {status} · {count}
              </button>
            );
          })}
        </div>
      </div>

      {/* Buckets */}
      <div className="space-y-5">
        {visibleStatuses.map((status) => {
          const meta = BUCKET_META[status];
          const Icon = meta.icon;
          const items = requirements.filter((r) => r.status === status);

          return (
            <div key={status} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={clsx(
 "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold",
                      meta.pillClass
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {meta.label}
                  </span>
                  <span className="hidden text-xs text-[#64748B] sm:inline">
                    {meta.subtitle}
                  </span>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#64748B] ">
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#1E3A8A]/14 px-4 py-3 text-xs text-[#64748B] ">
                  No items in {meta.label}.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5">
                  {items.map((req) => (
                    <motion.div
                      layout
                      key={req.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={clsx(
 "group rounded-2xl border bg-[#FAF9F6]/75 p-4 transition hover:bg-white ",
                        meta.borderClass,
                        req.clause_id && "cursor-pointer"
                      )}
                      onClick={() => {
                        if (req.clause_id) {
                          onHighlightQuote(req.clause_id, req.quote, req.quote_span);
                        }
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10px] font-bold text-[#64748B] ">
                              {req.id}
                            </span>
                            {req.clause_id && (
                              <span className="rounded bg-[#1E3A8A] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white ">
                                {req.clause_id}
                              </span>
                            )}
                            <span className="rounded-full border border-[#1E3A8A]/12 bg-white px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#475569] ">
                              {req.category}
                            </span>
                            {req.origin === "restored" && (
                              <span className="pill-new rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold">
                                Human Verified
                              </span>
                            )}
                            {req.origin === "user" && (
                              <span className="pill-changed rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold">
                                Manual
                              </span>
                            )}
                          </div>

                          <p className="mt-2 text-sm font-semibold text-[#0F172A] ">
                            {req.summary}
                          </p>

                          {req.quote && (
                            <div className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[#0891B2]/22 bg-[#ECFEFF]/75 px-2.5 py-1 text-xs text-[#0E7490] ">
                              <Quote className="h-3 w-3 shrink-0" />
                              <span className="truncate">“{req.quote}”</span>
                            </div>
                          )}
                        </div>

                        {onRemove && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemove(req.id);
                            }}
                            aria-label={`Remove requirement ${req.id}`}
                            className="rounded-lg p-1.5 text-[#64748B] opacity-60 transition hover:bg-rose-50 hover:text-rose-600 hover:opacity-100 "
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add manual note / requirement */}
      {onAddManual && (
        <form
          onSubmit={handleAdd}
          className="mt-4 flex flex-col gap-2 rounded-2xl border border-[#1E3A8A]/12 bg-[#F4F8FC] p-3.5 sm:flex-row"
        >
          <input
            type="text"
            value={newSummary}
            onChange={(e) => setNewSummary(e.target.value)}
            placeholder="Add a manual requirement or missing question..."
            className="flex-1 rounded-xl border border-[#1E3A8A]/15 bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none "
          />
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as RequirementStatus)}
            aria-label="Requirement status"
            className="rounded-xl border border-[#1E3A8A]/15 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:outline-none "
          >
            <option value="Confirmed">Confirmed</option>
            <option value="Unclear">Unclear</option>
            <option value="Missing">Missing</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#2563EB]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>
      )}
    </div>
  );
}
