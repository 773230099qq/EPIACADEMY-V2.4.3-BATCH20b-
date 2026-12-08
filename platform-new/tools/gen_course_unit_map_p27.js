#!/usr/bin/env node
/* BATCH27 - Curated Course-Unit Mapping generator.
 * Deterministic, CI-safe (reads only committed data files, fixed DATE_CONSTANT).
 * Data-layer only: the map is NOT surfaced in the learner UI this batch.
 * Prev-linked to: course-unit-linkage-m4-v2.json (BATCH22 keyword links),
 *                 academic-review-p26.json (BATCH26 review chain).
 * Governance: competencies.json read-only; no unit/course identity change;
 *             duplicate pairs kept unmerged per owner decision.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
const DATE_CONSTANT = "2026-12-08";

function sha256(p) { return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"); }
function FATAL(msg) { console.error("FATAL: " + msg); process.exit(1); }

const units = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
const coursesDoc = JSON.parse(fs.readFileSync(path.join(DATA, "courses.json"), "utf8"));
const compsDoc = JSON.parse(fs.readFileSync(path.join(DATA, "competencies.json"), "utf8"));
const m4 = JSON.parse(fs.readFileSync(path.join(DATA, "course-unit-linkage-m4-v2.json"), "utf8"));
const m4FileSha = sha256(path.join(DATA, "course-unit-linkage-m4-v2.json"));

const UNITS_PRE_SHA = "c2e8718eb3e62cdd93a3c5129a9b30a0046e0c12dd7e9b1836cf7b6f2939f5e4";
const unitsPreSha = sha256(path.join(DATA, "units.json"));
if (unitsPreSha !== UNITS_PRE_SHA) FATAL("units.json prestate sha mismatch: " + unitsPreSha);

if (!Array.isArray(units) || units.length !== 99) FATAL("expected 99 units, got " + (units.length || "?"));
const unitById = new Map(units.map(u => [u.id, u]));
const courses = coursesDoc.courses;
if (!Array.isArray(courses) || courses.length !== 31) FATAL("expected 31 courses, got " + (courses.length || "?"));
const compList = compsDoc.competencies || compsDoc;
const compById = new Map(compList.map(c => [c.id, c]));

const TIER_INDEX = { Foundation: 0, Intermediate: 1, Advanced: 2, Professional: 3, Expert: 4 };
const POLICY = {
  "Foundation":    { core: ["Basic", "Intermediate"], supporting: ["Basic", "Intermediate"] },
  "Intermediate":  { core: ["Intermediate"], supporting: ["Basic"] },
  "Advanced":      { core: ["Advanced"], supporting: ["Intermediate"] },
  "Professional":  { core: ["Advanced"], supporting: ["Advanced"] },
  "Expert":        { core: ["Advanced"], supporting: ["Advanced"] }
};

/* Edge: [unitId, role, why_en, why_ar] (>=40 chars each, FATAL-guarded) */
const COURSE_MAP = {
  "F-101": {
    units: [
      [69, "core", "Study-designs overview is the course backbone: cohort/case-control/cross-sectional taxonomy taught from zero.",
                "نظرة عامة على تصاميم الدراسات هي العمود الفقري للمقرر؛ تصنيف الأترابية والحالات الشواهد والمقطعية يُبنى من الصفر."],
      [73, "core", "Incidence and prevalence are the course's primary learning outcome; definitions and 2x2 counting start here.",
                "الحدوث والانتشار هما المخرج التعليمي الأساسي للمقرر؛ تُدرَّس التعريفات والعدّ في جدول 2×2 من هنا."],
      [64, "supporting", "Association measures extend frequency counting into a first RR/OR reading for beginners.",
                "مقاييس الارتباط توسّع العدّ التكراري إلى قراءة أولى للخطر النسبي والأودز لدى المبتدئين."],
      [67, "supporting", "Bradford-Hill is introduced early to seed causal thinking before intermediate analysis.",
                "يُقدَّم برادفورد هيل مبكرًا لبذر التفكير السببي قبل مرحلة التحليل المتوسط."],
      [68, "supporting", "Statistical-versus-clinical interpretation frames how beginners read their first results.",
                "التفسير الإحصائي مقابل السريري يؤطّر كيفية قراءة المبتدئين للنتائج الأولى."]
    ],
    comps: [["PC-3", "Builds the design and measure vocabulary that PC-3 analyses rely on.",
                      "يبني مفردات التصاميم والمقاييس التي تستند إليها تحليلات كفاءة تحليل البيانات."]]
  },
  "F-102": {
    units: [
      [73, "core", "Frequency measures (incidence/prevalence) are the quantitative core of descriptive epidemiology.",
                "مقاييس التكرار من حدوث وانتشار هي النواة الكمية لعلم الوبائيات الوصفي."],
      [87, "core", "The epidemic curve is the canonical time-dimension tool of descriptive analysis.",
                "المنحنى الوبائي هو الأداة المعيارية للبعد الزمني في التحليل الوصفي."],
      [88, "core", "Spot maps operationalise the place dimension required by this course.",
                "الخريطة البقعية تُشغّل بُعد المكان المطلوب في هذا المقرر."],
      [89, "core", "Person-place-time analysis is the course's named outcome; this unit covers the person axis directly.",
                "تحليل الشخص والمكان والزمن هو مخرج المقرر المعلن؛ وتغطي هذه الوحدة محور الشخص مباشرة."],
      [82, "supporting", "Surveillance definitions show where descriptive data flow in routine systems.",
                "تعريفات الترصد تُظهر أين تتدفق البيانات الوصفية داخل الأنظمة الروتينية."],
      [30, "supporting", "Design taxonomy gives context for what descriptive data can and cannot answer.",
                "تصنيف التصاميم يمنح سياقًا لما تجيب عنه البيانات الوصفية وما لا تجيب عنه."]
    ],
    comps: [["PC-1", "Descriptive person-place-time outputs are the raw analytic feed of surveillance.",
                      "مخرجات تحليل الشخص والمكان والزمن الوصفية هي الغذاء التحليلي الخام للترصد الوبائي."]]
  },
  "F-103": {
    units: [
      [73, "core", "Incidence/prevalence computation with correct denominators is the course's central skill.",
                "حساب الحدوث والانتشار بمقامات صحيحة هو المهارة المركزية للمقرر."],
      [64, "core", "RR/OR/RD/AF are the course-title measures; formulae and 2x2 practice are core content.",
                "الخطر النسبي والأودز وفارق المخاطر والكسر المنسوب هي مقاييس عنوان المقرر؛ والصيغ والتدريب على 2×2 جوهرية."],
      [4, "supporting", "DALY/QALY extend basic measures into burden-of-disease summary metrics.",
                "مقياسا DALY وQALY يوسّعان المقاييس الأساسية إلى مقاييس موجزة لعبء المرض."],
      [68, "supporting", "Interpreting the computed measures correctly is the applied half of the course.",
                "التفسير الصحيح للمقاييس المحسوبة هو النصف التطبيقي من المقرر."]
    ],
    comps: [["PC-3", "2x2 computation of RR/OR/RD is the arithmetic entry point of PC-3.",
                      "حساب الخطر النسبي والأودز وفارق المخاطر من جدول 2×2 هو مدخل حسابي لكفاءة تحليل البيانات."]]
  },
  "F-104": {
    units: [
      [87, "core", "The practice course requires constructing and reading epi curves from line lists.",
                "المقرر العملي يتطلب بناء المنحنى الوبائي وقراءته انطلاقًا من قوائم الحالات."],
      [88, "core", "Place analysis via spot maps is a hands-on deliverable of this course.",
                "تحليل المكان عبر الخريطة البقعية هو مخرج تطبيقي مباشر لهذا المقرر."],
      [89, "core", "Person analysis completes the time-place-person triad practised here.",
                "تحليل الشخص يكمل ثلاثية الزمن والمكان والشخص المُدرَّبة في هذا المقرر."],
      [82, "supporting", "Case definitions and surveillance context anchor the line-list data used in practice.",
                "تعريفات الحالات وسياق الترصد يرسّيان بيانات قوائم الحالات المستخدمة عمليًا."],
      [83, "supporting", "Completeness/timeliness criteria govern whether the practice datasets are usable.",
                "معيارا الاكتمال والالتزام بالوقت يحكمان صلاحية مجموعات البيانات التدريبية."]
    ],
    comps: [["PC-1", "Practises producing exactly the descriptive outputs that surveillance consumes.",
                      "يُدرّب إنتاج المخرجات الوصفية نفسها التي يستهلكها الترصد الوبائي."],
            ["PC-4", "Practises descriptive reporting that SitRep writing later formalises.",
                      "يُدرّب الإبلاغ الوصفي الذي تُشرّع كتابة تقرير الوضع صياغته لاحقًا."]]
  },
  "F-105": {
    units: [
      [82, "core", "Surveillance definitions and types are the conceptual core of this course.",
                "تعريف الترصد وأنواعه هو النواة المفاهيمية لهذا المقرر."],
      [83, "core", "Completeness and timeliness are the course's titular data-quality attributes.",
                "الاكتمال والالتزام بالوقت هما صفتا جودة البيانات اللتان يحملهما عنوان المقرر."],
      [86, "core", "Case definitions (suspected/probable/confirmed) are the operational unit of surveillance quality.",
                "تعريفات الحالات مشتبه ومحتمل ومؤكد هي الوحدة التشغيلية لجودة الترصد."],
      [97, "supporting", "The accuracy dimension of data quality deepens the two core attributes.",
                "بُعد الدقة في جودة البيانات يعمّق الصفتين الأساسيتين في المقرر."],
      [24, "supporting", "HIS shows the systems inside which surveillance data quality is produced.",
                "نظام معلومات الصحة يُظهر الأنظمة التي تُنتَج داخلها جودة بيانات الترصد."],
      [33, "supporting", "Validity/reliability vocabulary transfers directly to surveillance data quality.",
                "مفردات الصدق والثبات تنتقل مباشرة إلى موضوع جودة بيانات الترصد."]
    ],
    comps: [["PC-1", "Teaches surveillance definitions, completeness and timeliness — the foundational layer of PC-1.",
                      "يُدرّب تعريفات الترصد والاكتمال والتوقيت؛ وهي الطبقة التأسيسية لكفاءة الترصد الوبائي."]]
  },
  "F-106": {
    units: [
      [75, "core", "The 10-step outbreak investigation is the course's defining procedure.",
                "خطوات التحقيق في الفاشية العشر هي الإجراء المُعرِّف للمقرر."],
      [92, "core", "The fuller 10-step walkthrough (detection to control) is the course's second core spine; kept unmerged per owner decision.",
                "السرد الأشمل للخطوات العشر من الكشف إلى المكافحة هو العمود الفقري الثاني؛ وأبقيت الوحدتان دون دمج بقرار المالك."],
      [87, "core", "Epi-curve reading for outbreak pattern (point/propagated) is core here.",
                "قراءة المنحنى الوبائي لنمط الفاشية نقطيًا أو متسلسلًا جوهرية هنا."],
      [91, "core", "Threshold-based outbreak detection is the entry skill this course teaches.",
                "الكشف عن الفاشية عبر العتبات هو مهارة الدخول التي يعلّمها المقرر."],
      [86, "supporting", "Case definitions are needed to count outbreak cases consistently.",
                "تعريفات الحالات ضرورية لعدّ حالات الفاشية بانسجام واتساق."],
      [88, "supporting", "Spot maps locate the outbreak source during basic investigation.",
                "الخريطة البقعية تحدّد مصدر الفاشية أثناء التحقيق الأساسي."],
      [90, "supporting", "Lab confirmation (RDT/culture/PCR) completes basic outbreak etiology.",
                "التأكيد المخبري بالاختبار السريع أو الزرع أو PCR يكمل علم الأسباب الأساسي للفاشية."],
      [93, "supporting", "Control measures close the basic outbreak cycle taught here.",
                "إجراءات المكافحة تُغلق دورة الفاشية الأساسية المُدرَّبة هنا."]
    ],
    comps: [["PC-2", "Introduces the 10-step investigation and epi-curve reading — the entry layer of PC-2.",
                      "يقدّم التحقيق بالخطوات العشر وقراءة المنحنى الوبائي؛ وهي طبقة الدخول لكفاءة التحقيق في الفاشيات."]]
  },
  "F-107": {
    units: [
      [94, "core", "SitRep structure and RCCE are exactly this course's two titular skills.",
                "بنية تقرير الوضع والتواصل المجتمعي لتقييم المخاطر هما مهارتا عنوان المقرر بالضبط."],
      [15, "supporting", "PFA communication skills extend SitRep communication to psychosocial response.",
                "مهارات التواصل في الإسعاف النفسي الأولي توسّع تواصل تقرير الوضع نحو الاستجابة النفسية الاجتماعية."]
    ],
    comps: [["PC-4", "SitRep structure and RCCE are the writing fundamentals of PC-4.",
                      "بنية تقرير الوضع والتواصل المجتمعي هما أساسيات كتابة التقارير في هذه الكفاءة."]]
  },
  "F-108": {
    units: [
      [37, "core", "IRB/informed-consent research ethics is the course's primary subject matter.",
                "أخلاقيات البحث بلجنة المراجعة والموافقة المستنيرة هي الموضوع الأساسي للمقرر."],
      [11, "supporting", "Emergency/disaster context frames the field-safety scenarios of the course.",
                "سياق الطوارئ والكوارث يؤطّر سيناريوهات سلامة الميدان في هذا المقرر."]
    ],
    comps: []
  },
  "I-201": {
    units: [
      [70, "core", "Cohort design, exposure ascertainment and RR computation are the course itself.",
                "تصميم الدراسة الأترابية وتحديد التعرض وحساب الخطر النسبي هي جوهر المقرر ذاته."],
      [64, "supporting", "Association measures supply the effect-size vocabulary used on cohort data.",
                "مقاييس الارتباط تمدّ مفردات حجم الأثر المستخدمة على بيانات الدراسات الأترابية."],
      [57, "supporting", "RR/RD/AF interpretation turns cohort 2x2 results into impact statements.",
                "تفسير الخطر النسبي وفارق المخاطر والكسر المنسوب يحوّل نتائج 2×2 الأترابية إلى عبارات أثر."],
      [42, "supporting", "STROBE standards govern how cohort analyses are written up (adjacent-tier extension, flagged).",
                "معايير STROBE تحكم كتابة تحاليل الدراسات الأترابية (امتداد من طبقة مجاورة، موسوم)."]
    ],
    comps: [["PC-3", "Cohort RR computation with confidence intervals is a core PC-3 analysis.",
                      "حساب الخطر النسبي الأترابي مع فترات الثقة هو تحليل جوهري في كفاءة تحليل البيانات."]]
  },
  "I-202": {
    units: [
      [65, "core", "Selection and information bias taxonomy is the course's first titular pillar.",
                "تصنيف تحيز الاختيار وتحيز المعلومات هو الركن الأول من أعمدة عنوان المقرر."],
      [66, "core", "Confounding control methods (restriction/matching/stratification/adjustment) are the second pillar.",
                "طرق التحكم في الإرباك من تقييد ومضاهاة وطبقة وضبط هي الركن الثاني للمقرر."],
      [77, "supporting", "Lead-time/length-time bias deepens screening-specific bias for advanced readers (flagged adjacent-tier).",
                "تحيزا زمن القيادة وزمن الفترة يعمّقان تحيزات الفرز للقارئ المتقدم (موسوم كطبقة مجاورة)."],
      [78, "supporting", "Effect modification is the boundary concept separating bias from real heterogeneity.",
                "تعديل الأثر هو المفهوم الحدّي الفاصل بين التحيز والتباين الحقيقي."],
      [68, "supporting", "Interpretation guards against over-reading adjusted versus crude estimates.",
                "وحدة التفسير تحمي من المبالغة في قراءة المقدّرات المضبوطة مقابل الخام."]
    ],
    comps: [["PC-3", "Bias/confounding literacy is required for valid PC-3 output.",
                      "وعي التحيز والإرباك شرط لصحة مخرجات كفاءة تحليل البيانات."]]
  },
  "I-203": {
    units: [
      [71, "core", "Case-control design and OR estimation are the course's defining content.",
                "تصميم دراسات الحالات والشواهد وتقدير الأودز هما المحتوى المُعرِّف للمقرر."],
      [57, "supporting", "OR-to-RR reasoning and effect measures contextualise case-control output.",
                "الاستدلال من الأودز إلى الخطر النسبي ومقاييس الأثر تؤطّر مخرجات الحالات والشواهد."],
      [64, "supporting", "Association-measure formulae anchor the 2x2 arithmetic of case-control analysis.",
                "صيغ مقاييس الارتباط ترسّخ حسابات 2×2 في تحليل الحالات والشواهد."],
      [65, "supporting", "Recall and selection bias are intrinsic to case-control methodology.",
                "تحيزا الاستذكار والاختيار جوهريان في منهجية الحالات والشواهد."]
    ],
    comps: [["PC-3", "OR estimation from case-control data is a core PC-3 analysis.",
                      "تقدير الأودز من بيانات الحالات والشواهد تحليل جوهري في كفاءة تحليل البيانات."]]
  },
  "I-204": {
    units: [
      [82, "core", "Surveillance definition and types are the conceptual entry of this course.",
                "تعريف الترصد وأنواعه هو المدخل المفاهيمي لهذا المقرر."],
      [84, "core", "EWARS is a named core system taught in full within this course.",
                "نظام الإنذار المبكر والاستجابة نظام مُسمّى يُدرَّس بالكامل في هذا المقرر."],
      [85, "core", "IDSR is a named core system with its own module in this course.",
                "نظام الترصد المتكامل للأمراض والاستجابة نظام مُسمّى له وحدة مستقلة في المقرر."],
      [97, "supporting", "Data-quality dimensions (completeness/timeliness/accuracy) evaluate any system taught here.",
                "أبعاد جودة البيانات من اكتمال وتوقيت ودقة تُقيّم أي نظام يُدرَّس هنا."],
      [98, "supporting", "Digital surveillance tools (eDEWS/Kobo) extend classical systems to current practice.",
                "أدوات الترصد الرقمي توسّع الأنظمة الكلاسيكية إلى الممارسة الراهنة."],
      [91, "supporting", "Detection thresholds connect system output to alert generation.",
                "عتبات الكشف تربط مخرجات النظام بتوليد الإنذارات."],
      [24, "supporting", "HIS architecture is the substrate of every surveillance system discussed.",
                "بنية نظام معلومات الصحة هي الأساس الذي تقوم عليه كل أنظمة الترصد المناقشة."]
    ],
    comps: [["PC-1", "Teaches EWARS/IDSR system operation — the direct instrument of PC-1.",
                      "يُدرّب تشغيل نظامي الإنذار المبكر والترصد المتكامل؛ وهما الأداة المباشرة لكفاءة الترصد الوبائي."]]
  },
  "I-205": {
    units: [
      [75, "core", "The 10-step investigation procedure is the course's central framework.",
                "إجراء التحقيق بالخطوات العشر هو الإطار المركزي للمقرر."],
      [92, "core", "The fuller investigation walkthrough (hypothesis testing, RR) matches this course's depth; kept unmerged per owner decision.",
                "السرد الأشمل للتحقيق باختبار الفرضية والخطر النسبي يطابق عمق هذا المقرر؛ وأبقيت الوحدتان دون دمج بقرار المالك."],
      [91, "core", "Threshold-based detection is the trigger phase of investigation taught here.",
                "الكشف عبر العتبات هو مرحلة إطلاق التحقيق المُدرَّبة هنا."],
      [93, "core", "Control measures (WASH/RRT/ORS) are the response deliverable of this course.",
                "إجراءات المكافحة من مياه وصرف وفرق استجابة ومحاليل إماهة هي مخرج الاستجابة للمقرر."],
      [87, "supporting", "Epi curves are constructed during the descriptive phase of investigations.",
                "يُبنى المنحنى الوبائي أثناء الطور الوصفي من التحقيقات."],
      [90, "supporting", "Lab confirmation drives hypothesis testing in field investigations.",
                "التأكيد المخبري يقود اختبار الفرضية في التحقيقات الميدانية."],
      [94, "supporting", "SitRep/RCCE communicate investigation findings to decision-makers.",
                "تقرير الوضع والتواصل المجتمعي يوصلان نتائج التحقيق إلى صنّاع القرار."],
      [95, "supporting", "AAR institutionalises the lessons after an investigation closes.",
                "المراجعة بعد العمل تُؤسِّس الدروس المستفادة بعد إغلاق التحقيق."],
      [99, "supporting", "IHR compliance frames the international reporting obligations of outbreaks.",
                "الالتزام باللائحة الصحية الدولية يؤطّر واجبات الإبلاغ الدولية عن الفاشيات."]
    ],
    comps: [["PC-2", "Full 13-step investigation with hypothesis testing and RR — the direct PC-2 task.",
                      "تحقيق كامل باختبار الفرضية وحساب الخطر النسبي؛ وهي المهمة المباشرة لكفاءة التحقيق في الفاشيات."],
            ["PC-6", "Investigation-to-control decision cycle is the operational core of PC-6.",
                      "دورة القرار من التحقيق إلى المكافحة هي النواة التشغيلية لكفاءة الاستجابة واتخاذ القرار."]]
  },
  "I-206": {
    units: [
      [50, "core", "Confidence intervals and standard errors are the course's inferential entry point.",
                "فترات الثقة والخطأ المعياري هما مدخل المقرر إلى الاستدلال."],
      [51, "core", "P-values and hypothesis testing are the course's decision-logic core.",
                "قيم الاحتمال واختبار الفرضية هما نواة منطق القرار في المقرر."],
      [53, "core", "Chi-square/Fisher for categorical 2x2 data is the workhorse test of epi tables.",
                "اختبارا مربع كاي وفيشر للبيانات الفئوية 2×2 هما الاختبار الأساسي لجداول الوبائيات."],
      [46, "supporting", "Descriptive central-tendency statistics are prerequisites for the inferential modules.",
                "إحصاءات النزعة المركزية الوصفية متطلبات سابقة لوحدات الاستدلال."],
      [47, "supporting", "Dispersion measures underpin standard errors and confidence-interval width.",
                "مقاييس التشتت تقوم عليها الأخطاء المعيارية وعرض فترات الثقة."],
      [48, "supporting", "Probability/Bayes grounds the PPV reasoning used later in screening contexts.",
                "الاحتمالات وبايز يؤسسان منطق القيمة التنبؤية المستخدم لاحقًا في سياقات الفرز."],
      [49, "supporting", "Normal distribution and Z-scores underpin the parametric tests of the course.",
                "التوزيع الطبيعي ودرجات Z تقومان على الاختبارات المعلمية في المقرر."],
      [52, "supporting", "T-tests extend mean comparisons for continuous exposure/outcome data.",
                "اختبارات T توسّع مقارنات المتوسطات لبيانات التعرض والنتائج المتصلة."],
      [54, "supporting", "ANOVA extends mean comparison to multi-group epidemiological designs.",
                "تحليل التباين يوسّع مقارنة المتوسطات إلى تصاميم وبائية متعددة المجموعات."],
      [55, "supporting", "Correlation quantifies association strength for continuous variable pairs.",
                "الارتباط يكمّم قوة الارتباط لأزواج المتغيرات المتصلة."],
      [56, "supporting", "Linear/logistic regression is the analytic bridge toward advanced modelling.",
                "الانحدار الخطي واللوجستي هو الجسر التحليلي نحو النمذجة المتقدمة."],
      [59, "supporting", "Power/sample-size completes the design-phase statistics of the course.",
                "القوة الإحصائية وحجم العينة يكملان إحصاءات طور التصميم في المقرر."]
    ],
    comps: [["PC-3", "Full inferential toolkit (CI, p-values, chi-square) of PC-3.",
                      "عدّة الاستدلال الكاملة من فترات ثقة وقيم احتمال ومربع كاي لهذه الكفاءة."]]
  },
  "I-207": {
    units: [
      [39, "core", "Data management and quality is the course's titular subject.",
                "إدارة البيانات وجودتها هي موضوع عنوان هذا المقرر."],
      [40, "supporting", "Analysis plans translate cleaned data into pre-specified analysis.",
                "خطط التحليل تترجم البيانات المنظَّفة إلى تحليل محدَّد سلفًا."],
      [34, "supporting", "Collection tools determine the raw data quality managed in this course.",
                "أدوات جمع البيانات تحدّد جودة البيانات الخام المُدارة في هذا المقرر."],
      [98, "supporting", "Digital data-capture tools (Kobo) are the practical instrument layer (flagged adjacent-tier).",
                "أدوات الالتقاط الرقمي كالكوبو هي طبقة الأدوات العملية (موسومة كطبقة مجاورة)."]
    ],
    comps: [["PC-3", "Data-cleaning and analysis-plan discipline of PC-3.",
                      "انضباط تنظيف البيانات وخطط التحليل في كفاءة تحليل البيانات."]]
  },
  "I-208": {
    units: [
      [14, "core", "NCD epidemiology is one of the two titular domains of the course.",
                "وبائيات الأمراض غير السارية أحد مجالي عنوان هذا المقرر."],
      [16, "core", "Communicable-disease epidemiology and surveillance is the second titular domain.",
                "وبائيات الأمراض السارية وترصدها هو المجال الثاني من عنوان المقرر."],
      [9, "supporting", "Environmental/occupational health is a taught domain epidemiology.",
                "صحة البيئة والمهنيّات مجال وبائي مُدرَّس في هذا المقرر."],
      [12, "supporting", "Maternal/newborn/child health is a taught domain epidemiology.",
                "صحة الأم والوليد والطفل مجال وبائي مُدرَّس في هذا المقرر."],
      [13, "supporting", "Nutrition and malnutrition is a taught domain epidemiology.",
                "التغذية وسوء التغذية مجال وبائي مُدرَّس في هذا المقرر."],
      [15, "supporting", "Mental health is a taught domain epidemiology.",
                "الصحة النفسية مجال وبائي مُدرَّس في هذا المقرر."],
      [26, "supporting", "Climate and health is a contemporary domain extension (flagged adjacent-tier).",
                "تغير المناخ والصحة امتداد مجالي معاصر (موسوم كطبقة مجاورة)."],
      [27, "supporting", "One Health/AMR extends the communicable domain to intersectoral scope (flagged adjacent-tier).",
                "صحة واحدة ومقاومة المضادات توسّعان المجال الساري إلى نطاق قطاعي (موسوم كطبقة مجاورة)."]
    ],
    comps: []
  },
  "I-209": {
    units: [
      [57, "core", "RR/OR/RD/AF effect measures are the course's titular content.",
                "مقاييس الأثر خطر نسبي وأودز وفارق مخاطر وكسر منسوب هي محتوى عنوان المقرر."],
      [64, "core", "Association-measure computation from 2x2 tables is the course's core skill.",
                "حساب مقاييس الارتباط من جداول 2×2 هو المهارة الجوهرية للمقرر."],
      [68, "supporting", "Statistical-versus-clinical significance governs impact interpretation.",
                "الدلالة الإحصائية مقابل السريرية تحكم تفسير الأثر في المقرر."],
      [78, "supporting", "Effect modification qualifies when a single summary measure misleads (flagged adjacent-tier).",
                "تعديل الأثر يقيّد الحالات التي يضلّل فيها المقياس الموجز الواحد (موسوم كطبقة مجاورة)."],
      [67, "supporting", "Causal inference guards against attributing mere association to impact.",
                "الاستدلال السببي يحمي من نسبة الارتباط المجرد إلى الأثر."],
      [74, "supporting", "Screening validity metrics apply association measures diagnostically.",
                "مقاييس صلاحية الفرز تطبّق مقاييس الارتباط تطبيقًا تشخيصيًا."]
    ],
    comps: [["PC-3", "Effect-measure computation and interpretation — the PC-3 core output.",
                      "حساب مقاييس الأثر وتفسيرها؛ وهو المخرج الجوهري لكفاءة تحليل البيانات."]]
  },
  "A-301": {
    units: [
      [62, "core", "Multiple/logistic regression is the course's central modelling content.",
                "الانحدار المتعدد واللوجستي هو المحتوى النمذجي المركزي للمقرر."],
      [61, "core", "Kaplan-Meier survival methods are the course's time-to-event core.",
                "طرق كابلان-مايير لتحليل البقاء هي نواة الأحداث الزمنية في المقرر."],
      [76, "supporting", "Second survival unit retained unmerged per owner decision; flagged duplicate-function with U61 in this course.",
                "وحدة البقاء الثانية مُبقاة دون دمج بقرار المالك؛ وموسومة كتكرار وظيفي مع الوحدة 61 في هذا المقرر."],
      [60, "supporting", "Non-parametric tests cover assumption-free comparisons preceding modelling.",
                "الاختبارات اللامعلمية تغطي المقارنات الخالية من الافتراضات قبل النمذجة."],
      [59, "supporting", "Power/sample-size justifies the dataset requirements of modelling.",
                "القوة الإحصائية وحجم العينة يبرران متطلبات حجم البيانات للنمذجة."],
      [55, "supporting", "Correlation precedes and motivates regression modelling.",
                "الارتباط يسبق النمذجة الانحدارية ويحفّزها."]
    ],
    comps: [["PC-3", "Advanced regression and survival modelling extend PC-3 analytics.",
                      "النمذجة الانحدارية المتقدمة وتحليل البقاء توسّع تحليلات كفاءة تحليل البيانات."]]
  },
  "A-302": {
    units: [
      [67, "core", "Bradford-Hill criteria are the course's foundational causal framework.",
                "معايير برادفورد هيل هي الإطار السببي التأسيسي للمقرر."],
      [78, "core", "Interaction/effect-modification is essential to modern causal analysis.",
                "التفاعل وتعديل الأثر جوهريان في التحليل السببي الحديث."],
      [66, "supporting", "Confounding control is the operational half of any causal claim.",
                "التحكم في الإرباك هو النصف التشغيلي من أي دعوى سببية."],
      [65, "supporting", "Bias taxonomy identifies threats that confounding control cannot fix.",
                "تصنيف التحيز يحدد التهديدات التي لا يعالجها التحكم في الإرباك."],
      [63, "supporting", "Common pitfalls protect causal interpretation from classic errors.",
                "الأخطاء الشائعة تحمي التفسير السببي من الزلل الكلاسيكية."],
      [19, "supporting", "Population-level epidemiology frames the scope of causal questions (confirmed by keyword evidence).",
                "الوبائيات على مستوى المجتمع تؤطّر نطاق الأسئلة السببية (مؤكدة بدليل الكلمات المفتاحية)."],
      [62, "supporting", "Regression adjustment is the technical instrument of confounding control (confirmed by keyword evidence).",
                "الضبط الانحداري هو الأداة التقنية للتحكم في الإرباك (مؤكدة بدليل الكلمات المفتاحية)."]
    ],
    comps: [["PC-3", "Regression-based confounding control completes PC-3 validity.",
                      "الضبط الانحداري للإرباك يكمل صحة مخرجات كفاءة تحليل البيانات."]]
  },
  "A-303": {
    units: [
      [96, "core", "One Health human-animal-environment framing is core to transmission dynamics.",
                "إطار صحة واحدة الإنسان والحيوان والبيئة جوهري في ديناميكا الانتقال."],
      [27, "core", "AMR dynamics are a named core topic of this course.",
                "ديناميكا مقاومة المضادات موضوع مُسمّى جوهري في هذا المقرر."],
      [93, "supporting", "Control measures operationalise dynamics conclusions from R0 to interventions.",
                "إجراءات المكافحة تُشغّل استنتاجات الديناميكا من العدد التناسلي إلى التدخلات."],
      [91, "supporting", "Threshold concepts parallel the endemic/epidemic transition thresholds.",
                "مفاهيم العتبة تناظر عتبات الانتقال بين الحالة البؤرية والوبائية."],
      [90, "supporting", "Diagnostics feed the case ascertainment behind dynamic models.",
                "التشخيصات تُغذّي تحديد الحالات الذي تقوم عليه النماذج الديناميكية."]
    ],
    comps: [],
    gap_notes: ["Transmission-model units (R0, SIR, branching processes) do not exist in the 99-unit catalog; draft units PU-26-5 and PU-26-2 target this gap pending owner ratification.",
                "وحدات النمذجة الانتقالية كالعدد التناسلي ونموذج SIR غير موجودة في فهرس الوحدات؛ وتستهدف الوحدتان المسودتان PU-26-5 وPU-26-2 هذه الفجوة ريثما يُعتمد المالك."]
  },
  "A-304": {
    units: [
      [92, "core", "The full outbreak-investigation walkthrough matches the course's field-response depth.",
                "السرد الكامل للتحقيق في الفاشية يطابق عمق الاستجابة الميدانية في المقرر."],
      [93, "core", "Control measures are the course's response-phase deliverable.",
                "إجراءات المكافحة هي مخرج طور الاستجابة في هذا المقرر."],
      [94, "core", "SitRep/RCCE are the course's communication deliverables.",
                "تقرير الوضع والتواصل المجتمعي هما مخرجا التواصل في هذا المقرر."],
      [95, "core", "AAR is the course's post-response learning mechanism.",
                "المراجعة بعد العمل هي آلية التعلم بعد الاستجابة في هذا المقرر."],
      [99, "core", "IHR/sustainability frames the legal-institutional layer of response.",
                "اللائحة الصحية الدولية والاستدامة تؤطران الطبقة القانونية المؤسسية للاستجابة."],
      [75, "supporting", "10-step procedure retained as supporting; flagged duplicate-function with U92 in this course (owner decision pending).",
                "إجراء الخطوات العشر مُبقي كوحدة دعم؛ وموسوم كتكرار وظيفي مع الوحدة 92 في هذا المقرر (قرار المالك معلق)."],
      [11, "supporting", "Emergency/disaster settings are the response context of field epidemiology.",
                "بيئات الطوارئ والكوارث هي سياق الاستجابة في الوبائيات الميدانية."],
      [90, "supporting", "Lab confirmation underpins field etiologic conclusions.",
                "التأكيد المخبري يقوم عليه الاستنتاج السببي الميداني."],
      [10, "supporting", "IHR 2005 global-health context anchors international response obligations.",
                "سياق الصحة العالمية واللائحة الدولية 2005 يرسّخ واجبات الاستجابة الدولية."]
    ],
    comps: [["PC-2", "Field response integration of investigation, control and reporting at advanced depth.",
                      "دمج الاستجابة الميدانية للتحقيق والمكافحة والإبلاغ بعمق متقدم في كفاءة التحقيق."],
            ["PC-6", "Integrated response decision-making at advanced depth.",
                      "اتخاذ قرار الاستجابة المتكاملة بعمق متقدم في كفاءة الاستجابة واتخاذ القرار."]]
  },
  "A-305": {
    units: [
      [97, "core", "Data-quality dimensions are the course's titular content.",
                "أبعاد جودة البيانات هي محتوى عنوان هذا المقرر."],
      [98, "core", "Digital surveillance platforms are the course's modern-system core.",
                "منصات الترصد الرقمي هي نواة الأنظمة الحديثة في هذا المقرر."],
      [83, "supporting", "Completeness/timeliness are the two quality attributes evaluated here (Basic-tier supporting, flagged).",
                "الاكتمال والالتزام بالوقت هما صفتا الجودة المُقيَّمتان هنا (دعم من طبقة أدنى، موسوم)."],
      [24, "supporting", "HIS is the architectural substrate of advanced surveillance.",
                "نظام معلومات الصحة هو الأساس البنيوي للترصد المتقدم."],
      [39, "supporting", "Data-management practice supplies the cleaning discipline surveillance requires.",
                "ممارسة إدارة البيانات تمدّ انضباط التنظيف الذي يتطلبه الترصد."],
      [85, "supporting", "IDSR is the reference integrated system for advanced comparison.",
                "نظام الترصد المتكامل هو النظام المرجعي للمقارنة المتقدمة."],
      [84, "supporting", "EWARS alert logic is revisited at advanced evaluation depth (Basic-tier supporting, flagged).",
                "منطق إنذار EWARS يُعاد بعمق تقييمي متقدم (دعم من طبقة أدنى، موسوم)."]
    ],
    comps: [["PC-1", "Evaluates and advances surveillance data quality at expert depth.",
                      "يُقيّم جودة بيانات الترصد ويطوّرها بعمق متقدم في كفاءة الترصد الوبائي."]]
  },
  "A-306": {
    units: [
      [29, "core", "PRISMA literature-review method is the course's procedural core.",
                "منهجية PRISMA لمراجعة الأدبيات هي النواة الإجرائية للمقرر."],
      [80, "core", "Meta-analysis and forest plots are the course's statistical-synthesis core.",
                "التحليل التلوّي ومخطط الغابة هما نواة التجميع الإحصائي في المقرر."],
      [79, "core", "The evidence hierarchy is the conceptual entry of evidence synthesis.",
                "هرم الأدلة هو المدخل المفاهيمي لتجميع الأدلة."],
      [81, "core", "CASP appraisal is the course's quality-assessment instrument.",
                "أداة CASP للتقييم النقدي هي أداة تقييم الجودة في هذا المقرر."],
      [43, "core", "EQUATOR checklists govern transparent reporting of reviews.",
                "قوائم EQUATOR تحكم الشفافية الإبلاغية للمراجعات المنهجية."],
      [45, "supporting", "Critical-appraisal skills are exercised on every included study (confirmed by keyword evidence).",
                "مهارات التقييم النقدي تُمارَس على كل دراسة مشمولة (مؤكدة بدليل الكلمات المفتاحية)."],
      [20, "supporting", "Evidence-based practice frames the purpose of synthesis.",
                "الممارسة المبنية على الدليل تؤطّر غرض تجميع الأدلة."]
    ],
    comps: [["PC-4", "Transparent reporting standards (PRISMA/EQUATOR) at advanced writing depth.",
                      "معايير الإبلاغ الشفاف PRISMA وEQUATOR بعمق كتابي متقدم في كفاءة كتابة التقارير."]]
  },
  "A-307": {
    units: [
      [5, "core", "The WHO 6 building blocks are the course's health-systems core.",
                "اللبنات الست لمنظمة الصحة العالمية هي نواة الأنظمة الصحية في المقرر."],
      [22, "core", "Cost-effectiveness analysis is the course's economic-evaluation core.",
                "تحليل الكلفة والفاعلية هو نواة التقييم الاقتصادي في المقرر."],
      [23, "core", "Quality and patient safety are the course's service-delivery evaluation core.",
                "الجودة وسلامة المريض هما نواة تقييم تقديم الخدمة في المقرر."],
      [4, "supporting", "DALY/QALY are the outcome metrics feeding economic evaluation (Basic-tier supporting, flagged).",
                "مقياسا DALY وQALY هما مقياسا النتائج المغذيان للتقييم الاقتصادي (دعم من طبقة أدنى، موسوم)."],
      [7, "supporting", "Health-policy processes sit upstream of programme evaluation.",
                "عمليات السياسات الصحية تقع مسبقًا لتقييم البرامج."],
      [8, "supporting", "The planning/management cycle structures the programme lifecycle evaluated here (Basic-tier, flagged).",
                "دورة التخطيط والإدارة تُهيكل دورة حياة البرنامج المُقيَّم هنا (موسومة كطبقة أدنى)."],
      [25, "supporting", "Community-health/CHW programmes are frequent evaluation objects.",
                "برامج صحة المجتمع والعاملين المجتمعيين أشياء تقييم متكررة."]
    ],
    comps: [["PC-5", "Programme-evaluation frameworks and cost-effectiveness — the PC-5 core.",
                      "أطر تقييم البرامج وتحليل الكلفة والفاعلية؛ وهما نواة كفاءة تقييم البرامج."]]
  },
  "P-401": {
    units: [
      [21, "core", "Leadership and the future of public health is the course's titular core.",
                "القيادة ومستقبل الصحة العامة هما نواة عنوان هذا المقرر."],
      [95, "supporting", "AAR facilitation is a leadership practice in response settings.",
                "تيسير المراجعة بعد العمل ممارسة قيادية في بيئات الاستجابة."],
      [7, "supporting", "Health-policy craft is a core leadership competency (Basic-tier supporting, flagged).",
                "صناعة السياسات الصحية كفاءة قيادية جوهرية (دعم من طبقة أدنى، موسوم)."],
      [99, "supporting", "IHR/sustainability is the institutional horizon of public-health leadership.",
                "اللائحة الصحية الدولية والاستدامة هما الأفق المؤسسي لقيادة الصحة العامة."],
      [8, "supporting", "Management cycles are the operational toolkit of public-health leaders (Basic-tier, flagged).",
                "دورات الإدارة هي صندوق الأدوات التشغيلي لقادة الصحة العامة (موسومة كطبقة أدنى)."]
    ],
    comps: [["PC-6", "Leadership decision frameworks for response and programmes.",
                      "أطر القرار القيادي للاستجابة والبرامج في كفاءة الاستجابة واتخاذ القرار."]]
  },
  "P-403": {
    units: [
      [19, "core", "Population-level epidemiology synthesis is the course's applied core.",
                "التجميع الوبائي على مستوى المجتمع هو النواة التطبيقية للمقرر."],
      [63, "core", "Critical appraisal and interpretation of real evidence is the practice core.",
                "التقييم النقدي وتفسير الأدلة الحقيقية هو نواة الممارسة في المقرر."],
      [94, "supporting", "SitRep writing is a daily applied-epidemiology deliverable (flagged adjacent-tier).",
                "كتابة تقرير الوضع مخرج يومي في الوبائيات التطبيقية (موسومة كطبقة مجاورة)."],
      [45, "supporting", "Appraisal-and-defend practice matches the professional assessment format.",
                "ممارسة التقييم والدفاع تطابق شكل التقييم المهني في المقرر."],
      [93, "supporting", "Control-measure decisions are applied daily in practice settings (flagged adjacent-tier).",
                "قرارات المكافحة تُطبَّق يوميًا في بيئات الممارسة (موسومة كطبقة مجاورة)."]
    ],
    comps: [["PC-6", "Applied decision practice on real evidence.",
                      "ممارسة اتخاذ القرار التطبيقية على أدلة حقيقية في كفاءة الاستجابة."]]
  },
  "P-404": {
    units: [
      [20, "core", "Research-to-evidence-based-practice translation is the course's titular core.",
                "الترجمة من البحث إلى الممارسة المبنية على الدليل هي نواة عنوان المقرر."],
      [22, "core", "Economic evidence (cost-effectiveness) drives action decisions.",
                "الدليل الاقتصادي بالكلفة والفاعلية يقود قرارات العمل."],
      [79, "supporting", "The evidence hierarchy grades the inputs to action decisions.",
                "هرم الأدلة يرتّب مدخلات قرارات العمل في المقرر."],
      [80, "supporting", "Meta-analysis supplies pooled estimates for guidelines.",
                "التحليل التلوّي يمدّ التقديرات المجمعة للإرشادات."],
      [17, "supporting", "Health promotion is a principal action channel for evidence.",
                "تعزيز الصحة قناة عمل رئيسية للأدلة في هذا المقرر."]
    ],
    comps: [["PC-5", "Evidence-to-action evaluation decisions at professional depth.",
                      "قرارات التقييم من الدليل إلى العمل بعمق مهني في كفاءة تقييم البرامج."],
            ["PC-6", "Evidence-to-action decisions — the PC-6 professional instrument.",
                      "قرارات الانتقال من الدليل إلى العمل؛ وهي أداة هذه الكفاءة المهنية."]]
  },
  "E-501": {
    units: [
      [62, "core", "Advanced regression (multiple/logistic) is the course's modelling core.",
                "الانحدار المتقدم متعدد ولوجستي هو نواة النمذجة في هذا المقرر."],
      [78, "core", "Interaction/effect-modification is the course's advanced causal core.",
                "التفاعل وتعديل الأثر هما نواة السببية المتقدمة في هذا المقرر."],
      [67, "supporting", "Bradford-Hill criteria are revisited at expert depth (Basic-tier supporting, flagged).",
                "معايير برادفورد هيل تُعالج بعمق خبير (دعم من طبقة أدنى، موسوم)."],
      [63, "supporting", "Pitfall literacy protects expert-level causal claims.",
                "الوعي بالأخطاء الشائعة يحمي الدعاوى السببية عند مستوى الخبير."],
      [56, "supporting", "Linear/logistic regression fundamentals precede the advanced extensions (flagged adjacent-tier).",
                "أساسيات الانحدار الخطي واللوجستي تسبق الامتدادات المتقدمة (موسومة كطبقة مجاورة)."]
    ],
    comps: [["PC-3", "Expert-level modelling and interaction analysis tops PC-3.",
                      "النمذجة وتحليل التفاعل عند مستوى الخبير يعلوان كفاءة تحليل البيانات."]]
  },
  "E-502": {
    units: [
      [28, "core", "PICO/FINER question formulation is the protocol's entry skill.",
                "صياغة سؤال البحث بمنطق PICO وFINER هي مهارة مدخل البروتوكول."],
      [38, "core", "Eight-section proposal writing is the course's central deliverable.",
                "كتابة المقترح البحثي بأقسامه الثمانية هو المخرج المركزي للمقرر."],
      [41, "core", "RCT/CONSORT design is the course's gold-standard design module.",
                "تصميم التجارب العشوائية بمعيار CONSORT هو وحدة التصميم المعياري في المقرر."],
      [30, "supporting", "Design taxonomy frames protocol design choices; noted: U30/U69 are the cross-course duplicate-function pair (owner decision pending).",
                "تصنيف التصاميم يؤطّر خيارات تصميم البروتوكول؛ وملاحظة أن الوحدتين 30 و69 ثنائية تكرار وظيفي عبر المقررات (قرار المالك معلق)."],
      [32, "supporting", "Sample-size formulae are protocol-mandatory calculations.",
                "صيغ حجم العينة حسابات إلزامية في أي بروتوكول بحثي."],
      [31, "supporting", "The sampling strategy is a protocol design section.",
                "استراتيجية المعاينة قسم من أقسام تصميم البروتوكول."],
      [33, "supporting", "Validity/reliability planning is required in study protocols.",
                "تخطيط الصدق والثبات مطلوب في البروتوكولات البحثية."],
      [37, "supporting", "Ethics sections (IRB/consent) are protocol-mandatory (flagged adjacent-tier).",
                "أقسام الأخلاقيات باللجنة والموافقة إلزامية في البروتوكول (موسومة كطبقة مجاورة)."],
      [42, "supporting", "STROBE governs observational protocol reporting.",
                "معيار STROBE يحكم الإبلاغ في البروتوكولات الرصدية."],
      [45, "supporting", "Proposal defense is the course's capstone assessment.",
                "الدفاع عن المقترح هو التقييم الختامي لهذا المقرر."]
    ],
    comps: []
  },
  "E-503": {
    units: [
      [95, "core", "AAR leadership is the course's titular reflective-practice core.",
                "قيادة المراجعة بعد العمل هي نواة الممارسة التأملية في عنوان المقرر."],
      [21, "supporting", "Leadership frameworks frame expert outbreak direction.",
                "أطر القيادة تؤطّر توجيه الفاشيات عند مستوى الخبير."],
      [99, "supporting", "IHR/sustainability frames expert-level institutional obligations.",
                "اللائحة الدولية والاستدامة تؤطران الالتزامات المؤسسية عند مستوى الخبير."],
      [96, "supporting", "One Health scope frames multisectoral outbreak leadership.",
                "نطاق صحة واحدة يؤطّر القيادة القطاعية متعددة الأطراف للفاشيات."],
      [11, "supporting", "Emergency settings are the operating environment of outbreak leadership (flagged adjacent-tier).",
                "بيئات الطوارئ هي بيئة عمل قيادة الفاشيات (موسومة كطبقة مجاورة)."]
    ],
    comps: [["PC-6", "Outbreak leadership decisions at expert depth.",
                      "قرارات قيادة الفاشيات بعمق خبير في كفاءة الاستجابة واتخاذ القرار."]],
    gap_notes: ["Mathematical modelling units (SIR/R0/force-of-infection) are absent from the catalog; draft units PU-26-5 and PU-26-6 target this gap pending ratification.",
                "وحدات النمذجة الرياضية كنموذج SIR والعدد التناسلي غير موجودة في الفهرس؛ وتستهدف الوحدتان المسودتان PU-26-5 وPU-26-6 هذه الفجوة ريثما يُعتمد."]
  },
  "E-504": {
    units: [
      [80, "core", "Meta-analysis and forest plots are the course's synthesis engine.",
                "التحليل التلوّي ومخطط الغابة هما محرك تجميع الأدلة في هذا المقرر."],
      [29, "core", "PRISMA systematic-review method is the course's procedural core.",
                "منهجية المراجعة المنهجية PRISMA هي النواة الإجرائية لهذا المقرر."],
      [43, "supporting", "EQUATOR checklists govern guideline-evidence reporting.",
                "قوائم EQUATOR تحكم الإبلاغ عن أدلة الإرشادات."],
      [81, "supporting", "CASP appraisal grades the evidence entering guidelines.",
                "تقييم CASP يرتّب الأدلة الداخلة في الإرشادات."],
      [22, "supporting", "Cost-effectiveness evidence is graded for guideline recommendations.",
                "دليل الكلفة والفاعلية يُرتَّب لتوصيات الإرشادات."],
      [79, "supporting", "The evidence hierarchy is the grading backbone of guideline methods.",
                "هرم الأدلة هو العمود الفقري للترتيب في منهجيات الإرشادات."]
    ],
    comps: [["PC-5", "Guideline and evaluation methods at expert depth.",
                      "منهجيات الإرشادات والتقييم بعمق خبير في كفاءة تقييم البرامج."]]
  }
};

