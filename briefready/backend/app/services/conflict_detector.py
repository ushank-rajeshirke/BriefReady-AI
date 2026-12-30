# TODO [PRINCE]: Vague-term Expectation-Gap card generator + set-combo conflict rules.
"""Deterministic vague-term detector and set-combo conflict rule engine.
Owner: PRINCE
Pure Python, zero LLM calls, 100% reproducible. Scans indexed clauses for:
1. Ambiguous / subjective phrases that routinely cause scope creep, returning
   grounded character spans plus two plausible unconfirmed interpretations and
   a clarifying question.
2. High-risk term combinations across clauses (e.g. ``simple`` + ``payments``,
   ``low budget`` + ``marketplace``, ``offline`` + ``real-time``).
"""
from __future__ import annotations
import re
from dataclasses import dataclass
from typing import Any, Literal, Mapping, Optional, Sequence
from app.services.verifier import build_clause_map
Severity = Literal["high", "medium", "low"]
@dataclass(frozen=True)
class VagueTermRule:
    term: str
    category: str
    interpretation_a: str
    interpretation_b: str
    question: str
@dataclass(frozen=True)
class ConflictRule:
    rule_id: str
    severity: Severity
    title: str
    explanation: str
    group_a: tuple[str, ...]
    group_b: tuple[str, ...]
    suggested_question: str
