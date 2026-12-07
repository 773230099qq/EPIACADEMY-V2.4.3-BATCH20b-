#!/usr/bin/env python3
"""EPIACADEMY P3 — per-unit 3-axis review + linkage matrix (all 99 units).

Axis 1 (thinking level): Bloom verb detection in unit objectives.
Axis 2 (competency area): keyword mapping to the six practical competencies
(PC-1..PC-6) and core epidemiology domains.
Axis 3 (evidence links): connected labs, calculators, and quiz banks.

Every mapping is generated from declared keywords and marked provisional:
it is a review work-base, not an approved academic mapping.
Outputs: data/linkage.json and docs/linkage-matrix.md
"""
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
DOCS = ROOT / "docs"

units = json.loads((DATA / "units.json").read_text(encoding="utf-8"))
labs = json.loads((DATA / "labs.json").read_text(encoding="utf-8"))
calcs = json.loads((DATA / "calculators.json").read_text(encoding="utf-8"))

BLOOM_VERBS = [
    ("Create", ["design", "lead", "develop", "build", "plan", "conduct an investigation", "formulate", "write a"]),
    ("Evaluate", ["evaluate", "assess", "critique", "judge", "justify", "recommend", "decide", "review"]),
    ("Analyze", ["analy", "compare", "differentiate", "investigate", "interpret", "distinguish", "identify sources"]),
    ("Apply", ["calculate", "compute", "apply", "use", "construct", "determine", "perform", "carry out"]),
    ("Understand", ["explain", "describe", "interpret", "classify", "discuss", "recognize", "summarise", "summarize"]),
    ("Remember", ["define", "list", "recall", "state", "name", "identify"]),
]

DOMAIN_KEYWORDS = [
    ("PC-1", "surveillance", ["surveillance", "dews", "reporting", "notification", "completeness", "timeliness", "monitoring"]),
    ("PC-2", "outbreak", ["outbreak", "epidemic", "investigation", "line list", "epi curve", "attack rate", "picnic", "case definition"]),
    ("PC-3", "data_analysis", ["data", "cleaning", "quality", "database", "excel", "r ", "python", "sql", "analysis", "table", "2x2", "chart", "graph"]),
    ("PC-4", "measures", ["measure", "incidence", "prevalence", "rate", "risk", "ratio", "mortality", "morbidity", "count", "proportion", "confidence", "sample size"]),
    ("PC-5", "study_design", ["cohort", "case-control", "cross-sectional", "study design", "bias", "confounding", "random", "screening", "validity", "causal", "dag"]),
    ("PC-6", "communication", ["communicat", "report", "sitrep", "policy", "recommendation", "audience", "presentation", "ethic", "leadership", "program", "evaluation"]),
]

CALC_KEYWORDS = {
    "incidence_density": ["incidence", "person-time", "person time", "incidence density"],
    "prevalence": ["prevalence"],
    "cfr": ["cfr", "case fatality", "fatality"],
    "attack_rate": ["attack rate", "attack"],
    "risk_ratio": ["risk ratio", "relative risk", " rr ", "rr"],
    "odds_ratio": ["odds ratio", " or ", "odds"],
    "diagnostic_accuracy": ["sensitivity", "specificity", "ppv", "npv", "screening", "diagnostic"],
    "sample_size_proportion": ["sample size", "sampling"],
    "proportion_ci": ["confidence interval", " ci ", "precision"],
    "vaccine_efficacy": ["vaccine", "vaccination", "immunization", "efficacy"],
    "rate_per_1000": ["per 1,000", "per 1000", "rate"],
    "standardized_rate": ["standardis", "standardiz", "standardis", "adjustment", "standard"],
}

