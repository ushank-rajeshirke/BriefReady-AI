"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  FileText,
  Home,
  LayoutGrid,
  Lock,
  LogOut,
  MessageSquareMore,
  MoreHorizontal,
  Plus,
  RotateCcw,
  ScanText,
  ShieldBan,
  X,
} from "lucide-react";
import clsx from "clsx";
import { BriefReadyLogo } from "@/components/BriefReadyLogo";
import { useAuth } from "@/context/AuthContext";
import { useSession } from "@/lib/sessionStore";
import { MODULE_META, type ModuleId, type WorkspaceProject } from "./workspaceTypes";

interface WorkspaceSidebarProps {
  projects: WorkspaceProject[];
  activeProject: WorkspaceProject;
  activeModule: ModuleId;
  completedModules: ModuleId[];
  onSelectProject: (projectId: string) => void;
  onCreateBlankPaste: () => void;
  onSelectModule: (id: ModuleId) => void;
  onResetDemo: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const MODULE_ICONS: Record<ModuleId, React.ComponentType<{ className?: string }>> = {
 "01": ScanText,
 "02": ShieldBan,
 "03": AlertTriangle,
 "04": FileText,
 "05": MessageSquareMore,
 "06": Lock,
};

export function WorkspaceSidebar({
  projects,
  activeProject,
  activeModule,
  completedModules,
  onSelectProject,
  onCreateBlankPaste,
  onSelectModule,
  onResetDemo,
  mobileOpen,
  onCloseMobile,
}: WorkspaceSidebarProps) {
  const router = useRouter();
  const { pushToast } = useSession();
  const { user, logout } = useAuth();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest("[data-ws-switcher]")) {
        setSwitcherOpen(false);
      }
      if (!target?.closest("[data-ws-usermenu]")) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const badgeCounts: Record<ModuleId, string> = {
 "01": String(activeProject.clauses.length),
 "02": String(
      activeProject.quarantined.filter((q) => q.status === "pending").length
    ),
 "03": String(activeProject.conflicts.length + activeProject.gaps.length),
 "04": String(activeProject.deliverables.filter((d) => d.checked).length),
 "05": String(activeProject.questions.length),
 "06": String(activeProject.diffItems.length),
  };

  const displayUser = user ?? {
    name: "Alex Rivera",
    email: "Solo Freelancer",
    initials: "AR",
  };

