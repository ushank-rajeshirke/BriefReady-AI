"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Hash, Mail, MessageSquare, Quote, Sparkles } from "lucide-react";
import clsx from "clsx";
import { SubTabBar } from "./SubTabBar";
import type {
  ChannelFilter,
  WorkspaceClause,
  WorkspaceProject,
} from "../workspaceTypes";

interface IntakeModuleProps {
  project: WorkspaceProject;
  channelFilter: ChannelFilter;
  searchQuery: string;
  onUpdateRawPaste: (text: string, channel: "WhatsApp" | "Slack" | "Email") => void;
  onAnalyzeCustom: (text: string, channel: "WhatsApp" | "Slack" | "Email") => void;
}

function ChanIcon({ ch }: { ch: WorkspaceClause["channel"] }) {
  if (ch === "Email") return <Mail className="h-3 w-3" />;
  if (ch === "Slack") return <Hash className="h-3 w-3" />;
  return <MessageSquare className="h-3 w-3" />;
}

export function IntakeModule({
  project,
  channelFilter,
  searchQuery,
  onUpdateRawPaste,
  onAnalyzeCustom,
}: IntakeModuleProps) {
  const [tab, setTab] = useState("all");
  const [activeClauseId, setActiveClauseId] = useState<string>(
    project.clauses[0]?.id ?? "C1"
  );
  const [pasteChannel, setPasteChannel] = useState<"WhatsApp" | "Slack" | "Email">(
 "WhatsApp"
  );

  useEffect(() => {
    setActiveClauseId(project.clauses[0]?.id ?? "C1");
  }, [project.id]);

  const filteredByChannelAndSearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return project.clauses.filter((c) => {
      if (channelFilter !== "All" && c.channel !== channelFilter) return false;
      if (tab === "confirmed" && c.status !== "Confirmed") return false;
      if (tab === "unclear" && c.status !== "Unclear") return false;
      if (tab === "missing" && c.status !== "Missing") return false;
      if (
        q &&
        !`${c.id} ${c.text} ${c.summary} ${c.quote} ${c.sender}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [project.clauses, channelFilter, searchQuery, tab]);

  const activeClause =
    project.clauses.find((c) => c.id === activeClauseId) ?? project.clauses[0];

  const counts = {
    all: project.clauses.length,
    confirmed: project.clauses.filter((c) => c.status === "Confirmed").length,
    unclear: project.clauses.filter((c) => c.status === "Unclear").length,
    missing: project.clauses.filter((c) => c.status === "Missing").length,
  };

  return (
    <div className="space-y-4">
      <SubTabBar
        layoutId="tab-intake"
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "all", label: "All clauses", count: counts.all },
          { id: "confirmed", label: "Confirmed", count: counts.confirmed },
          { id: "unclear", label: "Unclear", count: counts.unclear },
          { id: "missing", label: "Missing", count: counts.missing },
          { id: "paste", label: "Source paste" },
          { id: "log", label: "Channel log" },
          { id: "stats", label: "Stats" },
        ]}
      />

      {tab === "paste" ? (
        <div className="rounded-2xl border border-[#E2DFD7] bg-white p-5 ">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#0F172A] ">
              Raw client message paste
            </h3>
            <div className="inline-flex rounded-full border border-[#E2DFD7] bg-[#F8FAFC] p-0.5 ">
              {(["WhatsApp", "Slack", "Email"] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setPasteChannel(ch)}
                  className={clsx(
 "rounded-full px-3 py-1 font-mono text-[10px] font-semibold transition",
                    pasteChannel === ch
                      ? "bg-[#2563EB] text-white"
                      : "text-[#475569] "
                  )}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={9}
            value={project.rawPaste}
            onChange={(e) => onUpdateRawPaste(e.target.value, pasteChannel)}
            placeholder="Paste any WhatsApp, Slack, or email thread — BriefReady splits every sentence into C1, C2, C3..."
            className="mt-3 w-full rounded-xl border border-[#E2DFD7] bg-[#F4F8FC] p-4 font-mono text-[12px] leading-relaxed text-[#0F172A] focus:border-[#2563EB] focus:outline-none "
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-[#64748B]">
              In-memory processing · optional snapshot stays in your browser
            </span>
            <button
              type="button"
              onClick={() => onAnalyzeCustom(project.rawPaste, pasteChannel)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Re-index into C1–Cn clauses
            </button>
          </div>
        </div>
      ) : tab === "log" ? (
        <div className="rounded-2xl border border-[#E2DFD7] bg-white ">
          {project.clauses.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-3.5 last:border-b-0 "
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 font-mono text-[10px] text-[#64748B]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1E3A8A] ">
                    <ChanIcon ch={c.channel} />
                    {c.channel}
                  </span>
                  <span>·</span>
                  <span>{c.sender}</span>
                  <span>·</span>
                  <span>{c.timestamp}</span>
                </div>
                <p className="mt-1 text-[13px] text-[#0F172A] ">
                  {c.text}
                </p>
              </div>
              <span className="rounded bg-[#EFF6FF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1E3A8A] ">
                {c.id}
              </span>
            </div>
          ))}
        </div>
      ) : tab === "stats" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Total Clauses", value: counts.all, color: "text-[#0F172A] " },
            { label: "Confirmed", value: counts.confirmed, color: "text-[#059669] " },
            { label: "Unclear", value: counts.unclear, color: "text-[#D97706] " },
            { label: "Missing", value: counts.missing, color: "text-[#E11D48] " },
          ].map((tile) => (
            <div
              key={tile.label}
              className="rounded-2xl border border-[#E2DFD7] bg-white p-5 "
            >
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
                {tile.label}
              </span>
              <p className={clsx("mt-2 font-display text-3xl font-extrabold tabular-nums", tile.color)}>
                {tile.value}
              </p>
            </div>
          ))}
        </div>
      ) : (
        /* Side-by-side Clause Table + Live Source Trace Pane */
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.45fr_0.95fr]">
          <div className="overflow-hidden rounded-2xl border border-[#E2DFD7] bg-white ">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2DFD7] bg-[#F8FAFC] font-mono text-[10px] uppercase tracking-[0.12em] text-[#64748B] ">
                  <tr>
                    <th className="px-4 py-2.5">Clause</th>
                    <th className="px-4 py-2.5">Extracted Requirement</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Channel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 ">
                  {filteredByChannelAndSearch.map((c) => {
                    const selected = activeClause?.id === c.id;
                    return (
                      <tr
                        key={c.id}
                        data-cursor="interactive"
                        onClick={() => setActiveClauseId(c.id)}
                        className={clsx(
 "cursor-pointer transition-colors",
                          selected
                            ? "bg-[#EFF6FF]/90 "
                            : "hover:bg-[#F8FAFC] "
                        )}
                      >
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="rounded bg-[#1E3A8A] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white ">
                            {c.id}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0F172A] ">
                            {c.summary}
                          </p>
                          {c.quote && (
                            <p className="mt-0.5 truncate font-mono text-[10px] text-[#0891B2] ">
                              “{c.quote}”
                            </p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span
                            className={clsx(
 "rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold",
                              c.status === "Confirmed"
                                ? "pill-confirmed"
                                : c.status === "Unclear"
                                  ? "pill-unclear"
                                  : "pill-quarantine"
                            )}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-[10px] text-[#64748B]">
                          <span className="inline-flex items-center gap-1">
                            <ChanIcon ch={c.channel} />
                            {c.channel}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredByChannelAndSearch.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-xs text-[#64748B]">
                        No clauses match the current search/channel filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Live Source Trace Pane */}
          <div className="rounded-2xl border border-[#E2DFD7] bg-white p-5 ">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 ">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#64748B]">
                Source Trace
              </span>
              {activeClause && (
                <span className="rounded bg-[#2563EB] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                  {activeClause.id}
                </span>
              )}
            </div>

            {activeClause ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2 font-mono text-[10px] text-[#64748B]">
                  <ChanIcon ch={activeClause.channel} />
                  <span>{activeClause.sender}</span>
                  <span>·</span>
                  <span>{activeClause.timestamp}</span>
                </div>

                <div className="rounded-xl border border-[#06B6D4]/30 bg-[#F4F8FC] p-4 text-[13.5px] leading-relaxed text-[#0F172A] ">
                  {(() => {
                    const q = activeClause.quote;
                    if (!q) return activeClause.text;
                    const idx = activeClause.text.toLowerCase().indexOf(q.toLowerCase());
                    if (idx === -1) return activeClause.text;
                    return (
                      <>
                        {activeClause.text.slice(0, idx)}
                        <mark className="rounded bg-cyan-200/90 px-1 py-0.5 font-semibold text-[#082F49] ">
                          {activeClause.text.slice(idx, idx + q.length)}
                        </mark>
                        {activeClause.text.slice(idx + q.length)}
                      </>
                    );
                  })()}
                </div>

                <div className="flex items-center gap-1.5 rounded-lg bg-[#EFF6FF] px-3 py-2 text-[11px] font-medium text-[#1E3A8A] ">
                  <Quote className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {activeClause.quote
                      ? `Exact quote verified inside ${activeClause.id}`
                      : "Flagged as missing — no quote present in thread."}
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-xs text-[#64748B]">
                Select any row to trace its exact source clause.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
