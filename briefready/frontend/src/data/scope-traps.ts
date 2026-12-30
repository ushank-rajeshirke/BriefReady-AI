export type TrapCategory =
  | "VAGUE"
  | "CONFLICT"
  | "MISSING"
  | "CREEP"
  | "UNVERIFIED";

export type CatchModule = "Parse" | "Verify" | "Probe" | "Lock";

export type TrapStatusPill =
  | "QUARANTINED"
  | "CONFLICT ALERT"
  | "PROBE QUESTION"
  | "CREEP FLAGGED";

export interface ScopeTrap {
  id: string;
  number: string;
  title: string;
  category: TrapCategory;
  caughtBy: CatchModule;
  moduleCode: "P" | "V" | "R" | "L";
  channel: "WhatsApp" | "Slack" | "Email" | "Post-Lock Reply";
  sender: string;
  rawBefore: string;
  riskyPhrase: string;
  rawAfter: string;
  annotation: string;
  statusPill: TrapStatusPill;
  clauseLabel: string;
  riskBlock:
    | {
        mode: "interpretations";
        heading: string;
        optionA: string;
        optionB: string;
      }
    | {
        mode: "conflict";
        heading: string;
        leftTerm: string;
        rightTerm: string;
        explanation: string;
      }
    | {
        mode: "diff";
        heading: string;
        beforeLabel: string;
        beforeValue: string;
        afterLabel: string;
        afterValue: string;
      }
    | {
        mode: "quarantine";
        heading: string;
        claimed: string;
        reason: string;
        explanation: string;
      };
  clientQuestion: string;
  workspaceCaseId: string;
}

export const CATEGORY_META: Record<
  TrapCategory,
  {
    color: string;
    softBg: string;
    softText: string;
    border: string;
    tabHex: string;
  }
> = {
  VAGUE: {
    color: "#2F6FF0",
    softBg: "rgba(47, 111, 240, 0.12)",
    softText: "#2563EB",
    border: "rgba(47, 111, 240, 0.35)",
    tabHex: "#2F6FF0",
  },
  CONFLICT: {
    color: "#F97316",
    softBg: "rgba(249, 115, 22, 0.12)",
    softText: "#EA580C",
    border: "rgba(249, 115, 22, 0.38)",
    tabHex: "#F97316",
  },
  MISSING: {
    color: "#06B6D4",
    softBg: "rgba(6, 182, 212, 0.12)",
    softText: "#0891B2",
    border: "rgba(6, 182, 212, 0.38)",
    tabHex: "#06B6D4",
  },
  CREEP: {
    color: "#1E3A8A",
    softBg: "rgba(30, 58, 138, 0.12)",
    softText: "#1E3A8A",
    border: "rgba(30, 58, 138, 0.35)",
    tabHex: "#1E3A8A",
  },
  UNVERIFIED: {
    color: "#EF4444",
    softBg: "rgba(239, 68, 68, 0.12)",
    softText: "#DC2626",
    border: "rgba(239, 68, 68, 0.38)",
    tabHex: "#EF4444",
  },
};

export const FILTER_OPTIONS: Array<"ALL" | TrapCategory> = [
  "ALL",
  "VAGUE",
  "CONFLICT",
  "MISSING",
  "CREEP",
  "UNVERIFIED",
];

