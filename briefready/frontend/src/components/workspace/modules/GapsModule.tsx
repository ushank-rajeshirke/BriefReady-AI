"use client";

import React, { useState } from "react";
import { AlertTriangle, Check, Copy, Sparkles } from "lucide-react";
import clsx from "clsx";
import { SubTabBar } from "./SubTabBar";
import { useSession } from "@/lib/sessionStore";
import type { WorkspaceProject } from "../workspaceTypes";

interface GapsModuleProps {
  project: WorkspaceProject;
  searchQuery: string;
}

export function GapsModule({ project, searchQuery }: GapsModuleProps) {
  const { pushToast } = useSession();
  const [tab, setTab] = useState("conflicts");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const q = searchQuery.trim().toLowerCase();
  const conflicts = project.conflicts.filter(
    (c) => !q || `${c.title} ${c.leftTerm} ${c.rightTerm} ${c.impact}`.toLowerCase().includes(q)
  );
  const gaps = project.gaps.filter(
    (g) => !q || `${g.phrase} ${g.quote} ${g.question} ${g.category}`.toLowerCase().includes(q)
  );

  const copySingle = async (id: string, text: string) => {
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
    setCopiedId(id);
    pushToast("Question copied to clipboard.", "success");
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="space-y-4">
      <SubTabBar
        layoutId="tab-gaps"
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "conflicts", label: "Conflict alerts", count: conflicts.length },
          { id: "gaps", label: "Expectation gaps", count: gaps.length },
          { id: "vague", label: "Vague terms", count: gaps.length },
          { id: "severity", label: "Severity map" },
        ]}
      />

      {tab === "conflicts" && (
        <div className="space-y-3">
          {conflicts.length === 0 ? (
            <div className="rounded-2xl border border-[#E2DFD7] bg-white p-6 text-center text-xs text-[#64748B] ">
              No conflict combos detected in this project.
            </div>
          ) : (
            conflicts.map((cf) => (
              <div
                key={cf.id}
                className={clsx(
 "rounded-2xl border p-5",
                  cf.severity === "high"
                    ? "border-rose-300 bg-[#FFF1F2]/75 "
                    : "border-amber-300 bg-[#FFFBEB]/80 "
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.1em] text-rose-700 ">
                    <AlertTriangle className="h-4 w-4" />
                    {cf.ruleId}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-[#475569] ">
                      {cf.clauseIds.join(", ")}
                    </span>
                    <span
                      className={clsx(
 "rounded-full px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase text-white",
                        cf.severity === "high" ? "bg-rose-600" : "bg-amber-600"
                      )}
                    >
                      {cf.severity}
                    </span>
                  </div>
                </div>

                <h4 className="mt-2.5 font-display text-lg font-bold text-[#0F172A] ">
                  {cf.title}
                </h4>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold">
                  <span className="rounded-lg bg-white px-2.5 py-1 text-[#1E3A8A] shadow-sm ">
                    “{cf.leftTerm}”
                  </span>
                  <span className="text-[#F97316]">⚡</span>
                  <span className="rounded-lg bg-white px-2.5 py-1 text-rose-700 shadow-sm ">
                    “{cf.rightTerm}”
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#334155] ">
                  <strong>Scope impact:</strong> {cf.impact}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/90 px-3.5 py-2.5 ">
                  <span className="text-xs font-medium text-[#1E3A8A] ">
                    {cf.question}
                  </span>
                  <button
                    type="button"
                    onClick={() => copySingle(cf.id, cf.question)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#2563EB] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    {copiedId === cf.id ? (
                      <>
                        <Check className="h-3 w-3" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {(tab === "gaps" || tab === "vague") && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {gaps.map((g) => (
            <div
              key={g.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E2DFD7] bg-white p-5 shadow-sm "
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="rounded bg-[#1E3A8A] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {g.clauseId}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#0F172A] ">
                      “{g.phrase}”
                    </span>
                  </span>
                  <span className="pill-unclear rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase">
                    {g.category}
                  </span>
                </div>

                <p className="mt-2 font-mono text-[11px] text-[#64748B] ">
                  Quote: “{g.quote}”
                </p>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#E2DFD7] bg-[#F8FAFC] p-3 text-xs ">
                    <span className="font-mono text-[9.5px] font-bold uppercase text-[#2563EB]">
                      Unconfirmed A
                    </span>
                    <p className="mt-1 leading-relaxed text-[#334155] ">
                      {g.interpretationA}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E2DFD7] bg-[#F8FAFC] p-3 text-xs ">
                    <span className="font-mono text-[9.5px] font-bold uppercase text-[#0891B2]">
                      Unconfirmed B
                    </span>
                    <p className="mt-1 leading-relaxed text-[#334155] ">
                      {g.interpretationB}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#EFF6FF] px-3 py-2 ">
                <span className="flex items-start gap-1.5 text-xs font-medium text-[#1E3A8A] ">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {g.question}
                </span>
                <button
                  type="button"
                  onClick={() => copySingle(g.id, g.question)}
                  className="shrink-0 rounded-full bg-white px-2.5 py-1 font-mono text-[10px] font-bold text-[#2563EB] shadow-sm hover:bg-[#2563EB] hover:text-white "
                >
                  {copiedId === g.id ? "✓" : "Copy"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "severity" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { label: "High Severity", count: project.conflicts.filter((c) => c.severity === "high").length, color: "border-rose-300 bg-[#FFF1F2] text-rose-700 " },
            { label: "Medium Severity", count: project.conflicts.filter((c) => c.severity === "medium").length + project.gaps.filter((g) => g.priority === "high").length, color: "border-amber-300 bg-[#FFFBEB] text-amber-800 " },
            { label: "Low / Style Clarifications", count: project.gaps.filter((g) => g.priority !== "high").length, color: "border-cyan-300 bg-[#ECFEFF] text-[#0891B2] " },
          ].map((b) => (
            <div key={b.label} className={`rounded-2xl border p-5 ${b.color}`}>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
                {b.label}
              </span>
              <p className="mt-2 font-display text-4xl font-extrabold tabular-nums">
                {b.count}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
