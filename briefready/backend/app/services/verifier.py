# TODO [PRINCE]: Python quote-in-clause verification check -> move failed claims to Quarantine.
rom __future__ import annotations
import re
from typing import Any, Iterable, Literal, Mapping, Optional, Sequence, Tuple
MatchType = Literal["exact", "normalized"]
VALID_DIFF_CATEGORIES = frozenset({"answered", "new", "changed"})
_SMART_TRANSLATION = str.maketrans(
    {
        "\u2018": "'",
        "\u2019": "'",
        "\u201a": "'",
        "\u201b": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u201e": '"',
        "\u2013": "-",
        "\u2014": "-",
        "\u00a0": " ",
    }
)
def _to_dict(item: Any) -> Any:
    """Convert a Pydantic model / dataclass-like object to a plain dict."""
    if isinstance(item, Mapping):
        return dict(item)
    if hasattr(item, "model_dump") and callable(item.model_dump):
        return item.model_dump()
    if hasattr(item, "dict") and callable(item.dict):
        return item.dict()
    return item
  ef build_clause_map(clauses: Iterable[Any]) -> dict[str, str]:
    """Build a mapping ``{clause_id: clause_text}`` from dicts or model objects.
    Accepts items containing ``id`` / ``clause_id`` and ``text`` keys or
    attributes. Empty or malformed entries are ignored cleanly.
    """
    clause_map: dict[str, str] = {}
    for raw in clauses:
        data = _to_dict(raw)
        if isinstance(data, Mapping):
            cid = data.get("id") or data.get("clause_id")
            text = data.get("text")
        else:
            cid = getattr(data, "id", None) or getattr(data, "clause_id", None)
            text = getattr(data, "text", None)
        if isinstance(cid, str) and cid.strip() and isinstance(text, str):
            clause_map[cid.strip()] = text
    return clause_map
def _normalize_with_map(text: str) -> Tuple[str, list[int]]:
    """Normalize smart quotes/dashes and collapse whitespace while keeping
    an index map back to the original string character positions.
    """
    out_chars: list[str] = []
    index_map: list[int] = []
    in_whitespace = False
    for idx, ch in enumerate(text):
        mapped = ch.translate(_SMART_TRANSLATION)
        if mapped.isspace():
            if out_chars and not in_whitespace:
                out_chars.append(" ")
                index_map.append(idx)
                in_whitespace = True
        else:
            out_chars.append(mapped)
            index_map.append(idx)
            in_whitespace = False
    # Trim trailing collapsed space if present.
    if out_chars and out_chars[-1] == " ":
        out_chars.pop()
        index_map.pop()
      return "".join(out_chars), index_map
def _normalize_text(text: str) -> str:
    """Normalize smart quotes, dashes, and repeated whitespace."""
    normalized, _ = _normalize_with_map(text)
    return normalized
def find_quote_offsets(
    quote: str,
    clause_text: str,
    *,
    case_sensitive: bool = True,
) -> Optional[Tuple[int, int, MatchType]]:
    """Locate ``quote`` inside ``clause_text`` and return ``(start, end, match_type)``.
    First checks for an exact raw substring match. If that fails, normalizes
    typographic quotes/dashes and collapses whitespace runs so minor formatting
    differences (such as line wraps) still map back to accurate original offsets.
    Returns ``None`` if no verbatim match exists.
    """
    if not quote or not clause_text:
        return None
    # 1. Exact substring match (preferred).
    exact_idx = clause_text.find(quote)
    if exact_idx != -1:
        return (exact_idx, exact_idx + len(quote), "exact")
    if not case_sensitive:
        ci_idx = clause_text.lower().find(quote.lower())
        if ci_idx != -1:
            return (ci_idx, ci_idx + len(quote), "normalized")
    # 2. Normalized substring match (smart quotes/dashes + whitespace collapse).
    norm_clause, idx_map = _normalize_with_map(clause_text)
    norm_quote = _normalize_text(quote)
    if not norm_quote:
        return None
    haystack = norm_clause if case_sensitive else norm_clause.lower()
    needle = norm_quote if case_sensitive else norm_quote.lower()
    norm_idx = haystack.find(needle)
    if norm_idx == -1:
        return None
      orig_start = idx_map[norm_idx]
    orig_end_char = idx_map[norm_idx + len(needle) - 1]
    orig_end = orig_end_char + 1
    # Preserve exact non-normalized quote length if possible when trailing chars
    # match the original slice cleanly.
    return (orig_start, min(orig_end, len(clause_text)), "normalized")