export const SCOPE_TRAPS: ScopeTrap[] = [
  {
    id: "T01",
    number: "01",
    title: 'The "Make It Modern" Trap',
    category: "VAGUE",
    caughtBy: "Probe",
    moduleCode: "R",
    channel: "WhatsApp",
    sender: "Maya · Studio Client",
    rawBefore: "Keep the layout super clean and ",
    riskyPhrase: "make it modern, like Apple",
    rawAfter: ".",
    annotation: "means what?",
    statusPill: "PROBE QUESTION",
    clauseLabel: "C3",
    riskBlock: {
      mode: "interpretations",
      heading: "Two unconfirmed interpretations",
      optionA:
        "Minimalist typography-led layout with generous whitespace and off-the-shelf components.",
      optionB:
        "Bespoke art direction, scroll-choreographed animations, custom 3D visuals, and motion polish.",
    },
    clientQuestion:
      "Could you share 2–3 reference websites that capture the exact 'modern' look and level of motion you have in mind?",
    workspaceCaseId: "case-01",
  },
  {
    id: "T02",
    number: "02",
    title: "Simple + Payments",
    category: "CONFLICT",
    caughtBy: "Probe",
    moduleCode: "R",
    channel: "Email",
    sender: "Flour & Crumb Bakery",
    rawBefore: "Just a ",
    riskyPhrase: "simple landing page with checkout",
    rawAfter: " ready by next week.",
    annotation: "conflict!",
    statusPill: "CONFLICT ALERT",
    clauseLabel: "C1 & C2",
    riskBlock: {
      mode: "conflict",
      heading: "Conflict Rule: simple_plus_payments",
      leftTerm: "simple landing page",
      rightTerm: "checkout / payments",
      explanation:
        "Checkout introduces webhook verification, failed-payment recovery, taxes, refunds, and compliance QA — far beyond a static page.",
    },
    clientQuestion:
      "Can payments start as a hosted Stripe payment link, or do you need a full on-site cart with taxes, refunds, and order receipts?",
    workspaceCaseId: "case-01",
  },
  {
    id: "T03",
    number: "03",
    title: "ASAP Full Build",
    category: "CONFLICT",
    caughtBy: "Probe",
    moduleCode: "R",
    channel: "Slack",
    sender: "#new-build · Noah K.",
    rawBefore: "",
    riskyPhrase: "Need it ASAP—just auth, admin, and mobile app",
    rawAfter: " before our demo.",
    annotation: "conflict!",
    statusPill: "CONFLICT ALERT",
    clauseLabel: "C1 & C2",
    riskBlock: {
      mode: "conflict",
      heading: "Conflict Rule: urgent_timeline_plus_complex_scope",
      leftTerm: "Need it ASAP",
      rightTerm: "auth + admin + mobile app",
      explanation:
        "Shipping authentication, multi-role admin screens, and mobile builds simultaneously conflicts with an accelerated launch timeline.",
    },
    clientQuestion:
      "What is the hard calendar date for your demo, and which single core flow must be live first while the rest moves to Phase 2?",
    workspaceCaseId: "case-03",
  },
  {
    id: "T04",
    number: "04",
    title: "The Silent Assumption",
    category: "UNVERIFIED",
    caughtBy: "Verify",
    moduleCode: "V",
    channel: "Email",
    sender: "AI Draft Intercept",
    rawBefore: "AI summary claimed: ",
    riskyPhrase: '"Dark mode included"',
    rawAfter: " with zero matching client quote.",
    annotation: "no quote!",
    statusPill: "QUARANTINED",
    clauseLabel: "QT-1",
    riskBlock: {
      mode: "quarantine",
      heading: "Blocked by deterministic verifier",
      claimed: "Add full dark-mode theme toggle across all pages",
      reason: "quote_not_in_clause",
      explanation:
        "The cited quote did not exist verbatim in any source clause. BriefReady quarantines the claim before it silently inflates your quote.",
    },
    clientQuestion:
      "Before finalizing scope, do you want a light-only launch or should a full dark-mode theme be included and quoted separately?",
    workspaceCaseId: "case-06",
  },
  {
    id: "T05",
    number: "05",
    title: "Missing Payment Gateway",
    category: "MISSING",
    caughtBy: "Probe",
    moduleCode: "R",
    channel: "WhatsApp",
    sender: "Aarav · Local Roasters",
    rawBefore: "Customers should ",
    riskyPhrase: "accept online payments",
    rawAfter: " right after choosing a pack.",
    annotation: "which one?",
    statusPill: "PROBE QUESTION",
    clauseLabel: "No clause",
    riskBlock: {
      mode: "interpretations",
      heading: "Gateway & payout details omitted",
      optionA:
        "Stripe Checkout / Payment Link with international cards and Apple Pay.",
      optionB:
        "Razorpay / PayPal integration with local UPI, GST invoices, and manual refund flows.",
    },
    clientQuestion:
      "Which payment gateway do you already have an account with (Stripe, Razorpay, or PayPal), and do you need recurring billing or one-time payments only?",
    workspaceCaseId: "case-01",
  },
  {
    id: "T06",
    number: "06",
    title: 'The "One Quick Tweak"',
    category: "CREEP",
    caughtBy: "Lock",
    moduleCode: "L",
    channel: "Post-Lock Reply",
    sender: "Rohan · Apex Advisory",
    rawBefore: "Looks great! ",
    riskyPhrase: "Can you also add a blog and multi-language?",
    rawAfter: " before Monday.",
    annotation: "new scope!",
    statusPill: "CREEP FLAGGED",
    clauseLabel: "RC1",
    riskBlock: {
      mode: "diff",
      heading: "Locked v1 vs. Client Reply",
      beforeLabel: "Locked v1 Baseline",
      beforeValue: "Single-page English consulting website (zero CMS or i18n).",
      afterLabel: "Incoming Reply Addition",
      afterValue: "Dynamic blog system + multi-language translation routing.",
    },
    clientQuestion:
      "Adding a blog and multi-language support expands beyond our locked v1 brief — would you like a separate Phase 2 quote for those two items?",
    workspaceCaseId: "case-05",
  },
  {
    id: "T07",
    number: "07",
    title: "Who Writes the Copy?",
    category: "MISSING",
    caughtBy: "Probe",
    moduleCode: "R",
    channel: "Email",
    sender: "Elena · Northstar Ops",
    rawBefore: "Let's start Monday, ",
    riskyPhrase: "I'll send details later",
    rawAfter: " once we kick off.",
    annotation: "no owner!",
    statusPill: "PROBE QUESTION",
    clauseLabel: "No clause",
    riskBlock: {
      mode: "interpretations",
      heading: "Missing asset & content ownership",
      optionA:
        "Client supplies final copywriting, licensed photography, privacy policy, and brand logos.",
      optionB:
        "Developer/designer handles copywriting, stock sourcing, and legal templates inside the fee.",
    },
    clientQuestion:
      "Will your team provide final website copy, images, and legal pages by kickoff, or should copy and asset sourcing be quoted separately?",
    workspaceCaseId: "case-04",
  },
  {
    id: "T08",
    number: "08",
    title: 'The "Easy Admin Panel"',
    category: "VAGUE",
    caughtBy: "Probe",
    moduleCode: "R",
    channel: "Slack",
    sender: "#product · Tessa N.",
    rawBefore: "I just need ",
    riskyPhrase: "a small place where I can edit stuff",
    rawAfter: " myself.",
    annotation: "means what?",
    statusPill: "PROBE QUESTION",
    clauseLabel: "C2",
    riskBlock: {
      mode: "interpretations",
      heading: "Two unconfirmed interpretations",
      optionA:
        "Lightweight headless CMS setup (Sanity / Notion embed) with structured text fields.",
      optionB:
        "Custom authenticated admin dashboard with CRUD tables, role permissions, and image uploads.",
    },
    clientQuestion:
      "Which exact pieces of content do you need to edit yourself — would a hosted CMS work, or do you need a custom admin dashboard?",
    workspaceCaseId: "case-03",
  },
  {
    id: "T09",
    number: "09",
    title: "Changed Deadline Mid-Chat",
    category: "CREEP",
    caughtBy: "Lock",
    moduleCode: "L",
    channel: "Post-Lock Reply",
    sender: "Devon · RentNest",
    rawBefore: "Small update — our event moved up, ",
    riskyPhrase: "need it live by Friday",
    rawAfter: " instead.",
    annotation: "timeline shift!",
    statusPill: "CREEP FLAGGED",
    clauseLabel: "RC2",
    riskBlock: {
      mode: "diff",
      heading: "Locked v1 vs. Client Reply",
      beforeLabel: "Approved v1 Timeline",
      beforeValue: "4-week delivery schedule with 2 review milestones.",
      afterLabel: "Reply Proposal",
      afterValue: "Compressed launch deadline: live by this Friday.",
    },
    clientQuestion:
      "Moving launch up from 4 weeks to Friday requires a smaller launch slice or rush fee — which core screens are strictly needed for Friday?",
    workspaceCaseId: "case-02",
  },
  {
    id: "T10",
    number: "10",
    title: "Low Budget, SaaS Scope",
    category: "CONFLICT",
    caughtBy: "Probe",
    moduleCode: "R",
    channel: "Email",
    sender: "Liam · Early Founder",
    rawBefore: "Working on a ",
    riskyPhrase: "tight budget for real-time sync, roles, and billing",
    rawAfter: ".",
    annotation: "conflict!",
    statusPill: "CONFLICT ALERT",
    clauseLabel: "C1",
    riskBlock: {
      mode: "conflict",
      heading: "Conflict Rule: low_budget_plus_complex_scope",
      leftTerm: "tight budget",
      rightTerm: "real-time sync + roles + billing",
      explanation:
        "Combining live collaborative sync, multi-role permissions, and subscription billing demands full-stack engineering incompatible with a micro budget.",
    },
    clientQuestion:
      "To stay inside your target budget, which 1–2 core features should ship in v1 so we can phase sync, roles, and billing later?",
    workspaceCaseId: "case-02",
  },
];