# Curated subjective/ambiguous term taxonomy.
VAGUE_TERM_RULES: tuple[VagueTermRule, ...] = (
    # Design & aesthetics
    VagueTermRule(
        term="modern",
        category="design",
        interpretation_a="Clean minimalist layout with crisp typography and generous whitespace",
        interpretation_b="Bold dark-mode visual design with custom motion and rich media",
        question="Could you share 2-3 reference websites that match the 'modern' look you want?",
    ),
  VagueTermRule(
        term="sleek",
        category="design",
        interpretation_a="Subtle, restrained UI using standard component styling",
        interpretation_b="Bespoke high-contrast polish with micro-interactions and custom animations",
        question="What specific visual traits or examples define 'sleek' for your brand?",
    ),
    VagueTermRule(
        term="clean",
        category="design",
        interpretation_a="Simple flat design with limited colors and minimal visual clutter",
        interpretation_b="Editorial grid layout with custom photography, icons, and spacing system",
        question="Are there existing apps or sites whose 'clean' layout you want to mirror?",
    ),
    VagueTermRule(
        term="premium",
        category="design",
        interpretation_a="Polished typography, cohesive color palette, and high-res brand assets",
        interpretation_b="Custom art direction, bespoke illustrations, and interactive storytelling",
        question="Will you provide brand assets/photography, or should design cover bespoke visuals?",
    ),
    VagueTermRule(
        term="minimal",
        category="design",
        interpretation_a="Bare-bones MVP with only essential copy and one primary CTA",
        interpretation_b="Curated luxury minimalism with meticulous spacing and custom type",
        question="Does 'minimal' mean fewer features/pages, or a minimalist visual aesthetic?",
    ),
    VagueTermRule(
        term="intuitive",
        category="design",
        interpretation_a="Standard familiar navigation patterns with clear labels",
        interpretation_b="Guided onboarding, tooltips, and user-tested custom interaction flows",
        question="Which key user task should be effortless on the first visit without instructions?",
    ),
    VagueTermRule(
        term="user-friendly",
        category="design",
        interpretation_a="Mobile-responsive pages with clear forms and readable text",
        interpretation_b="Full UX research pass, accessibility audit, and interactive walkthroughs",
      question="Who is the primary audience and what is their technical comfort level?",
    ),
    VagueTermRule(
        term="pop",
        category="design",
        interpretation_a="Stronger accent colors and higher button contrast",
        interpretation_b="Vibrant custom graphics, kinetic animations, and bold headline treatments",
        question="Which brand colors or visual references feel like the right level of energy?",
    ),
    VagueTermRule(
        term="stunning",
        category="design",
        interpretation_a="Modern responsive theme tailored to your brand palette",
        interpretation_b="Award-style bespoke visual design with custom motion and assets",
        question="What 2 examples would make you say the finished site looks 'stunning'?",
    ),
    # Scope & effort
    VagueTermRule(
        term="simple",
        category="scope",
        interpretation_a="Single static flow or 1-3 basic screens with off-the-shelf components",
        interpretation_b="Full working product behind a clean UI hiding complex backend workflows",
        question="Which exact features are must-haves for v1, and what can wait for phase 2?",
    ),
    VagueTermRule(
        term="basic",
        category="scope",
        interpretation_a="Read-only/form-only functionality with no admin tools or automations",
        interpretation_b="Core CRUD features, user authentication, email alerts, and error handling",
        question="Could you list the exact actions a user must be able to complete in this 'basic' version?",
    ),
    VagueTermRule(
        term="easy",
        category="scope",
        interpretation_a="Low-code or template setup with minimal custom engineering",
        interpretation_b="Custom-built feature that feels effortless to end users but complex under the hood",
        question="Do you mean easy for users to operate, or minimal engineering complexity for v1?",
    ),
  VagueTermRule(
        term="quick",
        category="scope",
        interpretation_a="A focused prototype or single-milestone deliverable shipped quickly",
        interpretation_b="Full production launch with QA, analytics, and deployment compressed in time",
        question="What is your target launch date, and which parts are strictly required by then?",
    ),
    VagueTermRule(
        term="lightweight",
        category="scope",
        interpretation_a="Few dependencies and fast initial load times",
        interpretation_b="Minimal feature set without accounts, database, or third-party integrations",
        question="Are you optimizing for page speed, smaller feature scope, or low hosting cost?",
    ),
    VagueTermRule(
        term="standard",
        category="scope",
        interpretation_a="Common default behavior using hosted third-party services",
        interpretation_b="Industry-specific compliance, custom edge cases, and team workflows",
        question="What existing product represents the 'standard' behavior you expect?",
    ),
    VagueTermRule(
        term="everything",
        category="scope",
        interpretation_a="All core flows explicitly mentioned in this request",
        interpretation_b="End-to-end solution including copywriting, SEO, hosting, QA, and support",
        question="Can we list the exact deliverables included so nothing is assumed outside scope?",
    ),
    VagueTermRule(
        term="etc",
        category="scope",
        interpretation_a="Minor variations of the items directly preceding 'etc.'",
        interpretation_b="Additional unlisted features expected to be covered at the same price",
        question="Could you spell out the exact remaining items instead of 'etc.' so we can price accurately?",
    ),
    VagueTermRule(
        term="and more",
        category="scope",
        interpretation_a="Nice-to-have ideas reserved for a later phase",
        interpretation_b="Core expectations required for final sign-off",
        question="Which specific items fall under 'and more' for v1 versus phase 2?",
    ),
  # Timeline
    VagueTermRule(
        term="asap",
        category="timeline",
        interpretation_a="Within a few days (requires prebuilt templates and tight scope)",
        interpretation_b="Highest priority within 2-4 weeks with standard QA",
        question="What is the exact calendar date you need this live, and is there a hard event behind it?",
    ),
    VagueTermRule(
        term="soon",
        category="timeline",
        interpretation_a="Within the next 1-2 weeks",
        interpretation_b="Within the next 4-6 weeks",
        question="What specific target date or week defines 'soon' for your launch?",
    ),
    VagueTermRule(
        term="urgent",
        category="timeline",
        interpretation_a="Rush delivery with reduced scope and expedited review cycles",
        interpretation_b="Immediate kickoff today with standard full-scope timeline",
        question="What is the hard deadline, and are you available for same-day feedback/approvals?",
    ),
    VagueTermRule(
        term="fast",
        category="timeline",
        interpretation_a="Quick project turnaround and early delivery date",
        interpretation_b="High runtime performance / sub-second page load speed",
        question="Does 'fast' refer to delivery timeline, app performance, or both?",
    ),
    # Quality & technical buzzwords
    VagueTermRule(
        term="scalable",
        category="quality",
        interpretation_a="Clean architecture supporting hundreds to low thousands of users",
        interpretation_b="Distributed auto-scaling infrastructure for high concurrency and multi-region traffic",
        question="What expected user count and peak traffic should v1 comfortably support?",
    ),
    VagueTermRule(
        term="seamless",
        category="quality",
        interpretation_a="Working integration with standard redirect or webhook flows",
        interpretation_b="Fully white-labeled, single-screen UX with automatic retries and instant sync",
        question="Which specific step in the user journey must feel seamless, and what errors are acceptable?",
    ),
    VagueTermRule(
       term="robust",
        category="quality",
        interpretation_a="Form validation, graceful error messages, and basic automated tests",
        interpretation_b="High-availability redundancy, audit logging, monitoring, and full test coverage",
        question="What level of uptime, error handling, and automated testing do you require for launch?",
    ),
    VagueTermRule(
        term="ai-powered",
        category="quality",
        interpretation_a="Lightweight LLM API call for summaries, Q&A, or classification",
        interpretation_b="Custom model training, RAG pipeline, evaluations, and latency/cost tuning",
        question="What exact AI input and output do you expect, and is an off-the-shelf LLM API acceptable?",
    ),
    VagueTermRule(
        term="smart",
        category="quality",
        interpretation_a="Rule-based logic and helpful defaults/filters",
        interpretation_b="Machine learning personalization or adaptive LLM behavior",
        question="Should this 'smart' behavior use deterministic rules or an AI/ML model?",
    ),
    VagueTermRule(
        term="enterprise-grade",
        category="quality",
        interpretation_a="Role-based access, SSL, backups, and clear documentation",
        interpretation_b="SSO/SAML, SOC2/ISO controls, audit logs, SLA, and penetration testing",
        question="Which specific security, compliance, or SLA requirements must be met for launch?",
    ),
    # Budget
    VagueTermRule(
        term="cheap",
        category="budget",
        interpretation_a="Use no-code/template tools with minimal custom work",
        interpretation_b="Full custom solution at a heavily discounted rate",
        question="What concrete budget range do you have allocated so we can recommend the best fit?",
    ),
    VagueTermRule(
        term="affordable",
        category="budget",
        interpretation_a="Phased MVP starting with the single highest-value feature",
        interpretation_b="All requested features kept within a modest fixed price",
        question="What budget range feels affordable for v1?",
    ),
  VagueTermRule(
        term="reasonable",
        category="budget",
        interpretation_a="Market-rate pricing tied to agreed scope and milestones",
        interpretation_b="Lower fixed fee expecting future follow-on work",
        question="Do you have a target budget range in mind to align scope before quoting?",
    ),
)
# Set-combo conflict rules across clauses.
CONFLICT_RULES: tuple[ConflictRule, ...] = (
    ConflictRule(
        rule_id="simple_plus_payments",
        severity="high",
        title="Simple scope vs. payment processing",
        explanation=(
            "The request frames the project as simple/minimal while also requiring "
            "online payments, which introduce checkout flows, webhooks, refunds, "
            "failed-payment states, taxes, and compliance testing."
        ),
        group_a=("simple", "basic", "minimal", "quick", "just a landing page", "brochure", "mvp"),
        group_b=(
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
        ),
        suggested_question=(
            "Can payments be a simple hosted checkout link, or do you need a custom cart "
            "with subscriptions, refunds, taxes, and invoices?"
        ),
    ),
    ConflictRule(
        rule_id="simple_plus_auth_roles",
        severity="high",
        title="Simple scope vs. auth & role-based access",
        explanation=(
            "Describing the build as simple conflicts with login, admin panels, or "
            "multi-role permissions, which require auth security, password reset, "
            "authorization rules, and admin CRUD screens."
        ),
        group_a=("simple", "basic", "minimal", "quick", "small", "brochure"),
        group_b=(
            "admin panel",
            "admin dashboard",
            "dashboard",
            "role",
            "roles",
            "permissions",
            "multi-tenant",
            "sso",
            "rbac",
            "user accounts",
            "login",
            "authentication",
        ),
        suggested_question=(
            "How many user roles are needed for v1, and what exact screens does each role see?"
        ),
    ),
    ConflictRule(
        rule_id="low_budget_plus_complex_scope",
        severity="high",
        title="Low budget vs. complex product scope",
        explanation=(
            "A tight/low budget conflicts with high-effort features like marketplaces, "
            "mobile apps, AI workflows, real-time sync, or payment platforms."
        ),
      group_a=(
            "cheap",
            "low budget",
            "tight budget",
            "budget-friendly",
            "minimal budget",
            "affordable",
            "small budget",
            "shoestring",
            "free",
            "exposure",
        ),
        group_b=(
            "marketplace",
            "multi-vendor",
            "mobile app",
            "ios and android",
            "ai",
            "ai-powered",
            "machine learning",
            "real-time",
            "realtime",
            "chat",
            "video",
            "payments",
            "subscription",
            "analytics",
            "erp",
            "crm",
            "custom api",
        ),
        suggested_question=(
            "Given the budget target, which 1-2 core features should we ship in v1 and "
            "which items should move to phase 2?"
        ),
    ),
    ConflictRule(
        rule_id="urgent_timeline_plus_complex_scope",
        severity="high",
        title="Urgent timeline vs. complex scope",
        explanation=(
            "An aggressive deadline conflicts with multi-part features requiring "
            "design, integration, security review, and QA testing."
        ),
        group_a=(
            "asap",
            "tomorrow",
            "this week",
            "few days",
            "couple of days",
            "couple days",
            "next week",
            "urgent",
            "rush",
            "2 days",
            "48 hours",
            "by friday",
           "launch fast",
        ),
        group_b=(
            "mobile app",
            "ios and android",
            "payments",
            "stripe",
            "marketplace",
            "dashboard",
            "admin panel",
            "ai",
            "ai-powered",
            "real-time",
            "realtime",
            "chat",
            "video",
            "migration",
            "integrations",
            "custom cms",
            "booking system",
        ),
        suggested_question=(
            "What is the must-have launch slice for the deadline vs. features we can "
            "follow up with after launch?"
        ),
    ),
    ConflictRule(
        rule_id="fixed_scope_plus_open_ended",
        severity="medium",
        title="Fixed price/scope vs. open-ended terms",
        explanation=(
            "Fixed-price or no-extra-cost commitments conflict with open-ended phrasing "
            "such as 'etc.', 'and more', 'TBD', or unlimited revisions."
        ),
        group_a=(
            "fixed price",
            "fixed budget",
            "no extra cost",
            "all inclusive",
            "all-inclusive",
            "locked scope",
            "final price",
        ),
        group_b=(
            "etc",
            "and more",
            "whatever it takes",
            "tbd",
            "figure it out",
            "open to ideas",
            "as needed",
            "tweaks along the way",
            "unlimited revisions",
          ),
        suggested_question=(
            "To lock a fixed quote, can we replace open-ended phrases with a numbered "
            "feature list and revision limit?"
        ),
    ),
    ConflictRule(
        rule_id="lightweight_plus_heavy_media",
        severity="medium",
        title="Lightweight/fast goal vs. heavy media or animations",
        explanation=(
            "Goals like fast loading or minimal weight conflict with 3D/WebGL, "
            "autoplay video, parallax, or heavy animation bundles."
        ),
        group_a=(
            "lightweight",
            "blazing fast",
            "fast loading",
            "ultra fast",
            "minimal",
            "static",
        ),
        group_b=(
            "3d",
            "webgl",
            "heavy animations",
            "auto-play video",
            "autoplay video",
            "background video",
            "parallax",
            "interactive animations",
            "lottie",
            "high-res gallery",
        ),
        suggested_question=(
            "Should we prioritize top page-speed scores or richer visual animations, "
            "and where is the acceptable tradeoff?"
        ),
    ),
    ConflictRule(
        rule_id="no_login_plus_personalization",
        severity="medium",
        title="No login vs. user-specific saved state",
        explanation=(
           "Avoiding user accounts conflicts with features like saved profiles, "
            "order history, bookmarks, or cross-device sync."
        ),
        group_a=(
            "no login",
            "no sign up",
            "no signup",
            "no account",
            "no accounts",
            "anonymous",
            "no auth",
            "without login",
        ),
        group_b=(
            "saved preferences",
            "user profile",
            "order history",
            "bookmarks",
            "favorites",
            "my account",
            "private dashboard",
            "personalized",
            "cross-device",
        ),
        suggested_question=(
            "Should saved data live only in this browser (lost on another device), "
            "or do you want lightweight sign-in like magic email links?"
        ),
    ),
    ConflictRule(
        rule_id="offline_plus_realtime",
        severity="high",
        title="Offline-first vs. real-time live sync",
        explanation=(
            "Offline support combined with live collaborative sync requires conflict "
            "resolution, local queues, and synchronization protocols that sharply "
            "increase complexity."
        ),
        group_a=(
            "offline",
            "no internet",
            "works without wifi",
            "local only",
            "local-only",
          ),
        group_b=(
            "real-time",
            "realtime",
            "live updates",
            "live sync",
            "instant sync",
            "collaborative",
            "multiplayer",
            "live chat",
            "streaming",
        ),
        suggested_question=(
            "When a user edits offline and reconnects, should the newest edit win or "
            "should conflicts be flagged for manual merge?"
        ),
    ),
    ConflictRule(
        rule_id="privacy_plus_tracking",
        severity="medium",
        title="Strict privacy / zero storage vs. third-party tracking",
        explanation=(
            "Zero-data or no-tracking commitments conflict with advertising pixels, "
            "session replay tools, CRM sync, or user history tracking."
        ),
        group_a=(
            "no tracking",
            "zero data",
            "no cookies",
            "gdpr strict",
            "zero db",
            "no storage",
            "don't store",
            "do not store",
        ),
        group_b=(
            "google analytics",
            "facebook pixel",
            "meta pixel",
            "retargeting",
            "session replay",
            "hotjar",
            "tracking",
            "user history",
            "crm sync",
            "ad tracking",
        ),
        suggested_question=(
          "Which exact analytics or tracking scripts are required, and should they "
            "wait behind an explicit consent banner?"
        ),
    ),
    ConflictRule(
        rule_id="single_page_plus_multi_module",
        severity="medium",
        title="Single-page site vs. multi-module features",
        explanation=(
            "A one-page or landing-page scope conflicts with multi-route modules like "
            "blogs, forums, CMS, booking systems, or admin portals."
        ),
        group_a=(
            "single page",
            "one page",
            "one-pager",
            "landing page",
            "static page",
            "just one screen",
        ),
        group_b=(
            "blog",
            "forum",
            "community",
            "marketplace",
            "booking system",
            "crm",
            "portal",
            "multi-language",
            "cms",
            "admin panel",
            "search engine",
        ),
        suggested_question=(
            "Should this expand into a multi-page application, or link out to hosted "
            "tools for the extra modules?"
        ),
    ),
)
def _compile_term_pattern(term: str) -> re.Pattern[str]:
    """Build a case-insensitive word-boundary regex for ``term``."""
    escaped = re.escape(term.strip())
    # Allow flexible whitespace inside multi-word phrases.
    escaped = escaped.replace(r"\ ", r"\s+")
    # Handle trailing punctuation terms like "etc." cleanly.
    prefix = r"(?<!\w)" if re.match(r"^\w", term) else ""
    suffix = r"(?!\w)" if re.search(r"\w$", term) else ""
    return re.compile(f"{prefix}{escaped}{suffix}", re.IGNORECASE)
