"use client";

import React, { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import clsx from "clsx";
import { SubTabBar } from "./SubTabBar";
import { useSession } from "@/lib/sessionStore";
import type { WorkspaceProject } from "../workspaceTypes";

interface QuestionsModuleProps {
  project: WorkspaceProject;
  searchQuery: string;
}

export function QuestionsModule({ project, searchQuery }: QuestionsModuleProps) {
  const { pushToast } = useSession();
  const [tab, setTab] = useState("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const q = searchQuery.trim().toLowerCase();
  const visible = useMemo(
    () =>
      project.questions.filter((item) => {
        if (tab === "must" && !item.mustAsk) return false;
        if (tab === "nice" && item.mustAsk) return false;
        if (q && !`${item.topic} ${item.question} ${item.clauseRef}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      }),
    [project.questions, tab, q]
  );

  const compiled = useMemo(() => {
    const lines = [
 `Hi! Before we lock scope for ${project.name}, could you quickly confirm:`,
 "",
      ...project.questions.map(
        (item, idx) => `${idx + 1}. [${item.priority.toUpperCase()} · ${item.clauseRef}] ${item.question}`
      ),
    ];
    return lines.join("\n");
  }, [project]);

  const copyText = async (id: string, text: string, msg: string) => {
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
    pushToast(msg, "success");
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-4">
      <SubTabBar
        layoutId="tab-questions"
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "all", label: "All questions", count: project.questions.length },
          { id: "must", label: "Must ask first", count: project.questions.filter((i) => i.mustAsk).length },
          { id: "nice", label: "Nice to clarify", count: project.questions.filter((i) => !i.mustAsk).length },
          { id: "copy", label: "Copy preview" },
        ]}
      />

      {tab === "copy" ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1224] p-5 text-slate-200">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#22D3EE]">
              Ready-to-Send Message
            </span>
            <button
              type="button"
              onClick={() => copyText("all", compiled, "All prioritized questions copied!")}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              {copiedId === "all" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedId === "all" ? "Copied ✓" : "Copy Questions"}
            </button>
          </div>
          <pre className="whitespace-pre-wrap font-mono text-[12px] leading-relaxed text-slate-200">
            {compiled}
          </pre>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visible.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E2DFD7] bg-white p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] font-mono text-[11px] font-bold text-[#1E3A8A] ">
                  {idx + 1}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={clsx(
 "rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase",
                        item.priority === "high"
                          ? "pill-quarantine"
                          : item.priority === "medium"
                            ? "pill-unclear"
                            : "pill-new"
                      )}
                    >
                      {item.priority}
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-[#64748B]">
                      {item.clauseRef} · {item.topic}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13.5px] font-semibold text-[#0F172A] ">
                    {item.question}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => copyText(item.id, item.question, "Question copied!")}
                className="inline-flex shrink-0 items-center justify-center gap-1 rounded-full border border-[#E2DFD7] px-3.5 py-1.5 text-xs font-semibold text-[#334155] transition hover:border-[#2563EB] hover:text-[#2563EB] "
              >
                {copiedId === item.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#059669]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
