"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Bell,
  ChevronRight,
  Menu,
  Search,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { BackendConnectionState } from "@/lib/api";
import { MODULE_META, type ModuleId, type WorkspaceConflict } from "./workspaceTypes";

interface WorkspaceTopbarProps {
  projectName: string;
  activeModule: ModuleId;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  conflicts: WorkspaceConflict[];
  onJumpToConflicts: () => void;
  onOpenMobileSidebar: () => void;
  backendStatus: BackendConnectionState;
  onRefreshHealth: () => void;
}

export function WorkspaceTopbar({
  projectName,
  activeModule,
  searchQuery,
  onSearchChange,
  conflicts,
  onJumpToConflicts,
  onOpenMobileSidebar,
  backendStatus,
  onRefreshHealth,
}: WorkspaceTopbarProps) {
  const { user } = useAuth();
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  const modTitle =
    MODULE_META.find((m) => m.id === activeModule)?.title ?? "Intake & Clauses";
  const highCount = conflicts.filter((c) => c.severity === "high").length;

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between gap-3 border-b border-[#DEDAD0] bg-[#EFEDE7]/90 px-4 backdrop-blur-md sm:px-6">
      {/* Left: Mobile toggle + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open workspace sidebar"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2DFD7] text-[#334155] lg:hidden "
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex min-w-0 items-center gap-1.5 text-[12.5px]">
          <span className="hidden truncate font-medium text-[#64748B] sm:inline ">
            {projectName}
          </span>
          <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-[#94A3B8] sm:inline" />
          <span className="truncate font-bold text-[#0F172A] ">
            {modTitle}
          </span>
        </div>
      </div>

      {/* Right: Backend Status Pill + Search + Notification Bell + Avatar */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={onRefreshHealth}
          title="Click to re-check FastAPI backend health (/api/health)"
          className={
            backendStatus.state === "connected-live"
              ? "hidden h-8 shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-[#ECFDF5] px-3 font-mono text-[10px] font-semibold text-[#059669] transition hover:brightness-95 xl:inline-flex"
              : backendStatus.state === "connected-no-key"
                ? "hidden h-8 shrink-0 items-center gap-1.5 rounded-full border border-amber-500/35 bg-[#FFFBEB] px-3 font-mono text-[10px] font-semibold text-[#B45309] transition hover:brightness-95 xl:inline-flex"
                : backendStatus.state === "checking"
                  ? "hidden h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#DEDAD0] bg-white px-3 font-mono text-[10px] font-semibold text-[#64748B] xl:inline-flex"
                  : "hidden h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#DEDAD0] bg-white px-3 font-mono text-[10px] font-semibold text-[#64748B] transition hover:border-[#2563EB]/45 hover:text-[#1E3A8A] xl:inline-flex"
          }
        >
          <span
            className={
              backendStatus.state === "connected-live"
                ? "h-1.5 w-1.5 rounded-full bg-[#10B981]"
                : backendStatus.state === "connected-no-key"
                  ? "h-1.5 w-1.5 rounded-full bg-[#D97706]"
                  : "h-1.5 w-1.5 rounded-full bg-[#94A3B8]"
            }
          />
          {backendStatus.state === "connected-live"
            ? "API Connected · Live Gemini"
            : backendStatus.state === "connected-no-key"
              ? "API Online · Key Missing"
              : backendStatus.state === "checking"
                ? "Checking API…"
                : "Demo Fallback · Offline"}
        </button>

        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search clauses, gaps, or quotes..."
            className="h-9 w-[230px] rounded-full border border-[#DEDAD0] bg-white pl-9 pr-8 text-xs text-[#0F172A] placeholder:text-[#94A3B8] transition focus:w-[270px] focus:border-[#2563EB] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A]"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Conflict Notification Bell */}
        <div ref={bellRef} className="relative">
          <button
            type="button"
            onClick={() => setBellOpen((v) => !v)}
            aria-label="View active conflict alerts"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DEDAD0] bg-white text-[#334155] transition hover:border-[#2563EB]/45"
          >
            <Bell className="h-4 w-4" />
            {highCount > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white " />
            )}
          </button>

          <AnimatePresence>
            {bellOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-11 z-50 w-72 overflow-hidden rounded-2xl border border-[#E2DFD7] bg-white p-2 shadow-xl "
              >
                <div className="flex items-center justify-between border-b border-slate-100 px-2.5 py-2 ">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                    Conflict Alerts ({conflicts.length})
                  </span>
                </div>
                {conflicts.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-[#64748B]">
                    No active conflicts on this project.
                  </p>
                ) : (
                  <div className="mt-1 space-y-1">
                    {conflicts.map((cf) => (
                      <button
                        key={cf.id}
                        type="button"
                        onClick={() => {
                          setBellOpen(false);
                          onJumpToConflicts();
                        }}
                        className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[#F4F8FC] "
                      >
                        <AlertTriangle
                          className={
                            cf.severity === "high"
                              ? "mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500"
                              : "mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500"
                          }
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#0F172A] ">
                            {cf.title}
                          </p>
                          <p className="font-mono text-[9.5px] uppercase text-[#64748B]">
                            {cf.severity} · {cf.clauseIds.join(", ")}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div
          title={user ? `${user.name} (${user.email})` : "Alex Rivera (Demo)"}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#1E3A8A] to-[#2563EB] font-mono text-[10px] font-bold text-white"
        >
          {user?.initials ?? "AR"}
        </div>
      </div>
    </header>
  );
}
