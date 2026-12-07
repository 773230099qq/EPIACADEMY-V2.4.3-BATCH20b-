#!/usr/bin/env python3
"""EPIACADEMY P3 extractor — labs, practical competencies, course register.

Extracts verifiable assets from the legacy single-file platform
(EPIACADEMY-V2.4.3-BATCH20c-OPTIMIZED.html) into data/ JSON files.
All boundaries are located by heading patterns (not hardcoded offsets)
and asserted. Content is copied byte-for-byte, with status flags preserved
(e.g. Applied B stays "under_correction"; Labs 6-8 stay "stub").
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO = ROOT.parent
SOURCE = REPO / "EPIACADEMY-V2.4.3-BATCH20c-OPTIMIZED.html"
DATA = ROOT / "data"

html = SOURCE.read_text(encoding="utf-8")

H = r'<h([1-4])[^>]*>'
H_END = r'</h\1>'


def find(heading_pattern, occurrence=1):
    hits = list(re.finditer(heading_pattern, html))
    if len(hits) < occurrence:
        raise AssertionError(f"heading not found {occurrence}x: {heading_pattern}")
    return hits[occurrence - 1].start()


def section(start_pat, end_pat, occurrence=1):
    s = find(start_pat, occurrence)
    m = re.search(end_pat, html[s + 10:])
    if not m:
        raise AssertionError(f"end not found: {end_pat}")
    return html[s: s + 10 + m.start()]


LABS = [
    ("lab_a", "lab", "ready", r'<h3[^>]*>Lab A \u2014 ', r'<h3[^>]*>Lab B \u2014 '),
    ("lab_b", "lab", "ready", r'<h3[^>]*>Lab B \u2014 ', r'<h3[^>]*>Lab C \u2014 '),
    ("lab_c", "lab", "ready", r'<h3[^>]*>Lab C \u2014 ', r'<h2[^>]*>Quizzes'),
    ("applied_a", "applied", "ready", r'<h3[^>]*>Applied A \u2014 ', r'<h3[^>]*>Applied B \u2014 '),
    ("applied_b", "applied", "under_correction", r'<h3[^>]*>Applied B \u2014 ', r'<h3[^>]*>Applied C \u2014 '),
    ("applied_c", "applied", "ready", r'<h3[^>]*>Applied C \u2014 ', r'<h3[^>]*>Applied D \u2014 '),
    ("applied_d", "applied", "ready", r'<h3[^>]*>Applied D \u2014 ', r'<h2[^>]*>Gap Closure'),
    ("skills_lab_1", "skills", "synthetic_training", r'<h4[^>]*>Applied Skills Lab 1 \u2014 ', r'<h4[^>]*>Applied Skills Lab 2 \u2014 '),
    ("skills_lab_2", "skills", "synthetic_training", r'<h4[^>]*>Applied Skills Lab 2 \u2014 ', r'<h4[^>]*>Applied Skills Lab 3 \u2014 '),
    ("skills_lab_3", "skills", "synthetic_training", r'<h4[^>]*>Applied Skills Lab 3 \u2014 ', r'<h4[^>]*>Applied Skills Lab 4 \u2014 '),
    ("skills_lab_4", "skills", "synthetic_training", r'<h4[^>]*>Applied Skills Lab 4 \u2014 ', r'<h4[^>]*>Applied Skills Lab 5 \u2014 '),
    ("skills_lab_5", "skills", "synthetic_training", r'<h4[^>]*>Applied Skills Lab 5 \u2014 ', r'<h3[^>]*>3\) \u0628\u064a\u0627\u0646\u0627\u062a \u0644\u062d\u062c'),
    ("labs_6_8", "stub", "stub", r'<h3[^>]*>\u062f\) \u0645\u062e\u062a\u0628\u0631\u0627\u062a \u062c\u062f\u064a\u062f\u0629', r'<h3[^>]*>\u0647\) \u062a\u0642\u064a\u064a\u0645 \u0634\u0627\u0645\u0644'),
]


def split_title(heading_html):
    text = re.sub(r'<[^>]+>', '', heading_html).strip()
    parts = text.split(" / ", 1)
    title_en = parts[0].strip()
    title_ar = parts[1].split(" \u2014 ")[0].strip() if len(parts) > 1 else ""
    return title_en, title_ar


labs = []
for lab_id, family, status, start_pat, end_pat in LABS:
    sec = section(start_pat, end_pat)
    m = re.match(r'<h[1-4][^>]*>(.*?)</h[1-4]>', sec, re.S)
    title_en, title_ar = split_title(m.group(1))
    labs.append({
        "id": lab_id,
        "family": family,
        "status": status,
        "title_en": title_en,
        "title_ar": title_ar,
        "html": sec,
        "source": {
            "file": SOURCE.name,
            "locator": {"start_heading": start_pat, "end_heading": end_pat},
        },
    })

assert len(labs) == 13, f"labs: expected 13, got {len(labs)}"
assert {l["id"] for l in labs} == {
    "lab_a", "lab_b", "lab_c", "applied_a", "applied_b", "applied_c", "applied_d",
    "skills_lab_1", "skills_lab_2", "skills_lab_3", "skills_lab_4", "skills_lab_5", "labs_6_8",
}
assert sum(1 for l in labs if l["family"] == "lab") == 3
assert sum(1 for l in labs if l["family"] == "applied") == 4
assert sum(1 for l in labs if l["family"] == "skills") == 5
assert sum(1 for l in labs if l["status"] == "under_correction") == 1
assert "Under correction" in next(l for l in labs if l["id"] == "applied_b")["html"]
for l in labs:
    assert len(l["html"]) > 150, f"{l['id']} too short: {len(l['html'])}"

(DATA / "labs.json").write_text(json.dumps(labs, ensure_ascii=False, indent=1), encoding="utf-8")

# ---- Six practical competencies ----
comp_sec = section(r'<h3[^>]*>2\) \u0627\u0644\u0643\u0641\u0627\u0621\u0627\u062a \u0627\u0644\u0639\u0645\u0644\u064a\u0629 \u0627\u0644\u0633\u062a', r'<h3[^>]*>3\) \u062a\u0637\u0648\u064a\u0631 \u0627\u0644\u0645\u062e\u062a\u0628\u0631\u0627\u062a')
lis = re.findall(r'<li>(.*?)</li>', comp_sec, re.S)
assert len(lis) == 6, f"competencies: expected 6 li, got {len(lis)}"
competencies = []
for i, li in enumerate(lis, 1):
    text = re.sub(r'<[^>]+>', '', li).strip()
    m = re.match(r'\s*(\d+)\.\s*([^:]+):\s*(.*)', text, re.S)
    assert m, f"competency {i} unparsable: {text[:80]}"
    competencies.append({
        "id": f"PC-{i}",
        "name_ar": m.group(2).strip(),
        "task_ar": m.group(3).strip(),
        "html": "<li>" + li + "</li>",
        "source": {
            "file": SOURCE.name,
            "locator": {"start_heading": r'<h3[^>]*>2) \u0627\u0644\u0643\u0641\u0627\u0621\u0627\u062a \u0627\u0644\u0639\u0645\u0644\u064a\u0629 \u0627\u0644\u0633\u062a', "end_heading": r'<h3[^>]*>3) \u062a\u0637\u0648\u064a\u0631 \u0627\u0644\u0645\u062e\u062a\u0628\u0631\u0627\u062a'},
        },
    })
(DATA / "competencies.json").write_text(json.dumps(competencies, ensure_ascii=False, indent=1), encoding="utf-8")

# ---- Course register ----
course_pat = re.compile(r'<h3[^>]*>((?:F|I|A|P|E)-\d{3})\s*\u2014\s*(.*?)\s*\u2014\s*(Foundation|Intermediate|Advanced|Professional|Expert)\s*\u2022\s*(\d+)h\s*</h3>')
courses = []
for m in course_pat.finditer(html):
    code = m.group(1)
    titles = m.group(2).split(" / ", 1)
    courses.append({
        "code": code,
        "title_en": titles[0].strip(),
        "title_ar": titles[1].strip() if len(titles) > 1 else "",
        "level": m.group(3),
        "hours": int(m.group(4)),
        "source": {"file": SOURCE.name, "byte_offset": m.start()},
    })
assert len(courses) == 31, f"courses: expected 31 full headings, got {len(courses)}"
codes = [c["code"] for c in courses]
assert len(set(codes)) == 31, "duplicate course codes"
assert "E-505" not in codes and "P-402" not in codes and "E-506" not in codes
for c in courses:
    assert c["hours"] in (30, 35, 40, 45), c

# curriculum map level rows (from the Integrated Curriculum Map table)
map_sec = section(r'<h3[^>]*>1\) \u062e\u0631\u064a\u0637\u0629 \u0627\u0644\u0645\u0646\u0627\u0647\u062c \u0627\u0644\u0645\u062a\u0643\u0627\u0645\u0644\u0629', r'<h3[^>]*>2\) \u0627\u0644\u0643\u0641\u0627\u0621\u0627\u062a \u0627\u0644\u0639\u0645\u0644\u064a\u0629 \u0627\u0644\u0633\u062a')
rows = re.findall(r'<tr>(.*?)</tr>', map_sec, re.S)
assert len(rows) == 6, f"curriculum map: expected 6 rows (header + 5 levels), got {len(rows)}"
level_rows = []
for row in rows[1:]:
    cells = [re.sub(r'<[^>]+>', '', c).strip() for c in re.findall(r'<td[^>]*>(.*?)</td>', row, re.S)]
    assert len(cells) == 5, f"row cells: {len(cells)}"
    level_rows.append({
        "level_ar": cells[0],
        "courses_declared": cells[1],
        "learning_outcomes_ar": cells[2],
        "prerequisites_ar": cells[3],
        "assessment_ar": cells[4],
    })
assert len(level_rows) == 5

register = {
    "provisional": True,
    "note": "Course register extracted from the legacy Integrated Curriculum Map and per-course headings. Counts reconcile against declared numbers; conflicts are recorded, not silently resolved.",
    "curriculum_map_levels": level_rows,
    "courses": courses,
    "reconciliation": {
        "declared_in_map": "5 levels, 33 courses, 99 units",
        "full_headings_found": 31,
        "not_found_as_full_heading": [
            "P-402 (declared closed in map: 'P-402 \u0645\u0642\u0641\u0644')",
            "E-505 (declared draft; appears only as a stub mention, no full heading)",
            "E-506 (declared outline; absent from file)",
        ],
        "unit_total_check": 99,
    },
    "open_conflicts": [
        "MIYAR_ASSIGN lists I-205 as 'Applied Biostatistics: Tests and Intervals' while Pack 13 defines I-205 as 'Association & Impact' \u2014 different courses sharing one code; conflict remains open for user decision.",
    ],
    "source": {"file": SOURCE.name},
}
(DATA / "courses.json").write_text(json.dumps(register, ensure_ascii=False, indent=1), encoding="utf-8")

print(f"labs.json        : {len(labs)} entries (3 lab + 4 applied + 5 skills + 1 stub)")
print(f"competencies.json: {len(competencies)} entries (PC-1..PC-6)")
print(f"courses.json     : {len(courses)} full course headings + 5-level map + reconciliation")
print("EXTRACTION OK")