  const renderSidebarBody = (layoutScope: "desktop" | "mobile") => (
    <div className="flex h-full w-[264px] flex-col border-r border-[#DCD8CE] bg-[var(--surface-inner-sidebar)]">
      {/* Brand Header */}
      <div className="flex h-[60px] items-center justify-between border-b border-[#DCD8CE] px-4">
        <Link href="/" className="flex items-center">
          <BriefReadyLogo
            size="xs"
            variant="light"
            showWordmark
            animate={false}
          />
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 lg:hidden "
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable middle section */}
      <div className="flex-1 overflow-y-auto px-3 py-3.5">
        {/* Project Switcher Card */}
        <div data-ws-switcher className="relative">
          <div className="overflow-hidden rounded-xl border border-[#DCD8CE] bg-white transition hover:border-[#2563EB]/45">
            <button
              type="button"
              onClick={() => setSwitcherOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left"
            >
              <div className="min-w-0">
                <span className="block font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#64748B] ">
                  Active Project
                </span>
                <span className="mt-0.5 block truncate text-[12.5px] font-bold text-[#0F172A] ">
                  {activeProject.name}
                </span>
                <span className="block truncate font-mono text-[9.5px] text-[#0891B2] ">
                  {activeProject.channelsLabel}
                </span>
              </div>
              <ChevronDown
                className={clsx(
 "h-4 w-4 shrink-0 text-[#64748B] transition-transform",
                  switcherOpen && "rotate-180"
                )}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                onCreateBlankPaste();
                setSwitcherOpen(false);
                onCloseMobile();
              }}
              className="flex w-full items-center gap-1.5 border-t border-[#E8E5DD] bg-[#FAF9F6] px-3 py-1.5 text-[11px] font-semibold text-[#2563EB] transition hover:bg-[#EFF6FF]"
            >
              <Plus className="h-3.5 w-3.5" />
              New paste
            </button>
          </div>

          <AnimatePresence>
            {switcherOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="absolute inset-x-0 top-[calc(100%+6px)] z-40 rounded-xl border border-[#E2DFD7] bg-white p-1.5 shadow-xl "
              >
                {projects.map((p) => {
                  const selected = p.id === activeProject.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onSelectProject(p.id);
                        setSwitcherOpen(false);
                        onCloseMobile();
                      }}
                      className={clsx(
 "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition",
                        selected
                          ? "bg-[#EFF6FF] font-semibold text-[#1E3A8A] "
                          : "text-[#334155] hover:bg-slate-50 "
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate">{p.name}</p>
                        <p className="truncate font-mono text-[9.5px] text-[#64748B]">
                          {p.channelsLabel}
                        </p>
                      </div>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />}
                    </button>
                  );
                })}
                <div className="my-1 h-px bg-slate-200/80 " />
                <button
                  type="button"
                  onClick={() => {
                    onCreateBlankPaste();
                    setSwitcherOpen(false);
                    onCloseMobile();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#2563EB] transition hover:bg-[#EFF6FF] "
                >
                  <Plus className="h-3.5 w-3.5" />
                  New blank paste
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Home Link */}
        <Link
          href="/"
          className="mt-3 flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[#475569] transition hover:bg-[#F4F8FC] hover:text-[#0F172A] "
        >
          <LayoutGrid className="h-4 w-4 text-[#64748B]" />
          Overview
        </Link>

        {/* SIX MODULES */}
        <div className="mt-4">
          <div className="px-3 pb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#94A3B8]">
            Six Modules
          </div>

          <nav aria-label="Workspace modules" className="space-y-1">
            {MODULE_META.map((mod) => {
              const Icon = MODULE_ICONS[mod.id];
              const active = activeModule === mod.id;
              const done = completedModules.includes(mod.id);
              const count = badgeCounts[mod.id];
              const warnBadge =
                (mod.id === "02" && Number(count) > 0) ||
                (mod.id === "03" && activeProject.conflicts.some((c) => c.severity === "high"));

              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => {
                    onSelectModule(mod.id);
                    onCloseMobile();
                  }}
                  className={clsx(
 "relative flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-[12.5px] font-medium transition-colors",
                    active
                      ? "text-white"
                      : "text-[#334155] hover:bg-[#F4F8FC] "
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId={`workspace-sidebar-active-${layoutScope}`}
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 -z-0 rounded-xl bg-[#2563EB] shadow-[0_8px_18px_-8px_rgba(37,99,235,0.6)]"
                    />
                  )}

                  <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                    <span
                      className={clsx(
 "font-mono text-[10px] font-bold",
                        active ? "text-blue-100" : done ? "text-[#059669]" : "text-[#94A3B8]"
                      )}
                    >
                      {done && !active ? "✓" : mod.id}
                    </span>
                    <Icon className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span className="truncate font-semibold">{mod.shortTitle}</span>
                  </span>

                  <span
                    className={clsx(
 "relative z-10 shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-bold tabular-nums",
                      active
                        ? "bg-white/20 text-white"
                        : warnBadge
                          ? "bg-rose-100 text-rose-700 "
                          : "bg-slate-100 text-[#475569] "
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Mini Workflow Map */}
        <div className="mt-5 rounded-xl border border-[#DCD8CE] bg-[#FAF9F6] px-3 py-2.5">
          <span className="block font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#64748B]">
            Workflow
          </span>
          <p className="mt-1 font-mono text-[9.5px] leading-relaxed text-[#475569]">
            Paste → Verify → Flag → Draft → Ask → Lock
          </p>
        </div>

        {/* Engine Status Pill */}
        <div className="mt-3 flex items-center justify-between rounded-xl border border-[#06B6D4]/25 bg-[#ECFEFF]/65 px-3 py-2 ">
          <div className="flex items-center gap-2">
            <span className="br-live-dot h-2 w-2 rounded-full bg-[#10B981]" />
            <span className="text-[11px] font-semibold text-[#0F172A] ">
              Live quote check active
            </span>
          </div>
          <span
            title="Local in-memory browser session"
            className="inline-flex items-center gap-1 font-mono text-[9px] text-[#0891B2] "
          >
            <Lock className="h-3 w-3" />
          </span>
        </div>
      </div>

      {/* Bottom User Footer */}
      <div
        data-ws-usermenu
        className="relative border-t border-[#DCD8CE] p-3"
      >
        <div className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#1E3A8A] to-[#2563EB] font-mono text-[10px] font-bold text-white">
              {displayUser.initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#0F172A] ">
                {displayUser.name}
              </p>
              <p className="truncate font-mono text-[9.5px] text-[#64748B] ">
                Solo Freelancer
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setUserMenuOpen((v) => !v)}
            aria-label="Account menu"
            className="rounded-lg p-1.5 text-[#64748B] transition hover:bg-slate-100 hover:text-[#0F172A] "
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>

        <AnimatePresence>
          {userMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              className="absolute bottom-[68px] left-3 right-3 z-50 rounded-xl border border-[#E2DFD7] bg-white p-1.5 shadow-xl"
            >
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setUserMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#334155] hover:bg-[#FAF9F6]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset demo data
              </button>
              <Link
                href="/"
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#334155] hover:bg-slate-50 "
              >
                <Home className="h-3.5 w-3.5" />
                Back to landing
              </Link>
              <div className="my-1 h-px bg-slate-200/80 " />
              <button
                type="button"
                onClick={() => {
                  logout();
                  setUserMenuOpen(false);
                  pushToast("Signed out of demo session.", "info");
                  router.push("/");
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-[#FFF1F2] "
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent left sidebar */}
      <aside className="hidden h-screen shrink-0 lg:sticky lg:top-0 lg:block">
        {renderSidebarBody("desktop")}
      </aside>

      {/* Mobile collapsible drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCloseMobile}
            className="fixed inset-0 z-[100] flex bg-[#080E1E]/55 backdrop-blur-sm lg:hidden"
          >
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="h-full"
            >
              {renderSidebarBody("mobile")}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
