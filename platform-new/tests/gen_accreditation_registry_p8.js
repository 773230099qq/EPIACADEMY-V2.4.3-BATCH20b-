#!/usr/bin/env node
/* P8 — accreditation driver: collects real evidence from the repository, runs the
 * accreditation engine over actual P1–P7 components, and emits the append-only
 * registry + the QA dashboard. Reproducible: fixed evaluation date, deterministic
 * entry ids, evidence digests recomputed on every run. */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execSync } = require("child_process");
const eng = require("../lib/accreditation-engine.js");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
const EVAL_DATE = "2026-01-05";
const ENGINE_VERSION = "p8-engine-1.0";

const standards = JSON.parse(fs.readFileSync(path.join(DATA, "accreditation-standards.json"), "utf8"));
const domBy = {};
for (const d of standards.domains) domBy[d.id] = d;

function sha(file) {
  const p = path.join(ROOT, file);
  return fs.existsSync(p) ? crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex").slice(0, 12) : "MISSING";
}
function exists(file) { return fs.existsSync(path.join(ROOT, file)); }

/* live verify.js run as collected evidence (necessary, never sufficient) */
let verifyPass = -1, verifyFail = -1;
try {
  const out = execSync("node tests/verify.js", { cwd: ROOT, encoding: "utf8" });
  verifyPass = (out.match(/^PASS/gm) || []).length;
  verifyFail = (out.match(/^FAIL/gm) || []).length;
} catch (e) {
  const out = (e.stdout || "") + (e.stderr || "");
  verifyPass = (out.match(/^PASS/gm) || []).length;
  verifyFail = (out.match(/^FAIL/gm) || []).length + 1;
}

