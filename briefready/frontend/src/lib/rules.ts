export interface VagueTermRule {
  term: string;
  category: string;
  interpretation_a: string;
  interpretation_b: string;
  question: string;
}

export interface ConflictRule {
  rule_id: string;
  severity: "high" | "medium" | "low";
  title: string;
  explanation: string;
  group_a: string[];
  group_b: string[];
  suggested_question: string;
}

export const VAGUE_TERM_RULES: VagueTermRule[] = [
  {
    term: "modern",
    category: "design",
    interpretation_a:
      "Clean minimalist layout with crisp typography and generous whitespace",
    interpretation_b:
      "Bold dark-mode visual design with custom motion and rich media",
    question:
      "Could you share 2–3 reference websites that match the 'modern' look you want?",
  },
  {
    term: "sleek",
    category: "design",
    interpretation_a: "Subtle, restrained UI using standard component styling",
    interpretation_b:
      "Bespoke high-contrast polish with micro-interactions and custom animations",
    question:
      "What specific visual traits or examples define 'sleek' for your brand?",
  },
  {
    term: "clean",
    category: "design",
    interpretation_a:
      "Simple flat design with limited colors and minimal visual clutter",
    interpretation_b:
      "Editorial grid layout with custom photography, icons, and spacing system",
    question:
      "Are there existing apps or sites whose 'clean' layout you want to mirror?",
  },
  {
    term: "premium",
    category: "design",
    interpretation_a:
      "Polished typography, cohesive color palette, and high-res brand assets",
    interpretation_b:
      "Custom art direction, bespoke illustrations, and interactive storytelling",
    question:
      "Will you provide brand assets/photography, or should design cover bespoke visuals?",
  },
  {
    term: "minimal",
    category: "design",
    interpretation_a:
      "Bare-bones MVP with only essential copy and one primary CTA",
    interpretation_b:
      "Curated luxury minimalism with meticulous spacing and custom type",
    question:
      "Does 'minimal' mean fewer features/pages, or a minimalist visual aesthetic?",
  },
  {
    term: "intuitive",
    category: "design",
    interpretation_a:
      "Standard familiar navigation patterns with clear labels",
    interpretation_b:
      "Guided onboarding, tooltips, and user-tested custom interaction flows",
    question:
      "Which key user task should be effortless on the first visit without instructions?",
  },
  {
    term: "stunning",
    category: "design",
    interpretation_a: "Modern responsive theme tailored to your brand palette",
    interpretation_b:
      "Award-style bespoke visual design with custom motion and assets",
    question:
      "What 2 examples would make you say the finished site looks 'stunning'?",
  },
  {
    term: "simple",
    category: "scope",
    interpretation_a:
      "Single static flow or 1–3 basic screens with off-the-shelf components",
    interpretation_b:
      "Full working product behind a clean UI hiding complex backend workflows",
    question:
      "Which exact features are must-haves for v1, and what can wait for phase 2?",
  },
  {
    term: "basic",
    category: "scope",
    interpretation_a:
      "Read-only or form-only functionality with no admin tools or automations",
    interpretation_b:
      "Core CRUD features, user authentication, email alerts, and error handling",
    question:
      "Could you list the exact actions a user must complete in this 'basic' version?",
  },
  {
    term: "quick",
    category: "scope",
    interpretation_a:
      "A focused prototype or single-milestone deliverable shipped quickly",
    interpretation_b:
      "Full production launch with QA, analytics, and deployment compressed in time",
    question:
      "What is your target launch date, and which parts are strictly required by then?",
  },
  {
    term: "lightweight",
    category: "scope",
    interpretation_a: "Few dependencies and fast initial load times",
    interpretation_b:
      "Minimal feature set without accounts, database, or third-party integrations",
    question:
      "Are you optimizing for page speed, smaller feature scope, or low hosting cost?",
  },
  {
    term: "everything",
    category: "scope",
    interpretation_a: "All core flows explicitly mentioned in this request",
    interpretation_b:
      "End-to-end solution including copywriting, SEO, hosting, QA, and support",
    question:
      "Can we list the exact deliverables included so nothing is assumed outside scope?",
  },
  {
    term: "etc",
    category: "scope",
    interpretation_a: "Minor variations of the items directly preceding 'etc.'",
    interpretation_b:
      "Additional unlisted features expected to be covered at the same price",
    question:
      "Could you spell out the exact remaining items instead of 'etc.' so we can price accurately?",
  },
  {
    term: "and more",
    category: "scope",
    interpretation_a: "Nice-to-have ideas reserved for a later phase",
    interpretation_b: "Core expectations required for final sign-off",
    question:
      "Which specific items fall under 'and more' for v1 versus phase 2?",
  },
  {
    term: "asap",
    category: "timeline",
    interpretation_a:
      "Within a few days (requires prebuilt templates and tight scope)",
    interpretation_b:
      "Highest priority within 2–4 weeks with standard QA",
    question:
      "What is the exact calendar date you need this live, and is there a hard event behind it?",
  },
  {
    term: "soon",
    category: "timeline",
    interpretation_a: "Within the next 1–2 weeks",
    interpretation_b: "Within the next 4–6 weeks",
    question: "What specific target date or week defines 'soon' for your launch?",
  },
  {
    term: "scalable",
    category: "quality",
    interpretation_a:
      "Clean architecture supporting hundreds to low thousands of users",
    interpretation_b:
      "Distributed auto-scaling infrastructure for high concurrency and multi-region traffic",
    question:
      "What expected user count and peak traffic should v1 comfortably support?",
  },
  {
    term: "seamless",
    category: "quality",
    interpretation_a:
      "Working integration with standard redirect or webhook flows",
    interpretation_b:
      "Fully white-labeled, single-screen UX with automatic retries and instant sync",
    question:
      "Which specific step in the user journey must feel seamless, and what errors are acceptable?",
  },
  {
    term: "robust",
    category: "quality",
    interpretation_a:
      "Form validation, graceful error messages, and basic automated tests",
    interpretation_b:
      "High-availability redundancy, audit logging, monitoring, and full test coverage",
    question:
      "What level of uptime, error handling, and automated testing do you require for launch?",
  },
  {
    term: "ai-powered",
    category: "quality",
    interpretation_a:
      "Lightweight LLM API call for summaries, Q&A, or classification",
    interpretation_b:
      "Custom model training, RAG pipeline, evaluations, and latency/cost tuning",
    question:
      "What exact AI input and output do you expect, and is an off-the-shelf LLM API acceptable?",
  },
  {
    term: "smart",
    category: "quality",
    interpretation_a: "Rule-based logic and helpful defaults/filters",
    interpretation_b: "Machine learning personalization or adaptive LLM behavior",
    question:
      "Should this 'smart' behavior use deterministic rules or an AI/ML model?",
  },
  {
    term: "affordable",
    category: "budget",
    interpretation_a:
      "Phased MVP starting with the single highest-value feature",
    interpretation_b:
      "All requested features kept within a modest fixed price",
    question: "What budget range feels affordable for v1?",
  },
  {
    term: "enterprise-grade",
    category: "quality",
    interpretation_a: "Role-based access, SSL, backups, and clear documentation",
    interpretation_b:
      "SSO/SAML, SOC2/ISO controls, audit logs, SLA, and penetration testing",
    question:
      "Which specific security, compliance, or SLA requirements must be met for launch?",
  },
];

