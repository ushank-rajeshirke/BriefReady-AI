import type { CaseFileSample } from "./types";

export const CASE_FILES: CaseFileSample[] = [
  {
    id: "case-01",
    number: "01",
    title: 'The "Make It Modern" Brief',
    subtitle: "Subjective design buzzwords masking wildly different budgets",
    channel: "WhatsApp",
    domain: "Bakery · Ecommerce",
    tags: ["VAGUE TERMS", "CONFLICTS", "MISSING"],
    risk: "high",
    sender: "Maya Patel · Flour & Crumb",
    timestamp: "10:14 AM",
    raw_text:
      "Hey I need a simple website for my bakery. Customers should place orders and pay with Stripe payments right on the site. Make it look modern and clean.",
    sample_reply:
      "We can start with a Stripe payment link for 5 signature cakes. Target budget is $1,500 and we want to launch next month. Reference site: Tartine Bakery.",
    highlight_quote: "Make it look modern and clean.",
    quarantine_demo: {
      summary: "Include automated weekly PDF sales invoices sent to accounting",
      clause_id: "C2",
      quote: "automated weekly PDF invoicing",
      reason: "quote_not_in_clause",
      detail:
        'Quote "automated weekly PDF invoicing" was not found verbatim inside clause C2. Quarantined before reaching the draft brief.',
    },
    stats: { vague: 3, conflicts: 1, missing: 3 },
  },
  {
    id: "case-02",
    number: "02",
    title: 'The "Simple + Payments" Trap',
    subtitle: "Tight budget meets marketplace, chat, admin, and ASAP delivery",
    channel: "Email",
    domain: "Marketplace · SaaS",
    tags: ["CONFLICTS", "VAGUE TERMS", "MISSING"],
    risk: "high",
    sender: "Devon Brooks · RentNest",
    timestamp: "Mon 4:42 PM",
    raw_text:
      "Looking for someone on a tight budget to build an Airbnb-style marketplace with chat, Stripe payments, and an admin dashboard. Need it ASAP.",
    sample_reply:
      "Actually let's drop live chat for v1 and focus on listings + Stripe checkout only. Can we lock a May 15 launch and $4,500 budget?",
    highlight_quote: "tight budget ... Airbnb-style marketplace with chat, Stripe payments",
    quarantine_demo: {
      summary: "Integrate Twilio SMS verification on host signup",
      clause_id: "C1",
      quote: "SMS verification via Twilio",
      reason: "quote_not_in_clause",
      detail:
        'Quote "SMS verification via Twilio" was not found inside clause C1. Blocked from entering deliverables.',
    },
    stats: { vague: 1, conflicts: 2, missing: 3 },
  },
  {
    id: "case-03",
    number: "03",
    title: 'The "ASAP" Feature Dump',
    subtitle: "Friday product demo demanding AI matching and a custom CMS",
    channel: "Slack",
    domain: "EdTech · Booking",
    tags: ["CONFLICTS", "VAGUE TERMS", "MISSING"],
    risk: "high",
    sender: "#client-kickoff · Noah Kim",
    timestamp: "2:08 PM",
    raw_text:
      "We have a product demo by Friday and need a booking system with an AI-powered tutor matcher and a custom CMS. Everything must feel seamless and scalable.",
    sample_reply:
      "For Friday's demo a lightweight mocked CMS with real Cal.com booking embeds works great. Budget is $2,200.",
    highlight_quote: "demo by Friday ... AI-powered tutor matcher and a custom CMS",
    quarantine_demo: {
      summary: "Support recurring Stripe subscriptions for tutoring packages",
      clause_id: "C1",
      quote: "recurring tutoring subscriptions",
      reason: "quote_not_in_clause",
      detail:
        'Quote "recurring tutoring subscriptions" does not appear inside clause C1.',
    },
    stats: { vague: 4, conflicts: 1, missing: 3 },
  },
  {
    id: "case-04",
    number: "04",
    title: "The Ghost Budget",
    subtitle: "Fixed price expectation paired with open-ended 'etc.' & unlimited edits",
    channel: "Email",
    domain: "B2B · Marketing Site",
    tags: ["MISSING", "VAGUE TERMS", "CONFLICTS"],
    risk: "medium",
    sender: "Elena Rostova · Northstar Ops",
    timestamp: "Thu 9:15 AM",
    raw_text:
      "We want a fixed price all-inclusive website with zero extra cost. It should cover homepage, pricing, docs, etc., and more tweaks along the way with unlimited revisions.",
    sample_reply:
      "Okay, 5 total pages: Home, Features, Pricing, About, Contact. Max 2 rounds of revisions. Budget is $3,200 and launch June 20.",
    highlight_quote: "docs, etc., and more tweaks along the way with unlimited revisions.",
    quarantine_demo: {
      summary: "Provide multi-language Spanish and French localization",
      clause_id: "C2",
      quote: "Spanish and French translations",
      reason: "quote_not_in_clause",
      detail:
        'Claimed quote "Spanish and French translations" was not present in clause C2.',
    },
    stats: { vague: 2, conflicts: 1, missing: 4 },
  },
  {
    id: "case-05",
    number: "05",
    title: 'The "Quick Tweak" Reply',
    subtitle: "Single-page consulting brief that quietly sprouted a blog & CRM",
    channel: "WhatsApp",
    domain: "Consulting · Web App",
    tags: ["SCOPE CREEP", "CONFLICTS"],
    risk: "medium",
    sender: "Rohan Mehta · Apex Advisory",
    timestamp: "11:51 AM",
    raw_text:
      "Just a single page landing page for my consulting business. Also include a blog, a client portal, and a built-in CRM to track leads.",
    sample_reply:
      "Good point, let's link out to Notion for the blog and keep the site itself single page. Also add a contact form and Calendly booking widget.",
    highlight_quote: "Also include a blog, a client portal, and a built-in CRM",
    quarantine_demo: {
      summary: "Sync lead statuses automatically to Salesforce",
      clause_id: "C2",
      quote: "Salesforce two-way sync",
      reason: "quote_not_in_clause",
      detail:
        'Quote "Salesforce two-way sync" failed exact substring verification in clause C2.',
    },
    stats: { vague: 0, conflicts: 1, missing: 3 },
  },
  {
    id: "case-06",
    number: "06",
    title: "The Unsourced Claim",
    subtitle: "Offline warehouse mode colliding with live multi-device sync",
    channel: "Slack",
    domain: "Logistics · Mobile",
    tags: ["CONFLICTS", "SCOPE CREEP", "MISSING"],
    risk: "high",
    sender: "#ops-build · Tessa Nguyen",
    timestamp: "3:29 PM",
    raw_text:
      "Our warehouse team needs a mobile app that works offline without wifi in the basement. At the same time, managers want real-time live updates and collaborative editing across devices.",
    sample_reply:
      "If two people edit the same item offline, newest timestamp should win automatically. Also add barcode camera scanning and CSV exports.",
    highlight_quote: "works offline without wifi ... real-time live updates",
    quarantine_demo: {
      summary: "Add biometric FaceID sign-in for warehouse managers",
      clause_id: "C9",
      quote: "FaceID biometric login",
      reason: "unknown_clause_id",
      detail:
        "AI referenced clause C9, which does not exist in this 2-clause request. Strictly quarantined.",
    },
    stats: { vague: 0, conflicts: 1, missing: 4 },
  },
];

export const DEFAULT_CASE = CASE_FILES[0];

export function getCaseById(id: string | null): CaseFileSample | undefined {
  if (!id) return undefined;
  return CASE_FILES.find((item) => item.id === id);
}
