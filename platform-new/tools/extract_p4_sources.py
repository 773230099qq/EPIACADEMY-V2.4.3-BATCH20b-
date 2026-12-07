#!/usr/bin/env python3
"""EPIACADEMY P4 — extract verbatim assessment-framework source assets.

1. Legacy Competency Rubric (0-3 each): 5 domains x 4 levels — the historical
   rubric table, copied cell-for-cell.
2. Capstone Framework section — evidence-system source material.
3. I-205 code conflict evidence — both definitions, verbatim, no resolution.

Outputs: data/rubric-legacy.json, data/capstone-framework.json,
         data/i205-conflict.json
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO = ROOT.parent
SOURCE = REPO / "EPIACADEMY-V2.4.3-BATCH20c-OPTIMIZED.html"
DATA = ROOT / "data"

html = SOURCE.read_text(encoding="utf-8")


def section(start_pat, end_pat):
    m = re.search(start_pat, html)
    assert m, f"start not found: {start_pat}"
    s = m.start()
    m2 = re.search(end_pat, html[s + 10:])
    assert m2, f"end not found: {end_pat}"
    return s, html[s: s + 10 + m2.start()]


# ---- Competency Rubric (0-3) ----
rs, rubric_sec = section(r'<h3[^>]*>Competency Rubric \(0', r'<h3[^>]*>E-505')
rows = re.findall(r'<tr>(.*?)</tr>', rubric_sec, re.S)
assert len(rows) == 6, f"rubric rows: expected 6 (header + 5 domains), got {len(rows)}"
parsed = []
for row in rows:
    cells = [re.sub(r'<[^>]+>', '', c).strip() for c in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', row, re.S)]
    assert len(cells) == 5, f"rubric row cells: {len(cells)}"
    parsed.append(cells)
rubric = {
    "id": "rubric-legacy-0-3",
    "provisional": True,
    "scale": {"0": parsed[0][1], "1": parsed[0][2], "2": parsed[0][3], "3": parsed[0][4]},
    "domains": [
        {"domain": r[0], "0": r[1], "1": r[2], "2": r[3], "3": r[4]} for r in parsed[1:]
    ],
    "source": {"file": SOURCE.name, "byte_offset": rs},
}
assert len(rubric["domains"]) == 5
assert rubric["domains"][0]["domain"].startswith("Raw")
(DATA / "rubric-legacy.json").write_text(json.dumps(rubric, ensure_ascii=False, indent=1), encoding="utf-8")

# ---- Capstone Framework ----
cs, cap_sec = section(r'<h3[^>]*>Capstone Framework', r'<h3[^>]*>Competency Rubric')
cap_text = re.sub(r'<[^>]+>', ' ', cap_sec)
cap_text = re.sub(r'\s+', ' ', cap_text).strip()
assert len(cap_text) > 400, f"capstone text too short: {len(cap_text)}"
(DATA / "capstone-framework.json").write_text(json.dumps({
    "id": "capstone-framework-legacy",
    "provisional": True,
    "text": cap_text,
    "html": cap_sec,
    "source": {"file": SOURCE.name, "byte_offset": cs},
}, ensure_ascii=False, indent=1), encoding="utf-8")

# ---- I-205 conflict evidence ----
mi = html.find("MIYAR_ASSIGN")
assert mi > 0
cs_start = html.rfind("Open conflict", mi - 400, mi)
assert cs_start > 0
para_end = html.find("</p>", mi)
conflict_para = re.sub(r'<[^>]+>', ' ', html[cs_start:para_end])
conflict_para = re.sub(r'\s+', ' ', conflict_para).strip()

lo_start = html.find("LO1:", para_end)
assert lo_start > 0
lo_end = html.find("</p>", lo_start)
lo_para = re.sub(r'<[^>]+>', ' ', html[lo_start:lo_end])
lo_para = re.sub(r'\s+', ' ', lo_para).strip()

assign_hits = [m.start() for m in re.finditer(r'I-205', html)]
assert len(assign_hits) >= 2

i205 = {
    "code": "I-205",
    "status": "OPEN — decision reserved to the repository owner; no silent merge, no renaming",
    "definition_A": {
        "source": "MIYAR_ASSIGN (as reported in the legacy verification log)",
        "title": "Applied Biostatistics: Tests and Intervals",
        "content_summary": "t-test, chi-square, CI, power",
        "evidence": conflict_para,
    },
    "definition_B": {
        "source": "Pack 13 (v0.23–v0.34 identical, 2,289 chars per legacy audit)",
        "title": "Association & Impact",
        "content_summary": "RR, RD, OR, AF, PAF, NNT/NNH",
        "evidence": lo_para,
    },
    "occurrences_of_code_in_file": len(assign_hits),
    "relation_to_units": {
        "definition_A_topics": ["U52 t-test", "U60 non-parametric tests", "U59 chi-square (adjacent)"],
        "definition_B_topics": ["U46/U47 RR-OR family", "U48 AF/PAF family (adjacent units by title)"],
    },
    "source": {"file": SOURCE.name, "byte_offsets": {"conflict_paragraph": cs_start, "pack13_objectives": lo_start}},
}
(DATA / "i205-conflict.json").write_text(json.dumps(i205, ensure_ascii=False, indent=1), encoding="utf-8")

print(f"rubric-legacy.json      : {len(rubric['domains'])} domains x 4 levels")
print(f"capstone-framework.json : {len(cap_text)} chars")
print(f"i205-conflict.json      : 2 definitions, {len(assign_hits)} code occurrences, status OPEN")
print("P4 SOURCE EXTRACTION OK")