export const CONFLICT_RULES: ConflictRule[] = [
  {
    rule_id: "simple_plus_payments",
    severity: "high",
    title: "Simple scope vs. payment processing",
    explanation:
      "The request frames the project as simple/minimal while also requiring online payments, which introduce checkout flows, webhooks, refunds, failed-payment states, taxes, and compliance testing.",
    group_a: [
      "simple",
      "basic",
      "minimal",
      "quick",
      "just a landing page",
      "brochure",
      "mvp",
    ],
    group_b: [
      "payment",
      "payments",
      "stripe",
      "razorpay",
      "paypal",
      "checkout",
      "subscription",
      "subscriptions",
      "billing",
      "refund",
      "invoice",
      "cart",
      "ecommerce",
      "e-commerce",
    ],
    suggested_question:
      "Can payments be a simple hosted checkout link, or do you need a custom cart with subscriptions, refunds, taxes, and invoices?",
  },
  {
    rule_id: "low_budget_plus_complex_scope",
    severity: "high",
    title: "Low budget vs. complex product scope",
    explanation:
      "A tight or low budget conflicts with high-effort features like marketplaces, mobile apps, AI workflows, real-time sync, or payment platforms.",
    group_a: [
      "cheap",
      "low budget",
      "tight budget",
      "budget-friendly",
      "minimal budget",
      "affordable",
      "small budget",
    ],
    group_b: [
      "marketplace",
      "multi-vendor",
      "mobile app",
      "ios and android",
      "ai",
      "ai-powered",
      "real-time",
      "realtime",
      "chat",
      "video",
      "payments",
      "subscription",
      "analytics",
      "crm",
    ],
    suggested_question:
      "Given the budget target, which 1–2 core features should ship in v1 and which items should move to phase 2?",
  },
  {
    rule_id: "urgent_timeline_plus_complex_scope",
    severity: "high",
    title: "Urgent timeline vs. complex scope",
    explanation:
      "An aggressive deadline conflicts with multi-part features requiring design, integration, security review, and QA testing.",
    group_a: [
      "asap",
      "tomorrow",
      "this week",
      "few days",
      "next week",
      "urgent",
      "rush",
      "48 hours",
      "by friday",
    ],
    group_b: [
      "mobile app",
      "payments",
      "stripe",
      "marketplace",
      "dashboard",
      "admin panel",
      "ai",
      "ai-powered",
      "real-time",
      "chat",
      "video",
      "custom cms",
      "booking system",
    ],
    suggested_question:
      "What is the must-have launch slice for the deadline vs. features we can follow up with after launch?",
  },
  {
    rule_id: "offline_plus_realtime",
    severity: "high",
    title: "Offline-first vs. real-time live sync",
    explanation:
      "Offline support combined with live collaborative sync requires conflict resolution, local queues, and sync protocols that sharply increase complexity.",
    group_a: [
      "offline",
      "no internet",
      "works without wifi",
      "local only",
      "local-only",
    ],
    group_b: [
      "real-time",
      "realtime",
      "live updates",
      "live sync",
      "instant sync",
      "collaborative",
      "multiplayer",
      "live chat",
    ],
    suggested_question:
      "When a user edits offline and reconnects, should the newest edit win or should conflicts be flagged for manual merge?",
  },
  {
    rule_id: "simple_plus_auth_roles",
    severity: "high",
    title: "Simple scope vs. auth & role-based access",
    explanation:
      "Describing the build as simple conflicts with login, admin panels, or multi-role permissions, which require auth security, password reset, and CRUD screens.",
    group_a: ["simple", "basic", "minimal", "quick", "small", "brochure"],
    group_b: [
      "admin panel",
      "admin dashboard",
      "dashboard",
      "role",
      "roles",
      "permissions",
      "rbac",
      "login",
      "authentication",
    ],
    suggested_question:
      "How many user roles are needed for v1, and what exact screens does each role see?",
  },
  {
    rule_id: "fixed_scope_plus_open_ended",
    severity: "medium",
    title: "Fixed price/scope vs. open-ended terms",
    explanation:
      "Fixed-price or no-extra-cost commitments conflict with open-ended phrasing such as 'etc.', 'and more', or unlimited revisions.",
    group_a: [
      "fixed price",
      "fixed budget",
      "no extra cost",
      "all inclusive",
      "all-inclusive",
      "locked scope",
    ],
    group_b: [
      "etc",
      "and more",
      "tbd",
      "tweaks along the way",
      "unlimited revisions",
    ],
    suggested_question:
      "To lock a fixed quote, can we replace open-ended phrases with a numbered feature list and revision cap?",
  },
  {
    rule_id: "single_page_plus_multi_module",
    severity: "medium",
    title: "Single-page site vs. multi-module features",
    explanation:
      "A one-page or landing-page scope conflicts with multi-route modules like blogs, forums, CMS, booking systems, client portals, or CRMs.",
    group_a: [
      "single page",
      "one page",
      "one-pager",
      "landing page",
      "static page",
    ],
    group_b: [
      "blog",
      "forum",
      "marketplace",
      "booking system",
      "crm",
      "portal",
      "client portal",
      "cms",
      "admin panel",
    ],
    suggested_question:
      "Should this expand into a multi-page application, or link out to hosted tools for the extra modules?",
  },
  {
    rule_id: "lightweight_plus_heavy_media",
    severity: "medium",
    title: "Lightweight/fast goal vs. heavy media or animations",
    explanation:
      "Goals like fast loading or minimal weight conflict with 3D/WebGL, autoplay video, parallax, or heavy animation bundles.",
    group_a: [
      "lightweight",
      "blazing fast",
      "fast loading",
      "ultra fast",
      "minimal",
      "static",
    ],
    group_b: [
      "3d",
      "webgl",
      "autoplay video",
      "background video",
      "parallax",
      "heavy animations",
    ],
    suggested_question:
      "Should we prioritize top page-speed scores or richer visual motion, and where is the acceptable tradeoff?",
  },
  {
    rule_id: "no_login_plus_personalization",
    severity: "medium",
    title: "No login vs. user-specific saved state",
    explanation:
      "Avoiding user accounts conflicts with features like saved profiles, order history, favorites, or cross-device sync.",
    group_a: ["no login", "no signup", "no sign up", "anonymous", "no account"],
    group_b: [
      "saved preferences",
      "user profile",
      "favorites",
      "bookmarks",
      "cross-device",
    ],
    suggested_question:
      "Should saved data live only in this browser, or do you want lightweight sign-in like magic email links?",
  },
  {
    rule_id: "privacy_plus_tracking",
    severity: "medium",
    title: "Zero tracking vs. third-party analytics pixels",
    explanation:
      "Zero-data or no-tracking commitments conflict with advertising pixels, session replay tools, or retargeting scripts.",
    group_a: ["no tracking", "zero data", "no cookies", "no storage"],
    group_b: [
      "google analytics",
      "meta pixel",
      "facebook pixel",
      "hotjar",
      "retargeting",
      "session replay",
    ],
    suggested_question:
      "Which exact analytics scripts are required, and should they wait behind an explicit consent banner?",
  },
];
