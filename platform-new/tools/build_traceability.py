#!/usr/bin/env python3
"""P6 — Traceability matrix: Competency ← Learning objective ← Unit ← Task ←
Evidence ← Rubric ← Pass criterion. Built from the actual data files (no
re-statement): assessment-framework (competencies + rubric + pass rule),
assessment-tasks (tasks), assessment-answer-keys (keys), linkage_review +
units (objectives per PC), unit-evidence (unit-level evidence)."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    fw = json.loads((ROOT / "data" / "assessment-framework.json").read_text(encoding="utf-8"))
    fw_by_id = {c["id"]: c for c in fw["competencies"]}
    tasks = json.loads((ROOT / "data" / "assessment-tasks.json").read_text(encoding="utf-8"))["tasks"]
    keys = json.loads((ROOT / "data" / "assessment-answer-keys.json").read_text(encoding="utf-8"))["keys"]
    key_by_id = {k["task_id"]: k for k in keys}
    lr = json.loads((ROOT / "data" / "linkage_review.json").read_text(encoding="utf-8"))
    units = {u["id"]: u for u in json.loads((ROOT / "data" / "units.json").read_text(encoding="utf-8"))}
    ue = json.loads((ROOT / "data" / "unit-evidence.json").read_text(encoding="utf-8"))
    ue_by_id = {e["unit_id"]: e for e in ue["entries"]}

    # units -> PCs from the P4 linkage review (competency domains axis)
    pc_units = {c["id"]: [] for c in fw["competencies"]}
    for l in lr:
        for d in l["axis2_competency_domains"]:
            pc_units[d["competency"]].append(l["unit_id"])

    chains = []
    for c in fw["competencies"]:
        pc = c["id"]
        pc_tasks = [t for t in tasks if t["pc_id"] == pc]
        rows = []
        for uid in pc_units[pc]:
            e = ue_by_id[uid]
            rows.append({
                "unit_id": uid,
                "objective": units[uid]["objectives"][0] if units[uid].get("objectives") else units[uid]["title"],
                "unit_evidence_status": e["status"],
                "evidence_tasks": len(e.get("evidence_tasks", [])),
            })
        chains.append({
            "pc_id": pc,
            "pc_name_ar": c["name_ar"],
            "competency_outputs": c["performance_outputs"],
            "tasks": [{
                "task_id": t["task_id"],
                "mode": t["mode"],
                "rubric_domains": t.get("rubric_domains_targeted", "legacy task standard (T1)"),
                "has_reference_key": t["task_id"] in key_by_id,
                "pass_rule": "غير قابل للتعويض: لا 0 في أي مجال + 2+ في المستهدفات + الخطأ الحرج يمنع الاجتياز",
            } for t in pc_tasks],
            "units_linked": rows,
            "rubric": {"scale": fw["rubric_scale"], "domains": fw["rubric_domains"]},
            "pass_rule": fw["pass_rule"],
        })

    # completeness: every PC has ≥1 task and its units have evidence entries
    total_unit_rows = sum(len(ch["units_linked"]) for ch in chains)
    out = {
        "provisional": True,
        "chain": "الكفاءة ← هدف التعلم ← الوحدة ← المهمة ← دليل الأداء ← الروبريك ← معيار الاجتياز",
        "note": "built from data files, no re-statement; PC-unit links follow linkage_review (provisional)",
        "chains": chains,
        "summary": {
            "pcs": len(chains),
            "tasks": len(tasks),
            "unit_rows_via_pc": total_unit_rows,
            "units_total_evidence": len(ue["entries"]),
        },
    }
    (ROOT / "data" / "traceability.json").write_text(
        json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    lines = [
        "# Traceability Matrix — P6",
        "",
        "**السلسلة:** الكفاءة ← هدف التعلم ← الوحدة ← المهمة ← دليل الأداء ← الروبريك ← معيار الاجتياز",
        "",
        "| الكفاءة | مهام (T1/T2/T3) | وحدات مرتبطة عبر الربط المؤقت |",
        "|---|---|---|",
    ]
    for ch in chains:
        tids = ", ".join(t["task_id"].split("-")[-1] for t in ch["tasks"])
        lines.append(f"| {ch['pc_id']} {ch['pc_name_ar']} | {tids} ({len(ch['tasks'])}) | {len(ch['units_linked'])} وحدة |")
    lines += [
        "",
        "## معيار الاجتياز الموحد (لكل مهمة أداء مستقل)",
        "",
        "لا مجال روبريك عند مستوى 0 + مستوى 2+ في كل مجال مستهدف + **الخطأ المنهجي الحرج يمنع الاجتياز",
        "بغض النظر عن المجموع** + دليل أداء مستقل في مهمة/بيانات جديدة.",
        "",
        f"- وحدات مرتبطة عبر ربط الكفاءات (provisional): {total_unit_rows} صفًا",
        f"- وحدات بأدلة أداء (كل الأنواع): {len(ue['entries'])}/99",
        "",
        "التفصيل الكامل: `data/traceability.json`. الكل provisional بانتظار الاعتماد الأكاديمي.",
        "",
    ]
    (ROOT / "docs" / "traceability-matrix.md").write_text("\n".join(lines), encoding="utf-8")

    print(f"traceability : {len(chains)} PCs, {len(tasks)} tasks, {total_unit_rows} unit rows")
    assert len(chains) == 6
    assert all(ch["tasks"] for ch in chains)
    assert all(all(r["evidence_tasks"] > 0 for r in ch["units_linked"]) for ch in chains)
    print("P6 TRACEABILITY OK")


if __name__ == "__main__":
    main()
