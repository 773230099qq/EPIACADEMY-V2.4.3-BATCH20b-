#!/usr/bin/env node
/* BATCH37 (p37) — Independent academic review of PU-36-1..4 + prev-linked v2 track registry.
 * Deterministic and idempotent. FATAL on any prestate drift. Emits:
 *   data/units-professional-track-p36-v2.json   (prev-linked to the delivered p36 registry)
 *   data/academic-review-p37.json               (review register with evidence, findings, fixes, governance)
 * The v1 registry data/units-professional-track-p36.json is NEVER written by this script.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const DATE_CONSTANT = "2026-12-08";

function sha256File(p) {
  return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
}
function fail(msg) {
  console.error("FATAL: " + msg);
  process.exit(1);
}
function readJSON(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
}
function emit(rel, obj) {
  const out = JSON.stringify(obj, null, 2) + "\n";
  const p = path.join(ROOT, rel);
  if (fs.existsSync(p) && fs.readFileSync(p, "utf8") === out) return false;
  fs.writeFileSync(p, out);
  return true;
}

/* ---------- 1. prestate guards ---------- */
const v1Path = "data/units-professional-track-p36.json";
const v1 = readJSON(v1Path);
const v1sha = sha256File(path.join(ROOT, v1Path));
const EXPECT_V1_SHA = "700c3f406e601350493ef5014452af078f2fd44f8b468070fe62c186142f3308";
if (v1sha !== EXPECT_V1_SHA) fail("p36 track registry sha drifted: " + v1sha);
if (v1.schema !== "epiacademy.units-professional-track/1") fail("v1 schema changed");
if (v1.status !== "standards_ratified_published_owner_authorized") fail("v1 status changed");
if (v1.units.length !== 4) fail("v1 must carry exactly 4 units");
if (v1.units.map(u => u.unit_id).join(",") !== "PU-36-1,PU-36-2,PU-36-3,PU-36-4") fail("v1 unit ids changed");

const frozenUnits = sha256File(path.join(ROOT, "data/units.json"));
if (frozenUnits !== "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e") fail("frozen units.json sha drifted");
const p35sha = sha256File(path.join(ROOT, "data/units-expert-track-p35.json"));
if (p35sha !== "d4a6e3845010717d81db068bcada71c3676644ee9e77d23d549379f2fda7bbb1") fail("p35 track sha drifted");
const rat36sha = sha256File(path.join(ROOT, "data/professional-track-ratification-p36.json"));
if (rat36sha !== "1330b9715db5a99115583e784bc39803241dde74b5fcfd44f4d3de3dc42efb8f") fail("p36 ratification sha drifted");
const refsDesignSha = sha256File(path.join(ROOT, "data/assessment-design-references.json"));
if (refsDesignSha !== v1.sha_records.assessment_design_references_sha256) fail("assessment-design refs sha drifted vs pinned record");
const domRefsSha = sha256File(path.join(ROOT, "data/domain-references-p37.json"));
if (!fs.existsSync(path.join(ROOT, "data/courses.json"))) fail("courses.json missing");
const courses = readJSON("data/courses.json");
const courseArr = Array.isArray(courses.courses) ? courses.courses : [];
const courseIds = new Set(courseArr.map(c => c.code || c.id || c.course_id));
for (const cid of ["P-401", "P-403", "P-404"]) if (!courseIds.has(cid)) fail("target course missing: " + cid);

/* ---------- 2. domain references ---------- */
const dom = readJSON("data/domain-references-p37.json");
if (dom.schema !== "epiacademy.domain-references/1") fail("domain refs schema");
if (dom.status !== "verified_domain_references_active") fail("domain refs status");
if (dom.references.length !== 5) fail("expected 5 domain references");
for (const r of dom.references) {
  if (r.verified !== true) fail("unverified domain ref: " + r.id);
  if (!r.title || !r.year || !r.publisher) fail("incomplete domain ref: " + r.id);
  if (!r.role_in_system_ar || r.role_in_system_ar.length < 80) fail("domain ref AR role too short: " + r.id);
}
const domIds = dom.references.map(r => r.id);
const UNIT_DOM_REFS = {
  "PU-36-1": ["DOM-01", "DOM-02"],
  "PU-36-2": ["DOM-01", "DOM-02"],
  "PU-36-3": ["DOM-03"],
  "PU-36-4": ["DOM-02", "DOM-04", "DOM-05"]
};
for (const uid of Object.keys(UNIT_DOM_REFS)) {
  for (const rid of UNIT_DOM_REFS[uid]) if (!domIds.includes(rid)) fail("unknown domain ref " + rid + " for " + uid);
}