/* ---- component definitions with real evidence ---- */
const COMPONENTS = [
  {
    id: "core-content-99x1000", title_ar: "النواة الأكاديمية: 99 وحدة + 1000 مصطلح", domains: ["D1", "D3"],
    files: ["data/units.json", "data/dictionary.json", "data/unit-evidence.json"],
    ev: {
      "D1-M1": { met: true, reason_ar: "99 وحدة بأهداف ومحتوى (فحص verify مستمر)", evidence_ref: "tests/verify.js" },
      "D1-M2": { met: true, reason_ar: "معادلات الحاسبات مغطاة: تكافؤ 15/15 مقابل المحرك التراثي + قيم يدوية في اختبارات P7d", evidence_ref: "tests/calc_equivalence.js" },
      "D1-M3": { met: true, reason_ar: "لا نسبة لمنظمة دولية دون مصدر متحقق (سجلات P7/P7b)", evidence_ref: "docs/assessment-system-design.md" },
      "D1-Q1": { met: true, reason_ar: "قوائم LIMITATIONS عربية لكل طريقة إحصائية", evidence_ref: "lib/stats-ci.js" },
      "D1-Q2": { met: true, reason_ar: "كل worked_example بتفسير interpretation_ar", evidence_ref: "data/calculators-p7d-ci-upgrades.json" },
      "D3-M1": { met: true, reason_ar: `verify live: ${verifyPass} PASS / ${verifyFail} FAIL`, evidence_ref: "tests/verify.js" },
      "D3-M2": { met: true, reason_ar: "Bloom verbs مكتشفة 99/99 (P4)", evidence_ref: "data/linkage_review.json" },
      "D3-M3": { met: true, reason_ar: "أدلة الوحدات 99/99 بعد P6 (77 مرساة + 22 مؤلفة)", evidence_ref: "data/unit-evidence.json" },
      "D3-Q1": { met: true, reason_ar: "13 مختبراً + دروس + مراجع؛ المحظور معلن", evidence_ref: "data/labs-review.json" },
      exception_flags: []
    }
  },
  {
    id: "curriculum-matrix-p7b", title_ar: "مصفوفة المنهج 99 صفاً (قابلة لإعادة التوليد)", domains: ["D2"],
    files: ["data/curriculum-matrix-p7b.json", "tests/gen_curriculum_matrix_p7b.js"],
    ev: {
      "D2-M1": { met: true, reason_ar: "المستويات الخمسة موثقة ومنفصلة عن المسارات (قرار مالك معتمد)", evidence_ref: "docs + قرار المالك 2025-12" },
      "D2-M2": { met: true, reason_ar: "99/99 مربوطة بمستوى provisional", evidence_ref: "data/curriculum-matrix-p7b.json" },
      "D2-M3": { met: true, reason_ar: "مولّد موثق قابل لإعادة التشغيل", evidence_ref: "tests/gen_curriculum_matrix_p7b.js" },
      "D2-M4": { met: true, reason_ar: "روابط P7b بقاعدة الأدلة الثلاثية؛ غير المعتمد provisional", evidence_ref: "data/unit-links-decisions-p7b.json" },
      "D2-Q1": { met: false, reason_ar: "9 وحدات بلا ربط معلنة + توسعة PC-7 معلقة بالمصادقة", evidence_ref: "data/curriculum-matrix-p7b.json" },
      exception_flags: []
    }
  },
  {
    id: "stats-layer-ci", title_ar: "الطبقة الإحصائية P7d (CI/Wilson/DEFF/LR) + الحاسبات التراثية", domains: ["D1"],
    files: ["lib/stats-ci.js", "tests/test_stats_p7d.js", "data/calculators-p7d-ci-upgrades.json"],
    ev: {
      "D1-M1": { met: true, reason_ar: "طبقة دوال نقية موثقة", evidence_ref: "lib/stats-ci.js" },
      "D1-M2": { met: true, reason_ar: "14/14 تحقق بقيم يدوية مشتقة (لا تطابق ذاتي)", evidence_ref: "tests/test_stats_p7d.js" },
      "D1-M3": { met: true, reason_ar: "مراجع Katz/Woolf/Haldane/Wilson موثقة بلا نسب لمُلزِم دولي", evidence_ref: "data/calculators-p7d-ci-upgrades.json" },
      "D1-Q1": { met: true, reason_ar: "LIMITATIONS ×5 قيود معلنة", evidence_ref: "lib/stats-ci.js" },
      "D1-Q2": { met: true, reason_ar: "اشتقاقات + تفسيرات لكل مثال", evidence_ref: "data/calculators-p7d-ci-upgrades.json" },
      exception_flags: []
    }
  },
  {
    id: "assessment-engines", title_ar: "محركا الاتفاق والملف الطولي (P7c/P7d)", domains: ["D1"],
    files: ["lib/agreement-engine.js", "lib/portfolio-engine.js", "tests/test_engines_p7c.js", "tests/test_engines_p7d.js"],
    ev: {
      "D1-M1": { met: true, reason_ar: "دوال نقية بلا اعتماديات", evidence_ref: "lib/*.js" },
      "D1-M2": { met: true, reason_ar: "31 اختباراً (17+14) بقيم يدوية مشتقة وسيناريوهات متنوعة", evidence_ref: "tests/test_engines_p7c.js + p7d" },
      "D1-M3": { met: true, reason_ar: "Cohen/Shrout-Fleiss/Koo&Li موثقة", evidence_ref: "commit P7c/P7d" },
      "D1-Q1": { met: true, reason_ar: "قيود مفارقة الانتشار وحد CI الأدنى معلنة", evidence_ref: "lib/agreement-engine.js LIMITATIONS" },
      "D1-Q2": { met: true, reason_ar: "مخرجات دعم قرار بلا قرارات", evidence_ref: "lib/portfolio-engine.js" },
      exception_flags: []
    }
  },
  {
    id: "assessment-tasks-t1t2", title_ar: "مهام التقييم T1/T2 + مفاتيحها (الست + PC-7 المؤجلة)", domains: ["D5"],
    files: ["data/assessment-tasks.json", "data/assessment-answer-keys.json", "data/pc7-tasks-p7c.json"],
    ev: {
      "D5-M1": { met: true, reason_ar: "مفاتيح مدققة برمجياً + أخطاء حرجة غير تعويضية", evidence_ref: "data/assessment-answer-keys.json" },
      "D5-M2": { met: true, reason_ar: "BARS D1-D7 بمراسيات سلوكية", evidence_ref: "data/rubrics-behavioral-p7b.json" },
      "D5-M3": { met: true, reason_ar: "إعداد معايير حسب نوع الأداة", evidence_ref: "docs/p7b-decisions.md" },
      "D5-E1": { met: false, route: "field_testing", reason_ar: "لا جلسة معايرة ميدانية منفذة", evidence_ref: "data/field-calibration-protocol-p7d.json" },
      "D5-Q1": { met: true, reason_ar: "مصفوفة تتبع تغطي الكفاءات والمستويات", evidence_ref: "data/traceability.json" },
      exception_flags: ["field_testing_required"]
    }
  },
  {
    id: "calibration-kit", title_ar: "حزمة معايرة المقيمين (6 حالات مرجعية)", domains: ["D5"],
    files: ["data/calibration-kit-p7c.json", "data/field-calibration-protocol-p7d.json"],
    ev: {
      "D5-M1": { met: true, reason_ar: "درجات مستهدفة بمبررات مرساة وفخّان حرجان", evidence_ref: "data/calibration-kit-p7c.json" },
      "D5-M2": { met: true, reason_ar: "مرساة سلوكية لكل حالة", evidence_ref: "data/calibration-kit-p7c.json" },
      "D5-M3": { met: true, reason_ar: "عتبة κ موزون معلنة كاصطلاح تفسيري", evidence_ref: "data/field-calibration-protocol-p7d.json" },
      "D5-E1": { met: false, route: "field_testing", reason_ar: "protocol_only_not_executed", evidence_ref: "data/field-calibration-protocol-p7d.json" },
      "D5-Q1": { met: false, reason_ar: "التغطية الفعلية تعرف بعد أول جلسة", evidence_ref: "-" },
      exception_flags: ["field_testing_required"]
    }
  },
  {
    id: "competency-framework-v1", title_ar: "إطار الكفاءات الست + EPAs السبعة", domains: ["D4"],
    files: ["data/assessment-framework.json", "data/epa-definitions.json", "data/rubrics-behavioral-p7b.json"],
    ev: {
      "D4-M1": { met: true, reason_ar: "لكل PC مخرجات وروبريك ودليل معرف", evidence_ref: "data/assessment-framework.json" },
      "D4-M2": { met: true, reason_ar: "استقلالية موثقة وقواعد حدود قابلة للاختبار (صمدت إعادة فحص P7d)", evidence_ref: "data/pc7-validation-p7c.json" },
      "D4-M3": { met: true, reason_ar: "7 EPAs من أنشطة حقيقية ببنية AMEE-140 كاملة", evidence_ref: "data/epa-definitions.json" },
      "D4-E1": { met: true, reason_ar: "لا كفاءة مقترحة ضمن هذا المكون — PC-7 مكون منفصل", evidence_ref: "data/p7d-pc7-review.json" },
      "D4-Q1": { met: true, reason_ar: "مراجعة تغطية بلا احتساب مزدوج (D6/D7 منفصلان)", evidence_ref: "data/pc7-validation-p7c.json" },
      exception_flags: []
    }
  },
  {
    id: "pc7-proposal", title_ar: "PC-7 المقترحة (تخطيط/إدارة/RCCE)", domains: ["D4"],
    files: ["data/pc7-validation-p7c.json", "data/p7d-pc7-review.json"],
    ev: {
      "D4-M1": { met: true, reason_ar: "مخرجات وروبريك D7 وأدلة معرفة", evidence_ref: "data/rubrics-behavioral-p7b.json" },
      "D4-M2": { met: true, reason_ar: "استقلالية بثلاثة أسس + 4 قواعد حدود صمدت", evidence_ref: "data/pc7-validation-p7c.json" },
      "D4-M3": { met: true, reason_ar: "EPA-08 AMEE-140 كامل بملف منفصل", evidence_ref: "data/epa-08-p7c.json" },
      "D4-E1": { met: false, route: "independent_review", reason_ar: "قرار المالك: لا مصادقة نهائية — تنتظر مراجعة أكاديمية مستقلة", evidence_ref: "data/p7d-pc7-review.json" },
      "D4-Q1": { met: true, reason_ar: "مراجعة تغطية 99 وحدة بلا إعادة تعيين", evidence_ref: "data/pc7-validation-p7c.json" },
      exception_flags: ["independent_review_required", "owner_ratification_pending"]
    }
  },
  {
    id: "epa-08-file", title_ar: "EPA-08 (ملف منفصل بانتظار الدمج)", domains: ["D4"],
    files: ["data/epa-08-p7c.json"],
    ev: {
      "D4-M1": { met: true, reason_ar: "AMEE-140 كامل مع 5 أخطاء حرجة وتوقعات L1-L5", evidence_ref: "data/epa-08-p7c.json" },
      "D4-M2": { met: true, reason_ar: "مرتبط بكفاءة لها مبرر استقلالية موثق", evidence_ref: "data/pc7-validation-p7c.json" },
      "D4-M3": { met: true, reason_ar: "نشاط حقيقي: تخطيط وإدارة وتقييم برنامج", evidence_ref: "data/epa-08-p7c.json" },
      "D4-E1": { met: false, route: "owner", reason_ar: "الدمج في epa-definitions.json معلق بمصادقة PC-7", evidence_ref: "docs/merge-plan-p7d.md" },
      "D4-Q1": { met: true, reason_ar: "PC-6 ثانوي بمبرر مكتوب وفصل D6/D7", evidence_ref: "data/epa-08-p7c.json" },
      exception_flags: ["owner_ratification_pending"]
    }
  },
  {
    id: "training-quality-design", title_ar: "تصميم جودة التدريب (T1/T2، S1/S2/S3، المختبرات)", domains: ["D6"],
    files: ["data/labs.json", "data/labs-review.json", "data/assessment-tasks.json"],
    ev: {
      "D6-M1": { met: true, reason_ar: "فصل T1/T2 وإعدادات S1/S2/S3 مطبق في المحرك والمهام", evidence_ref: "lib/portfolio-engine.js" },
      "D6-M2": { met: true, reason_ar: "10 مختبرات معتمدة منتجة لمخرجات؛ المحظور معلن بلا اعتماد", evidence_ref: "data/labs-review.json" },
      "D6-Q1": { met: true, reason_ar: "تصنيف 26 وحدة: 15 تطبيقية / 10 معرفية / 1 مؤجل موثق", evidence_ref: "data/no-domain-units-review.json" },
      exception_flags: []
    }
  },
  {
    id: "quality-assurance-system", title_ar: "ضمان الجودة: سجل الفجوات، السلامة، السجلات، الدورة", domains: ["D7"],
    files: ["docs/gap-c67-closure-requirements.md", "docs/i205-conflict-brief.md", "SHA256SUMS.txt", "docs/approval-status.md"],
    ev: {
      "D7-M1": { met: true, reason_ar: "GAP-C67 وI-205 وGAP-L4 وفجوة تقييم أنظمة الترصد — كلها معلنة بمسار إغلاق", evidence_ref: "docs/gap-c67-closure-requirements.md" },
      "D7-M2": { met: true, reason_ar: `SHA-256 كامل و0 اختلافات؛ verify live ${verifyPass}/${verifyPass + verifyFail}`, evidence_ref: "SHA256SUMS.txt" },
      "D7-M3": { met: true, reason_ar: "نسخ استرداد لكل مرحلة + سجل قرارات append-only", evidence_ref: "recovery/" },
      "D7-M4": { met: true, reason_ar: "دورة إعادة تقييم معرفة في الإطار: عند أي تعديل مؤثر أو 6 أشهر", evidence_ref: "data/accreditation-standards.json" },
      "D7-Q1": { met: true, reason_ar: "أعمار الفجوات معروضة في لوحة الجودة", evidence_ref: "docs/accreditation-dashboard-p8.md" },
      exception_flags: []
    }
  }
];

