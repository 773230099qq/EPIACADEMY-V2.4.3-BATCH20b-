#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
EPIACADEMY new-platform P2 — asset extraction from verified sources.

Extracts, without any content alteration:
  - 99 units (JSON) -> data/units.json  (+ provisional_level from the P1 map,
    explicitly marked provisional; l5_candidate flags; NO unit text is changed)
  - 1000 dictionary terms -> data/dictionary.json
  - 63 full lessons (window.FULL_LESSON_U{n}_HTML) -> data/lessons/u{n}.html

Every extraction step asserts counts. Nothing is edited, reordered, or dropped.
"""

import json
import re
import sys
from pathlib import Path

SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(
    "EPIACADEMY-V2.4.3-BATCH20c-OPTIMIZED.html"
)
OUT = Path(__file__).resolve().parent.parent / "data"

PROVISIONAL = {
    "L1": [1, 2, 3, 6, 7, 8, 28, 30, 31, 33, 46, 47, 48, 49, 50, 51,
           82, 86, 87, 88, 89],
    "L2": [4, 5, 9, 10, 12, 13, 14, 15, 32, 34, 35, 37, 39, 40, 52, 53, 55,
           56, 57, 58, 64, 65, 66, 68, 70, 71, 72, 73, 74, 83, 84, 85],
    "L3": [11] + list(range(16, 28)) + [29, 36, 38] + list(range(41, 46)) +
          [54, 59, 60, 61, 62, 63, 67, 69, 75] + list(range(76, 82)) +
          list(range(90, 100)),
}
L5_CANDIDATES = {20, 21, 44, 45, 99}


SIMPLE_ESCAPES = {
    "n": "\n", "t": "\t", "r": "\r", "b": "\b", "f": "\f",
    "v": "\v", "0": "\0", "\\": "\\", "'": "'", '"': '"', "/": "/",
}


def unescape_js_string(s):
    """Decode a JS single-quoted string body, preserving UTF-8 multibyte text."""
    out, i, n = [], 0, len(s)
    while i < n:
        c = s[i]
        if c != "\\":
            out.append(c); i += 1; continue
        nxt = s[i + 1] if i + 1 < n else ""
        if nxt in SIMPLE_ESCAPES:
            out.append(SIMPLE_ESCAPES[nxt]); i += 2
        elif nxt == "u":
            out.append(chr(int(s[i + 2:i + 6], 16))); i += 6
        elif nxt == "x":
            out.append(chr(int(s[i + 2:i + 4], 16))); i += 4
        else:
            out.append(nxt); i += 2
    return "".join(out)


def main():
    html = SRC.read_text(encoding="utf-8")

    m = re.search(r'<script id="global-deep-units-data"[^>]*>', html)
    assert m, "units JSON block not found"
    units = json.loads(html[m.end(): html.index("</script>", m.end())])
    assert len(units) == 99, f"expected 99 units, got {len(units)}"

    m = re.search(r'<script id="miyar-dict-merged-data"[^>]*>', html)
    assert m, "dictionary JSON block not found"
    terms = json.loads(html[m.end(): html.index("</script>", m.end())])
    assert len(terms) == 1000, f"expected 1000 terms, got {len(terms)}"

    l1, l2, l3 = set(PROVISIONAL["L1"]), set(PROVISIONAL["L2"]), set(PROVISIONAL["L3"])
    assert not (l1 & l2 or l1 & l3 or l2 & l3), "provisional sets overlap"
    for u in units:
        uid = u["id"]
        level = "L1" if uid in l1 else "L2" if uid in l2 else "L3" if uid in l3 else None
        out = dict(u)
        out["provisional_level"] = level
        out["provisional"] = True
        out["l5_candidate"] = uid in L5_CANDIDATES
        u.clear()
        u.update(out)

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "units.json").write_text(
        json.dumps(units, ensure_ascii=False, indent=1), encoding="utf-8")
    (OUT / "dictionary.json").write_text(
        json.dumps(terms, ensure_ascii=False, indent=1), encoding="utf-8")

    lessons_dir = OUT / "lessons"
    lessons_dir.mkdir(exist_ok=True)
    n_lessons = 0
    for mm in re.finditer(r"window\.(FULL_LESSON_U(\d+)_HTML)\s*=\s*'", html):
        var, uid = mm.group(1), int(mm.group(2))
        start = mm.end()
        # find the terminating unescaped quote: scan char by char
        i, buf = start, []
        while i < len(html):
            c = html[i]
            if c == "\\" and i + 1 < len(html):
                buf.append(c); buf.append(html[i + 1]); i += 2; continue
            if c == "'":
                break
            buf.append(c); i += 1
        raw = "".join(buf)
        lesson = unescape_js_string(raw)
        (lessons_dir / f"u{uid}.html").write_text(lesson, encoding="utf-8")
        n_lessons += 1
    assert n_lessons == 63, f"expected 63 lessons, got {n_lessons}"

    print(f"units.json       : 99 units (provisional L1={len(l1)} L2={len(l2)} L3={len(l3)}, unmapped={99-len(l1)-len(l2)-len(l3)})")
    print(f"dictionary.json  : 1000 terms")
    print(f"data/lessons/    : {n_lessons} lesson files")


if __name__ == "__main__":
    main()
