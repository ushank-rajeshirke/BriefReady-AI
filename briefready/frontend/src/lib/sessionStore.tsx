"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { computeBriefFingerprint } from "./mockEngine";
import type {
  AnalyzeResponse,
  DiffDecision,
  DiffResponse,
  LockedBriefSnapshot,
  RequirementItem,
  SourceChannel,
} from "./types";

export interface ToastMessage {
  id: string;
  message: string;
  tone?: "info" | "success" | "warning";
}

interface SessionContextValue {
  motionPaused: boolean;
  toggleMotionPaused: () => void;
  toasts: ToastMessage[];
  pushToast: (message: string, tone?: ToastMessage["tone"]) => void;
  dismissToast: (id: string) => void;

  // Workspace state (ephemeral in memory; locked brief snapshot persisted in localStorage)
  analysis: AnalyzeResponse | null;
  setAnalysis: React.Dispatch<React.SetStateAction<AnalyzeResponse | null>>;
  draftBriefText: string;
  setDraftBriefText: React.Dispatch<React.SetStateAction<string>>;
  pendingWorkspaceText: { text: string; channel: SourceChannel; title?: string } | null;
  setPendingWorkspaceText: React.Dispatch<
    React.SetStateAction<{ text: string; channel: SourceChannel; title?: string } | null>
  >;
  dismissQuarantinedItem: (id: string) => void;
  restoreQuarantinedItem: (id: string, verifiedQuote: string) => void;

  // Scope-Lock state
  lockedBrief: LockedBriefSnapshot | null;
  lockBriefSnapshot: (
    title: string,
    briefText: string,
    sampleReply?: string
  ) => LockedBriefSnapshot | null;
  setLockedBrief: React.Dispatch<React.SetStateAction<LockedBriefSnapshot | null>>;
  diffResult: DiffResponse | null;
  setDiffResult: React.Dispatch<React.SetStateAction<DiffResponse | null>>;
  updateDiffDecision: (diffId: string, decision: DiffDecision) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);
const LOCKED_BRIEF_KEY = "briefready_locked_brief_v1";

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [motionPaused, setMotionPaused] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [draftBriefText, setDraftBriefText] = useState("");
  const [pendingWorkspaceText, setPendingWorkspaceText] = useState<{
    text: string;
    channel: SourceChannel;
    title?: string;
  } | null>(null);
  const [lockedBrief, setLockedBrief] = useState<LockedBriefSnapshot | null>(null);
  const [diffResult, setDiffResult] = useState<DiffResponse | null>(null);
  const toastCounter = useRef(0);

  // Clear any legacy dark mode state and hydrate locked brief snapshot cleanly
  useEffect(() => {
    try {
      document.documentElement.classList.remove("dark");
      localStorage.removeItem("briefready_theme");
      const savedBrief = localStorage.getItem(LOCKED_BRIEF_KEY);
      if (savedBrief) {
        setLockedBrief(JSON.parse(savedBrief) as LockedBriefSnapshot);
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("motion-paused", motionPaused);
  }, [motionPaused]);

  const toggleMotionPaused = useCallback(() => {
    setMotionPaused((prev) => !prev);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastMessage["tone"] = "success") => {
      toastCounter.current += 1;
      const id = `toast-${toastCounter.current}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const dismissQuarantinedItem = useCallback((id: string) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        quarantined: prev.quarantined.map((q) =>
          q.id === id ? { ...q, resolution: "dismissed" } : q
        ),
      };
    });
  }, []);

  const restoreQuarantinedItem = useCallback((id: string, verifiedQuote: string) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      const target = prev.quarantined.find((q) => q.id === id);
      if (!target) return prev;

      const restoredReq: RequirementItem = {
        id: `R${prev.requirements.length + 1}`,
        category: target.item.category ?? "feature",
        summary: target.item.summary,
        status: "Confirmed",
        clause_id: target.clause_id,
        quote: verifiedQuote.trim() || target.quote,
        match_type: "human_verified",
        quote_span: null,
        origin: "restored",
      };

      return {
        ...prev,
        requirements: [restoredReq, ...prev.requirements],
        deliverables: [
          ...prev.deliverables,
          {
            id: `DEL-${prev.deliverables.length + 1}`,
            text: restoredReq.summary,
            checked: true,
            clause_id: restoredReq.clause_id,
          },
        ],
        quarantined: prev.quarantined.map((q) =>
          q.id === id ? { ...q, resolution: "restored" } : q
        ),
      };
    });
  }, []);

  const lockBriefSnapshot = useCallback(
    (title: string, briefText: string, sampleReply?: string) => {
      if (!analysis) return null;
      const snapshot: LockedBriefSnapshot = {
        version: "v1",
        fingerprint: computeBriefFingerprint(analysis.raw_text + briefText),
        title,
        channel: analysis.channel,
        locked_at: new Date().toISOString(),
        raw_text: analysis.raw_text,
        clauses: analysis.clauses,
        requirements: analysis.requirements,
        open_questions: [
          ...analysis.conflicts.map((c, idx) => ({
            id: `CQ-${idx + 1}`,
            clause_id: c.clause_ids[0] ?? null,
            phrase: c.title,
            question: c.suggested_question,
            priority: c.severity,
          })),
          ...analysis.expectation_gaps.map((g) => ({
            id: g.id,
            clause_id: g.clause_id,
            phrase: g.phrase,
            question: g.question,
            priority: g.priority ?? "medium",
          })),
        ],
        deliverables: analysis.deliverables,
        brief_summary: briefText,
        sample_reply: sampleReply,
      };
      setLockedBrief(snapshot);
      setDiffResult(null);
      try {
        localStorage.setItem(LOCKED_BRIEF_KEY, JSON.stringify(snapshot));
      } catch {
        // Ignore storage errors
      }
      return snapshot;
    },
    [analysis]
  );

  const updateDiffDecision = useCallback(
    (diffId: string, decision: DiffDecision) => {
      setDiffResult((prev) => {
        if (!prev) return prev;
        const nextItems = prev.diff_items.map((item) =>
          item.id === diffId ? { ...item, decision } : item
        );
        return {
          ...prev,
          diff_items: nextItems,
          answered: nextItems.filter((i) => i.category === "answered"),
          new: nextItems.filter((i) => i.category === "new"),
          changed: nextItems.filter((i) => i.category === "changed"),
        };
      });
    },
    []
  );

  return (
    <SessionContext.Provider
      value={{
        motionPaused,
        toggleMotionPaused,
        toasts,
        pushToast,
        dismissToast,
        analysis,
        setAnalysis,
        draftBriefText,
        setDraftBriefText,
        pendingWorkspaceText,
        setPendingWorkspaceText,
        dismissQuarantinedItem,
        restoreQuarantinedItem,
        lockedBrief,
        lockBriefSnapshot,
        setLockedBrief,
        diffResult,
        setDiffResult,
        updateDiffDecision,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession must be used inside SessionProvider");
  }
  return ctx;
}