def _extract_snippet(text: str, start: int, end: int, radius: int = 32) -> str:
    """Return a clean short snippet around ``[start:end]`` inside ``text``."""
    left = max(0, start - radius)
    right = min(len(text), end + radius)
    if left > 0:
        space = text.find(" ", left, start)
        if space != -1:
            left = space + 1
    if right < len(text):
        space = text.rfind(" ", end, right)
        if space != -1:
            right = space
    return text[left:right].strip()
def _find_group_matches(
    clause_map: Mapping[str, str],
    terms: Sequence[str],
) -> list[dict[str, Any]]:
    """Find all first-per-(clause, term) matches for a term group."""
    matches: list[dict[str, Any]] = []
    for term in terms:
        pattern = _compile_term_pattern(term)
        for clause_id, text in clause_map.items():
            m = pattern.search(text)
            if m:
                matches.append(
                    {
                        "clause_id": clause_id,
                        "term": term,
                        "quote": m.group(0),
                        "span": [m.start(), m.end()],
                    }
                )
    return matches
def detect_vague_terms(
    clauses: Sequence[Any],
    *,
    rules: Sequence[VagueTermRule] = VAGUE_TERM_RULES,
) -> list[dict[str, Any]]:
    """Scan indexed clauses for subjective or ambiguous terms.
    Returns one grounded match per ``(clause_id, term)`` pair with exact
    character ``span`` offsets for click-to-highlight in ``ClauseViewer``.
    """
    clause_map = build_clause_map(clauses)
    results: list[dict[str, Any]] = []
    seen: set[tuple[str, str]] = set()
    for clause_id, text in clause_map.items():
        for rule in rules:
            pattern = _compile_term_pattern(rule.term)
            match = pattern.search(text)
            if not match:
                continue
            key = (clause_id, rule.term.lower())
            if key in seen:
                continue
            seen.add(key)
            results.append(
                {
                    "clause_id": clause_id,
                    "term": rule.term,
                    "matched_text": match.group(0),
                    "category": rule.category,
                    "span": [match.start(), match.end()],
                    "quote": _extract_snippet(text, match.start(), match.end()),
                    "interpretation_a": rule.interpretation_a,
                    "interpretation_b": rule.interpretation_b,
                    "question": rule.question,
                }
            )
    return results
