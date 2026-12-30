import { indexClauses, detectVagueTerms, detectConflicts, computeBriefFingerprint } from "@/lib/mockEngine";
import type { WorkspaceProject, WorkspaceClause, WorkspaceDiffItem } from "@/components/workspace/workspaceTypes";

export const INITIAL_WORKSPACE_PROJECTS: WorkspaceProject[] = [
  {
    id: "finflow",
    name: "FinFlow · Landing + Checkout",
    subtitle: "Fintech landing page & online payment flow",
    channelsLabel: "WhatsApp + Slack",
    rawPaste:
      "Hey! Need a simple landing page for FinFlow launch.\nCustomers should pick a plan and pay with Stripe payments right on the site.\nMake the design feel modern and clean like Linear.\nWe also need a quick pricing FAQ accordion.\nCan we launch ASAP before our investor call?\nUsers should get instant email receipts after paying.\nKeep copywriting light—we'll send final headlines later.\nMobile view needs to feel snappy and minimal.\nLet's include a small logo strip of beta teams.\nNo complex backend needed, just keep it simple.\nAdd a contact widget for enterprise inquiries.\nHosting preference is Vercel if possible.",
    clauses: [
      { id: "C1", channel: "WhatsApp", sender: "Maya · FinFlow", timestamp: "10:12 AM", text: "Hey! Need a simple landing page for FinFlow launch.", status: "Unclear", summary: "Simple launch landing page scope", quote: "simple landing page", category: "scope" },
      { id: "C2", channel: "WhatsApp", sender: "Maya · FinFlow", timestamp: "10:12 AM", text: "Customers should pick a plan and pay with Stripe payments right on the site.", status: "Confirmed", summary: "Plan selection with on-site Stripe checkout", quote: "Stripe payments right on the site", category: "integration" },
      { id: "C3", channel: "WhatsApp", sender: "Maya · FinFlow", timestamp: "10:13 AM", text: "Make the design feel modern and clean like Linear.", status: "Unclear", summary: "Subjective visual direction ('modern & clean')", quote: "modern and clean", category: "design" },
      { id: "C4", channel: "WhatsApp", sender: "Maya · FinFlow", timestamp: "10:14 AM", text: "We also need a quick pricing FAQ accordion.", status: "Confirmed", summary: "Pricing FAQ accordion section", quote: "pricing FAQ accordion", category: "feature" },
      { id: "C5", channel: "Slack", sender: "#finflow · Sam", timestamp: "10:21 AM", text: "Can we launch ASAP before our investor call?", status: "Unclear", summary: "Unconfirmed urgent deadline ('ASAP')", quote: "launch ASAP", category: "timeline" },
      { id: "C6", channel: "Slack", sender: "#finflow · Sam", timestamp: "10:22 AM", text: "Users should get instant email receipts after paying.", status: "Confirmed", summary: "Automated payment email receipts", quote: "instant email receipts", category: "integration" },
      { id: "C7", channel: "Email", sender: "Maya · FinFlow", timestamp: "10:35 AM", text: "Keep copywriting light—we'll send final headlines later.", status: "Missing", summary: "Final copy & asset delivery date missing", quote: "send final headlines later", category: "content" },
      { id: "C8", channel: "WhatsApp", sender: "Maya · FinFlow", timestamp: "10:40 AM", text: "Mobile view needs to feel snappy and minimal.", status: "Unclear", summary: "Responsive layout priority ('snappy and minimal')", quote: "snappy and minimal", category: "design" },
      { id: "C9", channel: "Slack", sender: "#finflow · Sam", timestamp: "10:44 AM", text: "Let's include a small logo strip of beta teams.", status: "Confirmed", summary: "Beta customer logo strip", quote: "logo strip of beta teams", category: "feature" },
      { id: "C10", channel: "WhatsApp", sender: "Maya · FinFlow", timestamp: "10:46 AM", text: "No complex backend needed, just keep it simple.", status: "Unclear", summary: "Tension: expects 'no complex backend' with Stripe webhooks", quote: "No complex backend", category: "constraint" },
      { id: "C11", channel: "Email", sender: "Maya · FinFlow", timestamp: "10:51 AM", text: "Add a contact widget for enterprise inquiries.", status: "Confirmed", summary: "Enterprise inquiry contact widget", quote: "contact widget", category: "feature" },
      { id: "C12", channel: "Email", sender: "Maya · FinFlow", timestamp: "10:52 AM", text: "Hosting preference is Vercel if possible.", status: "Confirmed", summary: "Deploy target: Vercel hosting", quote: "Hosting preference is Vercel", category: "constraint" },
    ],
    quarantined: [
      {
        id: "QT-1",
        summary: "Include automated monthly GST/PDF invoices emailed to accounting",
        claimedClauseId: "C6",
        claimedQuote: "automated monthly PDF invoicing",
        reason: "quote_not_in_clause",
        detail: 'Quote "automated monthly PDF invoicing" does not exist verbatim in C6 ("instant email receipts"). Held outside brief until verified.',
        status: "pending",
      },
      {
        id: "QT-2",
        summary: "Add multi-currency FX conversion toggle (USD, EUR, INR)",
        claimedClauseId: "C14",
        claimedQuote: "switch between USD EUR INR",
        reason: "unknown_clause_id",
        detail: "Referenced clause C14 does not exist in this 12-clause request. Strictly quarantined.",
        status: "pending",
      },
    ],
    conflicts: [
      {
        id: "CF-1",
        ruleId: "simple_plus_payments",
        severity: "high",
        title: "Simple landing page vs. Stripe checkout & receipts",
        leftTerm: "simple landing page",
        rightTerm: "Stripe payments + webhooks",
        clauseIds: ["C1", "C2", "C6", "C10"],
        impact: "Adds webhook handling, failed-payment states, receipt templating, tax config, and security QA beyond a static landing page.",
        question: "Should checkout use hosted Stripe Payment Links for v1, or a custom embedded cart with webhooks and refunds?",
      },
      {
        id: "CF-2",
        ruleId: "urgent_timeline_plus_complex_scope",
        severity: "medium",
        title: "Urgent launch ('ASAP') vs. unreceived final copy",
        leftTerm: "launch ASAP",
        rightTerm: "send final headlines later",
        clauseIds: ["C5", "C7"],
        impact: "Investor-call launch date cannot be locked while final headlines, logo assets, and pricing tiers remain pending.",
        question: "What is the exact investor-call date, and when will final headlines and pricing copy arrive?",
      },
    ],
    gaps: [
      {
        id: "G-1",
        clauseId: "C3",
        phrase: "modern and clean",
        category: "design",
        quote: "Make the design feel modern and clean like Linear.",
        interpretationA: "Minimal crisp typography, light Ice Paper surfaces, standard subtle transitions.",
        interpretationB: "Bespoke dark/glassmorphism showcase with custom WebGL & scroll choreography.",
        question: "Besides Linear, could you share 2 reference sites that match the exact polish and motion level you expect?",
        priority: "high",
      },
      {
        id: "G-2",
        clauseId: "C5",
        phrase: "ASAP",
        category: "timeline",
        quote: "Can we launch ASAP before our investor call?",
        interpretationA: "Within 5–7 days using pre-built components and hosted Stripe links.",
        interpretationB: "Standard 3-week custom sprint with QA and copy iterations.",
        question: "What exact calendar date is your investor call so we can lock a realistic launch slice?",
        priority: "high",
      },
      {
        id: "G-3",
        clauseId: "C1",
        phrase: "simple",
        category: "scope",
        quote: "Need a simple landing page for FinFlow launch.",
        interpretationA: "Single-page marketing funnel with hosted payment redirect.",
        interpretationB: "Marketing site + interactive plan switcher + receipt portal.",
        question: "Which features are strict must-haves for v1 vs. Phase 2 after the investor call?",
        priority: "high",
      },
      {
        id: "G-4",
        clauseId: "C8",
        phrase: "snappy and minimal",
        category: "quality",
        quote: "Mobile view needs to feel snappy and minimal.",
        interpretationA: "Clean responsive breakpoints with fast mobile load times (90+ Lighthouse).",
        interpretationB: "Dedicated mobile-first bottom nav gestures and reduced desktop density.",
        question: "Are most investors/customers viewing on desktop or mobile, and do you have a Lighthouse speed target?",
        priority: "medium",
      },
    ],
    draftBrief: `# FinFlow · Landing + Checkout (v1 Draft)

## Confirmed Scope (Quote-Backed)
- [C2] Plan selection + Stripe payment integration
- [C4] Pricing FAQ accordion section
- [C6] Automated instant email receipts after payment
- [C9] Beta customer logo strip
- [C11] Enterprise inquiry contact widget
- [C12] Deploy target: Vercel

## Pending Clarification (Do Not Assume)
- [C1/C10] Hosted Stripe Payment Link vs. embedded checkout + webhooks
- [C3] Exact visual reference level for "modern and clean"
- [C5] Exact calendar date of investor call ("ASAP")
- [C7] Delivery owner & date for final headlines/copy

## Excluded / Quarantined
- QT-1 (Monthly PDF invoices) — no matching client quote
- QT-2 (Multi-currency FX toggle) — unknown clause reference`,
    deliverables: [
      { id: "d1", text: "Responsive marketing landing page (desktop + mobile)", checked: true, clauseId: "C1" },
      { id: "d2", text: "Stripe plan checkout integration", checked: true, clauseId: "C2" },
      { id: "d3", text: "Pricing FAQ accordion + beta logo strip", checked: true, clauseId: "C4" },
      { id: "d4", text: "Automated payment email receipt setup", checked: true, clauseId: "C6" },
      { id: "d5", text: "Enterprise inquiry contact widget", checked: true, clauseId: "C11" },
      { id: "d6", text: "Vercel production deployment & smoke QA", checked: true, clauseId: "C12" },
    ],
    questions: [
      { id: "Q1", priority: "high", clauseRef: "C1 & C2", topic: "Checkout complexity", question: "Should payments start as a hosted Stripe Payment Link, or do you need an embedded cart with webhooks and refunds?", mustAsk: true },
      { id: "Q2", priority: "high", clauseRef: "C5", topic: "Hard deadline", question: "What is the exact calendar date of your investor call, and when can we expect final copy?", mustAsk: true },
      { id: "Q3", priority: "high", clauseRef: "C3", topic: "Design references", question: "Besides Linear, can you share 2 reference sites matching the exact polish and motion level you want?", mustAsk: true },
      { id: "Q4", priority: "medium", clauseRef: "C7", topic: "Copy ownership", question: "Will your team deliver final headlines and beta logos before kickoff, or should copywriting be quoted separately?", mustAsk: false },
      { id: "Q5", priority: "low", clauseRef: "C8", topic: "Mobile priority", question: "Do you have a target mobile Lighthouse score or specific device sizes we must optimize for first?", mustAsk: false },
    ],
    lockedAt: null,
    lockedFingerprint: null,
    replyText:
      "Great questions! Our investor call is May 22 and target budget is $2,800. Let's use hosted Stripe Payment Links for v1 to keep it clean. Also, can we add a dark-mode toggle and a changelog blog before launch?",
    diffItems: [
      {
        id: "D1",
        category: "answered",
        clauseRef: "RC1",
        summary: "Investor call deadline & target budget confirmed",
        previousValue: "Unconfirmed 'ASAP' & missing budget",
        proposedValue: "Launch target May 22 · Budget $2,800",
        replyQuote: "investor call is May 22 and target budget is $2,800",
        decision: "pending",
      },
      {
        id: "D2",
        category: "changed",
        clauseRef: "RC2",
        summary: "Checkout simplified to hosted Stripe Payment Links",
        previousValue: "Embedded on-site Stripe checkout + webhooks",
        proposedValue: "Hosted Stripe Payment Links for v1",
        replyQuote: "use hosted Stripe Payment Links for v1",
        decision: "pending",
      },
      {
        id: "D3",
        category: "new",
        clauseRef: "RC3",
        summary: "Add dark-mode toggle across landing page",
        previousValue: null,
        proposedValue: "Include full light/dark theme toggle before launch",
        replyQuote: "add a dark-mode toggle",
        decision: "pending",
      },
      {
        id: "D4",
        category: "new",
        clauseRef: "RC3",
        summary: "Add changelog blog section before launch",
        previousValue: null,
        proposedValue: "Build CMS-backed changelog / blog page",
        replyQuote: "and a changelog blog before launch",
        decision: "pending",
      },
    ],
  },
  {
    id: "pulseops",
    name: "PulseOps · SaaS Dashboard",
    subtitle: "Internal ops dashboard with role permissions",
    channelsLabel: "Slack thread",
    rawPaste:
      "Need a basic internal tool for our ops team.\nIt needs login, an admin panel, and role-based permissions for 4 teams.\nKeep the UI quick and intuitive so nobody needs training.\nAudit logs should track every status change.\nTarget rollout is sometime next month.\nBudget is still TBD—send an estimate first.",
    clauses: [
      { id: "C1", channel: "Slack", sender: "#ops · Priya", timestamp: "2:04 PM", text: "Need a basic internal tool for our ops team.", status: "Unclear", summary: "Frames product as 'basic internal tool'", quote: "basic internal tool", category: "scope" },
      { id: "C2", channel: "Slack", sender: "#ops · Priya", timestamp: "2:05 PM", text: "It needs login, an admin panel, and role-based permissions for 4 teams.", status: "Confirmed", summary: "Auth + Admin Panel + 4-team RBAC", quote: "login, an admin panel, and role-based permissions for 4 teams", category: "feature" },
      { id: "C3", channel: "Slack", sender: "#ops · Priya", timestamp: "2:06 PM", text: "Keep the UI quick and intuitive so nobody needs training.", status: "Unclear", summary: "Subjective UX bar ('quick and intuitive')", quote: "quick and intuitive", category: "design" },
      { id: "C4", channel: "Slack", sender: "#ops · Priya", timestamp: "2:08 PM", text: "Audit logs should track every status change.", status: "Confirmed", summary: "Immutable audit log tracking", quote: "Audit logs", category: "feature" },
      { id: "C5", channel: "Slack", sender: "#ops · Priya", timestamp: "2:10 PM", text: "Target rollout is sometime next month.", status: "Unclear", summary: "Fuzzy launch target ('sometime next month')", quote: "sometime next month", category: "timeline" },
      { id: "C6", channel: "Slack", sender: "#ops · Priya", timestamp: "2:12 PM", text: "Budget is still TBD—send an estimate first.", status: "Missing", summary: "Budget range omitted", quote: "Budget is still TBD", category: "budget" },
    ],
    quarantined: [
      {
        id: "QT-1",
        summary: "Add SAML/Okta single sign-on integration",
        claimedClauseId: "C2",
        claimedQuote: "SSO via Okta",
        reason: "quote_not_in_clause",
        detail: 'Quote "SSO via Okta" was not found verbatim inside clause C2.',
        status: "pending",
      },
    ],
    conflicts: [
      {
        id: "CF-1",
        ruleId: "simple_plus_auth_roles",
        severity: "high",
        title: "Basic scope vs. multi-role auth & audit logs",
        leftTerm: "basic internal tool",
        rightTerm: "4-team RBAC + admin + audit logs",
        clauseIds: ["C1", "C2", "C4"],
        impact: "Requires auth security, role matrix modeling, server-side permission checks, and audit persistence.",
        question: "Do all 4 teams need distinct permissions in v1, or can we start with Admin and Viewer roles?",
      },
    ],
    gaps: [
      {
        id: "G-1",
        clauseId: "C3",
        phrase: "intuitive",
        category: "design",
        quote: "Keep the UI quick and intuitive so nobody needs training.",
        interpretationA: "Standard clean sidebar table layout with clear labels.",
        interpretationB: "Interactive onboarding tour, tooltips, and custom user testing.",
        question: "Which 2 workflows do ops managers run most often that must be 1-click?",
        priority: "medium",
      },
    ],
    draftBrief: `# PulseOps · SaaS Dashboard (v1 Draft)\n\n## Confirmed Scope\n- [C2] User login, admin panel, and RBAC for 4 teams\n- [C4] Activity audit logs\n\n## Open Questions\n- Confirm exact role permissions matrix\n- Confirm target launch date & budget band`,
    deliverables: [
      { id: "p1", text: "Authentication + session management", checked: true, clauseId: "C2" },
      { id: "p2", text: "Role-based access control matrix", checked: true, clauseId: "C2" },
      { id: "p3", text: "Audit log viewer & filters", checked: true, clauseId: "C4" },
    ],
    questions: [
      { id: "Q1", priority: "high", clauseRef: "C2", topic: "Role matrix", question: "Could you share the exact read/write actions allowed for each of the 4 teams?", mustAsk: true },
      { id: "Q2", priority: "high", clauseRef: "C6", topic: "Budget range", question: "Do you have a target budget range so we can recommend phased v1 vs. full build?", mustAsk: true },
    ],
    lockedAt: null,
    lockedFingerprint: null,
    replyText: "We actually only need 2 roles in v1: Admin and Viewer. Also add CSV export for the audit log.",
    diffItems: [
      { id: "PD1", category: "changed", clauseRef: "RC1", summary: "Reduced RBAC from 4 teams to 2 roles", previousValue: "4-team role permissions", proposedValue: "2 roles only: Admin & Viewer", replyQuote: "only need 2 roles in v1: Admin and Viewer", decision: "pending" },
      { id: "PD2", category: "new", clauseRef: "RC2", summary: "Add CSV export for audit log", previousValue: null, proposedValue: "One-click CSV export button", replyQuote: "add CSV export for the audit log", decision: "pending" },
    ],
  },
  {
    id: "northstar",
    name: "Northstar · Portfolio Redesign",
    subtitle: "Editorial portfolio with WebGL showcase",
    channelsLabel: "Email thread",
    rawPaste:
      "Build me a lightweight portfolio that loads instantly on 3G.\nHero section needs full-screen 3D WebGL scenes and autoplay video reels.\nMake it look sleek and stunning so our studio pops.\nBudget around $3,500 and launch by June 15.",
    clauses: [
      { id: "C1", channel: "Email", sender: "Elena · Northstar", timestamp: "9:05 AM", text: "Build me a lightweight portfolio that loads instantly on 3G.", status: "Unclear", summary: "Strict 3G fast-load requirement", quote: "lightweight portfolio that loads instantly on 3G", category: "constraint" },
      { id: "C2", channel: "Email", sender: "Elena · Northstar", timestamp: "9:05 AM", text: "Hero section needs full-screen 3D WebGL scenes and autoplay video reels.", status: "Confirmed", summary: "3D WebGL hero + autoplay video", quote: "full-screen 3D WebGL scenes and autoplay video reels", category: "design" },
      { id: "C3", channel: "Email", sender: "Elena · Northstar", timestamp: "9:06 AM", text: "Make it look sleek and stunning so our studio pops.", status: "Unclear", summary: "Subjective design descriptors", quote: "sleek and stunning", category: "design" },
      { id: "C4", channel: "Email", sender: "Elena · Northstar", timestamp: "9:07 AM", text: "Budget around $3,500 and launch by June 15.", status: "Confirmed", summary: "Budget $3,500 · Launch June 15", quote: "$3,500 and launch by June 15", category: "budget" },
    ],
    quarantined: [
      {
        id: "QT-1",
        summary: "Include custom Blender 3D modeling for 4 hero scenes",
        claimedClauseId: "C2",
        claimedQuote: "model 4 custom Blender scenes",
        reason: "quote_not_in_clause",
        detail: "Client asked for WebGL scenes — custom 3D modeling was never quoted or requested verbatim.",
        status: "pending",
      },
    ],
    conflicts: [
      {
        id: "CF-1",
        ruleId: "lightweight_plus_heavy_media",
        severity: "high",
        title: "Instant 3G loading vs. WebGL & autoplay video",
        leftTerm: "loads instantly on 3G",
        rightTerm: "3D WebGL + autoplay video",
        clauseIds: ["C1", "C2"],
        impact: "Autoplay HD video and unoptimized WebGL meshes heavily impact LCP and mobile data budgets.",
        question: "Should mobile/3G gracefully fall back to a crisp compressed poster image while desktop runs 3D?",
      },
    ],
    gaps: [
      {
        id: "G-1",
        clauseId: "C3",
        phrase: "sleek and stunning",
        category: "design",
        quote: "Make it look sleek and stunning so our studio pops.",
        interpretationA: "Minimal editorial portfolio with refined typography.",
        interpretationB: "Award-style kinetic scroll showcase with custom shaders.",
        question: "Which 2 portfolio sites best represent the visual balance you want?",
        priority: "medium",
      },
    ],
    draftBrief: `# Northstar · Portfolio Redesign (v1 Draft)\n\n## Confirmed\n- [C2] 3D WebGL hero scenes & video showcase\n- [C4] Budget $3,500 · Target launch June 15\n\n## Tradeoff to Resolve\n- Mobile/3G fallback for heavy WebGL/video media`,
    deliverables: [
      { id: "n1", text: "Portfolio home & case study templates", checked: true, clauseId: "C1" },
      { id: "n2", text: "Optimized WebGL hero with mobile fallback", checked: true, clauseId: "C2" },
    ],
    questions: [
      { id: "Q1", priority: "high", clauseRef: "C1 & C2", topic: "Media tradeoff", question: "Should we serve a compressed poster image on slow mobile connections to protect speed scores?", mustAsk: true },
    ],
    lockedAt: null,
    lockedFingerprint: null,
    replyText: "Let's swap the autoplay video for a crisp compressed poster image on mobile and keep subtle motion only.",
    diffItems: [
      { id: "ND1", category: "changed", clauseRef: "RC1", summary: "Replace mobile autoplay video with poster image", previousValue: "Autoplay video reels everywhere", proposedValue: "Compressed poster fallback on mobile", replyQuote: "swap the autoplay video for a crisp compressed poster image on mobile", decision: "pending" },
    ],
  },
  {
    id: "freshcart",
    name: "FreshCart · Local Storefront",
    subtitle: "Grocery pickup site with post-lock creep",
    channelsLabel: "WhatsApp + Reply",
    rawPaste:
      "We need a tight-budget website for local grocery pickup.\nJust a single page showing weekly produce boxes.\nLaunch before June 10 with $900 budget.",
    clauses: [
      { id: "C1", channel: "WhatsApp", sender: "Aarav · FreshCart", timestamp: "4:02 PM", text: "We need a tight-budget website for local grocery pickup.", status: "Confirmed", summary: "Local grocery pickup storefront", quote: "local grocery pickup", category: "scope" },
      { id: "C2", channel: "WhatsApp", sender: "Aarav · FreshCart", timestamp: "4:03 PM", text: "Just a single page showing weekly produce boxes.", status: "Confirmed", summary: "Single-page produce box showcase", quote: "single page showing weekly produce boxes", category: "scope" },
      { id: "C3", channel: "WhatsApp", sender: "Aarav · FreshCart", timestamp: "4:05 PM", text: "Launch before June 10 with $900 budget.", status: "Confirmed", summary: "Budget $900 · Launch before June 10", quote: "Launch before June 10 with $900 budget", category: "budget" },
    ],
    quarantined: [
      {
        id: "QT-1",
        summary: "Add real-time driver GPS delivery map",
        claimedClauseId: "C1",
        claimedQuote: "live driver map",
        reason: "quote_not_in_clause",
        detail: "Client requested pickup — delivery GPS tracking was hallucinated.",
        status: "pending",
      },
    ],
    conflicts: [],
    gaps: [],
    draftBrief: `# FreshCart · Local Storefront (v1 Draft)\n\n## Confirmed Scope\n- [C1/C2] Single-page site displaying weekly produce boxes\n- [C3] Budget $900 · Launch before June 10`,
    deliverables: [
      { id: "f1", text: "Single-page weekly produce showcase", checked: true, clauseId: "C2" },
      { id: "f2", text: "Pickup order summary & launch before June 10", checked: true, clauseId: "C3" },
    ],
    questions: [
      { id: "Q1", priority: "medium", clauseRef: "C2", topic: "Photos", question: "Will you share product box photos and weekly pricing text before kickoff?", mustAsk: false },
    ],
    lockedAt: "2026-12-28T11:30:00.000Z",
    lockedFingerprint: computeBriefFingerprint("freshcart-v1"),
    replyText: "Love the plan! Also please add customer accounts, weekly recurring subscriptions, and allergen icons next to each dish.",
    diffItems: [
      { id: "FD1", category: "new", clauseRef: "RC1", summary: "Customer accounts & login", previousValue: null, proposedValue: "Full customer account system", replyQuote: "add customer accounts", decision: "pending" },
      { id: "FD2", category: "new", clauseRef: "RC1", summary: "Weekly recurring subscriptions", previousValue: null, proposedValue: "Recurring subscription billing", replyQuote: "weekly recurring subscriptions", decision: "pending" },
      { id: "FD3", category: "new", clauseRef: "RC1", summary: "Allergen icons beside items", previousValue: null, proposedValue: "Add small allergen badge icons", replyQuote: "allergen icons next to each dish", decision: "pending" },
    ],
  },
];

