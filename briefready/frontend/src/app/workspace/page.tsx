"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Copy,
  Info,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  INITIAL_WORKSPACE_PROJECTS,
  buildProjectFromCustomPaste,
  buildReplyDiff,
} from "@/data/workspace-projects";
import { getCaseById } from "@/lib/sampleRequests";
import { computeBriefFingerprint } from "@/lib/mockEngine";
import {
  analyzeForWorkspace,
  checkBackendHealth,
  diffForWorkspace,
  type BackendConnectionState,
} from "@/lib/api";
import { useSession } from "@/lib/sessionStore";
import { WorkspaceSidebar } from "@/components/workspace/WorkspaceSidebar";
import { WorkspaceTopbar } from "@/components/workspace/WorkspaceTopbar";
import { GuidedDemoBanner } from "@/components/workspace/GuidedDemoBanner";
import { QuickPasteDrawer } from "@/components/workspace/QuickPasteDrawer";
import { IntakeModule } from "@/components/workspace/modules/IntakeModule";
import { QuarantineModule } from "@/components/workspace/modules/QuarantineModule";
import { GapsModule } from "@/components/workspace/modules/GapsModule";
import { DraftBriefModule } from "@/components/workspace/modules/DraftBriefModule";
import { QuestionsModule } from "@/components/workspace/modules/QuestionsModule";
import { ScopeLockModule } from "@/components/workspace/modules/ScopeLockModule";
import {
  MODULE_META,
  type ChannelFilter,
  type ModuleId,
  type WorkspaceDiffItem,
  type WorkspaceProject,
} from "@/components/workspace/workspaceTypes";

const STORAGE_KEY = "briefready_workspace_state_v2";