def detect_conflicts(
    clauses: Sequence[Any],
    *,
    rules: Sequence[ConflictRule] = CONFLICT_RULES,
) -> list[dict[str, Any]]:
    """Detect deterministic set-combo scope conflicts across ``clauses``.
    A rule triggers when at least one term from ``group_a`` and at least one
    term from ``group_b`` appear anywhere across the provided clauses.
    """
    clause_map = build_clause_map(clauses)
    alerts: list[dict[str, Any]] = []
    for rule in rules:
        matches_a = _find_group_matches(clause_map, rule.group_a)
        if not matches_a:
            continue
        matches_b = _find_group_matches(clause_map, rule.group_b)
        if not matches_b:
            continue
        # Select representative evidence (deduplicated by clause_id + term).
        evidence: list[dict[str, Any]] = []
        seen_ev: set[tuple[str, str]] = set()
        for entry in [matches_a[0], matches_b[0]] + matches_a[1:2] + matches_b[1:2]:
            key = (entry["clause_id"], entry["term"].lower())
            if key not in seen_ev:
                seen_ev.add(key)
                evidence.append(entry)
        matched_terms = list(
            dict.fromkeys([m["term"] for m in matches_a] + [m["term"] for m in matches_b])
        )
        clause_ids = list(dict.fromkeys(e["clause_id"] for e in evidence))
        alerts.append(
            {
                "id": f"CF{len(alerts) + 1}",
                "rule_id": rule.rule_id,
                "severity": rule.severity,
                "title": rule.title,
                "explanation": rule.explanation,
                "matched_terms": matched_terms,
                "clause_ids": clause_ids,
                "evidence": evidence,
                "suggested_question": rule.suggested_question,
            }
        )
    # Sort highest severity first for UI display.
    severity_rank = {"high": 0, "medium": 1, "low": 2}
    alerts.sort(key=lambda a: (severity_rank.get(a["severity"], 3), a["rule_id"]))
    for idx, alert in enumerate(alerts, start=1):
        alert["id"] = f"CF{idx}"
    return alerts
