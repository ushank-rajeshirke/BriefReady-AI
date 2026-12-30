export type PedestalModuleId = "parse" | "check" | "probe" | "lock";

export interface PedestalModuleSpec {
  id: PedestalModuleId;
  beatIndex: 0 | 1 | 2 | 3;
  code: string;
  shortLabel: string;
  name: string;
  caption: string;
  calloutTitle: string;
  calloutCopy: string;
  metricLabel: string;
  metricValue: string;
  href: string;
  ctaLabel: string;
  accent: string;
  /** Target scroll progress (0..1) inside the 420vh container for this beat */
  beatProgress: number;
  /** 3D position on the circular Clarity Pedestal (y sits on pedestal top surface 0.16) */
  position: [number, number, number];
  /** Anchor offset relative to module position where 1px elbow connector attaches */
  anchorOffset: [number, number, number];
  /** Close-up camera target & position when this station is active/inspected */
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  /** Which side of the center stage the callout card floats cleanly on */
  calloutSide: "left" | "right";
}

export const PEDESTAL_MODULES: PedestalModuleSpec[] = [
  {
    id: "parse",
    beatIndex: 0,
    code: "SCAN · 01",
    shortLabel: "Scan",
    name: "Clause Slicer",
    caption: "Splits messy chats into numbered clauses.",
    calloutTitle: "Clause Slicer",
    calloutCopy:
      "Slices incoming WhatsApp, Slack, or email bubbles into immutable C1–C3 blocks with exact character offsets.",
    metricLabel: "TRACE",
    metricValue: "100% Verbatim",
    href: "/workspace",
    ctaLabel: "Try in Workspace",
    accent: "#2563EB",
    beatProgress: 0.12,
    position: [-1.85, 0.16, 0.92],
    anchorOffset: [0, 1.15, 0],
    cameraPos: [-3.65, 2.55, 5.45],
    cameraTarget: [-1.5, 0.58, 0.65],
    calloutSide: "right",
  },
  {
    id: "check",
    beatIndex: 1,
    code: "VERIFY · 02",
    shortLabel: "Verify",
    name: "Verification Ring",
    caption: "Checks every claim against its exact clause.",
    calloutTitle: "Quote Verification Gate",
    calloutCopy:
      "Passes every numbered block through a frosted glass ring — verified claims turn emerald with a checkmark; unsupported ones are held back.",
    metricLabel: "GUARDRAIL",
    metricValue: "0 Silent Guesses",
    href: "/workspace?tab=quarantine",
    ctaLabel: "Inspect Quarantine",
    accent: "#10B981",
    beatProgress: 0.37,
    position: [-0.95, 0.16, -1.52],
    anchorOffset: [0, 1.24, 0],
    cameraPos: [-2.85, 2.65, 3.35],
    cameraTarget: [-0.85, 0.68, -1.3],
    calloutSide: "right",
  },
  {
    id: "probe",
    beatIndex: 2,
    code: "FIND GAPS · 03",
    shortLabel: "Find Gaps",
    name: "Clarity Radar",
    caption: "Surfaces missing details before kickoff.",
    calloutTitle: "Gap Radar & Questions",
    calloutCopy:
      "Expanding cyan radar pulses detect missing scope slots and vague phrasing, generating sharp client questions before quoting.",
    metricLabel: "DETECTION",
    metricValue: "10 Conflict Rules",
    href: "/workspace?tab=gaps",
    ctaLabel: "View Gap Cards",
    accent: "#06B6D4",
    beatProgress: 0.62,
    position: [1.3, 0.16, -1.32],
    anchorOffset: [0, 1.18, 0],
    cameraPos: [3.45, 2.75, 3.2],
    cameraTarget: [1.1, 0.66, -1.1],
    calloutSide: "left",
  },
  {
    id: "lock",
    beatIndex: 3,
    code: "LOCK · 04",
    shortLabel: "Lock",
    name: "Scope Stamp",
    caption: "Freezes v1. Late asks become change requests.",
    calloutTitle: "Scope-Lock & Diff",
    calloutCopy:
      "Stacks verified clauses, stamps v1 Locked, and bounces late “can you also add…” asks onto the Change Request rail.",
    metricLabel: "CONTROL",
    metricValue: "Accept / Reject",
    href: "/scope-lock",
    ctaLabel: "Open Scope Lock",
    accent: "#1E3A8A",
    beatProgress: 0.89,
    position: [1.8, 0.16, 0.92],
    anchorOffset: [0, 1.32, 0],
    cameraPos: [4.25, 2.55, 5.2],
    cameraTarget: [1.62, 0.65, 0.72],
    calloutSide: "left",
  },
];

export const OVERVIEW_CAMERA_POS: [number, number, number] = [0, 3.85, 9.55];
export const OVERVIEW_CAMERA_TARGET: [number, number, number] = [0, 0.2, 0];

/** Deterministic idle funnel bubble list (zero Math.random during render!) */
export const IDLE_FUNNEL_BUBBLES = [
  { id: "fb-1", text: "Make it modern", startX: -48, startY: -36, delay: 0, dur: 5.6 },
  { id: "fb-2", text: "Simple checkout", startX: -38, startY: 22, delay: 1.4, dur: 5.2 },
  { id: "fb-3", text: "Send by Fri", startX: 40, startY: -34, delay: 2.8, dur: 6.0 },
  { id: "fb-4", text: "Logo tweak?", startX: 42, startY: 16, delay: 4.1, dur: 5.8 },
] as const;

export function getModuleById(
  id: PedestalModuleId | null
): PedestalModuleSpec | undefined {
  if (!id) return undefined;
  return PEDESTAL_MODULES.find((m) => m.id === id);
}

export function getModuleByBeat(beat: number): PedestalModuleSpec {
  const clamped = Math.max(0, Math.min(3, Math.floor(beat)));
  return PEDESTAL_MODULES[clamped];
}