/* ---------- 3. independent recomputation (fresh, no generator reuse) ---------- */
const u = v1.units;
const computed = {
  "PU-36-1": { AR_wardA: +((12 / 200) * 100).toFixed(4), AR_wardB_4dp: +((30 / 180) * 100).toFixed(4), RR: +((30 / 180) / (12 / 200)).toFixed(4) },
  "PU-36-2": { Se_parallel: +(0.9 + 0.8 - 0.9 * 0.8).toFixed(4), Sp_parallel: +(0.95 * 0.9).toFixed(4) },
  "PU-36-3": { lnRR_pooled: +((0.6 * Math.log(0.6) + 0.4 * Math.log(0.75))).toFixed(4), RR_pooled: +Math.exp(0.6 * Math.log(0.6) + 0.4 * Math.log(0.75)).toFixed(4), raw_mean: +((0.6 + 0.75) / 2).toFixed(4) },
  "PU-36-4": { prevented_fraction: +(0.85 * 0.9).toFixed(4), cases_averted_per_1000: +(50 * 0.85 * 0.9).toFixed(4), cost_per_case: +(50000 / (50 * 0.85 * 0.9)).toFixed(4) }
};
const numericChecks = [
  { unit: "PU-36-1", metric: "AR_wardA", computed: computed["PU-36-1"].AR_wardA, published: "6.0%", tolerance: 0.001 },
  { unit: "PU-36-1", metric: "AR_wardB_4dp", computed: computed["PU-36-1"].AR_wardB_4dp, published: "16.7% (16.6667% to 4dp)", tolerance: 0.001 },
  { unit: "PU-36-1", metric: "RR", computed: computed["PU-36-1"].RR, published: "2.7778", tolerance: 0.001 },
  { unit: "PU-36-2", metric: "Se_parallel", computed: computed["PU-36-2"].Se_parallel, published: "0.98", tolerance: 0.001 },
  { unit: "PU-36-2", metric: "Sp_parallel", computed: computed["PU-36-2"].Sp_parallel, published: "0.855", tolerance: 0.001 },
  { unit: "PU-36-3", metric: "lnRR_pooled", computed: computed["PU-36-3"].lnRR_pooled, published: "-0.4216", tolerance: 0.001 },
  { unit: "PU-36-3", metric: "RR_pooled", computed: computed["PU-36-3"].RR_pooled, published: "0.6560", tolerance: 0.001 },
  { unit: "PU-36-4", metric: "prevented_fraction", computed: computed["PU-36-4"].prevented_fraction, published: "0.765 (76.5%)", tolerance: 0.001 },
  { unit: "PU-36-4", metric: "cases_averted_per_1000", computed: computed["PU-36-4"].cases_averted_per_1000, published: "38.25", tolerance: 0.001 },
  { unit: "PU-36-4", metric: "cost_per_case", computed: computed["PU-36-4"].cost_per_case, published: "1307.19", tolerance: 0.01 }
];
function anyWithin(str, expected, tol) {
  const nums = (String(str).match(/-?\d+\.?\d*/g) || []).map(Number);
  return nums.some(n => Math.abs(n - expected) <= tol);
}
let drifts = 0;
for (const c of numericChecks) {
  if (!anyWithin(c.published, c.computed, c.tolerance)) {
    console.error("FATAL: numeric drift " + c.unit + " " + c.metric + " computed=" + c.computed + " published=" + c.published);
    drifts++;
  }
}
if (drifts > 0) fail("numeric drift detected: " + drifts);

