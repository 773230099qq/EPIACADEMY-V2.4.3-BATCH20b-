#!/usr/bin/env node
/* BATCH31 — draft labs full content: synthetic datasets + worked solutions with hand-verified numbers.
 * Deterministic, CI-excluded, FATAL-guards labs.json prestate. Emits data/draft-labs-content-p31.json.
 * labs.json (13 labs) is NOT touched; drafts stay learner-UI-forbidden pending academic ratification.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data");
const OUT = path.join(DATA, "draft-labs-content-p31.json");
const sha256 = (s) => crypto.createHash("sha256").update(Buffer.from(s, "utf8")).digest("hex");
const DATE_CONSTANT = "2026-12-08";

const LABS_SHA = "3905ea069a5fa8a3f29826ae4005a57ef26973277288aa1800054cbdbe3ee73d";
const LC30_SHA = "b134862f7aa92895e9ff42356e5de85d3e0ed6a2f490ade5b8d5e1433d2277ba";

const labsRaw = fs.readFileSync(path.join(DATA, "labs.json"), "utf8");
if (sha256(labsRaw) !== LABS_SHA) throw new Error("FATAL: labs.json prestate sha mismatch");
const labs = JSON.parse(labsRaw);
if (!Array.isArray(labs) || labs.length !== 13) throw new Error("FATAL: expected 13 live labs");

// ---- hand-verified numbers (independently recomputed in tests/test_competency_assessment_p31.js) ----
// Lab-9: reached 42/60=70.0%; SAR overall 12/60=20.0%; reached SAR 9/42=21.4%; compliance 33/42=78.6%;
//        compliant SAR 5/33=15.2%; non-compliant SAR 4/9=44.4%; RR=(4/9)/(5/33)=132/45=2.9333->2.93; triage 48/60=80.0%
// Lab-10: n0 = 1.96^2*0.25/0.0025 = 384.16 -> 385; achieved 401; knowledge 244/401=60.8%; attitude 297/401=74.1%;
//         practice 153/401=38.2%; practice|positive 128/297=43.1%; practice|negative 25/104=24.0%; RR=1.7929->1.79
// Lab-11: slope (89-62)/4=6.75pp; ratio 89/62=1.4355->1.44; gap 27pp; 1500 children, quintiles 300 each (186/204/225/243/267), urban 1100@79% (869), rural 400@64% (256), overall 1125/1500=75.0%

const draftLabs = [
  {
    draft_id: "DRAFT-lab-9",
    title_en: "Contact tracing and quarantine triage",
    title_ar: "تتبّع المخالطين وفرز العزل",
    competencies: ["PC-1", "PC-2", "PC-6"],
    mode: "draft_owner_gated_not_merged",
    synthetic_dataset: {
      description_en: "8 index cases generate 60 traced contacts. 42 contacts were reached within 48 hours; 33 of them complied with quarantine. Among reached contacts 9 secondary cases occurred (5 compliant, 4 non-compliant). Among the 18 never-reached contacts 3 secondary cases were later detected. 48 of the 60 contacts had cumulative exposure of 15 minutes or more.",
      description_ar: "8 حالات مرضية ولّدت 60 مخالطًا متتبَّعًا. أُبلغ 42 مخالطًا خلال 48 ساعة؛ وامتثل للعزل 33 منهم. بين المُبلغين حدثت 9 حالات ثانوية (5 ملتزمين و4 غير ملتزمين). بين الـ18 غير المُبلغين كُشفت 3 حالات ثانوية لاحقًا. كان 48 من الـ60 مخالطًا بتعرض تراكمي 15 دقيقة فأكثر.",
      fields: ["contact_id (pseudonymised)", "index_case_id", "reached_48h (yes/no)", "complied (yes/no)", "exposure_min_cumulative", "secondary_case (yes/no)"],
      aggregates: { contacts: 60, reached_48h: 42, compliant: 33, secondary_total: 12, secondary_reached: 9, secondary_reached_compliant: 5, secondary_reached_noncompliant: 4, secondary_not_reached: 3, exposure_ge_15min: 48 }
    },
    steps_ar: [
      "أكمل جدول التلخيص من السجل الخام ووثّق أي تعديل.",
      "احسب نسبة الوصول خلال 48 ساعة ومعدل الهجوم الثانوي الإجمالي.",
      "احسب معدل الهجوم الثانوي لدى الملتزمين وغير الملتزمين والخطر النسبي.",
      "قرر من يُعطى أولوية الفرز وفق قاعدة التعرض ≥15 دقيقة.",
      "اكتب مخرجًا: جدول + قرار فرز + إفصاح عدم-يقين واحد + ملاحظة خصوصية."
    ],
    worked_solution: {
      reached_within_48h_pct: 70.0,
      reached_exact: "42/60 = 0.70 -> 70.0%",
      sar_overall_pct: 20.0,
      sar_overall_exact: "12/60 = 0.20 -> 20.0%",
      sar_reached_pct: 21.4,
      sar_reached_exact: "9/42 = 0.214285... -> 21.4%",
      compliance_pct: 78.6,
      compliance_exact: "33/42 = 0.785714... -> 78.6%",
      sar_compliant_pct: 15.2,
      sar_compliant_exact: "5/33 = 0.151515... -> 15.2%",
      sar_noncompliant_pct: 44.4,
      sar_noncompliant_exact: "4/9 = 0.444444... -> 44.4%",
      rr_noncompliant_vs_compliant: 2.93,
      rr_exact: "(4/9)/(5/33) = (4*33)/(9*5) = 132/45 = 2.9333... -> 2.93",
      internal_consistency: "5 + 4 = 9 ثانوية بين المُبلغين؛ 9 + 3 = 12 إجمالًا؛ 33 + 9 = 42 مُبلغًا",
      triage_priority_pct: 80.0,
      triage_exact: "48/60 = 0.80 -> 80.0%"
    },
    interpretation_ar: "عدم الامتثال يقترن بخطر ثانوي أعلى بنحو 3 أضعاف في هذه البيانات الاصطناعية؛ القرار: تركيز جهود المتابعة المنزلية على الـ9 غير الملتزمين أولاً.",
    rubric_mapping: {
      "Raw + change log": "سجل خام معرفى-بالأسماء-المستعارة + مذكرة تعديلات.",
      "Case definition / duplicates": "تعريف «حالة ثانوية» (بدء العرض خلال 14 يومًا من التعرض) يُذكر قبل العد.",
      "Denominator + calculation": "قوام معدل الهجوم = المخالطين لا الحالات المرضية.",
      "Presentation / uncertainty": "أعداد صغيرة: 4/9 فاصل ثقة واسع — يُذكر قبل التعميم.",
      "Reproducibility / privacy": "المعرفات مستعارة وإجابات قابلة لإعادة الحساب من الجدول."
    },
    assessable_outputs: {
      en: ["Completed aggregate table with change log", "SARs + RR with formulas shown", "Triage decision with stated rule", "One uncertainty disclosure + one privacy safeguard"],
      ar: ["جدول تلخيص مكتمل مع سجل تغييرات", "معدلات الهجوم والخطر النسبي بصيغها", "قرار فرز بقاعدة معلنة", "إفصاح عدم-يقين واحد + إجراء خصوصية واحد"]
    }
  },
  {
    draft_id: "DRAFT-lab-10",
    title_en: "KAP survey analysis (knowledge, attitude, practice)",
    title_ar: "تحليل مسح المعارف والاتجاهات والممارسات",
    competencies: ["PC-3", "PC-5"],
    mode: "draft_owner_gated_not_merged",
    synthetic_dataset: {
      description_en: "A KAP survey for vaccine-preventable disease. Target n from Cochran for p=0.5, margin 5%, 95% confidence. 401 respondents completed. Knowledge score >=70% (good): 244. Positive attitude: 297. Adequate practice: 153. Adequate practice among positive-attitude respondents: 128 of 297; among negative: 25 of 104.",
      description_ar: "مسح KAP لمرض يمكن الوقاية منه بالتلقيح. الحجم المستهدف وفق Cochran لـ p=0.5 وهامش 5% وثقة 95%. أُكمل 401 مشاركًا. معرفة جيدة (≥70%): 244. اتجاه إيجابي: 297. ممارسة ملائمة: 153. ممارسة ملائمة لدى ذوي الاتجاه الإيجابي: 128 من 297؛ لدى السلبيين: 25 من 104.",
      fields: ["respondent_id (pseudonymised)", "knowledge_score_pct", "attitude_positive (yes/no)", "practice_adequate (yes/no)"],
      aggregates: { respondents: 401, knowledge_good: 244, attitude_positive: 297, practice_adequate: 153, practice_pos_attitude: 128, practice_neg_attitude: 25, neg_attitude: 104 }
    },
    steps_ar: [
      "تحقق من حجم العينة المستهدف بطريقة Cochran وقارنه بالمنجز.",
      "احسب نسب المعرفة الجيدة والاتجاه الإيجابي والممارسة الملائمة.",
      "احسب نسبة الممارسة الملائمة حسب الاتجاه والخطر النسبي.",
      "فسّر الفجوة معرفة-ممارسة في جملة واحدة.",
      "اكتب مخرجًا: جدول + خطر نسبي + إفصاح تحيز اختيار + إجراء خصوصية."
    ],
    worked_solution: {
      cochran_n0: 384.16,
      cochran_exact: "n0 = 1.96^2 * 0.25 / 0.05^2 = 3.8416*0.25/0.0025 = 0.9604/0.0025 = 384.16 -> 385 بعد التقريب لأعلى",
      achieved: 401,
      knowledge_good_pct: 60.8,
      knowledge_exact: "244/401 = 0.608478... -> 60.8%",
      attitude_positive_pct: 74.1,
      attitude_exact: "297/401 = 0.740648... -> 74.1%",
      practice_adequate_pct: 38.2,
      practice_exact: "153/401 = 0.381546... -> 38.2%",
      practice_pos_attitude_pct: 43.1,
      practice_pos_exact: "128/297 = 0.430976... -> 43.1%",
      practice_neg_attitude_pct: 24.0,
      practice_neg_exact: "25/104 = 0.240384... -> 24.0%",
      rr_pos_vs_neg_attitude: 1.79,
      rr_exact: "(128/297)/(25/104) = (128*104)/(297*25) = 13312/7425 = 1.7929... -> 1.79",
      internal_consistency: "297 + 104 = 401؛ 128 + 25 = 153"
    },
    interpretation_ar: "الاتجاه الإيجابي يقترن بممارسة أعلى لكن الفجوة المعرفة-ممارسة باقية (60.8% معرفة مقابل 38.2% ممارسة)؛ القرار: تدخل عملي قصير وليس حملة معرفة إضافية.",
    rubric_mapping: {
      "Raw + change log": "ملف بيانات مجهول الهوية + سجل أي استبعاد.",
      "Case definition / duplicates": "تعريف «معرفة جيدة» (≥70%) و«ممارسة ملائمة» يُذكر قبل النسب.",
      "Denominator + calculation": "كل نسبة من 401 (أو 297/104 شرطيًا) بلا خلط.",
      "Presentation / uncertainty": "إفصاح تحيز اختيار: المستجيبون ربما أكثر اهتمامًا من السكان.",
      "Reproducibility / privacy": "الحسابات قابلة للتكرار من جدول التلخيص المجهول."
    },
    assessable_outputs: {
      en: ["Sample-size verification (Cochran)", "Three KAP proportions with denominators", "Attitude-practice RR with formula", "Selection-bias disclosure + privacy note"],
      ar: ["تحقق حجم العينة (Cochran)", "ثلاث نسب KAP بقوامها", "خطر نسبي اتجاه-ممارسة بصيغته", "إفصاح تحيز اختيار + ملاحظة خصوصية"]
    }
  },
  {
    draft_id: "DRAFT-lab-11",
    title_en: "Health equity gradient analysis",
    title_ar: "تحليل تدرّج الإنصاف الصحي",
    competencies: ["PC-1", "PC-5", "PC-6"],
    mode: "draft_owner_gated_not_merged",
    synthetic_dataset: {
      description_en: "Immunization coverage by wealth quintile: Q1 62%, Q2 68%, Q3 75%, Q4 81%, Q5 89% (300 children per quintile, 1,500 total). By residence: urban 79% of 1,100 sampled children; rural 64% of 400. Margins are jointly consistent: 186+204+225+243+267 = 1,125 = 869 urban + 256 rural immunized children.",
      description_ar: "تغطية التلقيح حسب خمسيات الثروة: Q1 62%، Q2 68%، Q3 75%، Q4 81%، Q5 89% (300 طفل لكل خمسية، الإجمالي 1,500). حسب السكن: حضري 79% من 1,100 طفلًا؛ ريفي 64% من 400. الهوامش متسقة رياضيًا: 186+204+225+243+267 = 1,125 = 869 حضري + 256 ريفي.",
      fields: ["quintile", "coverage_pct", "residence", "sampled_children"],
      aggregates: { quintiles: { Q1: 62, Q2: 68, Q3: 75, Q4: 81, Q5: 89 }, per_quintile_n: 300, urban_pct: 79, urban_n: 1100, rural_pct: 64, rural_n: 400, total_children: 1500, immunized_per_quintile: { Q1: 186, Q2: 204, Q3: 225, Q4: 243, Q5: 267 }, immunized_urban: 869, immunized_rural: 256, residence_rows_per_quintile: { Q1: { urban: 200, rural: 100 }, Q2: { urban: 200, rural: 100 }, Q3: { urban: 220, rural: 80 }, Q4: { urban: 230, rural: 70 }, Q5: { urban: 250, rural: 50 } }, immunized_cells: { "Q1-urban": 156, "Q1-rural": 30, "Q2-urban": 164, "Q2-rural": 40, "Q3-urban": 159, "Q3-rural": 66, "Q4-urban": 173, "Q4-rural": 70, "Q5-urban": 217, "Q5-rural": 50 } }
    },
    steps_ar: [
      "احسب التدرج: الخطوة المتوسطة بين خمسيات متتالية.",
      "احسب نسبة التفاوت (Q5/Q1) وفجوة النقاط المئوية.",
      "احسب التغطية الموزونة للسكن وقارنها بالوسط الحسابي البسيط.",
      "حدد القرار: أين يتركّز الاستثمار لضغط التدرج؟",
      "اكتب مخرجًا: تدرّج + نسبة + قرار + إفصاح حدود تحليلي."
    ],
    worked_solution: {
      per_quintile_slope_pp: 6.75,
      slope_exact: "(89 - 62)/4 = 27/4 = 6.75 نقطة مئوية لكل خمسية",
      disparity_ratio: 1.44,
      ratio_exact: "89/62 = 1.435483... -> 1.44",
      absolute_gap_pp: 27,
      overall_weighted_pct: 75.0,
      weighted_exact: "(1100*79 + 400*64)/1500 = (86900 + 25600)/1500 = 112500/1500 = 75.0%",
      simple_mean_pct: 71.5,
      simple_mean_note: "الوسط البسيط (79+64)/2 = 71.5% مضلّل لأن الأحجام غير متساوية (1,100 مقابل 400)",
      margin_consistency: "186+204+225+243+267 = 1125 = 869 + 256، وخلايا (خمسية×سكن) العشر تحقق الهامشين معًا — قابلة للتنفيذ صفّيًا"
    },
    interpretation_ar: "التغطية ترتفع بثبات مع الثروة (6.75 نقطة لكل خمسية) والوزن الحضري الأكبر يجعل الإجمالي 75.0% دون الوسط البسيط المضلل 71.5%؛ القرار: توجيه الاستثمار نحو Q1/Q2 والريف حيث تتركّز الفجوة.",
    rubric_mapping: {
      "Raw + change log": "جدول خمسيات خام + مذكرة مصدر كل نسبة.",
      "Case definition / duplicates": "تعريف «تغطية» (جرعة كاملة) موحد عبر الفئات.",
      "Denominator + calculation": "الموزون من 1400 لا من متوسط النسبتين.",
      "Presentation / uncertainty": "الفروق بين خمسيات متجاورة قد تقع ضمن خطأ المعاينة — يُذكر.",
      "Reproducibility / privacy": "خمسيات الثروة تصنيف تجميعي لا يتضمن بيانات فردية."
    },
    assessable_outputs: {
      en: ["Gradient slope across quintiles", "Disparity ratio + absolute gap", "Correct weighted residence coverage", "Investment decision + limitation disclosure"],
      ar: ["ميل التدرج عبر الخمسيات", "نسبة التفاوت + الفجوة المطلقة", "تغطية سكنية موزونة صحيحة", "قرار استثمار + إفصاح حدود"]
    }
  }
];

for (const l of draftLabs) {
  if (Object.keys(l.rubric_mapping).sort().join("|") !== ["Raw + change log", "Case definition / duplicates", "Denominator + calculation", "Presentation / uncertainty", "Reproducibility / privacy"].sort().join("|")) {
    throw new Error("FATAL: " + l.draft_id + " rubric mapping domains mismatch");
  }
  if (/BATCH|SHA-256|Internally Accredited|Under Review/.test(JSON.stringify(l))) {
    throw new Error("FATAL: technical label in " + l.draft_id);
  }
}

const doc = {
  schema: "epiacademy.draft-labs-content/1",
  batch: "BATCH31",
  date: DATE_CONSTANT,
  deterministic: true,
  status: "draft_owner_gated_not_merged",
  title_en: "Full draft content for the 3 BATCH30 draft labs (datasets + verified worked solutions)",
  title_ar: "محتوى كامل للمختبرات المسودة الثلاث من BATCH30 (بيانات اصطناعية + حلول محققة)",
  governance: {
    mode: "draft_only_no_merge_no_retroactive_edit",
    labs_json_modified: false,
    labs_json_sha256: LABS_SHA,
    live_labs: 13,
    published: 0,
    learner_ui_forbidden: true,
    authorization: "BATCH30 owner directive (labs completion + competency-based assessment); builder lab gate (13) untouched; merging requires owner decision to change the lab registry."
  },
  gap_ref: { file: "data/labs-completion-p30.json", sha256: LC30_SHA, drafts_defined_there: ["DRAFT-lab-9", "DRAFT-lab-10", "DRAFT-lab-11"] },
  draft_labs: draftLabs,
  integration_notes: {
    merged_into_labs_json: false,
    how_to_adopt: "بعد الاعتماد الأكاديمي وقرار المالك بتوسيع سجل المختبرات: إضافة البنود الثلاثة إلى data/labs.json ثم رفع بوابة builder من 13 (تعديل بوابة مملوك للمالك)."
  },
  prev_links: {
    "data/labs-completion-p30.json": LC30_SHA
  },
  sha_records: { labs_json_prestate: LABS_SHA }
};

const out = JSON.stringify(doc, null, 1) + "\n";
if (fs.existsSync(OUT)) {
  const prev = fs.readFileSync(OUT, "utf8");
  if (prev === out) { console.log("already applied - byte-identity verified\nsha256=" + sha256(out)); process.exit(0); }
  if (JSON.parse(prev).batch === "BATCH31") throw new Error("FATAL: existing BATCH31 output differs (non-deterministic?)");
}
fs.writeFileSync(OUT, out);
console.log("OK " + path.relative(ROOT, OUT));
console.log("size_bytes=" + Buffer.byteLength(out, "utf8"));
console.log("sha256=" + sha256(out));
console.log("draft_labs=" + draftLabs.length + " published=0 labs_json_untouched=true");
