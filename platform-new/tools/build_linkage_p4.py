#!/usr/bin/env python3
"""EPIACADEMY P4 — per-unit review over all 99 units (revised detection).

Improves the P3 automatic review:
- Bloom verb list expanded after inspecting the 20 previously-undetected units
  (their objectives use understand/manage/link/choose/write/appraise/publish/
  ensure/engage/control — verified in data/units.json).
- Adds course candidates (same level, keyword overlap with courses.json).
- Adds an evidence plan per unit (what artifact proves the learning), derived
  from linked labs/calculators and the competency domain. Quiz bank is recorded
  as knowledge-training only — never as competence evidence.
- Remaining evidence gaps stay flagged, unresolved, provisional.

Outputs: data/linkage_review.json, docs/linkage-review-p4.md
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
courses = json.loads((DATA / "courses.json").read_text(encoding="utf-8"))["courses"]

BLOOM_VERBS = [
    ("Create", ["design", "lead", "develop", "build", "plan", "formulate",
                "write", "author", "compose", "conduct an investigation"]),
    ("Evaluate", ["evaluate", "assess", "appraise", "critique", "critic", "judge", "justify",
                  "recommend", "decide", "review", "defend", "verify"]),
    ("Analyze", ["analy", "compare", "differentiate", "investigate", "interpret",
                 "distinguish", "link", "choose", "select", "control"]),
    ("Apply", ["calculate", "compute", "apply", "use", "determine", "perform",
               "carry out", "manage", "engage", "publish", "disseminate", "ensure", "practice", "report"]),
    ("Understand", ["explain", "describe", "classify", "discuss", "recognize",
                    "summarise", "summarize", "understand"]),
    ("Remember", ["define", "list", "recall", "state", "name", "identify", "memorize"]),
]
BLOOM_ORDER = ["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"]

DOMAIN_KEYWORDS = [
    ("PC-1", "surveillance", ["surveillance", "dews", "reporting", "notification", "completeness", "timeliness", "monitoring", "screening"]),
    ("PC-2", "outbreak", ["outbreak", "epidemic", "investigation", "line list", "epi curve", "attack rate", "picnic", "case definition", "emergency", "disaster"]),
    ("PC-3", "data_analysis", ["data", "cleaning", "quality", "database", "excel", "r ", "python", "sql", "analysis", "table", "2x2", "chart", "graph", "t-test", "non-parametric", "sampling", "statistic"]),
    ("PC-4", "measures", ["measure", "incidence", "prevalence", "rate", "risk", "ratio", "mortality", "morbidity", "count", "proportion", "confidence", "sample size", "indicator"]),
    ("PC-5", "study_design", ["cohort", "case-control", "cross-sectional", "study design", "bias", "confounding", "random", "validity", "causal", "dag", "proposal", "strobe", "observational", "research"]),
    ("PC-6", "communication", ["communicat", "report", "sitrep", "policy", "recommendation", "audience", "presentation", "ethic", "leadership", "program", "evaluation", "publication", "community", "global health", "ihr", "sustainability", "climate"]),
]

CALC_KEYWORDS = {
    "incidence_density": ["incidence", "person-time", "person time", "incidence density"],
    "prevalence": ["prevalence"],
    "cfr": ["cfr", "case fatality", "fatality"],
    "attack_rate": ["attack rate", "attack"],
    "risk_ratio": ["risk ratio", "relative risk", "rr"],
    "odds_ratio": ["odds ratio", "odds"],
    "diagnostic_accuracy": ["sensitivity", "specificity", "ppv", "npv", "screening", "diagnostic"],
    "sample_size_proportion": ["sample size", "sampling"],
    "proportion_ci": ["confidence interval", " ci ", "precision"],
    "vaccine_efficacy": ["vaccine", "vaccination", "immunization", "efficacy"],
    "rate_per_1000": ["per 1,000", "per 1000", "rate"],
    "standardized_rate": ["standardis", "standardiz", "adjustment", "standard"],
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

LEVEL_OF_COURSE = {"Foundation": "L1", "Intermediate": "L2", "Advanced": "L3",
                   "Professional": "L4", "Expert": "L5"}

DOMAIN_ARTIFACT = {
    "PC-1": "تقرير تقييم ترصد (اكتمال/توقيت) مع توصية قابلة للتنفيذ",
    "PC-2": "ملف تحقيق فاشية: تعريف حالة + قائمة خط + منحنى + فرضية مع RR",
    "PC-3": "مخرج تحليل بيانات منظم (جدول/كود/رسم) قابل لإعادة الإنتاج",
    "PC-4": "حسابات مؤشرات بمقامات صحيحة + تفسير وحدود كل مؤشر",
    "PC-5": "بروتوكول/تصميم دراسة مع خطة تحيز وإرباك",
    "PC-6": "SitRep/عرض تواصل موجَّه لجمهور محدد مع توصية",
}


def text_of(u):
    return " ".join([u.get("title", ""), " ".join(u.get("objectives", []))]).lower()


def bloom_axis(text):
    hits = []
    for level, verbs in BLOOM_VERBS:
        found = sorted({v for v in verbs if v in text})
        if found:
            hits.append((level, found))
    top = max((BLOOM_ORDER.index(h[0]) for h in hits), default=-1)
    return {
        "bloom_max": BLOOM_ORDER[top] if top >= 0 else "undetected",
        "verbs_detected": sorted({v for _, vs in hits for v in vs}),
    }


def domain_axis(text):
    hits = []
    for pc, domain, kws in DOMAIN_KEYWORDS:
        found = sorted({k for k in kws if k in text})
        if found:
            hits.append({"competency": pc, "domain": domain, "keywords": found})
    return hits


def evidence_axis(text, level):
    labs_hits = []
    for lab_id, kws in LAB_KEYWORDS.items():
        found = sorted({k for k in kws if k in text})
        if found:
            labs_hits.append({"ref": lab_id, "keywords": found})
    calc_hits = []
    for calc_id, kws in CALC_KEYWORDS.items():
        found = sorted({k for k in kws if k in text})
        if found:
            calc_hits.append({"ref": calc_id, "keywords": found})
    return {"labs": labs_hits, "calculators": calc_hits,
            "quiz_bank": {"L1": "F", "L2": "I", "L3": "E"}.get(level),
            "quiz_role": "knowledge training only — not competence evidence" if level in ("L1", "L2", "L3") else None}


def course_candidates(level, title_en):
    prefix = {"L1": "F-", "L2": "I-", "L3": "A-", "L4": "P-", "L5": "E-"}[level]
    words = set(re.findall(r"[a-z]{3,}", title_en.lower()))
    scored = []
    for c in courses:
        if LEVEL_OF_COURSE[c["level"]] != level:
            continue
        cw = set(re.findall(r"[a-z]{3,}", (c["title_en"] + " " + c["title_ar"]).lower()))
        overlap = words & cw
        if overlap:
            scored.append({"code": c["code"], "overlap": sorted(overlap)})
    return sorted(scored, key=lambda s: -len(s["overlap"]))[:3]


def evidence_plan(domains, ev):
    plan = []
    for lab in ev["labs"]:
        plan.append(f"مخرج مختبر {lab['ref']} (artifact مُقيَّم وفق الروبرك)")
    for calc in ev["calculators"]:
        plan.append(f"حساب مستقل باستخدام {calc['ref']} مع تفسير وحدود")
    if not plan:
        for d in domains:
            a = DOMAIN_ARTIFACT.get(d["competency"])
            if a and a not in plan:
                plan.append(a + " (مقترح — بحاجة تأليف)")
    if not plan:
        plan.append("لا دليل محدد بعد — فجوة أدلة مفتوحة")
    return plan


review = []
for u in units:
    t = text_of(u)
    level = u["provisional_level"]
    bloom = bloom_axis(t)
    domains = domain_axis(t)
    ev = evidence_axis(t, level)
    artifact_required = bool(ev["labs"] or ev["calculators"]) or bool(domains)
    review.append({
        "unit_id": u["id"],
        "title": u["title"],
        "provisional_level": level,
        "provisional": True,
        "axis1_thinking": bloom,
        "axis2_competency_domains": domains,
        "axis3_evidence": ev,
        "course_candidates": course_candidates(level, u["title"]),
        "evidence_plan": evidence_plan(domains, ev),
        "independent_performance_required": artifact_required,
    })

assert len(review) == 99

undetected = [e["unit_id"] for e in review if e["axis1_thinking"]["bloom_max"] == "undetected"]
no_artifact = [e["unit_id"] for e in review
               if not e["axis3_evidence"]["labs"] and not e["axis3_evidence"]["calculators"]]
no_domain = [e["unit_id"] for e in review if not e["axis2_competency_domains"]]
has_courses = sum(1 for e in review if e["course_candidates"])

(DATA / "linkage_review.json").write_text(json.dumps(review, ensure_ascii=False, indent=1), encoding="utf-8")

bloom_counts = Counter(e["axis1_thinking"]["bloom_max"] for e in review)
lab_use = Counter(l["ref"] for e in review for l in e["axis3_evidence"]["labs"])
calc_use = Counter(c["ref"] for e in review for c in e["axis3_evidence"]["calculators"])

md = []
md.append("# مراجعة P4 للوحدات الـ99 — ثلاثة محاور + خطة أدلة\n")
md.append("**الحالة: أولية (`provisional: true` لكل وحدة).** أُعيدت المعالجة بعد فحص فعلي للوحدات العشرين التي لم يُكتشف لها فعل في P3: تبيّن أن أهدافها تبدأ بأفعال (Understand/Manage/Link/Choose/Write/Appraise/Publish/Ensure) لم تكن في قائمة P3 — أُضيفت للقائمة واستُخرجت من نص الأهداف الموجود فعلًا في `data/units.json` (لا اختراع).\n")
md.append("## التغطية بعد المراجعة (قياس فعلي)\n")
md.append("| المؤشر | P3 | P4 |")
md.append("|---|---|---|")
md.append(f"| وحدات بمستوى تفكير مكتشف | 79/99 | {99 - len(undetected)}/99 |")
md.append(f"| وحدات بمجال كفاءة مكتشف | 62/99 | {99 - len(no_domain)}/99 |")
md.append(f"| وحدات بحاسبة أو مختبر مرتبط | 38/99 | {99 - len(no_artifact)}/99 |")
md.append(f"| وحدات بمرشّح مقرر بنفس المستوى | — | {has_courses}/99 |")
md.append("")
md.append("## ما بقي فجوة مفتوحة (لا يُدّعي إغلاقه)\n")
md.append(f"- وحدات بلا فعل بلوم مكتشف حتى بعد التوسيع: {undetected if undetected else 'لا شيء'}")
md.append(f"- وحدات بلا مجال كفاءة مكتشف: {no_domain if no_domain else 'لا شيء'}")
md.append(f"- وحدات بلا حاسبة/مختبر مرتبط: {len(no_artifact)} وحدة — لها خطة دليل مقترحة بحسب مجالها، والتنفيذ يتطلب تأليفًا (P4/P5) لا ربطًا آليًا.")
md.append("")
md.append("## توزيع بلوم بعد المراجعة\n")
for k in BLOOM_ORDER + ["undetected"]:
    if bloom_counts.get(k):
        md.append(f"- {k}: {bloom_counts[k]}")
md.append("")
md.append("## قاعدة الأدلة المطبَّقة\n")
md.append("- بنك الأسئلة (F/I/E) مسجَّل في كل وحدة بعلامة صريحة: **تدريب معرفة فقط — ليس دليل كفاءة**.")
md.append("- دليل الكفاءة = مخرج أداء مستقل: مخرج مختبر مُقيَّم وفق الروبرك، أو حساب مستقل بتفسير، أو artifact بحسب المجال (PC-1..PC-6).")
md.append("- كل وحدة تجيب عن: ماذا سيتعلم (أهداف + بلوم)؟ ماذا يستطيع أن يفعل (مجال الكفاءة + المخرج المطلوب)؟ كيف نثبت (خطة الدليل)؟")
md.append("")
md.append("## البيانات والحسم المعلق\n")
md.append("- `data/linkage_review.json` — 99 مدخلًا مع `course_candidates` و`evidence_plan` و`independent_performance_required`.")
md.append("- الاعتماد النهائي للربط يدوي ووحدة-بوحدة؛ هذا الملف أساس العمل لا بديلًا عنه.")
md.append("- GAP-C67 مستقلة (انظر `docs/gap-c67-closure-requirements.md`).")
(DOCS / "linkage-review-p4.md").write_text("\n".join(md), encoding="utf-8")

print(f"linkage_review.json : 99 entries")
print(f"bloom detected      : {99 - len(undetected)}/99 (was 79/99 in P3)")
print(f"domains             : {99 - len(no_domain)}/99 (was 62/99)")
print(f"calc-or-lab linked  : {99 - len(no_artifact)}/99 (was 38/99)")
print(f"course candidates   : {has_courses}/99")
print("P4 LINKAGE REVIEW OK")