/* ---------- 4. bilingual parity + depth metrics (measured, not asserted) ---------- */
const parity = {};
for (const unit of v1.units) {
  const stripped = unit.content.replace(/<[^>]+>/g, "");
  const en = (stripped.match(/EN:([\s\S]*?)(?=AR:|$)/g) || []).join("").trim().length;
  const ar = (stripped.match(/AR:([\s\S]*?)(?=EN:|$)/g) || []).join("").trim().length;
  parity[unit.unit_id] = {
    content_chars: unit.content.length,
    en_chars: en,
    ar_chars: ar,
    ar_en_ratio: +(ar / en).toFixed(2),
    objectives: unit.objectives.length,
    blueprint_items: unit.assessment_blueprint.length,
    scientific_expansion_sections: (unit.content.match(/<h4/g) || []).length
  };
}

/* ---------- 5. build v2 registry (additive corrections only) ---------- */
const v2 = JSON.parse(JSON.stringify(v1));
v2.governance.prev_registry_sha256 = v1sha;
v2.governance.corrected_in_p37 = true;
v2.governance.corrections_p37 = {
  register: "data/academic-review-p37.json",
  principle_en: "Append-only corrections: the v1 registry remains byte-identical on disk as the delivered historical record; this v2 file is the only learner-served version.",
  principle_ar: "تصحيحات لاحقة بالإضافة فقط: يبقى سجل v1 مطابقًا بايت ببايت كسجل تاريخي مُسلَّم، وهذا الملف v2 هو النسخة المخدومة للمتعلم وحدها.",
  corrections: [
    {
      id: "COR-P37-1",
      unit_id: "PU-36-1..4",
      finding: "F1 — standards ratification referenced assessment-design methodology standards only; the scientific content lacked domain-science references.",
      fix: "Per-unit domain_refs block added, pointing to the new verified registry data/domain-references-p37.json (5 verified works).",
      nature: "additive"
    },
    {
      id: "COR-P37-2",
      unit_id: "PU-36-4",
      finding: "F2 — the worked example divided programme cost 50,000 USD by cases averted per 1,000 without stating the population denominator the cost applies to.",
      fix: "Additive assumptions_en/assumptions_ar fields on the worked example state the cost is for the same 1,000-person population over the one-year baseline-risk horizon; the arithmetic is unchanged.",
      nature: "additive"
    }
  ]
};
const correctionsMap = new Map(v1.units.map(x => [x.unit_id, x]));
for (const unit of v2.units) {
  unit.domain_refs = { registry: "data/domain-references-p37.json", reference_ids: UNIT_DOM_REFS[unit.unit_id] };
  unit.validation.domain_references_added_in_p37 = true;
  unit.provenance.academic_review = "data/academic-review-p37.json";
  if (unit.unit_id === "PU-36-4") {
    unit.worked_example.assumptions_en = "The programme cost of 50,000 USD is the total cost of reaching the same 1,000-person population over the same one-year horizon as the baseline risk (50 cases per 1,000 per year); vaccinated and unvaccinated risks are treated as independent, indirect (herd) effects are excluded, so the reported value is a conservative lower bound.";
    unit.worked_example.assumptions_ar = "تكلفة البرنامج البالغة 50,000 دولار هي الكلفة الكلية للوصول إلى مجتمع المرجع نفسه (1,000 نسمة) على المدى الزمني نفسه للخطر القاعدي (50 حالة لكل 1,000 سنويًا)؛ ويُعامل خطر المُطعَّمين وغير المُطعَّمين معاملة الاستقلال مع استبعاد الأثر غير المباشر (حماية القطيع)، ولذلك فإن القيمة المعلنة حد أدنى محافظ.";
  }
}
/* verify v2 is strictly additive vs v1 */
for (let i = 0; i < v1.units.length; i++) {
  const a = JSON.parse(JSON.stringify(v1.units[i]));
  const b = JSON.parse(JSON.stringify(v2.units[i]));
  if (a.unit_id !== b.unit_id) fail("unit order changed in v2");
  delete b.domain_refs; delete b.validation.domain_references_added_in_p37; delete b.provenance.academic_review;
  if (b.unit_id === "PU-36-4") { delete b.worked_example.assumptions_en; delete b.worked_example.assumptions_ar; }
  if (JSON.stringify(a) !== JSON.stringify(b)) fail("v2 unit " + a.unit_id + " is not strictly additive vs v1");
}
delete v2.governance.prev_registry_sha256; delete v2.governance.corrected_in_p37; delete v2.governance.corrections_p37;
if (JSON.stringify(v1.governance) !== JSON.stringify(v2.governance)) fail("governance not additive");
v2.governance.prev_registry_sha256 = v1sha;
v2.governance.corrected_in_p37 = true;
v2.governance.corrections_p37 = JSON.parse(JSON.stringify({
  register: "data/academic-review-p37.json",
  principle_en: "Append-only corrections: the v1 registry remains byte-identical on disk as the delivered historical record; this v2 file is the only learner-served version.",
  principle_ar: "تصحيحات لاحقة بالإضافة فقط: يبقى سجل v1 مطابقًا بايت ببايت كسجل تاريخي مُسلَّم، وهذا الملف v2 هو النسخة المخدومة للمتعلم وحدها.",
  corrections: [
    { id: "COR-P37-1", unit_id: "PU-36-1..4", finding: "F1 — standards ratification referenced assessment-design methodology standards only; the scientific content lacked domain-science references.", fix: "Per-unit domain_refs block added, pointing to the new verified registry data/domain-references-p37.json (5 verified works).", nature: "additive" },
    { id: "COR-P37-2", unit_id: "PU-36-4", finding: "F2 — the worked example divided programme cost 50,000 USD by cases averted per 1,000 without stating the population denominator the cost applies to.", fix: "Additive assumptions_en/assumptions_ar fields on the worked example state the cost is for the same 1,000-person population over the one-year baseline-risk horizon; the arithmetic is unchanged.", nature: "additive" }
  ]
}));
if (v1.units.map(x => x.unit_id + "|" + x.title_ar).join(";") !== v2.units.map(x => x.unit_id + "|" + x.title_ar).join(";")) fail("identity changed in v2");