def verify_quote_in_clause(
    quote: Optional[str],
    clause_text: str,
    *,
    case_sensitive: bool = True,
    min_quote_length: int = 3,
    strict_exact: bool = False,
) -> Tuple[bool, Optional[MatchType], Optional[Tuple[int, int]], Optional[str]]:
    """Verify that ``quote`` appears verbatim inside ``clause_text``.
    Returns ``(is_valid, match_type, span, error_reason)``.
    """
    if not isinstance(quote, str) or not quote.strip():
        return (False, None, None, "empty_quote")
    stripped = quote.strip()
    # Reject degenerate punctuation-only or overly short quotes (e.g. "." or "a").
    alnum_count = len(re.findall(r"[A-Za-z0-9]", stripped))
    if len(stripped) < min_quote_length or alnum_count == 0:
        return (False, None, None, "quote_too_short")
    if strict_exact:
        idx = clause_text.find(stripped)
        if idx == -1 and not case_sensitive:
            idx = clause_text.lower().find(stripped.lower())
            if idx != -1:
                return (True, "normalized", (idx, idx + len(stripped)), None)
        if idx == -1:
            return (False, None, None, "quote_not_in_clause")
        return (True, "exact", (idx, idx + len(stripped)), None)
    result = find_quote_offsets(stripped, clause_text, case_sensitive=case_sensitive)
    if result is None:
        return (False, None, None, "quote_not_in_clause")
    start, end, match_type = result
    return (True, match_type, (start, end), None)
def _make_quarantine_entry(
    raw_item: Any,
    reason: str,
    detail: str,
    clause_id: Optional[str] = None,
    quote: Optional[str] = None,
) -> dict[str, Any]:
    return {
        "item": raw_item,
        "reason": reason,
        "clause_id": clause_id,
        "quote": quote,
        "detail": detail,
    }
def verify_item(
    raw_item: Any,
    clause_map: Mapping[str, str],
    *,
    quote_field: str = "quote",
    summary_field: Optional[str] = "summary",
    case_sensitive: bool = True,
    min_quote_length: int = 3,
    strict_exact: bool = False,
) -> Tuple[Optional[dict[str, Any]], Optional[dict[str, Any]]]:
    """Verify a single extracted item against ``clause_map``.
    Returns ``(verified_item, None)`` on success or ``(None, quarantine_entry)``
    on failure.
    """
    data = _to_dict(raw_item)
    if not isinstance(data, Mapping):
        return (
            None,
            _make_quarantine_entry(
                raw_item=raw_item,
                reason="invalid_item_type",
                detail=f"Expected mapping item, got {type(raw_item).__name__}.",
            ),
        )
    item = dict(data)
    clause_id_raw = item.get("clause_id")
    quote_raw = item.get(quote_field)
    if not isinstance(clause_id_raw, str) or not clause_id_raw.strip():
        return (
            None,
            _make_quarantine_entry(
                raw_item=item,
                reason="missing_clause_id",
               quote=quote_raw if isinstance(quote_raw, str) else None,
                detail="Item is missing a valid clause_id reference.",
            ),
        )
    clause_id = clause_id_raw.strip()
    if clause_id not in clause_map:
        return (
            None,
            _make_quarantine_entry(
                raw_item=item,
                reason="unknown_clause_id",
                clause_id=clause_id,
                quote=quote_raw if isinstance(quote_raw, str) else None,
                detail=f"Referenced clause_id '{clause_id}' does not exist.",
            ),
        )
    if summary_field is not None:
        summary_val = item.get(summary_field)
        if not isinstance(summary_val, str) or not summary_val.strip():
            return (
                None,
                _make_quarantine_entry(
                    raw_item=item,
                    reason="missing_summary",
                    clause_id=clause_id,
                    quote=quote_raw if isinstance(quote_raw, str) else None,
                    detail=f"Item is missing a non-empty '{summary_field}' field.",
                ),
            )
    is_valid, match_type, span, error_reason = verify_quote_in_clause(
        quote_raw if isinstance(quote_raw, str) else None,
        clause_map[clause_id],
        case_sensitive=case_sensitive,
        min_quote_length=min_quote_length,
        strict_exact=strict_exact,
    )
    if not is_valid or span is None or match_type is None:
        reason = error_reason or "quote_not_in_clause"
        details = {
            "empty_quote": f"Item citing '{clause_id}' has an empty quote.",
            "quote_too_short": (
                f"Quote '{str(quote_raw).strip()}' is too short or lacks alphanumeric content."
            ),
           "quote_not_in_clause": (
                f"Quote was not found verbatim inside clause {clause_id}."
            ),
        }
        return (
            None,
            _make_quarantine_entry(
                raw_item=item,
                reason=reason,
                clause_id=clause_id,
                quote=quote_raw if isinstance(quote_raw, str) else None,
                detail=details.get(reason, "Quote verification failed."),
            ),
        )
    item["clause_id"] = clause_id
    item[quote_field] = quote_raw.strip()
    item["match_type"] = match_type
    item["quote_span"] = [span[0], span[1]]
    return (item, None)
