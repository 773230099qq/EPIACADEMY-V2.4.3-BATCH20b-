#!/usr/bin/env python3
"""P6 — Scientific review of the assessment tasks.
Automated structural checks (scenario, key existence, T2 deliverables/dataset
denominators/rubric targets) + curated hand review for two things automation
cannot judge honestly:
  - how each critical methodological error is actually tested inside the task,
  - where uncertainty/limits are required from the learner.
Emits data/t2-scientific-review.json + docs/t2-scientific-review.md."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Curated: per task, how each of its PC's critical errors is tested.
CRITICAL_ERROR_TESTING = {
    "PC-1-T1": ["E1 مقام خاطئ: المفتاح يعلن الصيغة (في الوقت/المتوقع = 75%) ومستوى 0 في التصحيح = نسبة بمقام خاطئ"],
    "PC-1-T2": ["E1 مقام خاطئ: بيانات 48 خلية متوقع/وارد/في الوقت ومستوى 0 = (وارد/وارد)",
                "E2 ادعاء فاشية من بيانات غير مكتملة: سرديات المفتاح تعامل انخفاض م3 كفجوة اكتمال لا فاشية"],
    "PC-2-T1": ["E1 تضارب جدول/مقدمة: معيار التصحيح التاريخي (فرضية مختبَرة بالأرقام) يرفض الاستنتاج بلا فحص اتساق",
                "E2 تعريف متغير: مستوى 0 = قائمة خط بلا تعريف موحد"],
    "PC-2-T2": ["E1 تضارب مزروع بلا تصريح: جدول الطعام يجمع 70 مقابل 30 حالة معلنة — كشفه شرط اجتياز (حالة Applied B)",
                "E2 تعريف متغير: مخرج 1 = تعريف حالة موحد، ومستوى 3 = تحليل حساسية للتعريف"],
    "PC-3-T1": ["E1 تعديل الخام: مستوى 0 = خام مُعدَّل (المعيار التاريخي: خام بلا تغيير)",
                "E2 حذف بلا توثيق: المعيار التاريخي = سجل تغييرات + CI لا p فقط"],
    "PC-3-T2": ["E1 خام محفوظ + سجل: مشكلات مزروعة (مكرران/ناقص/عمر 250) ومستوى 0 = تعديل مباشر",
                "E2 حذف المفقود صمتًا: 3 صفوف بلا نتيجة تُعرض منفصلة ومستوى 0 = إسقاط صامت"],
    "PC-4-T1": ["E1 مقام صفر/خاطئ: مستوى 0 = أرقام بلا مقام (المعيار التاريخي: مقام + تاريخ + مصدر)"],
    "PC-4-T2": ["E1 مقام صفر/خاطئ: تغطية بمقامات فئات عمرية ومستوى 0 = إجمالي بلا تفكيك"],
    "PC-5-T1": ["E1 تصميم لا يجيب السؤال: يُختبر عبر T3 (مهمة البروتوكول) — تقاطع موثق",
                "E2 تجاهل الإرباك: يُختبر عبر T3 — تقاطع موثق"],
    "PC-5-T2": ["E1/E2 خاصان بمخرج البروتوكول: يُختبران عبر PC-5-T3 — تقاطع موثق (T2 يقيس تقييم البرنامج)"],
    "PC-5-T3": ["E1 تصميم مقطعي لا يجيب السؤال السببي: مستوى 0 في التصحيح = يمنع الاجتياز",
                "E2 تجاهل الإرباك: مخرج 3 = خطة إرباك (عمر/فصل) ومستوى 2+ مطلوب"],
    "PC-6-T1": ["E1 تعميم سببي من ارتباط واحد: EtD تتطلب بيان اليقين (المعيار التاريخي)"],
    "PC-6-T2": ["E1 تعميم سببي: سردية المفتاح = بلا ادعاء سببية قاطعة + مستوى 0 = تعميم قاطع",
                "E2 إخفاء عدم اليقين: مخرج EtD يتطلب مجال يقين صريح"],
}

# Curated: where uncertainty/limits are required from the learner.
UNCERTAINTY_TESTING = {
    "PC-1-T1": "توصية قابلة للتنفيذ (مستوى 3: معيار نجاح + حدود)",
    "PC-1-T2": "مستوى 3 في المجال [Presentation/uncertainty]: حدود البيانات + أثر التكرار على النسب",
    "PC-2-T1": "الفرضية تبقى فرضية (حدود بلا مختبر في المعيار التاريخي)",
    "PC-2-T2": "مستوى 0 = استنتاج سببي قاطع؛ مستوى 2 = حدود (لا مختبر/تحيز تذكر/أعداد)؛ مستوى 3 = ما يقوي الدليل",
    "PC-3-T1": "المعيار التاريخي: CI لا p فقط + تفسير بحدوده",
    "PC-3-T2": "CI واسع (1.03–3.87) + تفسير ما لا يجيب عنه التحليل + أثر استبعاد المفقود",
    "PC-4-T1": "قرار واحد مع خيارات مرفوضة (مستوى 3)",
    "PC-4-T2": "نقص بيانات مقاطعة معلن كحدود ومستوى 3 = أثر الحدود على القرار",
    "PC-5-T1": "توصية مستهدفة بمعيار نجاح (مستوى 3)",
    "PC-5-T2": "مستوى 3 = حدود الاستدلال من بيانات تغطية + آلية متابعة",
    "PC-5-T3": "حدود OR (≠RR بالنتائج الشائعة) + تحيز ذكري + ما لا يجيب عنه التصميم",
    "PC-6-T1": "مجال اليقين إلزامي في EtD التاريخية",
    "PC-6-T2": "يقين منخفض معلن (مصدر ارتباطي) + ما يرفع اليقين (مستوى 3)",
}

OUTPUT_COVERAGE = {
    "PC-1": [
        {"output": "تقرير تقييم ترصد شهري (اكتمال/توقيت/فجوات/توصية)", "covered_by": ["PC-1-T1", "PC-1-T2"], "verdict": "full"},
        {"output": "جدول متابعة مواقع التقارير المفقودة مع أسباب التأخر", "covered_by": ["PC-1-T2"], "verdict": "full",
         "justification": "التوصية في T2 تستوجب تحديد التقارير الفاقدة لكل مقاطعة/أسبوع من جدول 48 خلية مزروع."},
    ],
    "PC-2": [
        {"output": "ملف تحقيق فاشية كامل (تعريف/قائمة خط/منحنى/فرضية)", "covered_by": ["PC-2-T1", "PC-2-T2"], "verdict": "full"},
        {"output": "SitRep من صفحة واحدة", "covered_by": ["PC-2-T2"], "verdict": "full"},
    ],
    "PC-3": [
        {"output": "سير عمل تنظيف قابل لإعادة الإنتاج (خام + سجل)", "covered_by": ["PC-3-T1", "PC-3-T2"], "verdict": "full"},
        {"output": "جدول/رسم تحليلي بمقياس مناسب وعدم تضليل", "covered_by": ["PC-3-T2"], "verdict": "full"},
    ],
    "PC-4": [
        {"output": "حزمة مؤشرات (حادثة/انتشار/CFR/هجوم/RR/OR) بمقامات صحيحة", "covered_by": ["PC-4-T2"], "verdict": "partial",
         "justification": "T2 يقيس مقامات التغطية والتفسير؛ CFR/هجوم تقاس في مهام PC-2/PC-3 — تقاطع موثق بلا مهمة مكررة."},
        {"output": "SitRep بلغة صانع القرار", "covered_by": ["PC-4-T1", "PC-4-T2"], "verdict": "full"},
    ],
    "PC-5": [
        {"output": "بروتوكول دراسة (سؤال/تصميم/عينة/تحيزات/إرباك)", "covered_by": ["PC-5-T3"], "verdict": "full",
         "justification": "أُضيفت T3 في هذه المراجعة لأن T1/T2 لم تكن تقيسان مخرج البروتوكول (فجوة مكتشفة ومعالجة)."},
        {"output": "تقرير تقييم نقدي لدراسة منشورة", "covered_by": ["PC-5-T3"], "verdict": "partial",
         "justification": "خطة التحيزات تقيس مهارة التقييم النقدي جزئيًا؛ التقييم الكامل لدراسة منشورة يحتاج مهمة خاصة — متبقية معلنة."},
    ],
    "PC-6": [
        {"output": "SitRep موجّه لجمهور محدد", "covered_by": ["PC-4-T2"], "verdict": "partial",
         "justification": "مهارة الجمهور تقاس في PC-4 — تقاطع موثق بلا مهمة مكررة."},
        {"output": "ملخص سياسات من 5 أسطر مبني على حساب موثوق", "covered_by": ["PC-6-T1", "PC-6-T2"], "verdict": "full"},
    ],
}


def main():
    tasks = json.loads((ROOT / "data" / "assessment-tasks.json").read_text(encoding="utf-8"))["tasks"]
    keys = json.loads((ROOT / "data" / "assessment-answer-keys.json").read_text(encoding="utf-8"))["keys"]
    key_by_id = {k["task_id"]: k for k in keys}

    findings = []
    for t in tasks:
        tid = t["task_id"]
        k = key_by_id.get(tid, {})
        checks = {"has_scenario": bool(t.get("scenario") or t.get("task_ar")),
                  "has_reference_key": tid in key_by_id}
        if t["mode"] == "independent_assessment":
            checks["has_deliverables_3plus"] = len(t.get("deliverables", [])) >= 3
            checks["rubric_domains_2plus"] = len(t.get("rubric_domains_targeted", [])) >= 2
            checks["dataset_defines_denominators"] = any(
                w in json.dumps(k.get("dataset_definition", {}), ensure_ascii=False)
                for w in ["مقام", "متوقع", "سكان", "الحالات", "الشواهد", "تعرض"])
        else:
            checks["marking_domains_2plus"] = len(k.get("marking_criteria", {})) >= 2
        assert tid in CRITICAL_ERROR_TESTING, tid
        assert tid in UNCERTAINTY_TESTING, tid
        findings.append({
            "task_id": tid,
            "pc_id": t["pc_id"],
            "mode": t["mode"],
            "structural_checks": checks,
            "critical_errors_testing": CRITICAL_ERROR_TESTING[tid],
            "uncertainty_testing": UNCERTAINTY_TESTING[tid],
            "verdict": "scientifically_sound_draft" if all(checks.values()) else "issues_found",
        })

    coverage_rows = [{"pc_id": pc, **r} for pc, rows in OUTPUT_COVERAGE.items() for r in rows]
    problems = [f["task_id"] for f in findings if f["verdict"] != "scientifically_sound_draft"]
    uncovered = [r for r in coverage_rows if r["verdict"] == "partial"]

    out = {
        "provisional": True,
        "note": "structural checks automated; critical-error and uncertainty testing curated by hand; partial output coverage documented, never hidden",
        "tasks_reviewed": findings,
        "output_coverage": coverage_rows,
        "summary": {
            "tasks_total": len(tasks),
            "tasks_sound": len(findings) - len(problems),
            "tasks_with_issues": problems,
            "outputs_total": len(coverage_rows),
            "outputs_full": len(coverage_rows) - len(uncovered),
            "outputs_partial": [f"{r['pc_id']}: {r['output']}" for r in uncovered],
        },
    }
    (ROOT / "data" / "t2-scientific-review.json").write_text(
        json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    lines = [
        "# Assessment Tasks — Scientific Review (P6)",
        "",
        f"روجعت {len(tasks)} مهمة. سليمة بنيويًا: {out['summary']['tasks_sound']}/{len(tasks)}.",
        f"تغطية مخرجات الأداء: كاملة {out['summary']['outputs_full']}/{out['summary']['outputs_total']}؛ جزئية موثقة: {len(uncovered)}.",
        "",
        "## فجوات التغطية الموثقة (لا إخفاء)",
        "",
    ]
    for r in uncovered:
        lines.append(f"- **{r['pc_id']} — {r['output']}**: {r.get('justification', 'partial')}")
    lines += [
        "",
        "## قرارات المراجعة",
        "",
        "- إضافة **PC-5-T3** (بروتوكول حالة-شاهد، OR = 6.0): معالجة فجوة مخرج البروتوكول المكتشفة.",
        "- زرع **تضارب بلا تصريح** في بيانات PC-2-T2 (جدول 70 مقابل 30 حالة): اختبار الخطأ الحرج الموثق (حالة Applied B).",
        "- مؤشرات CFR/هجوم تقاس عبر مهام PC-2/PC-3 — تقاطع موثق بدل تكرار.",
        "- الأخطاء الحرجة لكل مهمة واختبار عدم اليقين موثقة يدويًا في `data/t2-scientific-review.json`.",
        "",
        "## الحالة",
        "",
        "مراجعة علمية draft — الاعتماد الأكاديمي النهائي قرار صاحب المستودع (`docs/approval-status.md`).",
        "",
    ]
    (ROOT / "docs" / "t2-scientific-review.md").write_text("\n".join(lines), encoding="utf-8")

    print(f"t2-scientific-review : {len(findings)} tasks, sound {out['summary']['tasks_sound']}, "
          f"outputs {out['summary']['outputs_full']}/{out['summary']['outputs_total']} full, {len(uncovered)} partial")
    assert not problems, problems
    assert len(uncovered) == 3
    print("P6 SCIENTIFIC REVIEW OK")


if __name__ == "__main__":
    main()
