#!/usr/bin/env node
/* BATCH31 — competency-based assessment blueprint (drafts only, owner-gated, nothing merged).
 * Deterministic, CI-excluded. FATAL-guards the prestate; re-run on applied state prints "already applied".
 * Emits data/competency-assessment-p31.json — draft assessment task specifications per PC-1..PC-6,
 * targeting the least-enforced rubric domains (Presentation / uncertainty, Reproducibility / privacy).
 * Frozen records NOT touched: assessment-tasks.json, assessment-answer-keys.json, competencies.json.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data");
const OUT = path.join(DATA, "competency-assessment-p31.json");
const sha256 = (s) => crypto.createHash("sha256").update(Buffer.from(s, "utf8")).digest("hex");
const DATE_CONSTANT = "2026-12-08";

const AT_SHA = "f371ee8c9dae82b57a87410f9e3e093c23177b0e399831f24b775af1c3e89c3b";
const COMP_SHA = "ac6192931511ce2fa76c571570714b262371f17aa9cbd66078629bdd259afb9d";
const AK_SHA = "4e7ee7dae249cbecc231c18746a4b3c5819491b5debf617d67863bd2deebc5a9";
const LABS30_SHA = "b134862f7aa92895e9ff42356e5de85d3e0ed6a2f490ade5b8d5e1433d2277ba";
const IR30_SHA = "8086f60b9ba29c30707adb8d9ec15a4d26e5ffd7cae83d5e885cdb3d41da72b6";

const atRaw = fs.readFileSync(path.join(DATA, "assessment-tasks.json"), "utf8");
const compRaw = fs.readFileSync(path.join(DATA, "competencies.json"), "utf8");
const akRaw = fs.readFileSync(path.join(DATA, "assessment-answer-keys.json"), "utf8");
if (sha256(atRaw) !== AT_SHA) throw new Error("FATAL: assessment-tasks.json prestate sha mismatch");
if (sha256(compRaw) !== COMP_SHA) throw new Error("FATAL: competencies.json prestate sha mismatch");
if (sha256(akRaw) !== AK_SHA) throw new Error("FATAL: assessment-answer-keys.json prestate sha mismatch");
const at = JSON.parse(atRaw);
const comps = JSON.parse(compRaw);
if (!Array.isArray(at.tasks) || at.tasks.length !== 13) throw new Error("FATAL: expected 13 assessment tasks");
if (!Array.isArray(comps) || comps.length !== 6) throw new Error("FATAL: expected 6 competencies");
const DOMAINS = at.rubric_domains.slice();
if (DOMAINS.length !== 5) throw new Error("FATAL: expected 5 rubric domains");

// ---- precomputed, hand-verified answers (re-verified independently in tests/test_competency_assessment_p31.js) ----
// PC-1: PPV = 28/42 = 0.6667 -> 66.7%; completeness = 43/50 = 86.0%
// PC-2: AR_A = 12/30 = 40.0%; AR_B = 4/32 = 12.5%; RR = 3.2; epi-curve peak day 2 (16 ill total)
// PC-3: crude RR 2.0, strata 1.5 / 1.5, adjusted 1.5, confounding change = (2.0-1.5)/1.5 = 33.3%
// PC-4: sections 3/5 = 60% < 70% pass -> resubmit
// PC-5: coverage 8400/10500 = 80.0%; equity gap 94-61 = 33pp; ratio 94/61 = 1.54
// PC-6: weeks exceeding >=5 threshold: weeks {3,7,4,9} -> 2 of 4 exceed -> rule >=2/4 -> escalate

const draftTasks = [
  {
    draft_task_id: "PC-1-D1", pc_id: "PC-1", pc_name_ar: "الترصد الوبائي",
    title_en: "Surveillance line-list quality review (independent)",
    title_ar: "مراجعة جودة قائمة الحالات في الترصد (تقييم مستقل)",
    rationale_en: "Adds an independent surveillance task centred on case-definition yield and data completeness, two dimensions the current guided task PC-1-T1 does not isolate.",
    rationale_ar: "يضيف مهمة ترصد مستقلة تتمركز حول مردود تعريف الحالة واكتمال البيانات، بُعدان لا تعملهما المهمة التدريبية الحالية PC-1-T1 بمفردها.",
    scenario_en: "A district surveillance officer receives a weekly line-list: 42 suspected measles cases were entered, 28 were laboratory-confirmed, and 14 were discarded after investigation. Separately, 50 case reports were expected from facilities and 43 were received.",
    scenario_ar: "يتسلّم مسؤول ترصد الحي قائمة حالات أسبوعية: 42 حالة حصبة مشتبهة أُدخلت، أُكِّدت مخبريًا 28 منها، واستُبعدت 14 بعد التحقيق. على صعيد منفصل، كان متوقعًا 50 تقرير حالة من المنشآت ووصل 43.",
    given: { suspected: 42, confirmed: 28, discarded: 14, expected_reports: 50, received_reports: 43 },
    required_outputs_ar: [
      "احسب المردود التنبؤي الإيجابي لتعريف الحالة المشتبهة وفسّره بجملة واحدة.",
      "احسب اكتمال التقارير الأسبوعي وذكّر بمصدر أي تقدير تستخدمه.",
      "اكتب توصية تشغيلية واحدة بشرط أن تكون قابلة للتنفيذ خلال أسبوع."
    ],
    verified_answers: { ppv_of_suspect_definition_pct: 66.7, ppv_exact: "28/42 = 0.666666... -> 66.7%", discarded_pct: 33.3, reporting_completeness_pct: 86.0, completeness_exact: "43/50 = 0.86 -> 86.0%" },
    rubric_domains: {
      "Raw + change log": "قائمة الحالة الخام ومذكرة أي تصحيح بعد الإدخال (إلزامي).",
      "Case definition / duplicates": "تمييز واضح بين مشتبه ومؤكد ومستبعد دون مضاعفة إدخال.",
      "Denominator + calculation": "القوام 42 للـPPV و50 للاكتمال — بلا خلط بينهما.",
      "Presentation / uncertainty": "ذكر أن PPV يتغير باختلاف الانتشار وأن 66.7% خاص بسياق هذا الأسبوع.",
      "Reproducibility / privacy": "إخفاء المعرفات الشخصية في المخرجات وذكر مصدر الأرقام."
    },
    mastery_threshold_proposal: "لا مستوى 0 في أي مجال + مستوى 2+ في الحساب وتعريف الحالة",
    critical_errors_checked: ["استخدام عدد المؤكدات قوامًا لحساب الـPPV", "الإبلاغ عن اكتمال 100% من المتلَم دون قياس"],
    linked_assets: { units: [82, 83, 58], courses: ["F-101"], labs: [] }
  },
  {
    draft_task_id: "PC-2-D1", pc_id: "PC-2", pc_name_ar: "التحقيق في الفاشيات",
    title_en: "Outbreak table attack-rate comparison with epidemic curve (independent)",
    title_ar: "مقارنة معدلات الهجوم بين طاولات في فاشية مع منحنى وبائي (تقييم مستقل)",
    rationale_en: "Isolates denominator discipline and relative-risk interpretation inside an outbreak setting, complementing the guided PC-2-T1 timeline task.",
    rationale_ar: "يعزل انضباط القوام وتفسير الخطر النسبي داخل سياق فاشية، مكمّلًا مهمة الخط-الزمني التدريبية PC-2-T1.",
    scenario_en: "62 people attended a wedding. All sat at exactly one of two long tables. Table A: 30 seated, 12 ill. Table B: 32 seated, 4 ill. Onset days of the 16 cases: day0=1, day1=3, day2=7, day3=3, day4=1, day5=1.",
    scenario_ar: "حضر حفلًا 62 شخصًا وجلس كلٌّ على إحدى طاولتين طويلتين بالضبط. الطاولة A: 30 جلس، مرض 12. الطاولة B: 32 جلس، مرض 4. أيام بدء الأعراض للـ16 حالة: اليوم0=1، 1=3، 2=7، 3=3، 4=1، 5=1.",
    given: { attended: 62, tableA: { seated: 30, ill: 12 }, tableB: { seated: 32, ill: 4 }, onset_curve: { "0": 1, "1": 3, "2": 7, "3": 3, "4": 1, "5": 1 } },
    required_outputs_ar: [
      "احسب معدل الهجوم لكل طاولة والخطر النسبي للطاولة A مقابل B.",
      "ارسم توزيع البدء الزمني وحدد يوم الذروة.",
      "اذكر إفصاحًا واحدًا عن حدود هذا التحليل قبل جمع عينات الطعام."
    ],
    verified_answers: { AR_A_pct: 40.0, AR_B_pct: 12.5, RR_A_vs_B: 3.2, rr_exact: "(12/30)/(4/32) = 0.4/0.125 = 3.2", ill_total: 16, peak_day: 2 },
    rubric_domains: {
      "Raw + change log": "جدولان خاميان + منحنى توزيعي مع ذكر أي تصحيح.",
      "Case definition / duplicates": "تعريف «حالة» يُذكر قبل العد (سؤال/عيادة).",
      "Denominator + calculation": "القوام 30 و32 لا 62؛ الخطر النسبي من المعدلات لا الأعداد.",
      "Presentation / uncertainty": "تفسير RR=3.2 مع تنبيه أن الفاصل الزمني الضيق يحد من الثقة.",
      "Reproducibility / privacy": "جدول قابل لإعادة الحساب من أرقام السيناريو بلا هويات."
    },
    mastery_threshold_proposal: "لا مستوى 0 في أي مجال + مستوى 2+ في القوام والحساب",
    critical_errors_checked: ["معدل هجوم محسوب على 62 بدل قوام الطاولة", "منحنى بدء لا مجموعه 16"],
    linked_assets: { units: [82, 91, 92], courses: ["F-106"], labs: ["applied_a"] }
  },
  {
    draft_task_id: "PC-3-D1", pc_id: "PC-3", pc_name_ar: "تحليل البيانات",
    title_en: "Confounding detection via stratified relative risks (independent)",
    title_ar: "كشف التداخل عبر مخاطر نسبية طبقية (تقييم مستقل)",
    rationale_en: "Adds a stratification/confounding exercise — the single most common analytical judgement gap identified in the integrated review of analysis units.",
    rationale_ar: "يضيف تمرينًا طبقيًا لكشف التداخل — الفجوة التحليلية الأكثر شيوعًا المحددة في المراجعة التكاملية لوحدات التحليل.",
    scenario_en: "A crude risk ratio of 2.0 links an exposure to disease. Stratifying by age gives RR = 1.5 in young stratum and RR = 1.5 in old stratum, with roughly equal stratum sizes. Assume the stratified estimates combine to an adjusted RR of 1.5.",
    scenario_ar: "يربط خطر نسبي خام قيمته 2.0 بين تعرض ومرض. بالطبقة حسب العمر: الخطر النسبي 1.5 في الطبقة الفتية و1.5 في الطبقة المسنة، بحجمي طبقتين متقاربين. افترض أن التقديرين الطبقيين يتحدان في خطر نسبي معدَّل 1.5.",
    given: { crude_RR: 2.0, RR_young: 1.5, RR_old: 1.5, adjusted_RR: 1.5 },
    required_outputs_ar: [
      "قرر هل يوجد تداخل، مع ذكر القاعدة الرقمية التي استندت إليها.",
      "احسب نسبة التغيير بين الخام والمعدَّل.",
      "اقترح متغيرًا ثالثًا واحدًا قد يفسّر النمط."
    ],
    verified_answers: { confounding_present: true, pct_change: 33.3, pct_change_exact: "(2.0 - 1.5)/1.5 = 0.3333 -> 33.3%", rule: "تغيير ≥10% يُعد تداخلًا ذا معنى" },
    rubric_domains: {
      "Raw + change log": "جدول طبقي خام مع سجل أي استبعاد.",
      "Case definition / duplicates": "تعريف التعرض والنتيجة قبل الطبقة.",
      "Denominator + calculation": "الخام 2.0 والمعدَّل 1.5 من الطبقات لا من الأعداد الكلية.",
      "Presentation / uncertainty": "ذكر أن 33.3% تقدير مبسّط وأن Mantel-Haenszel هو المعيار عند أحجام غير متساوية.",
      "Reproducibility / privacy": "خطوات الطبقة قابلة للتكرار من الجدول الخام."
    },
    mastery_threshold_proposal: "لا مستوى 0 في أي مجال + مستوى 2+ في الحساب والعرض/عدم-اليقين",
    critical_errors_checked: ["اعتبار اختلاف الخام/المعدَّل خطأً في البيانات", "حساب نسبة التغيير على الخام بدل المعدَّل"],
    linked_assets: { units: [46, 68, 69], courses: ["A-303"], labs: ["skills_lab_1"] }
  },
  {
    draft_task_id: "PC-4-D1", pc_id: "PC-4", pc_name_ar: "كتابة التقارير",
    title_en: "Outbreak report completeness and critical-gap grading (independent)",
    title_ar: "تقييم اكتمال تقرير فاشية والفجوات الحرجة (تقييم مستقل)",
    rationale_en: "Converts the report-writing competency into a gradable checklist with an explicit pass threshold and resubmission loop, unlike the free-form guided task PC-4-T1.",
    rationale_ar: "يحوّل كفاءة كتابة التقارير إلى قائمة تقييم بعتبة إجتياز صريحة وحلقة إعادة-تقديم، خلافًا للمهمة التدريبية الحرة PC-4-T1.",
    scenario_en: "A draft outbreak report contains 3 of the 5 required sections (ماذا / أين / متى / ماذا يعني / ما التالي). It is missing the denominator statement and reports no measure of uncertainty anywhere.",
    scenario_ar: "مسودة تقرير فاشية تتضمن 3 من الأقسام الخمسة المطلوبة (ماذا/أين/متى/ماذا يعني/ما التالي). ينقصها نص القوام، ولا تتضمن أي مقياس لعدم اليقين في موضع منها.",
    given: { required_sections: 5, present_sections: 3, pass_threshold_pct: 70, missing: ["denominator statement", "uncertainty measure"] },
    required_outputs_ar: [
      "احسب نسبة اكتمال الأقسام وقارنها بعتبة الإجتياز 70%.",
      "صنِّف النقصين كفجوتين حرجتين أو غير حرجتين مع التعليل.",
      "اكتب قرارًا: إجتياز أم إعادة تقديم، بشرط واحد ملموس."
    ],
    verified_answers: { completeness_pct: 60.0, completeness_exact: "3/5 = 0.6 -> 60%", below_threshold: true, decision: "إعادة تقديم (60% < 70%)", critical: ["غياب القوام = حرجة (D-P30-1 أسلوب)", "غياب مقياس عدم-اليقين = حرجة في مجال العرض"] },
    rubric_domains: {
      "Raw + change log": "قائمة تقييم موقَّعة بالتاريخ ومرجع كل بند.",
      "Case definition / duplicates": "التقرير يعرّف الحالة قبل أي عدد.",
      "Denominator + calculation": "غياب القوام يُدرَج حرفيًا في الفجوات.",
      "Presentation / uncertainty": "غياب مقياس عدم-اليقين يُدرَج حرفيًا في الفجوات.",
      "Reproducibility / privacy": "اقتراح يحمي خصوصية الحالات في الملحق."
    },
    mastery_threshold_proposal: "لا مستوى 0 في أي مجال + مستوى 2+ في العرض/عدم-اليقين",
    critical_errors_checked: ["إجتياز تقرير ينقصه القوام", "الخلط بين اكتمال الأقسام وجودة المحتوى"],
    linked_assets: { units: [93, 94], courses: ["A-304"], labs: ["applied_c"] }
  },
  {
    draft_task_id: "PC-5-D1", pc_id: "PC-5", pc_name_ar: "تقييم البرامج",
    title_en: "Program coverage and equity-gap evaluation (independent)",
    title_ar: "تقييم تغطية برنامج وفجوة الإنصاف (تقييم مستقل)",
    rationale_en: "Adds a coverage-plus-equity computation that pairs a headline indicator with its internal disparity, reflecting the equity-gradient emphasis added in tranche 3 (U18) and draft lab 11.",
    rationale_ar: "يضيف حساب تغطية-مع-إنصاف يقترن بمؤشر رئيسي وتباينه الداخلي، انعكاسًا لإبراز تدرّج الإنصاف المضاف في الدفعة الثالثة (U18) والمختبر المسودة 11.",
    scenario_en: "A vaccination campaign reports 8,400 people vaccinated against a target of 10,500. District coverage ranges from 61% (district K) to 94% (district M).",
    scenario_ar: "تُبلغ حملة تلقيح عن تلقيح 8,400 شخص مقابل هدف 10,500. تغطية الم districts تتراوح بين 61% (الحي K) و94% (الحي M).",
    given: { vaccinated: 8400, target: 10500, min_district_pct: 61, max_district_pct: 94 },
    required_outputs_ar: [
      "احسب التغطية الإجمالية وحدد هل تحقق الهدف 80%.",
      "احسب فجوة الإنصاف بالنقاط المئوية وبالنسبة.",
      "ذكّر بافتراض واحد يجب فحصه قبل تفسير التغطية كنجاح."
    ],
    verified_answers: { overall_coverage_pct: 80.0, coverage_exact: "8400/10500 = 0.8 -> 80.0%", equity_gap_pp: 33, equity_ratio: 1.54, ratio_exact: "94/61 = 1.540983... -> 1.54" },
    rubric_domains: {
      "Raw + change log": "جدول حي/مقاطع خام مع مذكرة تصحيحات.",
      "Case definition / duplicates": "من يُعد «ملقحًا»: جرعة كاملة أم أي جرعة — يُحدَّد صراحة.",
      "Denominator + calculation": "القوام 10,500 للهدف لا عدد الم districts.",
      "Presentation / uncertainty": "التمييز بين تغطية إجمالية وتباين داخلي عند العرض.",
      "Reproducibility / privacy": "أرقام قابلة للتتبع إلى قائمة التطعيم المجهولة الهوية."
    },
    mastery_threshold_proposal: "لا مستوى 0 في أي مجال + مستوى 2+ في الحساب",
    critical_errors_checked: ["إعلان نجاح من التغطية دون فجوة الإنصاف", "قوام المركز من المقاطعات لا من الهدف"],
    linked_assets: { units: [10, 18, 77], courses: ["A-305"], labs: ["applied_d"] }
  },
  {
    draft_task_id: "PC-6-D1", pc_id: "PC-6", pc_name_ar: "الاستجابة واتخاذ القرار",
    title_en: "Alert-threshold escalation decision (independent)",
    title_ar: "قرار التصعيد عند عتبة الإنذار (تقييم مستقل)",
    rationale_en: "Creates an independent decision-flip task with an explicit numeric rule, so the response competency is graded on the decision, not on narrative.",
    rationale_ar: "ينشئ مهمة انقلاب-قرار مستقلة بقاعدة رقمية صريحة، فتُقيَّم كفاءة الاستجابة على القرار لا على السرد.",
    scenario_en: "The alert threshold is 5 or more cases per week. Weekly counts for the last 4 weeks: 3, 7, 4, 9. The escalation rule states: escalate if at least 2 of the last 4 weeks exceeded the threshold.",
    scenario_ar: "عتبة الإنذار 5 حالات في الأسبوع فأكثر. تعدادات آخر 4 أسابيع: 3، 7، 4، 9. قاعدة التصعيد: صعِّد إذا تجاوزت العتبة أسبوعان من الأسابيع الأربعة الأخيرة على الأقل.",
    given: { threshold_per_week: 5, weekly_counts: [3, 7, 4, 9], rule: "escalate if >=2 of last 4 weeks exceed threshold" },
    required_outputs_ar: [
      "حدد الأسابيع المتجاوزة للعتبة واحسب عددها.",
      "طبّق القاعدة صراحةً واعرض القرار: تصعيد أو لا تصعيد.",
      "اكتب أول إجراء تشغيلي واحد يترتب على القرار."
    ],
    verified_answers: { exceeding_weeks: 2, exceeding_week_positions: [2, 4], escalate: true, rule_applied: "2 >= 2 -> escalate" },
    rubric_domains: {
      "Raw + change log": "جدول تعداد أسبوعي خام مع مذكرة تعديلات.",
      "Case definition / duplicates": "تعريف «حالة» في العد مستورد من الترصد ويُذكر.",
      "Denominator + calculation": "القاعدة على عدد الأسابيع (4) لا على مجموع الحالات (23).",
      "Presentation / uncertainty": "ذكر أن العتبة 5/أسبوع قد تقل فتغيّر القرار.",
      "Reproducibility / privacy": "القرار قابل لإعادة التطبيق من الجدول بلا سياق إضافي."
    },
    mastery_threshold_proposal: "لا مستوى 0 في أي مجال + مستوى 2+ في القاعدة/القرار",
    critical_errors_checked: ["تصعيد بلا تطبيق القاعدة", "جمع الحالات (23) واستخدامها مكان عدد الأسابيع"],
    linked_assets: { units: [82, 84, 90], courses: ["F-106"], labs: ["skills_lab_5"] }
  }
];

// sanity: every draft task carries all 5 rubric domains and no technical labels
for (const t of draftTasks) {
  if (Object.keys(t.rubric_domains).sort().join("|") !== DOMAINS.slice().sort().join("|")) {
    throw new Error("FATAL: draft task " + t.draft_task_id + " rubric domains mismatch");
  }
  if (/BATCH|SHA-256|Internally Accredited|Under Review/.test(t.scenario_en + t.scenario_ar)) {
    throw new Error("FATAL: technical label in draft task " + t.draft_task_id);
  }
}

const byPC = {};
for (const t of at.tasks) (byPC[t.pc_id] = byPC[t.pc_id] || []).push(t.task_id);

const doc = {
  schema: "epiacademy.competency-assessment/1",
  batch: "BATCH31",
  date: DATE_CONSTANT,
  deterministic: true,
  status: "draft_owner_gated_not_merged",
  title_en: "Competency-based assessment: coverage matrix and 6 draft independent tasks (owner-gated)",
  title_ar: "التقييم القائم على الكفاءة: مصفوفة تغطية وست مهام مستقلة مسودة (قرار المالك)",
  governance: {
    mode: "draft_only_no_merge_no_retroactive_edit",
    assessment_tasks_json_modified: false,
    assessment_tasks_json_sha256: AT_SHA,
    assessment_answer_keys_json_sha256: AK_SHA,
    competencies_json_modified: false,
    competencies_json_sha256: COMP_SHA,
    published: 0,
    learner_ui_forbidden: true,
    authorization: "BATCH30 owner directive: after integrated review, move to labs completion and competency-based assessment; drafts prepared, nothing merged pending academic ratification."
  },
  current_coverage: {
    total_tasks: 13,
    by_pc: byPC,
    mode_counts: { guided_training: at.tasks.filter(t => t.mode === "guided_training").length, independent_assessment: at.tasks.filter(t => t.mode === "independent_assessment").length },
    capstone_linked_tasks: at.tasks.filter(t => t.capstone_linked).length,
    independent_tasks: at.tasks.filter(t => t.independent_performance).length
  },
  gaps: [
    { gap_id: "GAP-CBC-1", detail_en: "Presentation / uncertainty and Reproducibility / privacy are the least-enforced rubric domains across the 13 live tasks (documented in data/labs-completion-p30.json).", detail_ar: "مجالا العرض/عدم-اليقين وقابلية-التكرار/الخصوصية هما الأقل إلزامًا عبر المهام الـ13 الحية (موثق في data/labs-completion-p30.json).", addressed_by: "كل مهمة مسودة تخصص نص إلزام لكل من المجالين." },
    { gap_id: "GAP-CBC-2", detail_en: "PC-7 remains human-gated (owner-reserved) and is not covered by any draft here.", detail_ar: "PC-7 يبقى ببوابة بشرية (محجوز للمالك) ولا تغطيه أي مسودة هنا.", addressed_by: "خارج نطاق هذه الدفعة." },
    { gap_id: "GAP-CBC-3", detail_en: "Confounding/stratification judgement was not isolatable in the live task set.", detail_ar: "حكم التداخل/الطبقة لم يكن قابلًا للعزل في مجموعة المهام الحية.", addressed_by: "PC-3-D1." },
    { gap_id: "GAP-CBC-4", detail_en: "Equity gap as an evaluation output was absent from the live set.", detail_ar: "فجوة الإنصاف كمخرج تقييم كانت غائبة عن المجموعة الحية.", addressed_by: "PC-5-D1." }
  ],
  draft_tasks: draftTasks,
  integration_notes: {
    merged_into_assessment_tasks: false,
    how_to_adopt: "بعد الاعتماد الأكاديمي: نسخ بنية المهام الحية (pc_id, task_id, mode, independent_performance, title_ar, task_ar) من المسودات إلى data/assessment-tasks.json عبر دفعة قادمة بقرار المالك.",
    mastery_rule_ref: "pass_rule في data/assessment-tasks.json (لا مستوى 0 في أي مجال + مستوى 2+ في الحاسم)"
  },
  prev_links: {
    "data/labs-completion-p30.json": LABS30_SHA,
    "data/integrated-review-p30.json": IR30_SHA
  },
  sha_records: {
    assessment_tasks_json_prestate: AT_SHA,
    competencies_json_prestate: COMP_SHA,
    assessment_answer_keys_json_prestate: AK_SHA
  }
};

const out = JSON.stringify(doc, null, 1) + "\n";
if (fs.existsSync(OUT)) {
  const prev = fs.readFileSync(OUT, "utf8");
  if (prev === out) { console.log("already applied - byte-identity verified\nsha256=" + sha256(out)); process.exit(0); }
  if (JSON.parse(prev).batch === "BATCH31") throw new Error("FATAL: existing BATCH31 output differs from regeneration (non-deterministic?)");
}
fs.writeFileSync(OUT, out);
console.log("OK " + path.relative(ROOT, OUT));
console.log("size_bytes=" + Buffer.byteLength(out, "utf8"));
console.log("sha256=" + sha256(out));
console.log("draft_tasks=" + draftTasks.length + " published=0 frozen_files_untouched=true");
