#!/usr/bin/env python3
"""P4 — Labs review: map all 13 extracted labs to courses, assess completeness
and assessable output, and block teaching for labs with unresolved scientific
issues. All mappings are provisional. Sources: data/labs.json (P3 extraction,
verbatim legacy content) and data/courses.json (course register)."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

REVIEW = {
    "lab_a": {
        "completeness": "مكتمل — بيانات اصطناعية + خطوات مرقمة + مخرج قابل للتقييم (قائمة حالات مضبوطة + معدلات بمقام موحد).",
        "assessable_output": "قائمة حالات منقّحة مع سجل تعديلات (مكرر B001، تاريخ مستحيل) وحساب معدل إصابة لكل منطقة بمقام موحد.",
        "maps_to_courses": ["F-105", "F-104", "I-204"],
    },
    "lab_b": {
        "completeness": "مكتمل — بيانات اصطناعية + خطوات + منحنى وبائي ومعدلات قابلة للتقييم.",
        "assessable_output": "منحنى وبائي مبني من بيانات التدريب + حساب معدلات مع تفسير مكتوب.",
        "maps_to_courses": ["F-102", "F-106", "I-205"],
    },
    "lab_c": {
        "completeness": "مكتمل — جدول 2×2 كامل + حساب RR/OR مع تفسير.",
        "assessable_output": "جدول 2×2 معبأ + حساب مقياس الارتباط (RR/OR) وتفسير مكتوب للنتيجة.",
        "maps_to_courses": ["F-103", "I-209"],
    },
    "applied_a": {
        "completeness": "مكتمل — مؤشرات اكتمال وتوقيت لحالة ترصد تدريبية مع تفسير.",
        "assessable_output": "حساب Completeness وTimeliness لحالة ترصد + توصية قابلة للتنفيذ.",
        "maps_to_courses": ["I-204", "F-105", "A-305"],
    },
    "applied_b": {
        "completeness": "غير مكتمل علميًا — تعارض أعداد موثق داخل المختبر (تحذير Under correction محفوظ كما هو).",
        "assessable_output": "تحقيق فاشية نزهة: جدول 2×2 لكل غذاء + RR + قرار تدخل مكتوب — حتى معالجة تعارض أعداد الغذاء X.",
        "maps_to_courses": ["I-205", "F-106", "A-304"],
        "required_action": "تعارض مفتوح: المقدمة تقول 20 مصابًا وجدول الغذاء X يجمع 34 (30+4) بينما جدول الغذاء Y متسق (20). المطلوب: تأكيد الأعداد المقصودة من المؤلف أو إعادة بناء الجدول X. حتى الحسم: يُستخدم الجدول Y فقط، والتدريس بالحالة كما هي ممنوع.",
        "teaching_blocked": True,
    },
    "applied_c": {
        "completeness": "مكتمل بتحفظ معلن — جداول الطبقة 2×2 غير معروضة (قيم توضيحية) وCI غير محسوبة في المتن.",
        "assessable_output": "تحليل طبقي كامل: جدولا الطبقة 2×2 + RR لكل طبقة + RR معدّل + CI محسوبة.",
        "maps_to_courses": ["I-201", "I-202"],
        "required_action": "مطلوب تكملة: إدراج جدولي الطبقة 2×2 للحساب الكامل للـ CI قبل اعتماده كتقييم ختامي. حتى ذلك: يصلح كتدريب على مفهوم الإرباك، لا كتقييم ختامي.",
        "teaching_blocked": True,
    },
    "applied_d": {
        "completeness": "مكتمل — تقييم تدخل (تغطية + فاعلية) ببيانات تدريبية وتفسير.",
        "assessable_output": "حساب التغطية والفاعلية + تفسير النتيجة وتوصية برنامجية مكتوبة.",
        "maps_to_courses": ["A-307", "P-404"],
    },
    "skills_lab_1": {
        "completeness": "مكتمل كتدريب صناعي — تنظيف صفوف بيانات على مستوى السجل مع قواعد QC (status: synthetic_training).",
        "assessable_output": "ملف بيانات منقّح + سجل أخطاء مصنفة (مكرر/ناقص/مستحيل) + قرار لكل خطأ.",
        "maps_to_courses": ["F-105", "I-207", "A-305"],
    },
    "skills_lab_2": {
        "completeness": "مكتمل كتدريب صناعي — تحليل وبائي إحصائي خطوة بخطوة (status: synthetic_training).",
        "assessable_output": "مخرج تحليل منظم (جداول + مقاييس + تفسير) من بيانات التدريب.",
        "maps_to_courses": ["I-206", "A-301"],
    },
    "skills_lab_3": {
        "completeness": "مكتمل كتدريب صناعي — خرائط GIS وتحليل مكاني بخطوات معلنة (status: synthetic_training).",
        "assessable_output": "خريطة انتشار مع طبقات بيانات + تفسير مكاني مكتوب.",
        "maps_to_courses": ["A-304", "I-207"],
    },
    "skills_lab_4": {
        "completeness": "مكتمل كتدريب صناعي — كتابة SitRep فاشية وفق قالب (status: synthetic_training).",
        "assessable_output": "SitRep مكتمل الأقسام (الموقف/الأرقام/التدخلات/التوصيات) قابل للتقييم بروبريك.",
        "maps_to_courses": ["F-107", "A-304", "P-401"],
    },
    "skills_lab_5": {
        "completeness": "مكتمل كتدريب صناعي — اختيار الرسم البياني الصحيح وبناؤه وتفسيره (status: synthetic_training).",
        "assessable_output": "مجموعة رسوم بيانية صحيحة الاختيار لكل نوع بيانة + تبرير الاختيار.",
        "maps_to_courses": ["F-102", "F-107", "I-204"],
    },
    "labs_6_8": {
        "completeness": "مخططات فقط — أوصاف قصيرة بلا بيانات ولا معايير تقييم ولا مخرجات نموذجية (status: stub محفوظ كما هو).",
        "assessable_output": "غير قابل للتقييم حاليًا: Lab 6 (تقييم ترصد: حساسية/PPV/توقيت) وLab 7 (تحقيق فاشية: تعريف حالة/خط/منحنى/فرضية) وLab 8 (من الدليل إلى الفعل: RR/RD/AF/NNT + ملخص سياسات) كلها بلا بيانات تدريبية.",
        "maps_to_courses": ["I-204", "I-205", "P-404"],
        "required_action": "مطلوب تأليف كامل لكل مختبر (بيانات اصطناعية + خطوات + مخرج قابل للتقييم + معايير) قبل أي استخدام — لا يُعلن مكتملًا.",
        "teaching_blocked": True,
    },
}


def main():
    labs = json.loads((ROOT / "data" / "labs.json").read_text(encoding="utf-8"))
    assert len(labs) == 13, f"expected 13 labs, got {len(labs)}"

    reviews = []
    for lab in labs:
        lid = lab["id"]
        assert lid in REVIEW, f"no review for lab {lid}"
        r = dict(REVIEW[lid])
        r["id"] = lid
        r["status"] = lab["status"]
        r["title_en"] = lab["title_en"]
        r["family"] = lab["family"]
        r["provisional"] = True
        r["maps_to_courses_provisional"] = True
        r["approved_for_teaching"] = (
            lab["status"] in ("ready", "synthetic_training")
            and "غير مكتمل" not in r["completeness"]
            and not r.get("teaching_blocked", False)
        )
        reviews.append(r)

    ready = [r["id"] for r in reviews if r["approved_for_teaching"]]
    blocked = [r["id"] for r in reviews if not r["approved_for_teaching"]]

    out = {
        "provisional": True,
        "source_lab_data": "data/labs.json",
        "source_courses": "data/courses.json",
        "note": "all course mappings provisional pending per-unit linkage approval; no blocked lab is approved for teaching",
        "quality_rule": "كل مختبر جاهز للتدريس يجب أن ينتج مخرجًا واحدًا على الأقل يُقيَّم وفق روبريك 0-3 (rubric-legacy)، وببيانات اصطناعية دائمًا.",
        "reviews": reviews,
    }
    (ROOT / "data" / "labs-review.json").write_text(
        json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    lines = [
        "# Labs Review — P4",
        "",
        "المراجعة تغطي المختبرات الـ13 المستخرجة في P3 (`data/labs.json`)، بمطابقتها مع سجل المقررات (`data/courses.json`).",
        "كل الربط provisional. القاعدة: لا يُعتمد مختبر للتدريس إلا إذا كانت حالته `ready` ولا توجد مسألة علمية مفتوحة.",
        "",
        "| Lab | Status | Completeness | Approved | Courses (provisional) |",
        "|---|---|---|---|---|",
    ]
    for r in reviews:
        comp = r["completeness"].replace("|", "/")
        courses = ", ".join(r["maps_to_courses"])
        lines.append(
            f"| {r['id']} | {r['status']} | {comp} | {'نعم' if r['approved_for_teaching'] else 'لا'} | {courses} |"
        )
    lines += [
        "",
        "## Blocked (not approved for teaching)",
        "",
    ]
    for r in reviews:
        if not r["approved_for_teaching"]:
            lines.append(f"- **{r['id']}** — {r.get('required_action', 'status: ' + r['status'])}")
    lines += [
        "",
        "## Quality rule",
        "",
        out["quality_rule"],
        "",
        f"النتيجة: {len(ready)}/13 جاهز للتدريس؛ المحجوب: {', '.join(blocked)}.",
        "",
    ]
    (ROOT / "docs" / "labs-review.md").write_text("\n".join(lines), encoding="utf-8")

    print(f"labs-review.json : 13 reviews, {len(ready)} ready, blocked: {blocked}")
    assert len(ready) == 10, ready
    assert blocked == ["applied_b", "applied_c", "labs_6_8"], blocked
    print("ALL PASSED")


if __name__ == "__main__":
    main()