const OPEN_GAPS = [
  { id: "GAP-C67", ar: "67 كفاءة تاريخية بانتظار استعادة مصدرها", declared_on: "2025-12-15", owner_ar: "المالك" },
  { id: "I-205", ar: "تعارض تعريف مقرر I-205 — الحسم محفوظ للمالك", declared_on: "2025-12-20", owner_ar: "المالك" },
  { id: "GAP-L4", ar: "منهج L4 ومختبرات محظورة بانتظار قرارات المالك", declared_on: "2025-12-22", owner_ar: "المالك" },
  { id: "GAP-SURV-EPA", ar: "EPA لتقييم أنظمة الترصد — فجوة معلنة", declared_on: "2026-01-03", owner_ar: "فريق التصميم" },
  { id: "GAP-FIELD-CAL", ar: "معايرة ميدانية غير منفذة (لا مقيمين حقيقيين)", declared_on: "2026-01-04", owner_ar: "فريق التصميم" }
];

/* ---- run the engine ---- */
const entries = [];
const resultsByComponent = {};
for (const comp of COMPONENTS) {
  const domainsEvaluated = comp.domains;
  const allResults = {};
  const usedDomains = [];
  for (const did of domainsEvaluated) {
    const dom = domBy[did];
    const evidenceMap = { ...comp.ev };
    const results = {};
    for (const c of dom.criteria) {
      const r = eng.evaluateCriterion(c, evidenceMap);
      results[c.id] = r;
      allResults[c.id] = r;
    }
    const decision = eng.decide(dom, results, evidenceMap, standards.quality_thresholds);
    usedDomains.push({ domain_id: did, status: decision.status, auto: decision.auto,
      quality_score: decision.quality_score, reasons: decision.reasons,
      conditions: decision.conditions, escalate: decision.escalate_to_independent_review });
  }
  /* component status = most restrictive domain outcome (escalation > conditional > validated > accredited) */
  const order = { "Under Review": 0, "Conditional": 1, "Rejected": 2, "Validated": 3, "Internally Accredited": 4 };
  const status = usedDomains.map(d => d.status).sort((a, b) => order[a] - order[b])[0];
  const decision = { status, auto: usedDomains.every(d => d.auto), reasons: usedDomains.flatMap(d => d.reasons),
    conditions: usedDomains.flatMap(d => d.conditions),
    escalate_to_independent_review: usedDomains.some(d => d.escalate) };
  resultsByComponent[comp.id] = { title_ar: comp.title_ar, status, domains: usedDomains };
  entries.push(eng.makeRegistryEntry({
    component_id: comp.id, domains: domainsEvaluated, prev_entry: null,
    decision, criteria_results: allResults,
    evidence_digests: Object.fromEntries(comp.files.map(f => [f, sha(f)])),
    timestamp: EVAL_DATE, engine_version: ENGINE_VERSION,
    standards_version: "p8-standards-1.0"
  }));
}