def verify_analysis_result(
    raw_result: Mapping[str, Any],
    clauses: Sequence[Any],
    *,
    case_sensitive: bool = True,
    min_quote_length: int = 3,
    strict_exact: bool = False,
) -> dict[str, Any]:
    """Verify a full Gemini extraction payload against source ``clauses``.
    Checks:
    - ``requirements`` (quote field: ``quote``, requires ``summary``)
    - ``expectation_gaps`` (quote field: ``phrase``, requires ``question``)
    - ``brief_items`` (optional; quote field: ``quote``, requires ``summary``)
    All rejected items are collected in ``quarantined`` with explicit reasons.
    Non-clause fields such as ``missing_items`` and ``brief_summary`` are passed
    through cleanly.
    """
    clause_map = build_clause_map(clauses)
    quarantined: list[dict[str, Any]] = []
    verified_requirements: list[dict[str, Any]] = []
    for raw_req in raw_result.get("requirements") or []:
        verified, rejected = verify_item(
            raw_req,
            clause_map,
            quote_field="quote",
            summary_field="summary",
            case_sensitive=case_sensitive,
            min_quote_length=min_quote_length,
            strict_exact=strict_exact,
        )
      if verified is not None:
            verified.setdefault("id", f"R{len(verified_requirements) + 1}")
            verified_requirements.append(verified)
        elif rejected is not None:
            rejected["source_list"] = "requirements"
            quarantined.append(rejected)
    verified_gaps: list[dict[str, Any]] = []
    for raw_gap in raw_result.get("expectation_gaps") or []:
        # Accept either 'phrase' or fallback 'quote' key for resilience.
        gap_data = _to_dict(raw_gap)
        quote_field = "phrase"
        if isinstance(gap_data, Mapping) and "phrase" not in gap_data and "quote" in gap_data:
            quote_field = "quote"
        verified, rejected = verify_item(
            raw_gap,
            clause_map,
            quote_field=quote_field,
            summary_field="question",
            case_sensitive=case_sensitive,
            min_quote_length=min_quote_length,
            strict_exact=strict_exact,
        )
        if verified is not None:
            verified.setdefault("id", f"G{len(verified_gaps) + 1}")
            if quote_field == "quote" and "phrase" not in verified:
                verified["phrase"] = verified["quote"]
            verified_gaps.append(verified)
        elif rejected is not None:
            rejected["source_list"] = "expectation_gaps"
            quarantined.append(rejected)
    output: dict[str, Any] = {
        "requirements": verified_requirements,
        "expectation_gaps": verified_gaps,
        "missing_items": list(raw_result.get("missing_items") or []),
        "brief_summary": str(raw_result.get("brief_summary") or "").strip(),
        "quarantined": quarantined,
    }
    if "brief_items" in raw_result:
        verified_brief_items: list[dict[str, Any]] = []
        for raw_bi in raw_result.get("brief_items") or []:
            verified, rejected = verify_item(
                raw_bi,
                clause_map,
                quote_field="quote",
                summary_field="summary",
                case_sensitive=case_sensitive,
                min_quote_length=min_quote_length,
                strict_exact=strict_exact,
                )
            if verified is not None:
                verified_brief_items.append(verified)
            elif rejected is not None:
                rejected["source_list"] = "brief_items"
                quarantined.append(rejected)
        output["brief_items"] = verified_brief_items
    return output