function WorkspaceShellInner() {
  const searchParams = useSearchParams();
  const { pushToast, pendingWorkspaceText, setPendingWorkspaceText } = useSession();

  const [projects, setProjects] = useState<WorkspaceProject[]>(
    INITIAL_WORKSPACE_PROJECTS
  );
  const [activeProjectId, setActiveProjectId] = useState<string>("finflow");
  const [activeModule, setActiveModule] = useState<ModuleId>("01");
  const [completedModules, setCompletedModules] = useState<ModuleId[]>(["01"]);
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [quickPasteOpen, setQuickPasteOpen] = useState(false);
  const [quickTourActive, setQuickTourActive] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStage, setScanStage] = useState<string>("");
  const [backendStatus, setBackendStatus] = useState<BackendConnectionState>({
    state: "checking",
  });
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [dismissedConflictBanner, setDismissedConflictBanner] = useState(false);
  const [dismissedInfoBanner, setDismissedInfoBanner] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const handledCaseRef = useRef<string | null>(null);

  const refreshHealth = useCallback(async () => {
    setBackendStatus({ state: "checking" });
    const next = await checkBackendHealth();
    setBackendStatus(next);
  }, []);

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  // Hydrate persisted state cleanly in useEffect (zero SSR mismatch)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          projects?: WorkspaceProject[];
          activeProjectId?: string;
          completedModules?: ModuleId[];
        };
        if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
          setProjects(parsed.projects);
        }
        if (parsed.activeProjectId) setActiveProjectId(parsed.activeProjectId);
        if (Array.isArray(parsed.completedModules)) {
          setCompletedModules(parsed.completedModules);
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist edits automatically to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ projects, activeProjectId, completedModules })
      );
    } catch {
      // Ignore storage errors
    }
  }, [projects, activeProjectId, completedModules, hydrated]);

  // Honor ?tab= deep links from existing pages
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "quarantine") setActiveModule("02");
    else if (tabParam === "gaps") setActiveModule("03");
    else if (tabParam === "brief") setActiveModule("04");
  }, [searchParams]);

  // Handle preloaded messy chat coming from /use-cases, /how-it-works, or Landing Case Files
  useEffect(() => {
    if (!hydrated) return;

    if (pendingWorkspaceText) {
      const ch =
        pendingWorkspaceText.channel === "Slack" ||
        pendingWorkspaceText.channel === "Email"
          ? pendingWorkspaceText.channel
          : "WhatsApp";
      const built = buildProjectFromCustomPaste(
        pendingWorkspaceText.text,
        ch,
        pendingWorkspaceText.title ?? "Imported Case"
      );
      setProjects((prev) => [built, ...prev]);
      setActiveProjectId(built.id);
      setActiveModule("01");
      handledCaseRef.current = searchParams.get("case");
      setPendingWorkspaceText(null);
      return;
    }

    const caseParam = searchParams.get("case");
    if (!caseParam || handledCaseRef.current === caseParam) return;
    const sample = getCaseById(caseParam);
    if (!sample) return;
    handledCaseRef.current = caseParam;

    const stableId = `sample-${sample.id}`;
    setProjects((prev) => {
      if (prev.some((p) => p.id === stableId)) return prev;
      const ch =
        sample.channel === "Slack" || sample.channel === "Email"
          ? sample.channel
          : "WhatsApp";
      const built = buildProjectFromCustomPaste(
        sample.raw_text,
        ch,
        sample.title
      );
      return [
        {
          ...built,
          id: stableId,
          subtitle: `${sample.sender} · ${sample.domain}`,
          replyText: sample.sample_reply,
          diffItems: buildReplyDiff(sample.sample_reply),
          quarantined: sample.quarantine_demo
            ? [
                {
                  id: "QT-1",
                  summary: sample.quarantine_demo.summary,
                  claimedClauseId: sample.quarantine_demo.clause_id,
                  claimedQuote: sample.quarantine_demo.quote,
                  reason:
                    sample.quarantine_demo.reason === "unknown_clause_id" ||
                    sample.quarantine_demo.reason === "quote_not_in_clause"
                      ? sample.quarantine_demo.reason
                      : "missing_evidence",
                  detail: sample.quarantine_demo.detail,
                  status: "pending",
                },
              ]
            : built.quarantined,
          isCustom: false,
        },
        ...prev,
      ];
    });
    setActiveProjectId(stableId);
    setActiveModule("01");
  }, [hydrated, pendingWorkspaceText, setPendingWorkspaceText, searchParams]);

  // Quick Tour gentle auto-advance
  useEffect(() => {
    if (!quickTourActive) return;
    const timer = setInterval(() => {
      setActiveModule((prev) => {
        const idx = MODULE_META.findIndex((m) => m.id === prev);
        const nextIdx = idx + 1;
        if (nextIdx >= MODULE_META.length) {
          setQuickTourActive(false);
          pushToast("Quick tour complete — explore freely!", "success");
          return "06";
        }
        const nextId = MODULE_META[nextIdx].id;
        setCompletedModules((c) => (c.includes(nextId) ? c : [...c, nextId]));
        return nextId;
      });
    }, 2200);
    return () => clearInterval(timer);
  }, [quickTourActive, pushToast]);

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0];
  const currentMeta =
    MODULE_META.find((m) => m.id === activeModule) ?? MODULE_META[0];

  const updateActiveProject = useCallback(
    (updater: (p: WorkspaceProject) => WorkspaceProject) => {
      setProjects((prev) =>
        prev.map((p) => (p.id === activeProject.id ? updater(p) : p))
      );
    },
    [activeProject.id]
  );

  const selectModule = useCallback((id: ModuleId) => {
    setActiveModule(id);
    setCompletedModules((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const handleNextModule = () => {
    const idx = MODULE_META.findIndex((m) => m.id === activeModule);
    const next = MODULE_META[(idx + 1) % MODULE_META.length];
    selectModule(next.id);
  };

  const handleResetDemo = () => {
    setProjects(INITIAL_WORKSPACE_PROJECTS);
    setActiveProjectId("finflow");
    setActiveModule("01");
    setCompletedModules(["01"]);
    setChannelFilter("All");
    setSearchQuery("");
    setQuickTourActive(false);
    setDismissedConflictBanner(false);
    setDismissedInfoBanner(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    pushToast("Demo workspace reset to defaults.", "info");
  };

  const handleCreateBlankPaste = () => {
    setQuickPasteOpen(true);
  };

  const runAnalyzeFlow = useCallback(
    async (
      rawText: string,
      channel: "WhatsApp" | "Slack" | "Email",
      title: string,
      createNew: boolean
    ) => {
      if (!rawText.trim()) {
        pushToast("Paste at least one sentence from a client chat first.", "warning");
        return;
      }

      const stages = [
        "Indexing C1–Cn…",
        "Extracting with Gemini…",
        "Verifying quotes…",
        "Checking conflicts…",
      ];
      setIsScanning(true);
      setApiNotice(null);
      setScanStage(stages[0]);
      let stepIdx = 0;
      const ticker = setInterval(() => {
        stepIdx = Math.min(stepIdx + 1, stages.length - 1);
        setScanStage(stages[stepIdx]);
      }, 420);

      try {
        const res = await analyzeForWorkspace(rawText, channel, title);
        if (res.notice) setApiNotice(res.notice);
        else setApiNotice(null);

        if (createNew) {
          setProjects((prev) => [res.project, ...prev]);
          setActiveProjectId(res.project.id);
        } else {
          updateActiveProject((p) => ({
            ...res.project,
            id: p.id,
            name: p.name,
            lockedAt: p.lockedAt,
            lockedFingerprint: p.lockedFingerprint,
            replyText: p.replyText,
            diffItems: p.diffItems,
          }));
        }

        setActiveModule("01");
        setCompletedModules((prev) => (prev.includes("01") ? prev : [...prev, "01"]));
        setChannelFilter("All");
        setSearchQuery("");
        setDismissedConflictBanner(false);
        setDismissedInfoBanner(false);

        pushToast(
          res.engine === "api"
            ? `Live Gemini analyzed ${res.project.clauses.length} clauses · ${res.project.quarantined.length} quarantined.`
            : `Demo mode indexed ${res.project.clauses.length} clauses · ${res.project.conflicts.length} conflict(s).`,
          res.engine === "api" ? "success" : "info"
        );
      } finally {
        clearInterval(ticker);
        setIsScanning(false);
        setScanStage("");
      }
    },
    [pushToast, updateActiveProject]
  );

  const handleQuickPasteSubmit = (payload: {
    title: string;
    channel: "WhatsApp" | "Slack" | "Email";
    text: string;
  }) => {
    void runAnalyzeFlow(payload.text, payload.channel, payload.title, true);
  };

  const triggerScanAnimation = (msg: string) => {
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      pushToast(msg, "success");
    }, 1150);
  };

  const handleLockBrief = () => {
    updateActiveProject((p) => ({
      ...p,
      lockedAt: new Date().toISOString(),
      lockedFingerprint: computeBriefFingerprint(p.draftBrief + p.name),
    }));
    pushToast("Brief snapshot v1 locked locally in your browser.", "success");
  };

  const runReplyDiffFlow = useCallback(async () => {
    if (!activeProject.replyText.trim()) {
      pushToast("Paste a client reply first.", "warning");
      return;
    }
    setIsScanning(true);
    setScanStage("Comparing reply quotes…");
    try {
      const res = await diffForWorkspace(activeProject, activeProject.replyText);
      if (res.notice) setApiNotice(res.notice);
      else setApiNotice(null);
      updateActiveProject((p) => ({ ...p, diffItems: res.items }));
      pushToast(
        res.engine === "api"
          ? `Live API detected ${res.items.length} verified reply item(s).`
          : `Local diff detected ${res.items.length} item(s) — awaiting Accept/Reject.`,
        res.engine === "api" ? "success" : "info"
      );
    } finally {
      setIsScanning(false);
      setScanStage("");
    }
  }, [activeProject, pushToast, updateActiveProject]);

  const handleHeaderCTA = async () => {
    if (activeModule === "01") {
      const ch = activeProject.channelsLabel.includes("Slack")
        ? "Slack"
        : activeProject.channelsLabel.includes("Email")
          ? "Email"
          : "WhatsApp";
      await runAnalyzeFlow(activeProject.rawPaste, ch, activeProject.name, false);
    } else if (activeModule === "02") {
      triggerScanAnimation("Re-verified all quotes verbatim against source clauses.");
    } else if (activeModule === "03") {
      triggerScanAnimation(
        `Conflict check complete · ${activeProject.conflicts.length} conflict(s), ${activeProject.gaps.length} expectation gap(s).`
      );
    } else if (activeModule === "04") {
      handleLockBrief();
    } else if (activeModule === "05") {
      const text = activeProject.questions
        .map((q, i) => `${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`)
        .join("\n");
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
      pushToast("Copied ✓ Prioritized questions ready to paste.", "success");
    } else if (activeModule === "06") {
      await runReplyDiffFlow();
    }
  };

  const pendingQtCount = activeProject.quarantined.filter(
    (q) => q.status === "pending"
  ).length;
  const highConflict = activeProject.conflicts.find((c) => c.severity === "high");

  const ctaIcon =
    activeModule === "04" ? (
      <Lock className="h-3.5 w-3.5" />
    ) : activeModule === "05" ? (
      <Copy className="h-3.5 w-3.5" />
    ) : activeModule === "02" ? (
      <ShieldCheck className="h-3.5 w-3.5" />
    ) : (
      <Sparkles className="h-3.5 w-3.5" />
    );

  return (
    <div className="flex min-h-screen w-full bg-[var(--surface-inner)] text-[#0F172A]">
      {/* Persistent Left Sidebar */}
      <WorkspaceSidebar
        projects={projects}
        activeProject={activeProject}
        activeModule={activeModule}
        completedModules={completedModules}
        onSelectProject={(id) => {
          setActiveProjectId(id);
          setDismissedConflictBanner(false);
          setDismissedInfoBanner(false);
        }}
        onCreateBlankPaste={handleCreateBlankPaste}
        onSelectModule={selectModule}
        onResetDemo={handleResetDemo}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky 60px Top Bar */}
        <WorkspaceTopbar
          projectName={activeProject.name}
          activeModule={activeModule}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          conflicts={activeProject.conflicts}
          onJumpToConflicts={() => selectModule("03")}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          backendStatus={backendStatus}
          onRefreshHealth={() => void refreshHealth()}
        />

        {/* Scrollable Main Canvas */}
        <div className="mx-auto w-full max-w-[1220px] flex-1 space-y-5 px-4 py-5 sm:px-6 lg:px-8">
          {/* Guided Demo & Source Switcher Banner */}
          <GuidedDemoBanner
            project={activeProject}
            channelFilter={channelFilter}
            onChangeChannel={setChannelFilter}
            activeModule={activeModule}
            completedModules={completedModules}
            onNextModule={handleNextModule}
            onStartQuickTour={() => {
              setActiveModule("01");
              setQuickTourActive((v) => !v);
            }}
            quickTourActive={quickTourActive}
            onResetDemo={handleResetDemo}
          />

          {/* Module Header */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#2563EB] ">
                  <span className="h-2 w-2 rounded-full bg-[#2563EB] " />
                  Module {currentMeta.id} / 06
                </span>
                <span className="rounded-full border border-[#E2DFD7] bg-white px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[#64748B] ">
                  {activeProject.isCustom ? "Custom Paste" : "Demo Data"}
                </span>
              </div>
              <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.04em] text-[#0F172A] ">
                {currentMeta.title}
              </h1>
              <p className="mt-1 text-[13.5px] text-[#64748B] ">
                {currentMeta.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeModule === "01" && (
                <button
                  type="button"
                  onClick={() => setQuickPasteOpen(true)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#2563EB]/35 bg-white px-4 py-2.5 text-[13px] font-semibold text-[#1E3A8A] shadow-sm transition hover:border-[#2563EB] hover:bg-[#EFF6FF] "
                >
                  <Plus className="h-4 w-4" />
                  Paste chat
                </button>
              )}

              <button
                type="button"
                disabled={isScanning}
                onClick={() => void handleHeaderCTA()}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#2563EB] px-5 py-2.5 text-[13px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(37,99,235,0.6)] transition hover:bg-[#1D4ED8] disabled:opacity-65"
              >
                {isScanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {scanStage || "Scanning…"}
                  </>
                ) : (
                  <>
                    {ctaIcon}
                    {currentMeta.ctaLabel}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Honest inline Backend / Fallback Status Notice */}
          <div className="space-y-2">
            {apiNotice && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/75 bg-[#FFFBEB] px-4 py-2.5 text-xs text-amber-950">
                <span className="inline-flex items-center gap-2 font-medium">
                  <Info className="h-4 w-4 shrink-0 text-[#D97706]" />
                  <span>{apiNotice}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setApiNotice(null)}
                  aria-label="Dismiss status notice"
                  className="rounded p-0.5 text-amber-700 hover:bg-amber-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {highConflict && !dismissedConflictBanner && activeModule !== "03" && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-[#FFF1F2] px-4 py-2.5 text-xs ">
                <span className="inline-flex items-center gap-2 font-medium text-rose-900 ">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 " />
                  <span>
                    <strong>1 high-severity conflict detected:</strong> “{highConflict.leftTerm}” + “{highConflict.rightTerm}”
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => selectModule("03")}
                    className="font-semibold text-rose-700 underline-offset-2 hover:underline "
                  >
                    Inspect conflict →
                  </button>
                  <button
                    type="button"
                    onClick={() => setDismissedConflictBanner(true)}
                    aria-label="Dismiss alert"
                    className="rounded p-0.5 text-rose-500 hover:bg-rose-100 "
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {pendingQtCount > 0 && !dismissedInfoBanner && activeModule !== "02" && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-[#EFF6FF] px-4 py-2.5 text-xs ">
                <span className="inline-flex items-center gap-2 font-medium text-[#1E3A8A] ">
                  <Info className="h-4 w-4 shrink-0 text-[#2563EB] " />
                  <span>
                    {pendingQtCount} claim{pendingQtCount === 1 ? "" : "s"} failed exact quote verification and stay outside your brief.
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => selectModule("02")}
                    className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline "
                  >
                    Open Quarantine
                    <ArrowRight className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDismissedInfoBanner(true)}
                    aria-label="Dismiss info banner"
                    className="rounded p-0.5 text-[#2563EB] hover:bg-blue-100 "
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Active Module Body */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeProject.id}-${activeModule}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="pb-10"
            >
              {activeModule === "01" && (
                <IntakeModule
                  project={activeProject}
                  channelFilter={channelFilter}
                  searchQuery={searchQuery}
                  onUpdateRawPaste={(text) =>
                    updateActiveProject((p) => ({ ...p, rawPaste: text }))
                  }
                  onAnalyzeCustom={(text, ch) => {
                    void runAnalyzeFlow(text, ch, activeProject.name, false);
                  }}
                />
              )}

              {activeModule === "02" && (
                <QuarantineModule
                  project={activeProject}
                  searchQuery={searchQuery}
                  onReject={(id) => {
                    updateActiveProject((p) => ({
                      ...p,
                      quarantined: p.quarantined.map((q) =>
                        q.id === id ? { ...q, status: "rejected" } : q
                      ),
                    }));
                    pushToast(`${id} rejected and kept out of Draft Brief.`, "info");
                  }}
                  onAttachQuote={(id, quote) => {
                    updateActiveProject((p) => {
                      const target = p.quarantined.find((q) => q.id === id);
                      if (!target) return p;
                      return {
                        ...p,
                        quarantined: p.quarantined.map((q) =>
                          q.id === id
                            ? { ...q, status: "attached", attachedQuote: quote }
                            : q
                        ),
                        deliverables: [
                          ...p.deliverables,
                          {
                            id: `d-qt-${Date.now()}`,
                            text: `${target.summary} (verified quote attached)`,
                            checked: true,
                            clauseId: target.claimedClauseId,
                          },
                        ],
                      };
                    });
                    pushToast(`Attached quote to ${id} and moved to Deliverables.`, "success");
                  }}
                />
              )}

              {activeModule === "03" && (
                <GapsModule project={activeProject} searchQuery={searchQuery} />
              )}

              {activeModule === "04" && (
                <DraftBriefModule
                  project={activeProject}
                  onUpdateBrief={(text) =>
                    updateActiveProject((p) => ({ ...p, draftBrief: text }))
                  }
                  onToggleDeliverable={(id) =>
                    updateActiveProject((p) => ({
                      ...p,
                      deliverables: p.deliverables.map((d) =>
                        d.id === id ? { ...d, checked: !d.checked } : d
                      ),
                    }))
                  }
                  onAddDeliverable={(text) => {
                    updateActiveProject((p) => ({
                      ...p,
                      deliverables: [
                        ...p.deliverables,
                        { id: `d-${Date.now()}`, text, checked: true, clauseId: null },
                      ],
                    }));
                    pushToast("Deliverable added.", "success");
                  }}
                  onRemoveDeliverable={(id) =>
                    updateActiveProject((p) => ({
                      ...p,
                      deliverables: p.deliverables.filter((d) => d.id !== id),
                    }))
                  }
                  onLockBrief={handleLockBrief}
                />
              )}

              {activeModule === "05" && (
                <QuestionsModule project={activeProject} searchQuery={searchQuery} />
              )}

              {activeModule === "06" && (
                <ScopeLockModule
                  project={activeProject}
                  searchQuery={searchQuery}
                  onUpdateReplyText={(text) =>
                    updateActiveProject((p) => ({ ...p, replyText: text }))
                  }
                  onCompareReply={() => {
                    void runReplyDiffFlow();
                  }}
                  onLockBrief={handleLockBrief}
                  onDecideDiff={(diffId, decision: WorkspaceDiffItem["decision"]) => {
                    updateActiveProject((p) => ({
                      ...p,
                      diffItems: p.diffItems.map((d) =>
                        d.id === diffId ? { ...d, decision } : d
                      ),
                    }));
                    pushToast(
                      decision === "accepted"
                        ? "Change accepted into Updated Brief."
                        : decision === "rejected"
                          ? "Change rejected and excluded."
                          : "Reset to pending review.",
                      decision === "accepted" ? "success" : "info"
                    );
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      {/* Quick Paste Slide-Over Drawer */}
      <QuickPasteDrawer
        open={quickPasteOpen}
        onClose={() => setQuickPasteOpen(false)}
        onSubmit={handleQuickPasteSubmit}
      />
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface-inner)] font-mono text-xs text-[#64748B]">
          Loading BriefReady Workspace…
        </div>
      }
    >
      <WorkspaceShellInner />
    </Suspense>
  );
}