LAB_KEYWORDS = {
    "lab_a": ["line list", "cleaning", "quality", "duplicate", "data"],
    "lab_b": ["epi curve", "epidemic curve", "rate", "outbreak"],
    "lab_c": ["2x2", "table", "risk", "odds", "exposure"],
    "applied_a": ["surveillance", "completeness", "timeliness", "reporting"],
    "applied_b": ["outbreak", "picnic", "food", "cohort"],
    "applied_c": ["confounding", "stratif", "cohort", "crude"],
    "applied_d": ["evaluation", "intervention", "coverage", "effectiveness", "vaccine"],
    "skills_lab_1": ["cleaning", "quality", "data", "excel"],
    "skills_lab_2": [" r ", "statistical software", "analysis", "python", "sql"],
    "skills_lab_3": ["gis", "spatial", "map", "qgis"],
    "skills_lab_4": ["sitrep", "report", "outbreak", "communication"],
    "skills_lab_5": ["chart", "graph", "visual", "curve"],
}

QUIZ_BANK = {"L1": "F", "L2": "I", "L3": "E"}


def text_of(u):
    return " ".join([u.get("title", ""), " ".join(u.get("objectives", []))]).lower()


def bloom_axis(text):
    hits = []
    for level, verbs in BLOOM_VERBS:
        found = [v for v in verbs if v in text]
        if found:
            hits.append((level, found))
    order = ["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"]
    top = max((order.index(h[0]) for h in hits), default=-1)
    return {
        "bloom_max": order[top] if top >= 0 else "undetected",
        "verbs_detected": sorted({v for _, vs in hits for v in vs}),
    }


def domain_axis(text):
    hits = []
    for pc, domain, kws in DOMAIN_KEYWORDS:
        found = [k for k in kws if k in text]
        if found:
            hits.append({"competency": pc, "domain": domain, "keywords": sorted(set(found))})
    return hits


def evidence_axis(text, level):
    ev = {"labs": [], "calculators": [], "quiz_bank": QUIZ_BANK.get(level)}
    for lab_id, kws in LAB_KEYWORDS.items():
        found = [k for k in kws if k in text]
        if found:
            ev["labs"].append({"ref": lab_id, "keywords": sorted(set(found))})
    for calc_id, kws in CALC_KEYWORDS.items():
        found = [k for k in kws if k in text]
        if found:
            ev["calculators"].append({"ref": calc_id, "keywords": sorted(set(found))})
    return ev


linkage = []
for u in units:
    t = text_of(u)
    level = u["provisional_level"]
    entry = {
        "unit_id": u["id"],
        "title": u["title"],
        "provisional_level": level,
        "provisional": True,
        "axis1_thinking": bloom_axis(t),
        "axis2_competency_domains": domain_axis(t),
        "axis3_evidence": evidence_axis(t, level),
    }
    linkage.append(entry)

assert len(linkage) == 99
(DATA / "linkage.json").write_text(json.dumps(linkage, ensure_ascii=False, indent=1), encoding="utf-8")

has_calc = sum(1 for e in linkage if e["axis3_evidence"]["calculators"])
has_lab = sum(1 for e in linkage if e["axis3_evidence"]["labs"])
has_quiz = sum(1 for e in linkage if e["axis3_evidence"]["quiz_bank"])
has_domain = sum(1 for e in linkage if e["axis2_competency_domains"])
bloom_counts = Counter(e["axis1_thinking"]["bloom_max"] for e in linkage)
undetected = [e["unit_id"] for e in linkage if e["axis1_thinking"]["bloom_max"] == "undetected"]
no_evidence = [e["unit_id"] for e in linkage
               if not e["axis3_evidence"]["calculators"] and not e["axis3_evidence"]["labs"]]

lab_use = Counter(l["ref"] for e in linkage for l in e["axis3_evidence"]["labs"])
calc_use = Counter(c["ref"] for e in linkage for c in e["axis3_evidence"]["calculators"])