def verify_diff_result(
    raw_diff: Mapping[str, Any],
    reply_clauses: Sequence[Any],
    *,
    case_sensitive: bool = True,
    min_quote_length: int = 3,
    strict_exact: bool = False,
) -> dict[str, Any]:
    """Verify AI reply-diff items strictly against indexed ``reply_clauses``.
    Accepts either a flat ``diff_items`` list or grouped ``answered``, ``new``,
    and ``changed`` lists. Every verified item keeps a grounded ``reply_quote``
    (stored under ``quote``) and ``quote_span`` pointing into ``reply_clauses``.
    """
    clause_map = build_clause_map(reply_clauses)
    quarantined: list[dict[str, Any]] = []
    verified_items: list[dict[str, Any]] = []
    candidates: list[dict[str, Any]] = []
    if isinstance(raw_diff.get("diff_items"), list):
        for entry in raw_diff["diff_items"]:
            candidates.append(_to_dict(entry) if isinstance(_to_dict(entry), Mapping) else entry)
    else:
        for cat in ("answered", "new", "changed"):
            for entry in raw_diff.get(cat) or []:
                item = _to_dict(entry)
                if isinstance(item, Mapping):
                    copy_item = dict(item)
                    copy_item.setdefault("category", cat)
                    candidates.append(copy_item)
                else:
                    candidates.append(item)
    for raw_item in candidates:
        data = _to_dict(raw_item)
        if not isinstance(data, Mapping):
            quarantined.append(
                _make_quarantine_entry(
                    raw_item=raw_item,
                    reason="invalid_item_type",
                    detail=f"Expected mapping diff item, got {type(raw_item).__name__}.",
                )
            )
            continue
          item = dict(data)
        category = str(item.get("category") or "").strip().lower()
        if category not in VALID_DIFF_CATEGORIES:
            quarantined.append(
                _make_quarantine_entry(
                    raw_item=item,
                    reason="invalid_category",
                    clause_id=item.get("clause_id") or item.get("reply_clause_id"),
                    quote=item.get("quote") or item.get("reply_quote"),
                    detail=(
                        f"Invalid diff category '{category}'. "
                        f"Expected one of: {sorted(VALID_DIFF_CATEGORIES)}."
                    ),
                )
            )
            continue
        # Support both `clause_id`/`quote` and `reply_clause_id`/`reply_quote`.
        if "clause_id" not in item and "reply_clause_id" in item:
            item["clause_id"] = item["reply_clause_id"]
        if "quote" not in item and "reply_quote" in item:
            item["quote"] = item["reply_quote"]
        verified, rejected = verify_item(
            item,
            clause_map,
            quote_field="quote",
            summary_field="summary",
            case_sensitive=case_sensitive,
            min_quote_length=min_quote_length,
            strict_exact=strict_exact,
        )
        if verified is not None:
            verified["category"] = category
            verified["id"] = verified.get("id") or f"D{len(verified_items) + 1}"
            verified.setdefault("decision", "pending")
            verified.setdefault("source", "ai")
          verified_items.append(verified)
        elif rejected is not None:
            rejected["source_list"] = f"diff.{category}"
            quarantined.append(rejected)
    return {
        "diff_items": verified_items,
        "answered": [i for i in verified_items if i["category"] == "answered"],
        "new": [i for i in verified_items if i["category"] == "new"],
        "changed": [i for i in verified_items if i["category"] == "changed"],
        "quarantined": quarantined,
    }
