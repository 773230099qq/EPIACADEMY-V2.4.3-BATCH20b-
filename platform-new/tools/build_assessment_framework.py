#!/usr/bin/env python3
"""EPIACADEMY P4 — practical competency assessment framework (PC-1..PC-6).

Builds a real assessment frame per competency from verified sources:
- tasks/outputs/criteria seeds: data/competencies.json (extracted verbatim
  from the legacy platform's "Six Practical Competencies").
- rubric: data/rubric-legacy.json (the historical 0-3 rubric, cell-for-cell)
  plus per-PC pass rules (critical methodological errors block passing).
- evidence requirement: independent performance proof — never MCQ alone.

Outputs: data/assessment-framework.json, docs/competency-assessment-framework.md
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
DOCS = ROOT / "docs"

comps = json.loads((DATA / "competencies.json").read_text(encoding="utf-8"))
rubric = json.loads((DATA / "rubric-legacy.json").read_text(encoding="utf-8"))

assert len(comps) == 6 and len(rubric["domains"]) == 5

FRAME = {
    "PC-1": {
        "name_en": "Epidemiological surveillance",
        "performance_outputs": [
            "تقرير تقييم ترصد شهري: اكتمال + توقيت + فجوات + توصية واحدة قابلة للتنفيذ في أسبوع",
            "جدول متابعة مواقع التقارير المفقودة مع أسباب التأخر",
        ],
        "criteria": [
            "حساب الاكتمال والتوقيت بمقامات صحيحة ومعلنة",
            "تمييز الاكتمال من بين المستلمين مقابل الاكتمال الكلي",
            "توصية محددة (من/ماذا/متى) لا عامة",
        ],
        "critical_errors": ["مقام خاطئ (مثلاً توقيت على كل التقارير المتوقعة بدل المستلمة) دون تصريح", "ادعاء فاشية من بيانات غير مكتملة"],
        "applied_labs": ["applied_a", "labs_6_8"],
    },
    "PC-2": {
        "name_en": "Outbreak investigation",
        "performance_outputs": [
            "ملف تحقيق فاشية كامل: تعريف حالة، قائمة خط مضبوطة، منحنى وبائي، فرضية واحدة مختبَرة بمقياس ارتباط",
            "SitRep من صفحة واحدة",
        ],
        "criteria": [
            "تعريف حالة موحد ومعلن قبل الجرد",
            "عدم إسقاط حالات ناقصة البيانات من العد دون توثيق",
            "فرضية مدعومة بـ RR/OR من جدول صحيح",
        ],
        "critical_errors": ["استخدام جدول متضارب مع المقدمة دون كشف التضارب (حالة Applied B)", "تعريف حالة متغير أثناء التحقيق"],
        "applied_labs": ["lab_a", "lab_b", "applied_b", "skills_lab_4"],
    },
    "PC-3": {
        "name_en": "Data analysis & management",
        "performance_outputs": [
            "سير عمل تنظيف قابل لإعادة الإنتاج: لا تعديل على الخام + سجل تغيير كامل",
            "جدول/رسم تحليلي مع مقياس مناسب وعدم تضليل",
        ],
        "criteria": [
            "الخام يبقى كما هو؛ كل التعديلات مسجلة",
            "فحص التكرارات والتواريخ المستحيلة قبل أي تحليل",
            "الرسم يعكس عدم اليقين حيث يلزم",
        ],
        "critical_errors": ["تعديل البيانات الخام مباشرة", "حذف سجلات لفقدان بيانات دون توثيق"],
        "applied_labs": ["lab_a", "skills_lab_1", "skills_lab_2", "skills_lab_5"],
    },
    "PC-4": {
        "name_en": "Epidemiological measures",
        "performance_outputs": [
            "حزمة مؤشرات (حادثة/انتشار/CFR/هجوم/RR/OR) بمقامات صحيحة + تفسير كل مؤشر وحدوده",
        ],
        "criteria": [
            "اختيار المؤشر المناسب للسؤال (معدل مقابل نسبة مقابل احتمال)",
            "ذكر وحدة زمن الأشخاص أو الفترة عند اللزوم",
            "تمييز RR من OR (تقارب فقط مع ندرة النواتج)",
        ],
        "critical_errors": ["مقام صفر أو خاطئ دون معالجة", "تفسير OR كـ RR مع ناتج شائع"],
        "applied_labs": ["lab_c", "applied_c", "applied_d"],
        "calculators": ["incidence_density", "prevalence", "cfr", "attack_rate", "risk_ratio", "odds_ratio"],
    },
    "PC-5": {
        "name_en": "Study design & appraisal",
        "performance_outputs": [
            "بروتوكول دراسة (سؤال، تصميم، عينة، تحيزات، خطة تحكم بالإرباك)",
            "تقرير تقييم نقدي لدراسة منشورة (قائمة فحص معلنة)",
        ],
        "criteria": [
            "مطابقة التصميم للسؤال (وصفي/أترابي/حالات-شواهد)",
            "خطة صريحة للتحيزات والإرباك قبل جمع البيانات",
            "تقييم نقدي بقائمة فحص موثقة لا انطباع",
        ],
        "critical_errors": ["تصميم لا يجيب السؤال السببي المطروح", "تجاهل الإرباك في تفسير الارتباط"],
        "applied_labs": ["applied_c"],
    },
    "PC-6": {
        "name_en": "Communication & evidence to action",
        "performance_outputs": [
            "SitRep موجَّه لجمهور محدد (ماذا/الرقم بمقامه/الخيارات/التوصية/حدود الدليل)",
            "ملخص سياسات من 5 أسطر مبني على حساب موثق",
        ],
        "criteria": [
            "الرقم بمقامه الصحيح والفترة والحدود",
            "خيارات معلنة لا توصية واحدة مفروضة",
            "حدود الدليل معلنة صراحة",
        ],
        "critical_errors": ["تعميم سببي من ارتباط واحد", "إخفاء عدم اليقين في ملخص السياسات"],
        "applied_labs": ["skills_lab_4", "applied_d", "labs_6_8"],
    },
}

framework = {
    "id": "pc-assessment-framework",
    "provisional": True,
    "note": "إطار تقييم عملي للكفاءات الست. المهام والمعايير مشتقة من مخرجات المستخرَعة (competencies.json) والروبرك التاريخي (rubric-legacy.json 0–3). الأدلة المطلوبة: أداء مستقل موثق — بنك الأسئلة لا يكفي أبدًا. الأخطاء المنهجية الحرجة مانعة للنجاح.",
    "rubric_scale": rubric["scale"],
    "rubric_domains": rubric["domains"],
    "rubric_source": rubric["source"],
    "pass_rule": {
        "minimum": "لا مستوى 0 في أي مجال، ومستوى 2+ في المجالات الحاسمة للمهمة",
        "critical_methodological_errors": "أي خطأ حرج مسجل في الكفاءة يمنع الاجتياز بغض النظر عن المجموع",
        "evidence": "أداء مستقل في مهمة جديدة (غير تدريبية) + مخرج موثق قابل للمراجعة",
    },
    "competencies": [],
}
for comp in comps:
    pc = comp["id"]
    f = FRAME[pc]
    framework["competencies"].append({
        "id": pc,
        "name_ar": comp["name_ar"],
        "name_en": f["name_en"],
        "legacy_task": comp["task_ar"],
        "performance_outputs": f["performance_outputs"],
        "criteria": f["criteria"],
        "critical_errors": f["critical_errors"],
        "applied_labs": f["applied_labs"],
        "calculators": f.get("calculators", []),
        "rubric": rubric["domains"],
        "provisional": True,
    })

assert len(framework["competencies"]) == 6
(DATA / "assessment-framework.json").write_text(json.dumps(framework, ensure_ascii=False, indent=1), encoding="utf-8")

md = []
md.append("# إطار تقييم الكفاءات العملية الست (P4 — أولي)\n")
md.append("**الحالة: أولي وقابل للنقض.** المصادر: الكفاءات المستخرجة نصيًا من المنصة القديمة (`competencies.json`) + الروبرك التاريخي (0–3 لكل مجال، منقول خلية-بخلية `rubric-legacy.json`) + مختبرات مستخرجة (`labs.json`). لا شيء مُختلَق.\n")
md.append("## قاعدة الاجتياز\n")
md.append("- **أدلة أداء مستقلة**: أداء المهمة في سياق جديد غير تدريبي، بمخرج موثق قابل للمراجعة — إكمال الدروس وبنك الأسئلة لا يثبتان الكفاءة.")
md.append("- **الروبرك 0–3** على خمسة مجالات (سجل الخام، تعريف الحالة، المقام والحساب، العرض وعدم اليقين، قابلية الإعادة والخصوصية).")
md.append("- **الأخطاء المنهجية الحرجة مانعة للنجاح**: مقام خاطئ دون تصريح، تعديل الخام، تعريف حالة متغير، تفسير OR كـ RR مع ناتج شائع، تعميم سببي من ارتباط واحد، إخفاء عدم اليقين في ملخص سياسات.")
md.append("")
for c in framework["competencies"]:
    md.append(f"## {c['id']} — {c['name_ar']} / {c['name_en']}\n")
    md.append(f"**مهمة الإرث:** {c['legacy_task']}\n")
    md.append("**مخرجات الأداء المطلوبة:**")
    for o in c["performance_outputs"]:
        md.append(f"- {o}")
    md.append("**معايير التقييم:**")
    for cr in c["criteria"]:
        md.append(f"- {cr}")
    md.append(f"**أخطاء حرجة مانعة:** {'؛ '.join(c['critical_errors'])}")
    md.append(f"**مختبرات مطبقة:** {', '.join(c['applied_labs'])}")
    if c["calculators"]:
        md.append(f"**حاسبات مرتبطة:** {', '.join(c['calculators'])}")
    md.append("")
md.append("## المتبقي مفتوحًا\n")
md.append("- العتبات الكمية (مثل درجة الاجتياز الرقمية) تُعاير بعد تجريب الروبرك على مخرجات حقيقية — لا تُعلن الآن كنهائية.")
md.append("- مهمة التقييم الجديدة لكل كفاءة (غير التدريبية) تحتاج تأليفًا في P5 مع بيانات اصطناعية موثقة.")
(DOCS / "competency-assessment-framework.md").write_text("\n".join(md), encoding="utf-8")

print("assessment-framework.json : 6 PCs, rubric 5x4, pass rules, critical errors")
print("competency-assessment-framework.md written")
print("P4 ASSESSMENT FRAMEWORK OK")