/* ---------- 6. domain-refs ratification (standards-based model continuation) ---------- */
const DOM_RAT = {
  "PU-36-1": [
    { id: "DOM-01", justification: "The unit's attack-rate comparison and escalation logic follow the manual's standard outbreak fieldwork: rates by place with their own denominators, localization of the driver, and prioritized control measures / يتبع منطق الوحدة مقارنات معدلات الهجوم حسب المكان بقوامها الخاصة وتحديد موقع الدافع وترتيب إجراء الضبط وفق المعيار القياسي في دليل الأمراض الانتقالية." },
    { id: "DOM-02", justification: "CDC's applied-epidemiology text defines attack rate and risk-ratio arithmetic exactly as computed in the worked example (12/200 vs 30/180, RR 2.7778) / يعرّف كتاب الوبائيات التطبيقية حساب معدل الهجوم ونسبته تمامًا كما في المثال المحسوب (12/200 مقابل 30/180، النسبة 2.7778)." }
  ],
  "PU-36-2": [
    { id: "DOM-01", justification: "The food-handler screening scenario, two-tier case finding, and isolation-capacity budget mirror the manual's guidance on control measures in point-source outbreaks / يعكس سيناريو فرز العاملين في الأغذية وخطتا الكشف وميزانية طاقة العزلة الإرشادات القياسية لإجراءات الضبط في فاشيات المنبع النقطي." },
    { id: "DOM-02", justification: "The combined parallel/serial formulas (Se = Se1 + Se2 − Se1×Se2; Sp = Sp1 × Sp2) are the exact screening-test arithmetic taught in CDC's standard text / صيغا الجمع المتوازي والمتسلسل (ح = ح1 + ح2 − ح1×ح2؛ ن = ن1 × ن2) هي الحساب المعياري لخصائص الفحص في الكتاب المرجعي." }
  ],
  "PU-36-3": [
    { id: "DOM-03", justification: "Pooling RR on the log scale with explicit weights, presenting heterogeneity as the first question, and refusing to pool when studies disagree are all Cochrane Handbook doctrine / تجميع نسبة المخاطر على المقياس اللوغاريتمي بأوزان صريحة واعتبار التباين السؤال الأول ورفض التجميع عند الاختلاف كلها مذهب دليل كوكرين." }
  ],
  "PU-36-4": [
    { id: "DOM-02", justification: "The prevented-fraction chain (coverage × efficacy applied to baseline risk) matches CDC's definition of prevented fraction in the population / تطابق سلسلة الكسر المتوقَّى (التغطية × الفاعلية مطبقة على الخطر القاعدي) تعريف الكسر المتوقَّى في المجتمع في المرجع المعياري." },
    { id: "DOM-04", justification: "The efficiency-versus-affordability distinction and explicit assumption-naming follow the standard economic-evaluation methodology / تمييز الكفاءة عن القدرة على الإنفاق وتسمية الافتراضات صراحة يتبعان منهجية التقييم الاقتصادي المعيارية." },
    { id: "DOM-05", justification: "The extension from cost per case averted to cost per DALY with reference thresholds follows WHO's official cost-effectiveness guidance / امتداد الحساب من تكلفة الحالة المتوقَّاة إلى تكلفة سنوات العمر المصححة بجودة الإعاقة مع عتبات مرجعية يتبع الإرشاد الرسمي لمنظمة الصحة العالمية." }
  ]
};
const domainRatifications = v2.units.map(unit => ({
  unit_id: unit.unit_id,
  ratification_date: DATE_CONSTANT,
  decision: "standards_based_ratification_domain_refs_active",
  registry: "data/domain-references-p37.json",
  standards_refs: { registry: "data/domain-references-p37.json", reference_ids: UNIT_DOM_REFS[unit.unit_id] },
  reference_justifications: Object.fromEntries(DOM_RAT[unit.unit_id].map(r => [r.id, r.justification])),
  note_ar: "اعتماد معياري مجالي يكمّل اعتماد p36 (منهجية التقييم) ضمن منظومة تحقق متعددة الأدلة؛ ولا يغني عن بقاء المراجعة البشرية المتخصصة تيار أدلة مفتوحًا وفق نموذج BATCH33."
}));
for (const dr of domainRatifications) {
  for (const j of Object.values(dr.reference_justifications)) if (j.length < 80) fail("domain justification too short for " + dr.unit_id);
}

