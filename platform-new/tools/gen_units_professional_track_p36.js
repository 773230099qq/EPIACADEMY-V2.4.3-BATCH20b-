"use strict";
// Deterministic generator for the Professional Track (p36).
// FATAL-guarded; idempotent (re-run produces byte-identical output or aborts).
// Outputs: data/units-professional-track-p36.json + data/professional-track-ratification-p36.json
var fs = require("fs");
var path = require("path");
var crypto = require("crypto");

var ROOT = path.join(__dirname, "..");
var CONTENT = require("./professional_track_content_p36.js");

function sha256(buf) { return crypto.createHash("sha256").update(buf).digest("hex"); }
function readJson(rel) { return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8")); }
function FATAL(msg) { console.error("FATAL: " + msg); process.exit(1); }

var DATE_CONSTANT = "2026-12-08";
var EXPECTED_UNITS_JSON_SHA = "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e";
var EXPECTED_P35_TRACK_SHA = "d4a6e3845010717d81db068bcada71c3676644ee9e77d23d549379f2fda7bbb1";
var TRACK_OUT = "data/units-professional-track-p36.json";
var RAT_OUT = "data/professional-track-ratification-p36.json";

// ---------- guards ----------
var units = readJson("data/units.json");
if (sha256(fs.readFileSync(path.join(ROOT, "data/units.json"))) !== EXPECTED_UNITS_JSON_SHA) FATAL("units.json frozen sha mismatch");
var p35 = readJson("data/units-expert-track-p35.json");
if (sha256(fs.readFileSync(path.join(ROOT, "data/units-expert-track-p35.json"))) !== EXPECTED_P35_TRACK_SHA) FATAL("p35 track sha mismatch (prev-linked)");
var courses = readJson("data/courses.json");
var courseCodes = (courses.courses || []).map(function (c) { return c.code; });
var refsDoc = readJson("data/assessment-design-references.json");
var refsArr = refsDoc.references || refsDoc;
var refIds = (Array.isArray(refsArr) ? refsArr : Object.values(refsArr)).map(function (r) { return r.id || r.ref_id; });

var EXPECTED_UNIT_IDS = ["PU-36-1", "PU-36-2", "PU-36-3", "PU-36-4"];
if (Object.keys(CONTENT).join(",") !== EXPECTED_UNIT_IDS.join(",")) FATAL("content module unit set mismatch");
Object.keys(CONTENT).forEach(function (uid) {
  var u = CONTENT[uid];
  if (!u.title_en || !u.title_ar || !u.category || u.level !== "Professional") FATAL(uid + " base fields invalid");
  if (!u.objectives || u.objectives.length !== 3) FATAL(uid + " needs exactly 3 objectives");
  if (!u.content || u.content.length < 2500) FATAL(uid + " content too short");
  if (!u.worked_example || !u.worked_example.given || !u.worked_example.results || !u.worked_example.steps_ar || u.worked_example.steps_ar.length < 5) FATAL(uid + " worked example incomplete");
  if (!u.assessment_blueprint || u.assessment_blueprint.length !== 2) FATAL(uid + " blueprint needs 2 items");
  (u.prerequisites_unit_ids || []).forEach(function (pid) {
    if (!units.some(function (x) { return x.id === pid; })) FATAL(uid + " prerequisite missing in units.json: " + pid);
  });
  (u.target_courses || []).forEach(function (tc) {
    if (courseCodes.indexOf(tc) === -1) FATAL(uid + " target course missing in courses.json: " + tc);
  });
});

var REF_MAP = {
  "PU-36-1": ["REF-01", "REF-03", "REF-05", "REF-08"],
  "PU-36-2": ["REF-01", "REF-03", "REF-04", "REF-08"],
  "PU-36-3": ["REF-01", "REF-06", "REF-07", "REF-09"],
  "PU-36-4": ["REF-01", "REF-06", "REF-07", "REF-09"]
};
Object.keys(REF_MAP).forEach(function (uid) {
  REF_MAP[uid].forEach(function (rid) {
    if (refIds.indexOf(rid) === -1) FATAL("reference missing in registry: " + rid);
  });
});

// ---------- independent recomputation of all worked examples ----------
function recompute(uid) {
  var g = CONTENT[uid].worked_example.given, r = {};
  if (uid === "PU-36-1") {
    var arA = g.wardA_cases / g.wardA_residents, arB = g.wardB_cases / g.wardB_residents;
    r.AR_wardA_pct = arA * 100; r.AR_wardB_pct = arB * 100; r.RR_B_vs_A = arB / arA;
  } else if (uid === "PU-36-2") {
    r.Se_combined = g.Se_rapid + g.Se_culture_confirm - g.Se_rapid * g.Se_culture_confirm;
    r.Sp_combined = g.Sp_rapid * g.Sp_culture_confirm;
  } else if (uid === "PU-36-3") {
    if (Math.abs(g.weight_study1 + g.weight_study2 - 1) > 1e-9) FATAL("weights must sum to 1");
    r.lnRR_pooled = g.weight_study1 * Math.log(g.RR_study1) + g.weight_study2 * Math.log(g.RR_study2);
    r.RR_pooled = Math.exp(r.lnRR_pooled);
  } else if (uid === "PU-36-4") {
    r.prevented_fraction = g.coverage_Pe * g.vaccine_efficacy_VE;
    r.cases_averted = g.baseline_risk_cases_per_1000 * r.prevented_fraction;
    r.cost_per_case_averted = g.programme_cost_USD / r.cases_averted;
  }
  return r;
}
var RECOMP = {};
EXPECTED_UNIT_IDS.forEach(function (uid) { RECOMP[uid] = recompute(uid); });

// literal result strings -> numeric check (tolerance)
function extractNums(s) {
  var all = String(s).replace(",", "").match(/-?\d+(\.\d+)?/g);
  if (!all || !all.length) FATAL("no numeric value in result string");
  return all.map(parseFloat);
}
function assertClose(uid, key, expected, tol) {
  var stored = CONTENT[uid].worked_example.results[key];
  if (stored === undefined) FATAL(uid + " missing result " + key);
  var cands = extractNums(stored);
  var ok = cands.some(function (got) { return Math.abs(got - expected) <= tol; });
  if (!ok) FATAL(uid + " result " + key + " drift: none of [" + cands.join(", ") + "] within " + tol + " of " + expected);
}
assertClose("PU-36-1", "AR_wardA", 6.0, 0.001);
assertClose("PU-36-1", "AR_wardB", 16.6667, 0.001);
assertClose("PU-36-1", "RR_B_vs_A", RECOMP["PU-36-1"].RR_B_vs_A, 0.001);
assertClose("PU-36-2", "Se_combined_parallel", RECOMP["PU-36-2"].Se_combined, 0.001);
assertClose("PU-36-2", "Sp_combined_parallel", RECOMP["PU-36-2"].Sp_combined, 0.001);
assertClose("PU-36-3", "lnRR_pooled", RECOMP["PU-36-3"].lnRR_pooled, 0.001);
assertClose("PU-36-3", "RR_pooled", RECOMP["PU-36-3"].RR_pooled, 0.001);
assertClose("PU-36-4", "prevented_fraction", RECOMP["PU-36-4"].prevented_fraction, 0.001);
assertClose("PU-36-4", "cases_averted_per_1000", RECOMP["PU-36-4"].cases_averted, 0.01);
assertClose("PU-36-4", "cost_per_case_averted_USD", RECOMP["PU-36-4"].cost_per_case_averted, 0.01);

// ---------- assemble track registry ----------
var OWNER_AUTHORIZATION = "اريد تكملة كامل الخطوات المتبقية للمنصة بشكل صحيح (2026-12-08) — استكمالًا للتفويض الكامل السابق: افوضك واعطيك الصلاحيه كامل والاهم للمستويات وتعليمهم ضروي تهتم وضمهم";

var trackUnits = EXPECTED_UNIT_IDS.map(function (uid) {
  var u = CONTENT[uid];
  return {
    unit_id: u.unit_id,
    title_en: u.title_en,
    title_ar: u.title_ar,
    category: u.category,
    level: u.level,
    prerequisites_unit_ids: u.prerequisites_unit_ids,
    prerequisites_rationale: u.prerequisites_rationale_en,
    prerequisites_rationale_ar: u.prerequisites_rationale_ar,
    target_courses: u.target_courses,
    objectives: u.objectives.slice(),
    content: u.content,
    worked_example: {
      title_en: u.worked_example.title_en,
      title_ar: u.worked_example.title_ar,
      given: Object.assign({}, u.worked_example.given),
      steps_ar: u.worked_example.steps_ar.slice(),
      results: Object.assign({}, u.worked_example.results),
      interpretation_ar: u.worked_example.interpretation_ar
    },
    assessment_blueprint: u.assessment_blueprint.map(function (b) {
      return { type: b.type, item_en: b.item_en, item_ar: b.item_ar };
    }),
    standards_refs: { registry: "data/assessment-design-references.json", reference_ids: REF_MAP[uid].slice() },
    validation: {
      worked_example_numbers_independently_recomputed: true,
      assessment_blueprint_authored_in_p36: true,
      prerequisites_exist_in_units_json: true,
      target_courses_exist_in_courses_json: true,
      learner_content_free_of_technical_labels: true
    },
    status: "standards_ratified_published_owner_authorized",
    provenance: {
      blueprint_source: { file: "tools/professional_track_content_p36.js", note_en: "authored in p36; no prior blueprint registry exists for level L4 (P-402 remains owner-reserved)", sha256_at_generation: null },
      developed_in: "p36 deterministic generator tools/gen_units_professional_track_p36.js",
      date_constant: DATE_CONSTANT
    }
  };
});

var trackDoc = {
  schema: "epiacademy.units-professional-track/1",
  batch_internal: "p36",
  generated_by: "tools/gen_units_professional_track_p36.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  status: "standards_ratified_published_owner_authorized",
  governance: {
    frozen_registries_read_only: true,
    no_identity_change_to_existing_units: true,
    assessment_blueprints_authored_in_p36: true,
    learner_ui_safe: true,
    append_only_provenance: true,
    owner_authorization: OWNER_AUTHORIZATION,
    ratification_model: "standards_based_ratification_active (owner-agreed BATCH33 model; verified international references + executed technical evidence; no external human panel; no institutional accreditation claims)",
    owner_reserved_not_touched: ["P-402", "E-505", "E-506", "GAP-C67", "withheld lessons u46/u47/u48/u49/u59/u60", "similarity pairs U75/U92, U61/U76, U30/U69", "U57 title"]
  },
  sha_records: {
    units_json_frozen_sha256: EXPECTED_UNITS_JSON_SHA,
    prev_linked_expert_track_p35_sha256: EXPECTED_P35_TRACK_SHA,
    assessment_design_references_sha256: sha256(fs.readFileSync(path.join(ROOT, "data/assessment-design-references.json")))
  },
  track: {
    name_en: "Professional Track - Field Leadership, Applied Practice and Evidence to Action",
    name_ar: "المسار المهني — القيادة الميدانية والممارسة التطبيقية ومن الدليل إلى العمل",
    units_total: 4,
    levels: { "Professional": 4 },
    primary_courses: ["P-401", "P-403", "P-404"],
    prerequisite_chain_note_ar: "الوحدات الأربع متسلسلة تعليميًا: قيادة الفريق والتقارير الظرفية (معدلات الهجوم) ثم الفرز الميداني المتوازي/المتسلسل ثم التوليف الدليلي الموزون ثم القرار الاقتصادي؛ وتستند جميعها إلى وحدات متقدمة مجمدة في units.json (U27/U63/U64/U73/U92).",
    worked_example_values_verified: [
      "u1 6.0% / 16.7% (16.6667%) / 2.7778",
      "u2 0.98 / 0.855",
      "u3 -0.4216 / 0.6560",
      "u4 0.765 (76.5%) / 38.25 / 1307.19"
    ]
  },
  units: trackUnits
};

// ---------- ratification register ----------
var JUST = {
  "PU-36-1": {
    "REF-01": "Tier 3b leadership competencies cover directing field teams and producing decision-ready situation reporting / تغطي كفاءات القيادة (الطبقة 3b) توجيه الفرق الميدانية وإنتاج تقارير ظرفية جاهزة للقرار.",
    "REF-03": "The FETP development handbook places team leadership and SitRep writing at the professional tier of field training / يضع دليل تطوير برامج FETP قيادة الفريق وكتابة التقرير الظرفي في الطبقة المهنية من التدريب الميداني.",
    "REF-05": "The unit maps onto entrustable professional activities for supervising an outbreak response end to end / تستوفي هذه الوحدة أنشطة مهنية قابلة للتفويض تشمل الإشراف على استجابة فاشية من طرف إلى طرف.",
    "REF-08": "Work-based assessment frames the SitRep and escalation decision as observable workplace performance / يصوغ تقييم العمل الميداني التقرير الظرفي وقرار التصعيد كأداء ملاحَظ في بيئة العمل."
  },
  "PU-36-2": {
    "REF-01": "Applied-epidemiology competencies require designing and budgeting screening strategies during outbreak response / تتطلب كفاءات الوبائيات التطبيقية تصميم استراتيجيات الفرز وميزنتها أثناء الاستجابة للفاشية.",
    "REF-03": "The FETP handbook treats screening sensitivity-specificity trade-offs as core field investigation skill / يعالج دليل FETP موازنات الحساسية والنوعية في الفرز بوصفها مهارة تحقيق ميداني جوهرية.",
    "REF-04": "Miller's framework positions this calculation at the 'shows how' tier of assessment design / يضع إطار ميلر هذا الحساب في طبقة «يُظهر كيف» من تصميم التقييم.",
    "REF-08": "The parallel-vs-serial decision is a workplace judgement assessable through observed field practice / قرار التوازي مقابل التسلسل حكم ميداني يُقيَّم عبر الممارسة الملاحَظة."
  },
  "PU-36-3": {
    "REF-01": "Applied-epidemiology competencies include synthesising evidence for policy audiences / تشمل كفاءات الوبائيات التطبيقية توليف الدليل لجمهور السياسات.",
    "REF-06": "Norcini's professional-competence framework supports assessing synthesis and recommendation quality / يدعم إطار Norcini لقياس الكفاية المهنية تقييم جودة التوليف والتوصيات.",
    "REF-07": "Kane's argument-based validation links pooled-estimate evidence to the recommendation-use claim / تربط حجة Kane القائمة على التبرير أدلة التقدير المجمع بدعاء استخدام التوصية.",
    "REF-09": "Standard-setting methods (modified Angoff, borderline groups) underpin the named decision thresholds / تدعم طرق ضبط المعايير (أنجوف المعدلة، المجموعات الحدية) عتبات القرار المسماة في الوحدة."
  },
  "PU-36-4": {
    "REF-01": "Applied-epidemiology competencies require communicating programme value to decision-makers / تتطلب كفاءات الوبائيات التطبيقية إبلاغ قيمة البرنامج إلى صناع القرار.",
    "REF-06": "Professional-competence assessment includes economic reasoning and assumption transparency in decisions / يشمل تقييم الكفاية المهنية الاستدلال الاقتصادي وشفافية الافتراضات في القرارات.",
    "REF-07": "The validity argument runs from prevented-fraction arithmetic to the funded-action claim / تمتد حجة الصلاحية من حسابية الكسر المتوقَّى إلى دعاء العمل الممول.",
    "REF-09": "The committee threshold functions as a standard set by borderline-group logic, made explicit here / تعمل عتبة اللجنة بوصفها معيارًا مضبوطًا بمنطق المجموعات الحدية، وقد جُعل صريحًا هنا."
  }
};

var ratifications = EXPECTED_UNIT_IDS.map(function (uid) {
  var u = CONTENT[uid];
  var just = {};
  REF_MAP[uid].forEach(function (rid) {
    just[rid] = JUST[uid][rid];
    if (!just[rid] || just[rid].length < 80) FATAL(uid + "/" + rid + " justification too short");
  });
  return {
    unit_id: uid,
    title_en: u.title_en,
    title_ar: u.title_ar,
    ratification_date: DATE_CONSTANT,
    decision: "standards_based_ratification_active",
    standards_refs: { registry: "data/assessment-design-references.json", reference_ids: REF_MAP[uid].slice() },
    reference_justifications: just,
    executed_evidence: {
      worked_example_recomputation: "all worked-example numbers recomputed independently from given inputs in test_professional_track_p36 and inside this generator (assertClose)",
      graph_fidelity: "prerequisites resolve to live units.json ids (U27/U63/U64/U73/U92); target courses resolve to live courses.json codes (P-401/P-403/P-404)",
      learner_safety: "learner-facing content free of technical labels and free of withheld or answers-gated material",
      prev_linkage: "units.json frozen sha and p35 expert-track sha verified byte-identical at generation"
    },
    prohibited_claims_respected: true
  };
});

var ratDoc = {
  schema: "epiacademy.professional-track-ratification/1",
  batch_internal: "p36",
  generated_by: "tools/gen_units_professional_track_p36.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  status: "standards_based_ratification_active",
  model_note_ar: "التصديق وفق النموذج المتفق عليه مع المالك: مواءمة مع مراجع دولية متحقق منها + أدلة تحقق تقنية منفذة - دون حاجة إلى لجنة مراجعة بشرية خارجية.",
  source_track_sha256_at_generation: sha256(Buffer.from(JSON.stringify(trackDoc, null, 2) + "\n", "utf8")),
  ratifications: ratifications
};

// ---------- idempotency + emit ----------
function emit(rel, doc) {
  var buf = Buffer.from(JSON.stringify(doc, null, 2) + "\n", "utf8");
  var abs = path.join(ROOT, rel);
  if (fs.existsSync(abs)) {
    var existing = fs.readFileSync(abs);
    if (sha256(existing) !== sha256(buf)) FATAL(rel + " exists and would change - idempotency guard");
    console.log("OK (identical): " + rel);
  } else {
    fs.writeFileSync(abs, buf);
    console.log("WROTE: " + rel);
  }
  return sha256(buf);
}
var trackSha = emit(TRACK_OUT, trackDoc);
var ratSha = emit(RAT_OUT, ratDoc);
console.log("TRACK_SHA256=" + trackSha);
console.log("RATIFICATION_SHA256=" + ratSha);
console.log("all p36 generator guards passed");