/* Expected m4-v2 links NOT adopted (with reasons) — FATAL-guarded. */
const M4_NOT_ADOPTED = {
  "F-101": {
    2:  ["Keyword false positive: the 'determinants' token matches, but F-101's curated spine is designs/measures (U69/U73); no course outcome carries the determinants framework.",
         "إيجابية كاذبة للكلمات المفتاحية: تطابق لفظ محددات الصحة، لكن جوهر المقرر المنسّق هو التصاميم والمقاييس؛ ولا مخرج يتبنى إطار المحددات."],
    49: ["Keyword false positive: generic distribution vocabulary; I-206 is the canonical biostatistics course carrying this content.",
         "إيجابية كاذبة للكلمات المفتاحية: مفردات توزيع عامة؛ والمقرر I-206 هو المقرر الإحصائي المعياري الحامل لهذا المحتوى."]
  },
  "I-205": {
    52: ["Keyword false positive: the T-test unit shares generic statistical vocabulary with the course outcomes; outbreak analytics requires no t-test unit.",
         "إيجابية كاذبة للكلمات المفتاحية: وحدة اختبار T تتشارك مفردات إحصائية عامة مع مخرجات المقرر؛ ولا يحتاج تحليل الفاشيات وحدة اختبار T."]
  },
  "A-304": {
    77: ["Out of scope: advanced screening biases (lead/length time) are not field-response content; overlap arises from the word 'bias'.",
         "خارج النطاق: تحيزات الفرز المتقدمة ليست محتوى استجابة ميدانية؛ والتداخل ناشئ من كلمة التحيز."]
  },
  "A-306": {
    77: ["Topical rather than methodological: screening lead/length-time bias is not review methodology; overlap via 'bias'.",
         "موضوعي لا منهجي: تحيزا زمن القيادة والفترة ليسا منهجية مراجعة؛ والتداخل عبر كلمة التحيز."],
    97: ["Surveillance data quality belongs to the A-305/I-204 chain; overlap via the word 'quality'.",
         "جودة بيانات الترصد تعود إلى سلسلة المقررين A-305 وI-204؛ والتداخل عبر كلمة الجودة."]
  }
};

