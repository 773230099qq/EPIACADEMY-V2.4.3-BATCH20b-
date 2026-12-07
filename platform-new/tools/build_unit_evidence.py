#!/usr/bin/env python3
"""P5 — Unit evidence drafts: for each of the 99 units, turn the P4 evidence
plan into a concrete authored evidence task:
  - lab-linked plan  -> perform that lab's artifact on NEW synthetic data,
                        scored with the legacy 0-3 rubric.
  - authored plan    -> independent-performance task built around the PC
                        artifact for the unit's domain(s).
  - no domain detected -> requires_manual_authoring (honest gap, no invention).
All entries provisional. Sources: data/linkage_review.json, data/labs.json,
data/assessment-framework.json."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

GAP = "لا دليل محدد بعد — فجوة أدلة مفتوحة"
LAB_HINT = "مخرج مختبر "


def main():
    lr = json.loads((ROOT / "data" / "linkage_review.json").read_text(encoding="utf-8"))
    labs = json.loads((ROOT / "data" / "labs.json").read_text(encoding="utf-8"))
    lab_by_id = {l["id"]: l for l in labs}
    framework = json.loads((ROOT / "data" / "assessment-framework.json").read_text(encoding="utf-8"))
    pc_names = {c["id"]: c["name_ar"] for c in framework["competencies"]}

    entries = []
    for l in lr:
        uid = l["unit_id"]
        plans = l["evidence_plan"]
        lab_linked = [p for p in plans if p.startswith(LAB_HINT)]
        authored = [p for p in plans if not p.startswith(LAB_HINT) and p != GAP]

        if plans == [GAP]:
            entry = {
                "unit_id": uid,
                "title": l["title"],
                "provisional_level": l["provisional_level"],
                "bloom_max": l["axis1_thinking"]["bloom_max"],
                "status": "requires_manual_authoring",
                "reason": "لا مجال كفاءة مكتشف من عنوان/أهداف الوحدة — التأليف اليدوي مطلوب لتجنب نسب غير مثبتة.",
                "provisional": True,
            }
        else:
            evidence = []
            for p in lab_linked:
                lid = p.replace(LAB_HINT, "").split(" ")[0]
                lab = lab_by_id.get(lid)
                title = lab["title_en"] if lab else lid
                ready = lab and lab["status"] in ("ready", "synthetic_training")
                evidence.append({
                    "type": "lab_artifact",
                    "lab_id": lid,
                    "lab_teaching_ready": bool(ready),
                    "task": f"تنفيذ مخرج المختبر {lid} ({title}) على بيانات اصطناعية جديدة غير التدريبية، وتقييمه وفق روبريك 0-3.",
                })
            for p in authored:
                evidence.append({
                    "type": "authored_performance_task",
                    "task": f"مهمة أداء مستقل على سيناريو اصطناعي مرتبط بوحدة «{l['title']}» — {p}",
                })
            entry = {
                "unit_id": uid,
                "title": l["title"],
                "provisional_level": l["provisional_level"],
                "bloom_max": l["axis1_thinking"]["bloom_max"],
                "competency_domains": [
                    {"pc": d["competency"], "pc_name_ar": pc_names[d["competency"]]}
                    for d in l["axis2_competency_domains"]
                ],
                "status": "authored_draft",
                "evidence_tasks": evidence,
                "independent_performance_required": l["independent_performance_required"],
                "provisional": True,
            }
        entries.append(entry)

    authored = [e for e in entries if e["status"] == "authored_draft"]
    manual = [e["unit_id"] for e in entries if e["status"] == "requires_manual_authoring"]

    out = {
        "provisional": True,
        "sources": ["data/linkage_review.json", "data/labs.json", "data/assessment-framework.json"],
        "note": "authored evidence drafts pending user approval; units with no detected competency domain are honestly marked for manual authoring",
        "evidence_rule": "الدليل المعتد به: أداء مستقل في مهمة/بيانات جديدة غير تدريبية + مخرج موثق، مُقيَّم وفق روبريك 0-3 مع منع الاجتياز للخطأ المنهجي الحرج.",
        "entries": entries,
    }
    (ROOT / "data" / "unit-evidence.json").write_text(
        json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    lines = [
        "# Unit Evidence Drafts — P5",
        "",
        "تحويل خطط الأدلة (P4) إلى مهام أدلة ملموسة لكل وحدة. الكل provisional.",
        "",
        f"- وحدات بمهمة أدلة مؤلفة: **{len(authored)}/99**",
        f"- وحدات تتطلب تأليفًا يدويًا (بلا مجال كفاءة مكتشف): **{len(manual)}** — {', '.join(map(str, manual))}",
        "",
        "## قاعدة الدليل",
        "",
        out["evidence_rule"],
        "",
        "## عيّنة (أول 10 وحدات مؤلفة)",
        "",
        "| Unit | Level | Bloom | Evidence tasks |",
        "|---|---|---|---|",
    ]
    for e in authored[:10]:
        n = len(e["evidence_tasks"])
        lines.append(f"| {e['unit_id']} | {e['provisional_level']} | {e['bloom_max']} | {n} مهمة |")
    lines.append("")
    (ROOT / "docs" / "unit-evidence.md").write_text("\n".join(lines), encoding="utf-8")

    print(f"unit-evidence.json : {len(entries)} entries, {len(authored)} authored, {len(manual)} manual")
    assert len(entries) == 99
    assert len(manual) == 22, manual
    assert len(authored) == 77
    print("P5 UNIT EVIDENCE OK")


if __name__ == "__main__":
    main()