def build_fallback_expectation_gaps(
    vague_terms: Sequence[Mapping[str, Any]],
    *,
    limit: int = 6,
) -> list[dict[str, Any]]:
    """Convert detected vague terms into Expectation-Gap Card dicts.
    Useful both as deterministic fallback when Gemini is unavailable and for
    filling gaps Gemini missed.
    """
    gaps: list[dict[str, Any]] = []
    seen_terms: set[str] = set()
    for match in vague_terms:
        term = str(match["term"]).lower()
        if term in seen_terms:
            continue
        seen_terms.add(term)
        gaps.append(
            {
                "id": f"G{len(gaps) + 1}",
                "clause_id": match["clause_id"],
                "phrase": match["matched_text"],
                "category": match["category"],
                "interpretation_a": match["interpretation_a"],
                "interpretation_b": match["interpretation_b"],
                "question": match["question"],
                "source": "rule",
            }
        )
        if len(gaps) >= limit:
            break
    return gaps
def analyze_signals(clauses: Sequence[Any]) -> dict[str, Any]:
    """Run all deterministic pre-AI checks on ``clauses``."""
    vague_terms = detect_vague_terms(clauses)
    conflicts = detect_conflicts(clauses)
    return {
        "vague_terms": vague_terms,
        "conflicts": conflicts,
        "fallback_expectation_gaps": build_fallback_expectation_gaps(vague_terms),
    }


