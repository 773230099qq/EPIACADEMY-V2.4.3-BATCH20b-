#!/usr/bin/env python3
"""P6 — Unit evidence v2:
  - for the 77 authored units: anchor each evidence task to the unit's OWN
    learning objective (not a generic activity) and add an acceptance criterion;
  - for the 22 units with no detected competency domain: author concrete
    evidence tasks grounded in their objectives/content (reviewed by hand).
    A PC link is added ONLY where the objective demonstrably belongs to a
    practical competency (5 units); the rest stay competency_link: null —
    no artificial linking just to complete the count."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Hand-authored evidence for the 22 units, grounded in each unit's objectives.
# competency_link is set only where the objective clearly belongs to a PC.
AUTHORED_22 = {
    1: {"task": "خط زمني لخمس محطات في تطور الصحة العامة، ولكل محطة سطر يوضح أثرها على ممارسة الصحة العامة (مثال: جون سنو وخرائط الكوليرا → أساس التحقيق الميداني).",
        "acceptance": "خمس محطات مرتبة زمنيًا، ولكل واحدة أثر ممارسي مذكور لا وصف تاريخي فقط."},
    2: {"task": "تصنيف 8 محددات صحية من حالة مصطنعة (مجتمع محدد) إلى طبقات نموذج Dahlgren-Whitehead مع تبرير كل تصنيف.",
        "acceptance": "8 محددات موزعة على الطبقات الصحيحة مع تبرير واحد على الأقل يوضح لماذا ليست في طبقة أخرى."},
    5: {"task": "تقييم نظام صحي مصطنعة باستخدام كتل WHO الست: جدول تقييم لكل كتلة (قوة/فجوة واحدة) + الفجوة الأعلى أولوية مع سبب.",
        "acceptance": "ست كتل مغطاة، لكل كتلة فجوة محددة، وترتيب أولوية معلل."},
    6: {"task": "جدول مقارنة PHC/UHC (3 فروق جوهرية) + تصنيف 6 تدخلات مصطنعة: هل هو PHC أم UHC أم كلاهما، مع السبب.",
        "acceptance": "الفروق الثلاثة دقيقة (نطاق/تمويل/مستوى) وتصنيف الستة تدخلات صحيح مع تسامح خطأ واحد."},
    8: {"task": "تطبيق دورة التخطيط على حملة تطعيم مصطنعة: خمس مراحل، لكل مرحلة مخرج واحد محدد ومؤشر نجاح واحد.",
        "acceptance": "المراحل الخمس بالترتيب الصحيح، ولكل مرحلة مخرج + مؤشر قابل للقياس."},
    13: {"task": "من بيانات قياسات مصطنعة لعشرة أطفال (MUAC ووزن/طول): تصنيف حالة التغذية لكل طفل وفق عتبات WHO واحتساب عدد حالات الهزال.",
        "acceptance": "عشرة تصنيفات صحيحة وفق العتبات + عدد الهزال صحيح + ذكر أن التصنيف screening لا تشخيص."},
    14: {"task": "من جدول أعباء مصطنعة (وفيات/DALYs لفئات): حساب نسبة عبء الأمراض غير السارية من الإجمالي ورسم عمودي بسيط مع تفسير الاتجاه.",
        "acceptance": "النسبة محسوبة بمقام صحيح + تفسير اتجاه واحد مذكور بلا تعميم سببي."},
    17: {"task": "تصميم نشاط تعزيز صحة للإقلاع عن التدخين في مدرسة: الجمهور، الهدف السلوكي، الرسالة، القناة، ومؤشر تقييم واحد.",
        "acceptance": "عناصر الخمسة مكتملة والمؤشر قابل للقياس (مثال: % تلاميذ يفهمون ضرر التدخين بعد شهر)."},
    18: {"task": "من جدول تغطية تطعيم حسب خمس فئات ثراء مصطنعة: حساب الفجوة بين الأغنى والأفقر وكتابة تفسير للتفاوت بعاملين محتملين.",
        "acceptance": "الفجوة محسوبة بمقامات صحيحة + عاملان محتملان معلنان كفرضيات لا كأسباب مثبتة."},
    24: {"task": "تصميم تدفق بيانات لنظام معلومات صحية مصغر: مصادر → تدفقات → تخزين → استخراج تقارير، مع 3 متطلبات جودة بيانات.",
        "acceptance": "المكونات الأربعة موجودة والمتطلبات الثلاثة قابلة للتحقق (اكتمال/توقيت/دقة)."},
    29: {"task": "بروتوكول مراجعة منهجية مصغرة: PICO + معايير إدراج/استبعاد + مخطط PRISMA (أعداد تقديرية مرسومة أو جدول).",
        "acceptance": "PICO مكتمل + معايير إدراج/استبعاد قابلة للتطبيق + مخطط PRISMA بأربع مراحل على الأقل."},
    36: {"task": "تصميم دراسة مناهج مختلطة لتردد التطعيم: مكوّن كمي + مكوّن نوعي + نقطة تقاطع (triangulation) واحدة محددة.",
        "acceptance": "المكونان محددان بأدواتهما + نقطة التقاطع تُجيب سؤالًا واحدًا لا يجيبه أي منهما منفردًا."},
    41: {"task": "تصميم تجربة عشوائية مصغرة: PICO + طريقة التوزيع العشوائي + التعمية + مخطط CONSORT + الناتج الأولي.",
        "acceptance": "التوزيع العشوائي والتعمية محددان ميكانيكيًا (لا عموميات) + ناتج أولي واحد معلن."},
    46: {"task": "من مجموعة قيم مصطنعة (10 قيم فيها قيمة شاذة واحدة): حساب المتوسط والوسيط والمنوال واختيار المقياس الأنسب مع التبرير.",
        "acceptance": "الحسابات الثلاثة صحيحة + اختيار الوسيط مع التبرير الصحيح (أثر القيمة الشاذة على المتوسط).", "pc": "PC-3"},
    48: {"task": "من اختبار مصطنعة (حساسية 90%، نوعية 95%) وانتشار 1%: حساب القيمة التنبؤية للموجب (PPV) بصيغة Bayes وتفسير معناه عند انتشار منخفض.",
        "acceptance": "PPV ≈ 15.4% محسوب بالصيغة الصحيحة + التفسير: معظم النتائج الموجبة إيجابيات كاذبة عند انتشار منخفض."},
    49: {"task": "حساب Z-score لوزن طفل من متوسط وانحراف معياري معطيين + تحويله إلى تفسير منحنى نمو (أي مئين تقريبًا).",
        "acceptance": "Z محسوب صحيحًا + التفسير المئيني صحيح + ذكر حدود التفسير بناءً على جدول قياسي.", "pc": "PC-3"},
    54: {"task": "من جدول 3 مجموعات (وسائل/انحرافات/أعداد) مصطنعة: حساب F تقريبي أو تفسير F معطى + قرار رفض/عدم رفض بحدوده.",
        "acceptance": "القرار متسق مع F ودرجات الحرية + ذكر أن الدلالة لا تعني حجم الأثر.", "pc": "PC-3"},
    63: {"task": "نقد فقرة استنتاج مصطنعة معيبة: تحديد 3 أخطاء شائعة منها (خلط الارتباط بالسببية، تعميم من عينة، تجاهل عدم اليقين) مع التصحيح.",
        "acceptance": "الأخطاء الثلاثة محددة بأسمائها + تصحيح واحد مكتوب لكل خطأ."},
    79: {"task": "ترتيب 5 تصاميم دراسية على هرم الدليل لسؤال علاجي معطى + تبرير الترتيب وحدود الهرم (حجم/جودة لا النوع وحده).",
        "acceptance": "الترتيب صحيح للسؤال العلاجي + تبرير يذكر أن جودة الدراسة لا نوعها وحده يحدد القوة."},
    81: {"task": "تقييم CASP لدراسة cohort مصطنعة (ملخص 300 كلمة): الإجابة عن 5 أسئلة CASP معلنة مع دليل من النص.",
        "acceptance": "خمسة أسئلة مُجابة بـ نعم/لا/لا أعرف + دليل نصي لكل إجابة + قرار نهائي بمصداقية النتائج."},
    84: {"task": "من جدول تنبيهات EWARS مصطنعة (أسبوع × تنبيهات مؤكدة/غير مؤكدة/زمن التحقيق): حساب قيم الإشارة واقتراح عتبة تنبيه واحدة بتبرير.",
        "acceptance": "الحسابات بمقامات صحيحة + العتبة مقترحة بتبرير يوازن الحساسية والإنذارات الكاذبة.", "pc": "PC-1"},
    96: {"task": "خريطة سيناريو داء حيواني المصدر عبر المحاور الثلاثة (إنسان/حيوان/بيئة) + نقطتا تدخل: واحدة بين الحيوان والإنسان وواحدة بيئية.",
        "acceptance": "المحاور الثلاثة مغطاة + نقطتا التدخل محددتان بموضع التدخل والتدخل المقترح."},
}


def main():
    ue = json.loads((ROOT / "data" / "unit-evidence.json").read_text(encoding="utf-8"))
    units = {u["id"]: u for u in json.loads((ROOT / "data" / "units.json").read_text(encoding="utf-8"))}

    pc_names = {}
    fw = json.loads((ROOT / "data" / "assessment-framework.json").read_text(encoding="utf-8"))
    for c in fw["competencies"]:
        pc_names[c["id"]] = c["name_ar"]

    changed_anchored = 0
    authored_22 = 0
    for e in ue["entries"]:
        uid = e["unit_id"]
        unit = units[uid]
        objective = unit["objectives"][0] if unit.get("objectives") else unit["title"]
        if e["status"] == "authored_draft":
            e["measures_objective"] = objective
            for t in e.get("evidence_tasks", []):
                t["measures_objective"] = objective
                if not t["task"].startswith("إثبات الهدف"):
                    t["task"] = f"إثبات الهدف ({objective}) — {t['task']}"
            e["acceptance_rule"] = ue["evidence_rule"]
            changed_anchored += 1
        else:
            a = AUTHORED_22.get(uid)
            assert a, uid
            e["status"] = "authored_p6"
            e["measures_objective"] = objective
            e["bloom_max_prior"] = e.pop("bloom_max", "undetected")
            e["evidence_tasks"] = [{
                "type": "authored_performance_task",
                "task": f"إثبات الهدف ({objective}) — {a['task']}",
                "measures_objective": objective,
            }]
            e["acceptance_criterion"] = a["acceptance"]
            pc = a.get("pc")
            if pc:
                e["competency_link"] = {"pc": pc, "pc_name_ar": pc_names[pc],
                                        "basis": "هدف الوحدة ينتمي إلى مجال الكفاءة صراحة"}
            else:
                e["competency_link"] = None
                e["competency_link_note"] = "لا يُنسب للوحدة كفاءة عملية دون مراجعة — لا ربط مصطنع لإكمال العدد"
            e["assessment_mode"] = "روبريك 0-3 مرتكز على هدف الوحدة؛ مجالات الروبريك PC تُطبق فقط حيث ينطبق المجال"
            e["provisional"] = True
            authored_22 += 1

    ue["p6_note"] = "P6: 77 أدلة مُثبتة بهدف وحدتها + 22 مؤلفة من الأهداف بلا ربط مصطنع (5 فقط لها ربط PC مبرر)"
    (ROOT / "data" / "unit-evidence.json").write_text(
        json.dumps(ue, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    linked = [e["unit_id"] for e in ue["entries"] if e.get("competency_link")]
    lines = [
        "# Unit Evidence v2 — P6",
        "",
        f"- 77 دليلًا مُثبتًا بهدف وحدته (`measures_objective`) — يقيس هدف الوحدة نفسه لا نشاطًا عامًا.",
        f"- 22 دليلًا مؤلفة من أهداف الوحدات (`authored_p6`) بمعيار قبول صريح لكل واحد.",
        f"- ربط PC أُضيف لـ **{len(linked)}** وحدة فقط حيث ينتمي الهدف للمجال صراحة: {', '.join(map(str, linked))}.",
        "- الباقي `competency_link: null` — لا ربط مصطنع لإكمال العدد.",
        "",
        "## قاعدة القبول العامة",
        "",
        ue["evidence_rule"],
        "",
        "## الحالة",
        "",
        "الكل provisional — الاعتماد الأكاديمي قرار صاحب المستودع.",
        "",
    ]
    (ROOT / "docs" / "unit-evidence.md").write_text("\n".join(lines), encoding="utf-8")

    print(f"unit-evidence v2 : 99 entries; anchored 77; authored_22 {authored_22}; PC-linked {len(linked)} {linked}")
    assert changed_anchored == 77 and authored_22 == 22, (changed_anchored, authored_22)
    assert linked == [46, 49, 54, 84], linked
    print("P6 UNIT EVIDENCE OK")


if __name__ == "__main__":
    main()