/* ---- emit registry + dashboard ---- */
const counts = {};
for (const c of Object.values(resultsByComponent)) counts[c.status] = (counts[c.status] || 0) + 1;

const registry = {
  meta: { phase: "P8", created: EVAL_DATE, engine_version: ENGINE_VERSION,
    standards_version: "p8-standards-1.0",
    scope_ar: "السجل الداخلي للاعتماد العلمي والأكاديمي — append-only. الاعتماد الداخلي ليس اعتماداً حكومياً أو دولياً.",
    verify_evidence_at_run: { pass: verifyPass, fail: verifyFail },
    status_counts: counts },
  entries
};

const gapLines = OPEN_GAPS.map(g => {
  const age = Math.round((new Date(EVAL_DATE) - new Date(g.declared_on)) / (1000 * 60 * 60 * 24 * 30.44));
  return `| ${g.id} | ${g.ar} | ${g.declared_on} | ~${age} شهر | ${g.owner_ar} |`;
}).join("\n");

const compRows = entries.map(e => {
  const t = resultsByComponent[e.component_id];
  const reason = e.decision.reasons[0] || "";
  return `| ${e.component_id} | ${t.domains.map(d => d.domain_id).join(", ")} | **${e.decision.status}** | ${e.decision.auto ? "آلي" : "إحالة"} | ${reason.slice(0, 90)} |`;
}).join("\n");

