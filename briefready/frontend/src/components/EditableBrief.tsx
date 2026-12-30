"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckSquare, Download, Lock, Plus, Square, Trash2 } from "lucide-react";
import clsx from "clsx";
import { CopyButton } from "./CopyButtons";
import type { DeliverableItem, LockedBriefSnapshot } from "@/lib/types";

interface EditableBriefProps {
  briefText: string;
  onChangeBriefText: (next: string) => void;
  deliverables: DeliverableItem[];
  onToggleDeliverable: (id: string) => void;
  onAddDeliverable: (text: string) => void;
  onRemoveDeliverable: (id: string) => void;
  onLockBrief: () => void;
  lockedSnapshot: LockedBriefSnapshot | null;
}

export function EditableBrief({
  briefText,
  onChangeBriefText,
  deliverables,
  onToggleDeliverable,
  onAddDeliverable,
  onRemoveDeliverable,
  onLockBrief,
  lockedSnapshot,
}: EditableBriefProps) {
  const [newItem, setNewItem] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    onAddDeliverable(newItem.trim());
    setNewItem("");
  };

  const handleDownloadMd = () => {
    const checklist = deliverables
      .map((d) => `- [${d.checked ? "x" : " "}] ${d.text}`)
      .join("\n");
    const content = `${briefText}\n\n## Deliverables Checklist\n${checklist}\n`;
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "briefready-draft.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <CopyButton
            text={briefText}
            label="Copy Brief"
            toastMessage="Draft brief copied to clipboard."
          />
          <button
            type="button"
            onClick={handleDownloadMd}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E3A8A]/18 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition hover:border-[#2563EB] "
          >
            <Download className="h-3.5 w-3.5" />
            Export .md
          </button>
        </div>

        <button
          type="button"
          onClick={onLockBrief}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1E3A8A] to-[#0891B2] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-110"
        >
          <Lock className="h-3.5 w-3.5" />
          Lock Brief (v1)
        </button>
      </div>

      {/* Locked snapshot banner */}
      {lockedSnapshot && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#06B6D4]/40 bg-[#ECFEFF] p-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#0891B2] ">
              Locked Snapshot · {lockedSnapshot.version} · {lockedSnapshot.fingerprint}
            </p>
            <p className="mt-0.5 text-xs text-[#0E7490] ">
              Saved at {new Date(lockedSnapshot.locked_at).toLocaleTimeString()} — ready
              for Scope-Lock reply diffing.
            </p>
          </div>
          <Link
            href="/scope-lock"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0891B2] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0E7490]"
          >
            Open Scope Lock
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Editable Brief Textarea */}
      <div>
        <label className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] ">
          Editable Structured Brief
        </label>
        <textarea
          rows={11}
          value={briefText}
          onChange={(e) => onChangeBriefText(e.target.value)}
          className="w-full rounded-2xl border border-[#1E3A8A]/15 bg-[#F4F8FC] p-4 font-mono text-[12px] leading-relaxed text-[#0F172A] focus:border-[#2563EB] focus:outline-none "
        />
      </div>

      {/* Deliverables Checklist */}
      <div className="rounded-2xl border border-[#1E3A8A]/12 bg-[#F4F8FC] p-4 ">
        <div className="flex items-center justify-between">
          <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] ">
            Deliverables Checklist ({deliverables.filter((d) => d.checked).length}/
            {deliverables.length})
          </h4>
        </div>

        <div className="mt-3 space-y-2">
          {deliverables.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#1E3A8A]/10 bg-white px-3 py-2.5 "
            >
              <button
                type="button"
                onClick={() => onToggleDeliverable(item.id)}
                className="flex flex-1 items-center gap-2.5 text-left"
              >
                {item.checked ? (
                  <CheckSquare className="h-4 w-4 shrink-0 text-[#059669] " />
                ) : (
                  <Square className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                )}
                <span
                  className={clsx(
 "text-xs font-medium",
                    item.checked
                      ? "text-[#0F172A] "
                      : "text-[#64748B] line-through "
                  )}
                >
                  {item.text}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onRemoveDeliverable(item.id)}
                aria-label="Remove deliverable"
                className="rounded p-1 text-[#94A3B8] hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAdd} className="mt-3 flex gap-2">
          <input
            type="text"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="Add deliverable item..."
            className="flex-1 rounded-xl border border-[#1E3A8A]/15 bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none "
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2563EB]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>
      </div>
    </div>
  );
}