/* Expected unmapped units with honest reasons — FATAL-guarded. */
const UNMAPPED = {
  1:  ["Historical/contextual unit; no current course carries public-health history as a learning outcome.",
       "وحدة تاريخية سياقية؛ لا مقرر حالي يتبنى تاريخ الصحة العامة كمخرج تعليمي."],
  2:  ["Determinants framework has no dedicated course outcome in the current catalog; candidate scope for a future public-health track.",
       "إطار محددات الصحة بلا مخرج مقرر مخصص في الفهرس الحالي؛ ومرشحة لنطاق مسار صحة عامة مستقبلي."],
  3:  ["Prevention/Ottawa Charter content has no owning course outcome in the current catalog; future public-health track candidate.",
       "محتوى الوقاية وميثاق أوتاوا بلا مخرج مقرر مالك في الفهرس الحالي؛ ومرشحة لمسار صحة عامة مستقبلي."],
  6:  ["PHC/UHC content has no owning course outcome in the current catalog; future public-health track candidate.",
       "محتوى الرعاية الأولية والتغطية الشاملة بلا مخرج مقرر مالك في الفهرس الحالي؛ ومرشحة لمسار صحة عامة مستقبلي."],
  18: ["Health equity content has no owning course outcome in the current catalog; future public-health track candidate.",
       "محتوى العدالة الصحية بلا مخرج مقرر مالك في الفهرس الحالي؛ ومرشحة لمسار صحة عامة مستقبلي."],
  35: ["No qualitative-methods course exists in the catalog; candidate for a future research-methods track.",
       "لا مقرر للمناهج النوعية في الفهرس؛ ومرشحة لمسار منهجيات بحثية مستقبلي."],
  36: ["No mixed-methods course exists in the catalog; candidate for a future research-methods track.",
       "لا مقرر للمناهج المختلطة في الفهرس؛ ومرشحة لمسار منهجيات بحثية مستقبلي."],
  44: ["Publication/dissemination workflow has no owning course outcome; candidate for a future research track.",
       "سير عمل النشر العلمي بلا مخرج مقرر مالك؛ ومرشحة لمسار بحثي مستقبلي."],
  58: ["Diagnostic-accuracy topic is carried by U74 in the screening chain; U58 remains the biostatistics-category treatment and no course requires it separately today.",
       "موضوع دقة التشخيص تحمله الوحدة 74 في سلسلة الفرز؛ وتبقى الوحدة 58 معالجة ضمن تصنيف الإحصاء الحيوي ولا مقرر يطلبها منفصلة اليوم."],
  72: ["Cross-sectional design content is carried descriptively by the U69/U30 chains; no analytic cross-sectional course outcome exists (future methods-track candidate).",
       "محتوى التصميم المقطعي تحمله سلسلتا الوحدتين 69 و30 وصفياً؛ ولا مخرج مقرر تحليلي مقطعي حالياً (مرشحة لمسار منهجي مستقبلي)."]
};