md = []
md.append("# مصفوفة الربط والمراجعة ثلاثية المحاور — 99 وحدة (P3، أولية)\n")
md.append("**الحالة: أولية وقابلة للنقض (`provisional: true`).** كل ربط هنا مولّد آليًا من الكلمات المفتاحية المعلنة في عنوان الوحدة وأهدافها من `data/units.json`، ومصدر الأدلة من `data/labs.json` و`data/calculators.json` و`data/quizzes.json`. هذا أساس عمل للمراجعة وحدة-بوحدة — **ليس اعتمادًا أكاديميًا**.\n")
md.append("## المنهجية (قابلة لإعادة الإنتاج)\n")
md.append("- المحور 1 — مستوى التفكير: كشف أفعال بلوم في العنوان والأهداف (تذكّر ← فهم ← تطبيق ← تحليل ← تقييم ← إبداع)؛ يُسجَّل أعلى مستوى مع الأفعال المكتشفة. الأداة: `tools/build_linkage.py`.\n")
md.append("- المحور 2 — مجال الكفاءة: ربط بالكفاءات العملية الست PC-1..PC-6 (المستخرجة من المنصة القديمة إلى `data/competencies.json`) عبر كلمات مفتاحية معلنة.\n")
md.append("- المحور 3 — الأدلة: مختبرات مرتبطة (`labs.json`)، حاسبات مرتبطة (`calculators.json`)، وبنك أسئلة بحسب المستوى الأولي (L1→F، L2→I، L3→E).\n")
md.append("## التغطية (قياس فعلي على 99 وحدة)\n")
md.append("| المؤشر | العدد |")
md.append("|---|---|")
md.append(f"| وحدات بها مجال كفاءة مكتشف (محور 2) | {has_domain}/99 |")
md.append(f"| وحدات بها حاسبة مرتبطة (محور 3) | {has_calc}/99 |")
md.append(f"| وحدات بها مختبر مرتبط (محور 3) | {has_lab}/99 |")
md.append(f"| وحدات ببنك أسئلة (محور 3) | {has_quiz}/99 |")
md.append(f"| وحدات بلا أي دليل مكتشف (فجوة مراجعة) | {len(no_evidence)} |")
md.append(f"| وحدات بلا فعل بلوم مكتشف (فجوة أهداف) | {len(undetected)} |")
md.append("")
md.append("## توزيع مستوى التفكير (المحور 1)\n")
for k in ["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create", "undetected"]:
    if bloom_counts.get(k):
        md.append(f"- {k}: {bloom_counts[k]}")
md.append("")
md.append("## استخدام المختبرات عبر الوحدات\n")
for lab in labs:
    md.append(f"- {lab['id']} ({lab['status']}): مرتبط بـ {lab_use.get(lab['id'], 0)} وحدة")
md.append("")
md.append("## استخدام الحاسبات عبر الوحدات\n")
for c in calcs:
    md.append(f"- {c['id']} ({c['legacy_ref']}): مرتبط بـ {calc_use.get(c['id'], 0)} وحدة")
md.append("")
md.append("## فجوات مفتوحة (تُراجع وحدة-بوحدة — لا تُحل آليًا)\n")
md.append(f"- وحدات بلا فعل بلوم مكتشف: {undetected if undetected else 'لا شيء'}")
md.append(f"- وحدات بلا دليل مكتشف (حاسبة/مختبر): {no_evidence if no_evidence else 'لا شيء'}")
md.append("- GAP-C67: الكفاءات التاريخية الـ67 تبقى فجوة مستقلة معلنة — لا يُستبدل هذا الربط بها ولا العكس.")
md.append("- الربط بالكفاءات PC-1..PC-6 ربط أولي بالمجال؛ إثبات الكفاءة يتطلب أدلة أداء حقيقية (GAP-EVID).")
md.append("")
md.append("## البيانات\n")
md.append("- `data/linkage.json` — 99 مدخلًا، كل مدخل: `unit_id`, `provisional_level`, `axis1_thinking`, `axis2_competency_domains`, `axis3_evidence`.")
(DOCS / "linkage-matrix.md").write_text("\n".join(md), encoding="utf-8")

print(f"linkage.json : 99 entries")
print(f"coverage     : domains {has_domain}/99, calcs {has_calc}/99, labs {has_lab}/99, quiz {has_quiz}/99")
print(f"gaps         : bloom-undetected {len(undetected)}, no-evidence {len(no_evidence)}")
print("LINKAGE OK")
