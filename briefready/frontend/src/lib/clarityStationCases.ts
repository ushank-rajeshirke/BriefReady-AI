export interface StationClause {
  id: "C1" | "C2" | "C3" | "C4";
  text: string;
  verifiedLabel?: string;
  status: "verified" | "unclear" | "conflict";
}

export interface StationIssue {
  id: string;
  number: "01" | "02" | "03";
  title: string;
  badge: string;
  tone: "gap" | "missing" | "alert";
  targetStep: 0 | 1 | 2 | 3;
  highlightClauseId?: "C1" | "C2" | "C3" | "C4";
}

export interface StationCase {
  id: string;
  number: string;
  shortTitle: string;
  channel: "WhatsApp" | "Email" | "Slack";
  sender: string;
  rawText: string;
  clauses: StationClause[];
  missingSlotLabel: string;
  conflictChipLabel: string;
  issues: [StationIssue, StationIssue, StationIssue];
  logs: {
    step1: string[];
    step2: string[];
    step3: string[];
    step4: string[];
  };
  summaryBullets: string[];
}

export const STATION_CASES: StationCase[] = [
  {
    id: "case-wa-launch",
    number: "01",
    shortTitle: "WhatsApp Launch",
    channel: "WhatsApp",
    sender: "Maya · Flour & Crumb",
    rawText:
      "Hey! Need a simple bakery website ASAP so customers can pay right on the site. Make it feel modern and clean, and easy to update later.",
    clauses: [
      { id: "C1", text: "Need a simple bakery website ASAP", status: "unclear" },
      {
        id: "C2",
        text: "customers can pay right on the site",
        verifiedLabel: "C2 · Verified",
        status: "verified",
      },
      { id: "C3", text: "Make it feel modern and clean", status: "unclear" },
      {
        id: "C4",
        text: "simple scope + online payments",
        status: "conflict",
      },
    ],
    missingSlotLabel: "Which payment methods?",
    conflictChipLabel: "Conflict · Simple vs. Payments",
    issues: [
      {
        id: "i1",
        number: "01",
        title: 'Vague timeline ("ASAP")',
        badge: "C1 · GAP",
        tone: "gap",
        targetStep: 2,
        highlightClauseId: "C1",
      },
      {
        id: "i2",
        number: "02",
        title: "Missing payment method",
        badge: "No clause · MISSING",
        tone: "missing",
        targetStep: 2,
      },
      {
        id: "i3",
        number: "03",
        title: '"Simple" vs. payments',
        badge: "C2 & C4 · ALERT",
        tone: "alert",
        targetStep: 2,
        highlightClauseId: "C4",
      },
    ],
    logs: {
      step1: [
        "01 · Splitting chat into 4 clauses",
        "01 · Indexed C1–C4 with exact spans",
      ],
      step2: [
        "02 · C2 quote verified against source",
        "02 · Unsourced claims held back",
      ],
      step3: [
        "03 · Flagged vague term: 'ASAP'",
        "03 · Missing: payment methods",
        "03 · Conflict: 'simple' + payments",
      ],
      step4: [
        "04 · Client questions queued (3)",
        "04 · Brief v1 locked by you",
      ],
    },
    summaryBullets: [
      "Bakery storefront with hosted payment flow",
      "Clarify exact launch date before sprint",
      "Confirm Stripe vs. Razorpay & copy owner",
    ],
  },
  {
    id: "case-ecom-email",
    number: "02",
    shortTitle: "E-commerce Email",
    channel: "Email",
    sender: "Elena · Northstar Goods",
    rawText:
      "We want a fixed-price store redesign that looks premium. Cover home, shop, product pages, etc., with unlimited tweaks along the way.",
    clauses: [
      {
        id: "C1",
        text: "fixed-price store redesign",
        verifiedLabel: "C1 · Verified",
        status: "verified",
      },
      { id: "C2", text: "looks premium across all screens", status: "unclear" },
      {
        id: "C3",
        text: "home, shop, product pages, etc.",
        status: "unclear",
      },
      { id: "C4", text: "unlimited tweaks along the way", status: "conflict" },
    ],
    missingSlotLabel: "How many total products & pages?",
    conflictChipLabel: "Conflict · Fixed vs. Unlimited",
    issues: [
      {
        id: "e1",
        number: "01",
        title: 'Subjective style ("premium")',
        badge: "C2 · GAP",
        tone: "gap",
        targetStep: 2,
        highlightClauseId: "C2",
      },
      {
        id: "e2",
        number: "02",
        title: "Missing exact page count",
        badge: "No clause · MISSING",
        tone: "missing",
        targetStep: 2,
      },
      {
        id: "e3",
        number: "03",
        title: "Fixed price vs. unlimited edits",
        badge: "C1 & C4 · ALERT",
        tone: "alert",
        targetStep: 2,
        highlightClauseId: "C4",
      },
    ],
    logs: {
      step1: [
        "01 · Splitting email into 4 clauses",
        "01 · Indexed C1–C4 verbatim",
      ],
      step2: [
        "02 · C1 quote verified against source",
        "02 · 0 invented deliverables added",
      ],
      step3: [
        "03 · Flagged vague term: 'premium'",
        "03 · Missing: product & page count",
        "03 · Conflict: fixed + 'unlimited'",
      ],
      step4: [
        "04 · Revision cap added to questions",
        "04 · Brief v1 locked by you",
      ],
    },
    summaryBullets: [
      "Store redesign locked to named page list",
      "Replace 'etc.' with exact page count",
      "Set max revision rounds prior to kickoff",
    ],
  },
  {
    id: "case-slack-tweak",
    number: "03",
    shortTitle: "Slack Tweak",
    channel: "Slack",
    sender: "#launch · Devon B.",
    rawText:
      "Build a lightweight portfolio site that loads instantly on 3G. Hero needs full-screen 3D WebGL, parallax, and autoplay video reels.",
    clauses: [
      {
        id: "C1",
        text: "lightweight site that loads fast on 3G",
        status: "conflict",
      },
      {
        id: "C2",
        text: "full-screen 3D WebGL hero scenes",
        verifiedLabel: "C2 · Verified",
        status: "verified",
      },
      { id: "C3", text: "parallax scrolling across sections", status: "unclear" },
      { id: "C4", text: "autoplay video reels in hero", status: "conflict" },
    ],
    missingSlotLabel: "Target performance budget or poster fallback?",
    conflictChipLabel: "Conflict · Lightweight vs. Video",
    issues: [
      {
        id: "s1",
        number: "01",
        title: 'Vague speed ("lightweight")',
        badge: "C1 · GAP",
        tone: "gap",
        targetStep: 2,
        highlightClauseId: "C1",
      },
      {
        id: "s2",
        number: "02",
        title: "Missing compressed asset specs",
        badge: "No clause · MISSING",
        tone: "missing",
        targetStep: 2,
      },
      {
        id: "s3",
        number: "03",
        title: "3G speed vs. autoplay video",
        badge: "C1 & C4 · ALERT",
        tone: "alert",
        targetStep: 2,
        highlightClauseId: "C4",
      },
    ],
    logs: {
      step1: [
        "01 · Splitting Slack note into 4 clauses",
        "01 · Indexed C1–C4 with offsets",
      ],
      step2: [
        "02 · C2 quote verified against source",
        "02 · Checked WebGL claim verbatim",
      ],
      step3: [
        "03 · Flagged vague term: 'lightweight'",
        "03 · Missing: media asset formats",
        "03 · Conflict: fast 3G + autoplay",
      ],
      step4: [
        "04 · Tradeoff question ready to send",
        "04 · Brief v1 locked by you",
      ],
    },
    summaryBullets: [
      "Portfolio build with subtle motion system",
      "Decide speed score vs. autoplay video",
      "Confirm final WebGL/video asset ownership",
    ],
  },
  {
    id: "case-scope-creep",
    number: "04",
    shortTitle: "Scope-Creep Reply",
    channel: "Email",
    sender: "Rohan · Apex Advisory",
    rawText:
      "Love the v1 single-page plan! Quick add: can we also include a blog, client portal, and automated PDF invoices before launch?",
    clauses: [
      {
        id: "C1",
        text: "v1 single-page consulting plan",
        verifiedLabel: "C1 · Verified",
        status: "verified",
      },
      { id: "C2", text: "also include a blog section", status: "unclear" },
      { id: "C3", text: "client portal before launch", status: "conflict" },
      { id: "C4", text: "automated PDF invoices", status: "conflict" },
    ],
    missingSlotLabel: "Phase 2 quote or swap v1 items?",
    conflictChipLabel: "Alert · 3 New Post-Lock Asks",
    issues: [
      {
        id: "r1",
        number: "01",
        title: 'Late ask ("quick add" blog)',
        badge: "C2 · GAP",
        tone: "gap",
        targetStep: 2,
        highlightClauseId: "C2",
      },
      {
        id: "r2",
        number: "02",
        title: "Missing Phase 2 budget",
        badge: "No clause · MISSING",
        tone: "missing",
        targetStep: 2,
      },
      {
        id: "r3",
        number: "03",
        title: "Single page vs. portal & PDFs",
        badge: "C3 & C4 · ALERT",
        tone: "alert",
        targetStep: 2,
        highlightClauseId: "C3",
      },
    ],
    logs: {
      step1: [
        "01 · Splitting reply into 4 clauses",
        "01 · Comparing against locked v1",
      ],
      step2: [
        "02 · C1 matched locked baseline",
        "02 · 3 additions isolated for review",
      ],
      step3: [
        "03 · Flagged late ask: blog module",
        "03 · Missing: Phase 2 pricing",
        "03 · Conflict: 1-pager + portal/PDFs",
      ],
      step4: [
        "04 · Routed as Change Requests",
        "04 · Brief v1 protected & locked",
      ],
    },
    summaryBullets: [
      "Keep v1 locked as single-page site",
      "Hold blog, portal & PDFs for review",
      "Quote extras explicitly as Phase 2",
    ],
  },
];
