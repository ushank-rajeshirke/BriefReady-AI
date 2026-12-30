"use client";

import React, { useState } from "react";
import { Check, CheckSquare, Copy, Download, Lock, Plus, Square, Trash2 } from "lucide-react";
import clsx from "clsx";
import { SubTabBar } from "./SubTabBar";
import { useSession } from "@/lib/sessionStore";
import type { WorkspaceProject } from "../workspaceTypes";

interface DraftBriefModuleProps {
  project: WorkspaceProject;
  onUpdateBrief: (text: string) => void;
  onToggleDeliverable: (id: string) => void;
  onAddDeliverable: (text: string) => void;
  onRemoveDeliverable: (id: string) => void;
  onLockBrief: () => void;
}

export function DraftBriefModule({
  project,
  onUpdateBrief,
  onToggleDeliverable,
  onAddDeliverable,
  onRemoveDeliverable,
  onLockBrief,
}: DraftBriefModuleProps) {
  const { pushToast } = useSession();
  const [tab, setTab] = useState("structured");
  const [newDel, setNewDel] = useState("");
  const [copied, setCopied] = useState(false);

  const exportMarkdown = () => {
    const list = project.deliverables
      .map((d) => `- [${d.checked ? "x" : " "}] ${d.text}`)
      .join("\n");
    return `${project.draftBrief}\n\n## Deliverables Checklist\n${list}\n`;
  };

  const handleCopy = async () => {
    const text = exportMarkdown();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    pushToast("Brief copied as Markdown.", "success");
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([exportMarkdown()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.id}-brief-v1.md`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast("Exported Markdown file.", "success");
  };

  return (
    <div className="space-y-4">
      <SubTabBar
        layoutId="tab-brief"
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "structured", label: "Structured brief" },
          { id: "deliverables", label: "Deliverables checklist", count: project.deliverables.length },
          { id: "sources", label: "Source links", count: project.clauses.filter((c) => c.status === "Confirmed").length },
          { id: "export", label: "Export preview" },
        ]}
      />

      {project.lockedAt && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#06B6D4]/35 bg-[#ECFEFF] px-4 py-2.5 text-xs ">
          <span className="inline-flex items-center gap-2 font-mono font-bold text-[#0891B2] ">
            <Lock className="h-3.5 w-3.5" />
            v1 LOCKED · {project.lockedFingerprint}
          </span>
          <span className="font-mono text-[10px] text-[#0E7490] ">
            Snapshot saved {project.lockedAt.slice(0, 16).replace("T", " · ")} UTC
          </span>
        </div>
      )}

      {tab === "structured" && (
        <div className="rounded-2xl border border-[#E2DFD7] bg-white p-5 ">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#64748B]">
              Editable Brief Draft
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E2DFD7] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] "
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#059669]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E2DFD7] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] "
              >
                <Download className="h-3.5 w-3.5" />
                Export .md
              </button>
              <button
                type="button"
                onClick={onLockBrief}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Lock className="h-3.5 w-3.5" />
                Lock Brief v1
              </button>
            </div>
          </div>

          <textarea
            rows={13}
            value={project.draftBrief}
            onChange={(e) => onUpdateBrief(e.target.value)}
            className="w-full rounded-xl border border-[#E2DFD7] bg-[#F4F8FC] p-4 font-mono text-[12px] leading-relaxed text-[#0F172A] focus:border-[#2563EB] focus:outline-none "
          />
        </div>
      )}

      {tab === "deliverables" && (
        <div className="rounded-2xl border border-[#E2DFD7] bg-white p-5 ">
          <div className="space-y-2">
            {project.deliverables.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E2DFD7] bg-[#F8FAFC] px-3.5 py-2.5 "
              >
                <button
                  type="button"
                  onClick={() => onToggleDeliverable(d.id)}
                  className="flex flex-1 items-center gap-2.5 text-left"
                >
                  {d.checked ? (
                    <CheckSquare className="h-4 w-4 shrink-0 text-[#059669]" />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                  )}
                  <span
                    className={clsx(
 "text-xs font-medium",
                      d.checked
                        ? "text-[#0F172A] "
                        : "text-[#64748B] line-through"
                    )}
                  >
                    {d.text}
                  </span>
                </button>
                <div className="flex items-center gap-2">
                  {d.clauseId && (
                    <span className="rounded bg-[#EFF6FF] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#1E3A8A] ">
                      {d.clauseId}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveDeliverable(d.id)}
                    aria-label="Remove deliverable"
                    className="rounded p-1 text-[#94A3B8] hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newDel.trim()) return;
              onAddDeliverable(newDel.trim());
              setNewDel("");
            }}
            className="mt-4 flex gap-2"
          >
            <input
              type="text"
              value={newDel}
              onChange={(e) => setNewDel(e.target.value)}
              placeholder="Add deliverable..."
              className="flex-1 rounded-xl border border-[#E2DFD7] bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none "
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-full bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>
        </div>
      )}

      {tab === "sources" && (
        <div className="divide-y divide-slate-100 rounded-2xl border border-[#E2DFD7] bg-white ">
          {project.clauses
            .filter((c) => c.status === "Confirmed")
            .map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs">
                <div>
                  <span className="mr-2 rounded bg-[#059669] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    {c.id}
                  </span>
                  <span className="font-semibold text-[#0F172A] ">
                    {c.summary}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-[#0891B2] ">
                  “{c.quote}”
                </span>
              </div>
            ))}
        </div>
      )}

      {tab === "export" && (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1224] p-5 text-slate-200">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#22D3EE]">
              Markdown Export Preview
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-full bg-[#2563EB] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#1D4ED8]"
            >
              {copied ? "Copied ✓" : "Copy Markdown"}
            </button>
          </div>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap font-mono text-[11.5px] leading-relaxed text-slate-200">
            {exportMarkdown()}
          </pre>
        </div>
      )}
    </div>
  );
}