def detect_requirement_conflicts(requirements: Sequence[Any]) -> list[dict[str, Any]]:
    """FastAPI adapter: scan verified ``Requirement`` statements/evidence for rule conflicts."""
    pseudo_clauses = []
    for req in requirements:
        req_id = getattr(req, "requirement_id", None) or (req.get("requirement_id") if isinstance(req, Mapping) else None)
        stmt = getattr(req, "statement", None) or (req.get("statement") if isinstance(req, Mapping) else "")
        ev_list = getattr(req, "evidence", None) or (req.get("evidence") if isinstance(req, Mapping) else [])
        quotes = " ".join(
            getattr(e, "quote", None) or (e.get("quote", "") if isinstance(e, Mapping) else "")
            for e in (ev_list or [])
        )
        if req_id:
            pseudo_clauses.append({"id": req_id, "text": f"{stmt} {quotes}".strip()})

    raw_alerts = detect_conflicts(pseudo_clauses)
    drafts: list[dict[str, Any]] = []
    for alert in raw_alerts:
        ids = alert["clause_ids"]
        if len(ids) >= 2:
            drafts.append(
                {
                    "requirement_ids": ids,
                    "severity": alert["severity"],
                    "explanation": f"{alert['title']}: {alert['explanation']}",
                }
            )
    return drafts