const DUP_PAIRS = [[75, 92], [61, 76], [30, 69]];

/* ================= Build ================= */
const courseCodes = courses.map(c => c.code).sort();
const mapCodes = Object.keys(COURSE_MAP).sort();
if (JSON.stringify(courseCodes) !== JSON.stringify(mapCodes))
  FATAL("COURSE_MAP codes differ from courses.json");

const m4PerCourse = m4.per_course_provisional_units || {};
const titleOf = id => (unitById.get(id) || {}).title || ("unit " + id);
const lvlOf = id => (unitById.get(id) || {}).level;

const outCourses = [];
const allEdges = [];
const mappedUnits = new Set();
const compCoverage = {};
const dupFlags = [];

for (const co of courses) {
  const def = COURSE_MAP[co.code];
  if (def.units.length < 1) FATAL("course " + co.code + " has zero units");

  const courseUnits = [];
  const courseUnitIds = new Set();
  for (const [uid, role, whyEn, whyAr] of def.units) {
    if (!unitById.has(uid)) FATAL("edge unit " + uid + " not in units.json (course " + co.code + ")");
    if (role !== "core" && role !== "supporting") FATAL("bad role " + role + " course " + co.code + " unit " + uid);
    if (courseUnitIds.has(uid)) FATAL("duplicate edge " + co.code + "/u" + uid);
    courseUnitIds.add(uid);
    if ((whyEn || "").length < 40 || (whyAr || "").length < 40)
      FATAL("justification <40 chars for " + co.code + "/u" + uid + " (en=" + (whyEn || "").length + " ar=" + (whyAr || "").length + ")");

    const ul = lvlOf(uid);
    const allowed = POLICY[co.level][role];
    let deviation = null;
    if (!allowed.includes(ul)) {
      deviation = {
        reason_en: (TIER_INDEX[co.level] >= 3)
          ? "Professional/Expert courses build on Advanced-tier material; this supporting unit sits at " + ul + " tier and is recorded as a documented adjacent-tier extension, not an error."
          : "Supporting unit from an adjacent tier recorded as a documented bridging extension, not an error.",
        reason_ar: (TIER_INDEX[co.level] >= 3)
          ? "مقررات الخبير والمهني تُبنى على مادة الطبقة المتقدمة؛ وهذه وحدة دعم من طبقة أدنى موثّقة كامتداد مجاور لا كخطأ."
          : "وحدة دعم من طبقة مجاورة موثّقة كامتداد جسري مقصود لا كخطأ."
      };
    }
    let tierGap = null;
    if (TIER_INDEX[co.level] >= 3) tierGap = "tier_gap_note: no " + co.level + "-tagged units exist in the 99-unit catalog; Advanced units carry this course (documented policy).";

    courseUnits.push(Object.assign({
      unit_id: uid, unit_title: titleOf(uid), unit_level: ul, role: role,
      level_compat: deviation ? "deviation" : "ok",
      confirmed_by_keyword_evidence: (m4PerCourse[co.code] || []).includes(uid),
      why_en: whyEn, why_ar: whyAr
    }, deviation ? { level_deviation: deviation } : {}, tierGap ? { tier_gap_note: tierGap } : {}));
    mappedUnits.add(uid);
    allEdges.push({ course: co.code, unit: uid, role: role });
  }

  for (const [a, b] of DUP_PAIRS) {
    if (courseUnitIds.has(a) && courseUnitIds.has(b)) {
      dupFlags.push({
        pair: [a, b], course: co.code,
        note_en: "Duplicate-flagged pair U" + a + "/U" + b + " co-occur in " + co.code + " with provisional distinct roles; academic/functional comparison pending owner decision, both units retained unmerged.",
        note_ar: "الثنائي الموسوم U" + a + "/U" + b + " يتكرر ضمن المقرر " + co.code + " بأدوار مؤقتة مختلفة؛ والمقارنة الأكاديمية والوظيفية معلقة على قرار المالك والوحدتان مُبقيتان دون دمج."
      });
    }
  }

  const compAssign = [];
  for (const [pc, howEn, howAr] of (def.comps || [])) {
    if (!compById.has(pc)) FATAL("unknown competency " + pc);
    if ((howEn || "").length < 40 || (howAr || "").length < 40)
      FATAL("PC how text <40 chars for " + co.code + "/" + pc);
    compAssign.push({ pc: pc, pc_name_ar: compById.get(pc).name_ar, how_en: howEn, how_ar: howAr });
    (compCoverage[pc] = compCoverage[pc] || []).push(co.code);
  }

  const cml = (coursesDoc.curriculum_map_levels || []).find(l => (l.courses_declared || "").includes(co.code));
  const entry = {
    code: co.code, title_en: co.title_en, title_ar: co.title_ar, level: co.level, hours: co.hours,
    prerequisites_ar: cml ? cml.prerequisites_ar : null,
    units: courseUnits,
    competency_assignments: compAssign
  };
  if (def.gap_notes) entry.gap_notes = def.gap_notes;
  outCourses.push(entry);
}