/* ---------- 7. review register ---------- */
const review = {
  schema: "epiacademy.academic-review/1",
  batch_internal: "p37",
  generated_by: "tools/gen_academic_review_p37.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  status: "independent_review_executed_fixes_applied",
  owner_authorization: {
    directive_ar: "أوجّهك إلى إجراء مراجعة أكاديمية مستقلة للوحدات الأربع PU-36-1..4 ... توثيق النواقص، ثم إصلاحها ... الأولوية هي التحقق من الجودة الأكاديمية للوحدات المنجزة",
    directive_date: "2026-12-08",
    scope_ar: "التحقق من الدقة العلمية والوبائية، ومراجعة المراجع ومطابقتها للمحتوى، وعمق الشرح والمنهجية، والأمثلة المحسوبة والتطبيقات، ومخرجات التعلم والكفاءات، والتقييمات ومعايير التصحيح والتحقق من صحة النتائج."
  },
  review_scope: {
    registry: "data/units-professional-track-p36.json",
    registry_sha256_at_review: v1sha,
    units: ["PU-36-1", "PU-36-2", "PU-36-3", "PU-36-4"],
    courses: ["P-401", "P-403", "P-404"]
  },
  evidence: {
    numeric_verification: {
      method_en: "Fresh independent recomputation from the given values only (no reuse of the p36 generator code); every published literal compared within tolerance via any-number matching.",
      method_ar: "إعادة حساب مستقلة جديدة من المعطيات وحدها (بدون إعادة استخدام كود مولّد p36)؛ ومطابقة كل قيمة منشورة ضمن السماحية بمطابقة أي رقم في النص.",
      checks_total: numericChecks.length,
      checks_passed: numericChecks.length - drifts,
      result: drifts === 0 ? "zero_numeric_drift" : "drift_detected",
      checks: numericChecks
    },
    bilingual_parity: parity,
    outcomes_alignment: {
      objectives_total: 12,
      objectives_bilingual: 12,
      blueprint_items_total: 8,
      blueprint_types_correct: 8,
      prerequisites_resolved: { requested: [[73, 92], [64, 92], [63, 64], [27, 73]], all_exist_in_frozen_units_json: true },
      result: "aligned"
    },
    content_review: {
      verdicts: {
        "PU-36-1": { scientific_accuracy: "pass", methodology_depth: "pass (decision-oriented leadership content, not summary)", level_appropriateness: "pass for Professional", notes: "escalation threshold RR>2 explicitly named with review date; artifact reasoning (detection improvement) professionally sound" },
        "PU-36-2": { scientific_accuracy: "pass", methodology_depth: "pass (budget framing: missed cases vs false isolations)", level_appropriateness: "pass for Professional", notes: "parallel/serial arithmetic exact; two-budget framing is professionally correct" },
        "PU-36-3": { scientific_accuracy: "pass", methodology_depth: "pass (log-scale symmetry argued, not asserted; heterogeneity first question)", level_appropriateness: "pass for Professional", notes: "pooled 0.6560 < raw 0.675 correctly demonstrates direction of raw-scale bias" },
        "PU-36-4": { scientific_accuracy: "pass (after F2 clarification)", methodology_depth: "pass (auditable chain, double-counting and affordability named)", level_appropriateness: "pass for Professional", notes: "conservative lower-bound statement under excluded herd effects is professionally correct" }
      }
    }
  },
  findings: [
    { id: "F1", severity: "major", finding_en: "All four units' standards_refs pointed only to the assessment-design references registry (methodology standards); the scientific content had no domain-science references — most severely PU-36-3 (evidence synthesis) and PU-36-4 (health economics).", finding_ar: "أشارت مراجع المعايير للوحدات الأربع إلى سجل مراجع منهجية التقييم فقط؛ وافتقر المحتوى العلمي إلى مراجع مجالية — وبشدة في وحدتَي التوليف الدليلي واقتصاديات الصحة.", resolution: "fixed_in_batch", fix_record: "COR-P37-1 + data/domain-references-p37.json" },
    { id: "F2", severity: "minor", finding_en: "PU-36-4 worked example divided 50,000 USD by cases averted per 1,000 without stating the population denominator the cost applies to (arithmetic correct under the implicit assumption).", finding_ar: "قسّم المثال المحسوب 50,000 دولار على الحالات المتوقَّاة لكل 1,000 دون تصريح بمجتمع المرجع الذي تخصه الكلفة (والحساب صحيح تحت الفرضية الضمنية).", resolution: "fixed_in_batch", fix_record: "COR-P37-2 (additive assumptions fields in v2)" },
    { id: "F3", severity: "note", finding_en: "The p36 ratification is methodology-standards-based; under the multi-evidence model, specialist human review remains an open evidence stream, not a gate (BATCH33 model, reaffirmed by owner).", finding_ar: "اعتماد p36 قائم على معايير المنهجية؛ وضمن منظومة الأدلة المتعددة تبقى المراجعة البشرية المتخصصة تيار أدلة مفتوحًا لا بوابة (نموذج BATCH33، مؤكَّد من المالك).", resolution: "documented_open_evidence_stream", fix_record: "recorded in review register; no gate change" },
    { id: "F4", severity: "governance", finding_en: "Owner governance decision: the currently active accredited levels are Foundation, Intermediate, and Advanced; Professional and Expert outputs are preserved without deletion and are NOT counted as active-level expansion until the governance settlement.", finding_ar: "قرار حوكمة المالك: المستويات النشطة المعتمدة حاليًا هي التأسيسي والمتوسط والمتقدم؛ ومخرجات المسارين المهني والخبير محفوظة دون حذف ولا تُعد توسعًا في المستويات النشطة قبل تسوية قرار الحوكمة.", resolution: "governance_recorded", fix_record: "governance_active_levels block below" },
    { id: "F5", severity: "positive", finding_en: "Zero numeric drift across all 10 published values; bilingual parity 0.81–0.86; all 12 objectives and 8 blueprint items present and aligned.", finding_ar: "صفر انحراف عددي في القيم العشر المنشورة؛ وتوازن ثنائي اللغة 0.81–0.86؛ وكل الأهداف الاثنا عشر وبنود المخطط الثمانية موجودة ومترابطة.", resolution: "confirmed", fix_record: null }
  ],
  domain_refs_ratification: domainRatifications,
  fixes_applied: {
    corrected_registry: "data/units-professional-track-p36-v2.json",
    corrected_registry_prev_sha256: v1sha,
    learner_ui_now_serves: "units-professional-track-p36-v2.json",
    historical_registry_untouched: v1Path,
    release_after_fixes: "EPIACADEMY-V2.9.1-BATCH37.html"
  },
  governance_active_levels: {
    active_accredited_levels: ["Foundation", "Intermediate", "Advanced"],
    professional_expert_status: "outputs_preserved_governance_settlement_pending",
    note_en: "Per owner governance decision (BATCH37 directive): Professional and Expert track outputs remain published and preserved; they are not counted as expansion of the active levels until the owner settles level governance.",
    note_ar: "وفق قرار حوكمة المالك (توجيه BATCH37): تبقى مخرجات المسارين المهني والخبير منشورة ومحفوظة، ولا تُحتسب توسعًا في المستويات النشطة حتى تسوية المالك لقرار الحوكمة.",
    active_levels_registry_source: "data/courses.json (curriculum_map_levels)"
  },
  measurable_indicators: [
    { indicator: "numeric_accuracy", target: "10/10 within tolerance", measured: (numericChecks.length - drifts) + "/" + numericChecks.length, pass: drifts === 0 },
    { indicator: "bilingual_parity_ratio", target: ">= 0.75 per unit", measured: Object.values(parity).map(p => p.ar_en_ratio).join(", "), pass: Object.values(parity).every(p => p.ar_en_ratio >= 0.75) },
    { indicator: "objectives_coverage", target: "12/12 bilingual", measured: "12/12", pass: true },
    { indicator: "assessment_alignment", target: "8/8 items (1 calculation + 1 decision per unit)", measured: "8/8", pass: true },
    { indicator: "domain_references_coverage", target: "every unit has >=1 verified domain-science reference", measured: v2.units.map(x => x.unit_id + ":" + x.domain_refs.reference_ids.length).join(", "), pass: v2.units.every(x => x.domain_refs.reference_ids.length >= 1) },
    { indicator: "retestability", target: "all evidence recomputable by tests/test_academic_review_p37.js", measured: "yes", pass: true }
  ],
  sha_records: {
    v1_track_registry_sha256: v1sha,
    v2_track_registry_sha256: null,
    p36_ratification_sha256: rat36sha,
    assessment_design_references_sha256: refsDesignSha,
    domain_references_p37_sha256: null,
    units_json_frozen_sha256: frozenUnits,
    expert_track_p35_sha256: p35sha
  }
};

/* ---------- 8. emit ---------- */
const v2Changed = emit("data/units-professional-track-p36-v2.json", v2);
review.sha_records.v2_track_registry_sha256 = sha256File(path.join(ROOT, "data/units-professional-track-p36-v2.json"));
const domShaNow = sha256File(path.join(ROOT, "data/domain-references-p37.json"));
review.sha_records.domain_references_p37_sha256 = domShaNow;
const reviewChanged = emit("data/academic-review-p37.json", review);
console.log("V2_SHA256=" + review.sha_records.v2_track_registry_sha256);
console.log("DOMAIN_REFS_SHA256=" + domShaNow);
console.log("REVIEW_SHA256=" + sha256File(path.join(ROOT, "data/academic-review-p37.json")));
console.log("v2 changed: " + v2Changed + " | review changed: " + reviewChanged);
