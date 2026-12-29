"""Business-logic services (verification, conflict rules, reply diff)."""

from app.services.conflict_detector import (
    CONFLICT_RULES,
    VAGUE_TERM_RULES,
    ConflictRule,
    VagueTermRule,
    analyze_signals,
    build_fallback_expectation_gaps,
    detect_conflicts,
    detect_vague_terms,
)
from app.services.diff_engine import (
    apply_decisions,
    detect_heuristic_diff,
    merge_diff_items,
    normalize_locked_brief,
    normalize_open_questions,
)
from app.services.verifier import (
    VALID_DIFF_CATEGORIES,
    build_clause_map,
    find_quote_offsets,
    verify_analysis_result,
    verify_diff_result,
    verify_item,
    verify_quote_in_clause,
)

__all__ = [
    # verifier.py
    "VALID_DIFF_CATEGORIES",
    "build_clause_map",
    "find_quote_offsets",
    "verify_quote_in_clause",
    "verify_item",
    "verify_analysis_result",
    "verify_diff_result",
    # conflict_detector.py
    "VagueTermRule",
    "ConflictRule",
    "VAGUE_TERM_RULES",
    "CONFLICT_RULES",
    "detect_vague_terms",
    "detect_conflicts",
    "build_fallback_expectation_gaps",
    "analyze_signals",
    # diff_engine.py
    "normalize_locked_brief",
    "normalize_open_questions",
    "merge_diff_items",
    "detect_heuristic_diff",
    "apply_decisions",
]
