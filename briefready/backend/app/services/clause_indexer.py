# TODO [ATHARVA]: Split pasted text into numbered sentences/clauses (C1, C2, C3) with exact char offsets.
"""Deterministic clause splitting that keeps exact source offsets.

Invariant: text[c.start_offset:c.end_offset] == c.original_text
"""

import re
import unicodedata

from app.schemas.brief import Clause

_MARKER = re.compile(r"[ \t]*(?:[-*+•‣◦▪●–—]|\(?(?:\d{1,3}|[A-Za-z])[.)])[ \t]+")
# Western punctuation needs following whitespace (so "2.5" survives); CJK does not.
_BOUNDARY = re.compile(r"""[.!?…؟।]+["'”’)\]}]*(?=\s|$)|[。！？]+[」』”’)]*""")
_ABBREVIATION = re.compile(r"(?:\b(?:e\.g|i\.e|vs|mr|mrs|ms|dr|approx|incl))\.$", re.IGNORECASE)
_TERMINATORS = tuple(".!?…؟।。！？:;")


def _blocks(text: str) -> list[tuple[int, int]]:
    """Return line spans without list markers, re-joining hard-wrapped lines."""
    blocks: list[tuple[int, int]] = []
    position = 0
    can_join = False
    for line in text.splitlines(keepends=True):
        body = line.rstrip()
        marker = _MARKER.match(body)
        start = position + (marker.end() if marker else 0)
        end = position + len(body)
        position += len(line)
        if not body:
            can_join = False
            continue
        if can_join and not marker and body.lstrip()[0].islower():
            blocks[-1] = (blocks[-1][0], end)
        else:
            blocks.append((start, end))
        can_join = not body.endswith(_TERMINATORS)
    return blocks


def _sentences(text: str, start: int, end: int) -> list[tuple[int, int]]:
    spans: list[tuple[int, int]] = []
    cursor = start
    for match in _BOUNDARY.finditer(text, start, end):
        if _ABBREVIATION.search(text[max(start, match.end() - 8):match.end()]):
            continue
        spans.append((cursor, match.end()))
        cursor = match.end()
    spans.append((cursor, end))
    return spans


def _is_meaningful(segment: str) -> bool:
    """Keep letters, numbers and symbols such as emoji; drop pure punctuation."""
    return any(c.isalnum() or unicodedata.category(c) == "So" for c in segment)


def index_clauses(text: str, prefix: str = "C") -> list[Clause]:
    """Split text into numbered clauses. Empty or blank input gives []."""
    clauses: list[Clause] = []
    for block_start, block_end in _blocks(text):
        for start, end in _sentences(text, block_start, block_end):
            segment = text[start:end]
            start += len(segment) - len(segment.lstrip())
            end -= len(segment) - len(segment.rstrip())
            if start < end and _is_meaningful(text[start:end]):
                clauses.append(Clause(
                    clause_id=f"{prefix}{len(clauses) + 1}",
                    original_text=text[start:end],
                    start_offset=start,
                    end_offset=end,
                ))
    return clauses