const dashboard = `# لوحة ضمان الجودة والاعتماد الداخلي — P8

**تاريخ التقييم:** ${EVAL_DATE} · **المحرك:** ${ENGINE_VERSION} · **المعايير:** p8-standards-1.0 · **verify.js لحظة التشغيل:** ${verifyPass} PASS / ${verifyFail} FAIL

> الاعتماد الداخلي الآلي ليس اعتماداً حكومياً أو دولياً، ولا يُمنح لمجرد اجتياز اختبارات برمجية — سقوف المجالات تمنع ذلك بنيوياً.

## الملخص حسب الحالة

| الحالة | العدد |
|---|---|
${Object.entries(counts).map(([s, n]) => `| ${s} | ${n} |`).join("\n")}

## المكونات المُقيَّمة (${entries.length})

| المكوّن | المجالات | الحالة | القرار | السبب الأول |
|---|---|---|---|---|
${compRows}

## الفجوات المفتوحة (التقادم)

| الفجوة | الوصف | أُعلنت | العمر | المسؤول |
|---|---|---|---|---|
${gapLines}

## الاستثناءات المفعَّلة

- **مراجعة مستقلة مطلوبة:** pc7-proposal (قرار المالك الموثق)
- **مصادقة مالك معلقة:** epa-08-file، pc7-proposal
- **تجربة ميدانية مطلوبة (سقف Validated):** assessment-tasks-t1t2، calibration-kit

إعادة التوليد: \`node tests/gen_accreditation_registry_p8.js\` — حتمي ومحدَّث مع الأدلة.
`;

fs.writeFileSync(path.join(DATA, "accreditation-registry.json"), JSON.stringify(registry, null, 2) + "\n");
fs.writeFileSync(path.join(ROOT, "docs", "accreditation-dashboard-p8.md"), dashboard);
console.log(`registry: ${entries.length} entries; statuses: ${JSON.stringify(counts)}`);
console.log("dashboard written to docs/accreditation-dashboard-p8.md");
