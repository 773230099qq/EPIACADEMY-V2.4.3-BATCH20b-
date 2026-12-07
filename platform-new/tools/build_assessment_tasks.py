#!/usr/bin/env python3
"""P5 — Assessment tasks: author 2 concrete tasks per practical competency
(PC-1..PC-6):
  T1 = the legacy guided task, grounded verbatim in data/competencies.json
       task_ar (the historical task text — not rewritten).
  T2 = an independent-performance assessment task with a NEW synthetic scenario
       (different from every training lab), scored against the legacy 0-3
       rubric with non-compensatory critical errors.
Critical errors and the pass rule are loaded from data/assessment-framework.json
at runtime — never duplicated here. All tasks are authored drafts pending user
approval (provisional)."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

RUBRIC_DOMAINS = None  # loaded at runtime

# Independent (T2) task authoring per PC. scenario/dataset/deliverables are new
# authoring grounded in the legacy task structure and the capstone framework
# (protocol + log + report + reflection). No legacy competency text is altered.
T2 = {
    "PC-1": {
        "title_ar": "تقييم ترصد أسبوعي: 3 مناطق × 4 أسابيع (أداء مستقل)",
        "scenario": "منطقة صحية فيها 3 مقاطعات؛ جدول التقارير الوبائية المتوقعة والواردة وفي وقتها لكل مقاطعة وأسبوع، مع تكرار إجمالي أسبوعي في مقاطعة واحدة.",
        "dataset_spec": "بيانات اصطناعية: 12 خلية لكل مقاطعة (متوقع/وارد/في الوقت)، تكرار موثق في مقاطعة واحدة يتطلب تدقيقًا قبل الحساب.",
        "deliverables": [
            "اكتمال وحسن توقيت لكل مقاطعة وللمنطقة كلها بمقام صحيح (التقارير المتوقعة).",
            "كشف وتوثيق التكرار الأسبوعي مع إبقاء الخام وسجل تغييرات.",
            "توصية واحدة قابلة للتنفيذ في أسبوع، مرتبطة بالفجوة المكتشفة.",
        ],
        "rubric_domains_targeted": ["Raw + change log", "Denominator + calculation", "Presentation / uncertainty"],
    },
    "PC-2": {
        "title_ar": "تحقيق فاشية مدرسية: 30 حالة من 350 تلميذ (أداء مستقل)",
        "scenario": "فاشية إسهالية في مدرسة بعد حفل: 30 حالة من 350 تلميذ، قائمة خط فيها تكرار وتاريخ بدء مستحيل، طعام مشتبه واحد تُختبر به الفرضية.",
        "dataset_spec": "بيانات اصطناعية: قائمة خط 30 صفًا (بدء، تعرض طعام محدد، مدرسة/فصل)، تكرار واحد + تاريخ مستحيل واحد كأخطاء مزروعة.",
        "deliverables": [
            "تعريف حالة موحد + قائمة خط مضبوطة (تكرار ومستحيل موثقان بلا إسقاط صامت).",
            "منحنى وبائي + جدول 2×2 للطعام المشتبه + RR مع تفسير.",
            "فرضية واحدة معلنة + صفحة SitRep واحدة (ماذا/أين/متى/ما التالي).",
        ],
        "rubric_domains_targeted": ["Case definition / duplicates", "Denominator + calculation", "Presentation / uncertainty"],
    },
    "PC-3": {
        "title_ar": "تنظيف وتحليل cohort مصغر: 100 صف (أداء مستقل)",
        "scenario": "ملف 100 صف فيه قيم ناقصة ومكررات وقيم مستحيلة؛ سؤال الارتباط بين تعرض E ومرض D.",
        "dataset_spec": "بيانات اصطناعية: 100 صف، ~8 مشكلات جودة مزروعة (مكرر، ناقص، مستحيل)، و2×2 متسقة بعد التنظيف.",
        "deliverables": [
            "خام محفوظ بلا تعديل + سجل تغييرات لكل تعديل (لماذا وكيف).",
            "جدول 2×2 بمقامات صحيحة + RR مع CI (لا p فقط).",
            "تفسير يذكر عدم اليقين وما لا يجيب عنه التحليل.",
        ],
        "rubric_domains_targeted": ["Raw + change log", "Case definition / duplicates", "Denominator + calculation", "Reproducibility / privacy"],
    },
    "PC-4": {
        "title_ar": "SitRep حملة تطعيم: حصمة من بيانات تغطية (أداء مستقل)",
        "scenario": "بيانات حملة تطعيم أسبوعية (جرعات متوقعة/منفذة لكل فئة عمرية) — كتابة SitRep صفحة واحدة لصانع القرار.",
        "dataset_spec": "بيانات اصطناعية: تغطية أسبوعية بفئتين عمريتين، أسبوع واحد ناقص البيانات يجب ذكره كحدود.",
        "deliverables": [
            "صفحة واحدة: ماذا، أين، متى، من، ما فُعل، ما نحتاج.",
            "كل رقم بمقامه وتاريخه ومصدره — بلا إجمالي بلا مقام.",
            "قرار واحد مطلوب صريح في نهاية الصفحة.",
        ],
        "rubric_domains_targeted": ["Denominator + calculation", "Presentation / uncertainty", "Reproducibility / privacy"],
    },
    "PC-5": {
        "title_ar": "تقييم تغطية برنامج: حضري 80% مقابل ريفي 50% (أداء مستقل)",
        "scenario": "برنامج صحي بتغطية إجمالية مضللة؛ المطلوب تفقيعها حسب الفئة وكشف الفجوة.",
        "dataset_spec": "بيانات اصطناعية: سكان ومراكز فعلية لمنطقتين (حضرية/ريفية) تجمع إجماليًا يقارب 80% بينما الريفي 50%.",
        "deliverables": [
            "تفكيك التغطية حسب الفئة (لا إجمالي فقط).",
            "فجوة 30 نقطة موثقة بحسابها من المقامات الصحيحة.",
            "توصية واحدة تستهدف الفئة الأدنى مع معيار نجاح قابل للقياس.",
        ],
        "rubric_domains_targeted": ["Denominator + calculation", "Presentation / uncertainty"],
    },
    "PC-6": {
        "title_ar": "من الدليل إلى القرار: EtD من RR 4.0 وRD 15 (أداء مستقل)",
        "scenario": "ارتباط RR 4.0 وRD 15 نقطة وتكلفة 100 لكل حالة — صفحة EtD وقرار واحد.",
        "dataset_spec": "بيانات اصطناعية: 2×2 مرجعي + تكلفة وحدة + سيناريو ميزانية محدود.",
        "deliverables": [
            "صفحة EtD: فوائد، أضرار، يقين، قيم، موارد، عدالة، إمكانية.",
            "حساب الأثر المترجم (عدد الحالات الممكن منعها) من RD.",
            "قرار واحد معلن مع حدود الدليل.",
        ],
        "rubric_domains_targeted": ["Denominator + calculation", "Presentation / uncertainty"],
    },
}

# Supplementary independent task (P6 review finding): PC-5 output 1 (study
# protocol) was not measured by T1/T2; T3 measures it and its critical errors
# (design not answering the causal question; ignored confounding).
T3 = {
    "PC-5": {
        "title_ar": "بروتوكول دراسة حالة-شاهد للتسمم الغذائي بعد فاشية مدرسية (أداء مستقل)",
        "scenario": "بعد فاشية مدرسية (30 حالة من 350)، يُطلب بروتوكول دراسة حالة-شاهد لاختبار ارتباط الطعام المشتبه بالمرض — يجب أن يجيب السؤال السببي ويخطط للإرباك.",
        "dataset_spec": "بيانات اصطناعية للتخطيط: 30 حالة و60 شاهدًا من غير المصابين من نفس المدرسة؛ توزيع فئات عمرية غير متوازن مزروع كسبب إرباك محتمل.",
        "deliverables": [
            "سؤال سببي بصيغة PICO + اختيار التصميم مع تبرير (لماذا حالة-شاهد وليس مقطعيًا).",
            "خطة عينة (حالات 30، شواهد 60) ومصدر الاختيار ومنع الانحياز.",
            "خطة إرباك: عامل واحد على الأقل (الفئة العمرية) مع طريقة معالجته (طبقة/توفيق).",
            "خطة تحليل (OR مع CI + تفسير بحدوده) + أخلاقيات (موافقة ولي الأمر للقاصرين) + حدود.",
        ],
        "rubric_domains_targeted": ["Case definition / duplicates", "Denominator + calculation", "Presentation / uncertainty"],
    },
}

CAPSTONE_STEPS = [
    "بروتوكول: سؤال + تعريف حالة + مقام + خطة تحليل + أخلاقيات",
    "تحليل: بيانات اصطناعية مع خام محفوظ + سجل تغييرات",
    "تقرير: ماذا/أين/متى/ماذا يعني/ما التالي — بعدم يقين",
    "مناقشة: عرض والرد على نقد وتعديل",
]


def main():
    global RUBRIC_DOMAINS
    rubric = json.loads((ROOT / "data" / "rubric-legacy.json").read_text(encoding="utf-8"))
    RUBRIC_DOMAINS = [d["domain"] for d in rubric["domains"]]
    framework = json.loads((ROOT / "data" / "assessment-framework.json").read_text(encoding="utf-8"))
    fw_by_id = {c["id"]: c for c in framework["competencies"]}
    competencies = json.loads((ROOT / "data" / "competencies.json").read_text(encoding="utf-8"))

    tasks = []
    for pc in competencies:
        pid = pc["id"]
        assert pid in T2 and pid in fw_by_id, pid
        fw = fw_by_id[pid]
        for dom in T2[pid]["rubric_domains_targeted"]:
            assert dom in RUBRIC_DOMAINS, f"{pid}: unknown rubric domain {dom}"
        base = {
            "pc_id": pid,
            "pc_name_ar": pc["name_ar"],
            "provisional": True,
            "status": "authored_draft_pending_user_approval",
            "pass_rule_ref": "data/assessment-framework.json pass_rule",
            "critical_errors_checked": fw["critical_errors"],
            "capstone_linked": True,
            "capstone_steps": CAPSTONE_STEPS,
        }
        tasks.append({
            **base,
            "task_id": f"{pid}-T1",
            "mode": "guided_training",
            "independent_performance": False,
            "title_ar": "المهمة التدريبية الموجهة (نص تاريخي محفوظ)",
            "task_ar": pc["task_ar"],
            "source": pc["source"],
        })
        t2 = T2[pid]
        tasks.append({
            **base,
            "task_id": f"{pid}-T2",
            "mode": "independent_assessment",
            "independent_performance": True,
            "title_ar": t2["title_ar"],
            "scenario": t2["scenario"],
            "dataset_spec": t2["dataset_spec"],
            "deliverables": t2["deliverables"],
            "rubric_domains_targeted": t2["rubric_domains_targeted"],
            "evidence_rule": "أداء مستقل في مهمة جديدة غير تدريبية + مخرج موثق قابل للمراجعة؛ بنك الأسئلة ليس دليلًا.",
        })
        if pid in T3:
            t3 = T3[pid]
            tasks.append({
                **base,
                "task_id": f"{pid}-T3",
                "mode": "independent_assessment",
                "independent_performance": True,
                "title_ar": t3["title_ar"],
                "scenario": t3["scenario"],
                "dataset_spec": t3["dataset_spec"],
                "deliverables": t3["deliverables"],
                "rubric_domains_targeted": t3["rubric_domains_targeted"],
                "added_in": "P6 academic review — measures PC-5 output 1 (study protocol) not covered by T1/T2",
                "evidence_rule": "أداء مستقل في مهمة جديدة غير تدريبية + مخرج موثق قابل للمراجعة؛ بنك الأسئلة ليس دليلًا.",
            })

    out = {
        "provisional": True,
        "note": "authored assessment tasks pending user approval; T1 texts are legacy verbatim; T2 scenarios are new authoring",
        "pass_rule": framework["pass_rule"],
        "rubric_domains": RUBRIC_DOMAINS,
        "tasks": tasks,
    }
    (ROOT / "data" / "assessment-tasks.json").write_text(
        json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    lines = [
        "# Assessment Tasks — P5",
        "",
        "مهام تقييم authored لكل كفاءة عملية (T1 تدريبية موجهة بنصها التاريخي + T2 أداء مستقل بسيناريو جديد).",
        f"مجالات الروبريك: {'؛ '.join(RUBRIC_DOMAINS)}. قاعدة الاجتياز والأخطاء الحرجة من `data/assessment-framework.json`.",
        "",
        "| Task | PC | Mode | Independent | Scenario / Task |",
        "|---|---|---|---|---|",
    ]
    for t in tasks:
        body = t.get("scenario") or t.get("task_ar", "")
        body = body.replace("|", "/")
        lines.append(f"| {t['task_id']} | {t['pc_id']} | {t['mode']} | {'نعم' if t['independent_performance'] else 'لا'} | {body} |")
    lines += [
        "",
        "## قاعدة الدليل",
        "",
        "الدليل = أداء مستقل في مهمة جديدة (غير التدريبية) + مخرج موثق قابل للمراجعة، مُقيَّم وفق الروبريك 0-3،",
        "مع منع الاجتياز لأي خطأ منهجي حرج (غير قابل للتعويض). بنك الأسئلة تدريب معرفة فقط.",
        "",
        "## الحالة",
        "",
        "كل المهام authored drafts بانتظار موافقة صاحب المستودع (`provisional: true`).",
        "",
    ]
    (ROOT / "docs" / "assessment-tasks.md").write_text("\n".join(lines), encoding="utf-8")

    print(f"assessment-tasks.json : {len(tasks)} tasks (6 PCs x T1+T2 + PC-5 T3)")
    assert len(tasks) == 13
    assert all(t["critical_errors_checked"] for t in tasks if t["mode"] == "independent_assessment")
    print("P5 ASSESSMENT TASKS OK")


if __name__ == "__main__":
    main()