const co30 = allEdges.filter(e => e.unit === 30).map(e => e.course);
const co69 = allEdges.filter(e => e.unit === 69).map(e => e.course);
if (co30.some(c => co69.includes(c))) FATAL("U30/U69 unexpectedly co-occur in one course");

for (let i = 1; i <= 6; i++) {
  const pc = "PC-" + i;
  if (!compCoverage[pc] || compCoverage[pc].length < 2) FATAL(pc + " covered by fewer than 2 courses");
}

const m4Validation = { confirmed: 0, not_adopted: [] };
const computedNotAdopted = {};
for (const code of Object.keys(m4PerCourse)) {
  for (const uid of m4PerCourse[code]) {
    const inMap = COURSE_MAP[code] && COURSE_MAP[code].units.some(e => e[0] === uid);
    if (inMap) m4Validation.confirmed++;
    else (computedNotAdopted[code] = computedNotAdopted[code] || []).push(uid);
  }
}
for (const code of Object.keys(computedNotAdopted)) {
  for (const uid of computedNotAdopted[code]) {
    if (!M4_NOT_ADOPTED[code] || !M4_NOT_ADOPTED[code][uid]) FATAL("unexpected m4-not-adopted: " + code + "/u" + uid);
    m4Validation.not_adopted.push({ course: code, unit_id: uid, reason_en: M4_NOT_ADOPTED[code][uid][0], reason_ar: M4_NOT_ADOPTED[code][uid][1] });
  }
}
for (const code of Object.keys(M4_NOT_ADOPTED))
  for (const uid of Object.keys(M4_NOT_ADOPTED[code]).map(Number))
    if (!(computedNotAdopted[code] || []).includes(uid)) FATAL("expected m4-not-adopted missing: " + code + "/u" + uid);