/** Build a live interactive WorkspaceProject from any custom pasted client thread */
export function buildProjectFromCustomPaste(
  rawText: string,
  channel: "WhatsApp" | "Slack" | "Email" = "WhatsApp",
  title = "Custom Paste · Draft"
): WorkspaceProject {
  const indexed = indexClauses(rawText, "C");
  const vague = detectVagueTerms(indexed);
  const detectedConflicts = detectConflicts(indexed);

  const clauses: WorkspaceClause[] = indexed.map((c) => {
    const hasVague = vague.some((v) => v.clause_id === c.id);
    return {
      id: c.id,
      channel,
      sender: "Client",
      timestamp: "Just now",
      text: c.text,
      status: hasVague ? "Unclear" : "Confirmed",
      summary: c.text.length > 62 ? `${c.text.slice(0, 58).trim()}…` : c.text,
      quote: c.text.length > 52 ? c.text.slice(0, 50).trim() : c.text,
      category: hasVague ? "design" : "scope",
    };
  });

  if (!/\$\d|\bbudget\b/i.test(rawText)) {
    clauses.push({
      id: `C${clauses.length + 1}`,
      channel,
      sender: "System Check",
      timestamp: "Auto",
      text: "Budget range not mentioned in the pasted message.",
      status: "Missing",
      summary: "Budget range missing",
      quote: "",
      category: "budget",
    });
  }

  const conflicts = detectedConflicts.map((c) => ({
    id: c.id,
    ruleId: c.rule_id,
    severity: c.severity === "high" ? ("high" as const) : ("medium" as const),
    title: c.title,
    leftTerm: c.matched_terms[0] ?? "scope",
    rightTerm: c.matched_terms[1] ?? "feature",
    clauseIds: c.clause_ids,
    impact: c.explanation,
    question: c.suggested_question,
  }));

  const gaps = vague.slice(0, 5).map((v, idx) => ({
    id: `G-${idx + 1}`,
    clauseId: v.clause_id,
    phrase: v.matched_text,
    category: v.category,
    quote: v.quote,
    interpretationA: v.interpretation_a,
    interpretationB: v.interpretation_b,
    question: v.question,
    priority: v.category === "timeline" || v.category === "budget" ? ("high" as const) : ("medium" as const),
  }));

  const questions = [
    ...conflicts.map((c, i) => ({
      id: `Q-${i + 1}`,
      priority: "high" as const,
      clauseRef: c.clauseIds.join(" & "),
      topic: c.title,
      question: c.question,
      mustAsk: true,
    })),
    ...gaps.map((g, i) => ({
      id: `QG-${i + 1}`,
      priority: g.priority,
      clauseRef: g.clauseId,
      topic: `Clarify "${g.phrase}"`,
      question: g.question,
      mustAsk: g.priority === "high",
    })),
  ];

  const confirmedLines = clauses
    .filter((c) => c.status === "Confirmed")
    .map((c) => `- [${c.id}] ${c.text}`);

  return {
    id: `custom-${Date.now()}`,
    name: title,
    subtitle: "Custom pasted client thread",
    channelsLabel: channel,
    rawPaste: rawText,
    clauses,
    quarantined:
      indexed.length > 0
        ? [
            {
              id: "QT-1",
              summary: "Include automated weekly PDF stakeholder reports",
              claimedClauseId: indexed[0].id,
              claimedQuote: "automated PDF reports",
              reason: "quote_not_in_clause",
              detail: `Simulated check: quote "automated PDF reports" was not found verbatim in ${indexed[0].id}. Held safely outside your draft brief.`,
              status: "pending",
            },
          ]
        : [],
    conflicts,
    gaps,
    draftBrief: `# ${title}\n\n## Confirmed Clauses\n${confirmedLines.join("\n") || "- None yet"}\n\n## Open Questions\n${questions.map((q) => `- ${q.question}`).join("\n") || "- None"}`,
    deliverables: clauses
      .filter((c) => c.status === "Confirmed")
      .slice(0, 5)
      .map((c, idx) => ({ id: `cd-${idx}`, text: c.summary, checked: true, clauseId: c.id })),
    questions,
    lockedAt: null,
    lockedFingerprint: null,
    replyText: "",
    diffItems: [],
    isCustom: true,
  };
}

/** Deterministic client-side reply diff parser for custom replies */
export function buildReplyDiff(replyText: string): WorkspaceDiffItem[] {
  const clauses = indexClauses(replyText, "RC");
  const out: WorkspaceDiffItem[] = [];

  for (const clause of clauses) {
    const lower = clause.text.toLowerCase();
    const category: WorkspaceDiffItem["category"] =
      /\badd|also|plus|bonus|new|include\b/.test(lower)
        ? "new"
        : /\bchange|instead|swap|drop|move|push|update|use\b/.test(lower)
          ? "changed"
          : "answered";

    out.push({
      id: `RD-${out.length + 1}`,
      category,
      clauseRef: clause.id,
      summary: clause.text.length > 68 ? `${clause.text.slice(0, 65)}…` : clause.text,
      previousValue: category === "new" ? null : "Previous v1 baseline item",
      proposedValue: clause.text,
      replyQuote: clause.text,
      decision: "pending",
    });
  }

  return out;
}