const unmappedList = [];
for (let id = 1; id <= 99; id++) if (!mappedUnits.has(id)) unmappedList.push(id);
const expectedUnmapped = Object.keys(UNMAPPED).map(Number).sort((a, b) => a - b);
if (JSON.stringify(unmappedList) !== JSON.stringify(expectedUnmapped))
  FATAL("unmapped units differ: computed=[" + unmappedList + "] expected=[" + expectedUnmapped + "]");

const coreEdges = allEdges.filter(e => e.role === "core").length;

const doc = {
  schema: "epiacademy.course-unit-map/1",
  batch: "BATCH27",
  generated_by: "tools/gen_course_unit_map_p27.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  status: "curated_data_layer_only_awaiting_specialist_review",
  governance: {
    learner_ui_untouched: true,
    data_layer_only_this_batch: true,
    competencies_file_read_only: true,
    no_unit_or_course_identity_change: true,
    duplicate_pairs_retained_unmerged: true,
    no_retroactive_edit: true,
    justification_rule: "every edge carries a >=40-char bilingual scientific/educational justification (FATAL-guarded)"
  },
  summary: {
    courses_total: 31, courses_mapped: 31,
    edges_total: allEdges.length, core_edges: coreEdges, supporting_edges: allEdges.length - coreEdges,
    units_total: 99, units_mapped: mappedUnits.size, units_unmapped: unmappedList.length,
    pcs_covered: Object.keys(compCoverage).length,
    m4_confirmed_by_keyword_evidence: m4Validation.confirmed,
    m4_not_adopted: m4Validation.not_adopted.length,
    duplication_co_occurrence_flags: dupFlags.length
  },
  policy: {
    roles: {
      core: "unit topic is the course's primary content (FATAL guard: >=1 core per course)",
      supporting: "unit strengthens a required skill of the course"
    },
    level_compatibility: POLICY,
    level_compatibility_note_en: "Foundation accepts Basic+Intermediate; Intermediate core=Intermediate (Basic supporting); Advanced core=Advanced (Intermediate supporting); Professional/Expert accept Advanced units with a recorded tier-gap note (no Professional/Expert-tagged units exist). Adjacent-tier supporting edges are recorded as documented deviations, not errors.",
    level_compatibility_note_ar: "التأسيسي يقبل الأساسية والمتوسطة؛ والمتوسط جوهره المتوسطة (دعم أساسية)؛ والمتقدم جوهره المتقدمة (دعم متوسطة)؛ والمهني والخبير يقبلان وحدات متقدمة مع تسجيل ملاحظة فجوة الطبقة لعدم وجود وحدات موسومة بهاتين الطبقتين؛ وحواف الدعم من الطبقات المجاورة تُسجَّل انحرافات موثقة لا أخطاء."
  },
  prev_links: {
    "data/course-unit-linkage-m4-v2.json": { sha256: m4FileSha, note: "BATCH22 keyword-overlap provisional links; cross-validated (confirmed/curated-only/not-adopted-with-reason)." },
    "data/academic-review-p26.json": { sha256: sha256(path.join(DATA, "academic-review-p26.json")), note: "BATCH26 academic review chain (duplication discoveries F7/F8, PU-26-1..6)." },
    "data/units.json": { sha256: UNITS_PRE_SHA, note: "units prestate at map generation (p26 poststate)." }
  },
  sha_records: {
    units_pre: UNITS_PRE_SHA,
    units_depth_content_p27: sha256(path.join(DATA, "units-depth-content-p27.json")),
    new_units_development_p27: sha256(path.join(DATA, "new-units-development-p27.json"))
  },
  courses: outCourses,
  m4_cross_validation: {
    source: { file: "data/course-unit-linkage-m4-v2.json", status: m4.status, total_links: m4.summary.total_links },
    confirmed_by_keyword_evidence: m4Validation.confirmed,
    curated_only: allEdges.length - m4Validation.confirmed,
    not_adopted: m4Validation.not_adopted
  },
  unmapped_units: unmappedList.map(id => ({ unit_id: id, unit_title: titleOf(id), reason_en: UNMAPPED[id][0], reason_ar: UNMAPPED[id][1] })),
  unmapped_units_note_en: "All unmapped units are recorded with honest reasons; no artificial links were invented to inflate coverage. Candidate scope for a future Public Health / research-methods track is flagged for owner decision.",
  unmapped_units_note_ar: "كل الوحدات غير المرتبطة مسجلة بأسباب صادقة؛ ولم تُبتكر ارتباطات مصطنعة لتضخيم التغطية. ونطاق مرشح لمسار صحة عامة أو منهجيات بحثية مستقبلي معلَّق على قرار المالك.",
  duplication_flags: dupFlags.concat([{
    pair: [30, 69], course: null,
    note_en: "Cross-course duplicate-function pair: U30 (Study Designs) supports F-102 and E-502 while U69 (Study Designs Overview) cores F-101; never co-occurring in one course. Comparison pending owner decision.",
    note_ar: "ثنائية تكرار وظيفي عبر المقررات: الوحدة 30 تدعم المقررين F-102 وE-502 بينما الوحدة 69 نواة المقرر F-101؛ ولا يتكرران في مقرر واحد. والمقارنة معلقة على قرار المالك."
  }])
};

const outPath = path.join(DATA, "course-unit-map-p27.json");
fs.writeFileSync(outPath, JSON.stringify(doc, null, 1) + "\n");
console.log("wrote data/course-unit-map-p27.json");
console.log("sha256:", sha256(outPath));
console.log("summary:", JSON.stringify(doc.summary));
