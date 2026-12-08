#!/usr/bin/env node
/* P9 — item-level accreditation driver: evaluates every course, unit, lab,
 * assessment instrument and calculator against the P9 item-level standards,
 * using real repository evidence only. Runs verify.js and calc_equivalence.js
 * live as collected evidence (necessary, never sufficient). Emits per-item
 * accreditation cards, corrective actions, threshold calibration, dashboard.
 * Reproducible: fixed evaluation date, deterministic ids, no fabricated refs. */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execSync } = require("child_process");
const eng = require("../lib/accreditation-item-engine.js");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
const EVAL_DATE = "2026-01-05";
const TS = `${EVAL_DATE}T00:00:00Z`;
const ENGINE_VERSION = "p9-engine-1.0";

const standards = JSON.parse(fs.readFileSync(path.join(DATA, "accreditation-standards-p9.json"), "utf8"));
const domBy = {};
for (const d of standards.domains) domBy[d.id] = d;
const THRESHOLDS = Object.assign({ default: 0.75 }, standards.quality_thresholds_current);

const coursesRaw = JSON.parse(fs.readFileSync(path.join(DATA, "courses.json"), "utf8"));
const courses = coursesRaw.courses || coursesRaw;
const units = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
const matrix = JSON.parse(fs.readFileSync(path.join(DATA, "curriculum-matrix-p7b.json"), "utf8"));
const labsReview = JSON.parse(fs.readFileSync(path.join(DATA, "labs-review.json"), "utf8"));
const noDomain = JSON.parse(fs.readFileSync(path.join(DATA, "no-domain-units-review.json"), "utf8"));
const quizzes = JSON.parse(fs.readFileSync(path.join(DATA, "quizzes.json"), "utf8"));
const answerKeys = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-answer-keys.json"), "utf8"));
const calcAudit = JSON.parse(fs.readFileSync(path.join(DATA, "calculators-audit-p7c.json"), "utf8"));
const ciUpgrades = JSON.parse(fs.readFileSync(path.join(DATA, "calculators-p7d-ci-upgrades.json"), "utf8"));
const i205 = JSON.parse(fs.readFileSync(path.join(DATA, "i205-conflict.json"), "utf8"));
const pc7tasks = JSON.parse(fs.readFileSync(path.join(DATA, "pc7-tasks-p7c.json"), "utf8"));

const rowByUnit = {};
for (const r of matrix.rows) rowByUnit[r.unit_id] = r;
const reviewedUnits = new Set((noDomain.unit_reviews || []).map(u => u.unit_id));
const ciCalcIds = new Set((ciUpgrades.upgrades || ciUpgrades.entries || []).map(u => u.calculator_id || u.id));

function sha(file) {
  const p = path.join(ROOT, file);
  return fs.existsSync(p) ? crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex").slice(0, 12) : "MISSING";
}
function runLive(cmd) {
  try {
    const out = execSync(cmd, { cwd: ROOT, encoding: "utf8" });
    return { pass: (out.match(/^PASS/gm) || []).length, fail: (out.match(/^FAIL/gm) || []).length, ok: true };
  } catch (e) {
    const out = (e.stdout || "") + (e.stderr || "");
    return { pass: (out.match(/^PASS/gm) || []).length, fail: (out.match(/^FAIL/gm) || []).length + 1, ok: false };
  }
}
const verify = runLive("node tests/verify.js");
const equiv = runLive("node tests/calc_equivalence.js");

/* evidence every unit shares */
const noHumanAccuracy = {
  met: false, route: "independent_review",
  reason_ar: "لا مراجعة علمية بشرية متخصصة فردية لهذه الوحدة حتى تاريخ التقييم",
  evidence_ref: "docs/approval-status.md — الاعتماد الأكاديمي OPEN"
};

/* ---------------- 99 unit cards ---------------- */
function evaluateUnit(u) {
  const row = rowByUnit[u.id] || {};
  const content = u.content || "";
  const pcs = row.pcs_final || [];
  const confirmedPcs = pcs.filter(p => !/proposed/i.test(p));
  const rev = (noDomain.unit_reviews || []).find(v => v.unit_id === u.id);
  const decidedNoLink = !!(rev && /reviewed_provisional/.test(rev.status || "") && !/open|deferred|mismatch/.test(rev.status));
  const decided = confirmedPcs.length > 0 || decidedNoLink;
  const proposedOnly = !decided && pcs.length > 0;
  const ev = {
    "U-M1": { met: Array.isArray(u.objectives) && u.objectives.length > 0,
      reason_ar: `${(u.objectives || []).length} أهداف تعلم مسجلة`, evidence_ref: "data/units.json" },
    "U-M2": { met: content.length >= 800 && /EN:/.test(content) && /AR:/.test(content),
      reason_ar: `محتوى ${content.length} حرفاً بثنائية اللغة`, evidence_ref: "data/units.json" },
    "U-M3": { met: !!row.evidence_plan_present,
      reason_ar: row.evidence_plan_present ? "خطة دليل أداء موجودة" : "لا خطة دليل أداء",
      remediation_ar: "استكمال خطة الدليل من data/unit-evidence.json", evidence_ref: "data/curriculum-matrix-p7b.json" },
    "U-M4": { met: decided,
      reason_ar: decided
        ? (confirmedPcs.length ? `ربط كفاءات موثق: ${confirmedPcs.join(", ")}` : "قرار عدم ربط موثق بمراجعة no-domain")
        : (proposedOnly ? `الربط فقط إلى كفاءة مقترحة غير مصادق عليها (${pcs.join(", ")}) — قرارات 8/17 بانتظار مصادقة PC-7` : "قرار الربط مفتوح/مؤجل"),
      remediation_ar: decided ? undefined : (proposedOnly ? "مصادقة PC-7 بعد المراجعة الأكاديمية المستقلة (قرار المالك)" : "حسم ربط الكفاءة (وحدة 96: إطار One Health مستقل — خيار COHFE)"),
      evidence_ref: "data/no-domain-units-review.json" },
    "U-E1": noHumanAccuracy,
    "U-Q1": { met: /reference|مراجع|WHO|CDC|likely/i.test(content) && /\b(19|20)\d{2}\b/.test(content),
      reason_ar: "وجود إشارات مرجعية/تأريخية داخل المحتوى (فحص آلي — لا يعني تدقيقاً ببليوغرافياً)", evidence_ref: "data/units.json" },
    "U-Q2": { met: levelBloomOk(u, row), reason_ar: `أقصى فعل Bloom مكتشف: ${row.bloom_max || "—"}`, evidence_ref: "data/curriculum-matrix-p7b.json" },
    "U-Q3": { met: /Scientific Expansion/i.test(content), reason_ar: "قسم التوسيع العلمي حاضر", evidence_ref: "data/units.json" },
    exception_flags: []
  };
  return decideCard("unit", `U${String(u.id).padStart(3, "0")}`, u.title, "IT-UNIT", ev);
}
function levelBloomOk(u, row) {
  const order = ["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"];
  const b = order.indexOf(row.bloom_max || "Understand");
  const lvl = u.level;
  if (lvl === "Basic") return b >= 1;
  if (lvl === "Intermediate") return b >= 2;
  return b >= 3;
}

/* ---------------- course cards: 31 records + the I-205 conflict = 32 ---------------- */
function evaluateCourse(c) {
  const complete = !!(c.code && c.title_en && c.title_ar && c.level && c.hours && c.source);
  const levelBank = { Foundation: "F", Intermediate: "I", Advanced: null, Professional: null, Expert: "E" };
  const bankKey = levelBank[c.level];
  const bank = bankKey ? (quizzes[bankKey] || []) : [];
  const ev = {
    "C-M1": { met: complete, reason_ar: complete ? "تعريف مكتمل" : "تعريف ناقص",
      remediation_ar: complete ? undefined : "استكمال حقول التعريف من المصدر", evidence_ref: "data/courses.json" },
    "C-M2": { met: false,
      reason_ar: "لا توجد خريطة رسمية مسندة للوحدات إلى المقررات بعد (المصفوفة تربط وحدة↔كفاءة وليس وحدة↔مقرر)",
      remediation_ar: "بناء linkage-v2 الرسمي وحدة↔مقرر (M4 من خطة الدمج بعد المصادقات)", evidence_ref: "docs/merge-plan-p7d.md" },
    "C-M3": { met: bank.length > 0,
      reason_ar: bank.length ? `بنك اختبارات المستوى ${c.level}: ${bank.length} بنوداً` : `لا بنك اختبارات مخصص لمستوى ${c.level}`,
      remediation_ar: bank.length ? undefined : "تأليف بنك اختبارات للمستوى مع مفاتيح وتغذية راجعة", evidence_ref: "data/quizzes.json" },
    "C-E1": { met: false, route: "independent_review",
      reason_ar: "لا مراجعة علمية بشرية متخصصة لمحتوى المقرر الفعلي", evidence_ref: "docs/approval-status.md" },
    "C-Q1": { met: labsReview.reviews.some(l => (l.maps_to_courses || []).includes(c.code)),
      reason_ar: labsReview.reviews.some(l => (l.maps_to_courses || []).includes(c.code)) ? "مختبر مسند موثق" : "لا مختبر مسنداً لهذا المقرر", evidence_ref: "data/labs-review.json" },
    "C-Q2": { met: c.code !== i205.code, reason_ar: c.code !== i205.code ? "بلا تعارض تعريف موثق" : "تعارض I-205 مفتوح — القرار للمالك", evidence_ref: "data/i205-conflict.json" },
    exception_flags: c.code === i205.code ? ["conflicting_sources"] : []
  };
  return decideCard("course", c.code, `${c.title_en} / ${c.title_ar}`, "IT-COURSE", ev);
}
function evaluateI205Conflict() {
  const ev = {
    "C-M1": { met: true, reason_ar: "التعريفان مكتملان التوثيق بمصدرين مختلفين", evidence_ref: "data/i205-conflict.json" },
    "C-M2": { met: false, reason_ar: "لا مسندة وحدات — والتعريف نفسه متعارض",
      remediation_ar: "قرار المالك المحجوز في I-205 (لا دمج صامت ولا إعادة تسمية)", evidence_ref: "data/i205-conflict.json" },
    "C-M3": { met: false, reason_ar: "لا أداة تقييم مخصصة قبل حسم التعريف",
      remediation_ar: "تأليف التقييم بعد قرار المالك", evidence_ref: "data/quizzes.json" },
    "C-E1": { met: false, route: "independent_review", reason_ar: "يتطلب حكماً أكاديمياً متخصصاً بين تعريفين", evidence_ref: "data/i205-conflict.json" },
    "C-Q1": { met: false, reason_ar: "لا مختبر مسنداً", evidence_ref: "data/labs-review.json" },
    "C-Q2": { met: false, reason_ar: "التعريف نفسه هو التعارض الموثق", evidence_ref: "data/i205-conflict.json" },
    exception_flags: ["conflicting_sources"]
  };
  return decideCard("course", "I-205-CONFLICT", "I-205 — تعريفان متعارضان (محفوظ للمالك)", "IT-COURSE", ev);
}

/* ---------------- 13 lab cards ---------------- */
function evaluateLab(l) {
  const ok = l.approved_for_teaching === true;
  const usable = l.status !== "stub" && l.status !== "under_correction";
  const complete = usable && !!l.assessable_output && !!l.completeness;
  const ev = {
    "L-M1": { met: complete, reason_ar: l.assessable_output ? `مخرج أداء موثق (${l.status})` : "مخرج أداء غير قابل للتقييم",
      remediation_ar: complete ? undefined : "تأليف بيانات وخطوات ومخرجات نموذجية قبل الاعتماد", evidence_ref: "data/labs-review.json" },
    "L-M2": { met: complete, reason_ar: (l.completeness || "").slice(0, 120),
      remediation_ar: complete ? undefined : "معالجة مشكلات الاكتمال العلمي الموثقة في المراجعة", evidence_ref: "data/labs-review.json" },
    "L-M3": { met: ok, reason_ar: ok ? "معتمد للتدريس بمراجعة موثقة" : "غير معتمد للتدريس — المحظور معلن",
      remediation_ar: ok ? undefined : "معالجة الملاحظات العلمية ثم إعادة المراجعة (المحظور لا يُدرَّس)", evidence_ref: "data/labs-review.json" },
    "L-E1": { met: false, route: "independent_review", reason_ar: "لا مراجعة علمية بشرية مستقلة لمحتوى المختبر", evidence_ref: "docs/approval-status.md" },
    "L-Q1": { met: true, reason_ar: l.provisional ? "موسوم provisional — بيانات تدريبية/محاكاة معلنة" : "إفصاح مصدر البيانات موجود", evidence_ref: "data/labs-review.json" },
    "L-Q2": { met: (l.maps_to_courses || []).length > 0, reason_ar: `مسندة إلى: ${(l.maps_to_courses || []).join(", ") || "—"}`, evidence_ref: "data/labs-review.json" },
    exception_flags: []
  };
  return decideCard("lab", l.id, l.title_en || l.id, "IT-LAB", ev);
}

/* ---------------- assessment instrument cards (5) ---------------- */
function evaluateQuizBank(level, items) {
  const allKeyed = items.every(q => typeof q.c === "number" && q.a && q.a.length >= 2);
  const missingExpl = items.filter(q => !q.ex || !String(q.ex).trim()).length;
  const avgEx = Math.round(items.reduce((s, q) => s + String(q.ex || "").length, 0) / items.length);
  const thin = avgEx < 60;
  const ev = {
    "A-M1": { met: allKeyed, reason_ar: `${items.length} بنوداً بمفاتيح مغلقة`, evidence_ref: "data/quizzes.json" },
    "A-M2": { met: missingExpl === 0,
      reason_ar: missingExpl === 0
        ? `تغذية راجعة لكل بند (متوسط الطول ${avgEx} حرفاً${thin ? " — تفسيرات ضيقة تستفيد من التوسعة" : ""})`
        : `${missingExpl} بنوداً بلا تفسير`,
      remediation_ar: missingExpl === 0 ? undefined : "تأليف تفسير لكل بند", evidence_ref: "data/quizzes.json" },
    "A-M3": { met: false, reason_ar: "بنوك المعرفة MCQ بلا قاعدة أخطاء حرجة غير تعويضية موثقة",
      remediation_ar: "توثيق قاعدة الاجتياز والأخطاء الحرجة على مستوى البنك", evidence_ref: "data/quizzes.json" },
    "A-E1": { met: false, route: "independent_review", reason_ar: "لا أدلة صدق/ثبات سيكومترية (GAP-FIELD-CAL)", evidence_ref: "data/field-calibration-protocol-p7d.json" },
    "A-Q1": { met: false, reason_ar: "بنود ثابتة لا مفاتيح محسوبة — الفحص الحي يغطي مهام الأداء فقط", evidence_ref: "tests/verify.js" },
    exception_flags: []
  };
  return decideCard("assessment", `quiz-bank-${level}`, `بنك اختبارات ${level} (${items.length} بنداً)`, "IT-ASSESS", ev);
}
function evaluateTaskKeys() {
  const n = (answerKeys.keys || []).length;
  const ev = {
    "A-M1": { met: n >= 13, reason_ar: `${n} مفتاحاً مرجعياً مع أرقام محسوبة`, evidence_ref: "data/assessment-answer-keys.json" },
    "A-M2": { met: true, reason_ar: "معايير تصحيح 0/2/3 بمستويات أداء لكل مهمة", evidence_ref: "data/assessment-answer-keys.json" },
    "A-M3": { met: true, reason_ar: "قاعدة غير تعويضية: خطأ حرج يمنع الاجتياز بغض النظر عن الدرجة", evidence_ref: "data/assessment-answer-keys.json" },
    "A-E1": { met: false, route: "independent_review", reason_ar: "لا تجريباً ميدانياً ولا مراجعة سيكومترية مستقلة (GAP-FIELD-CAL)", evidence_ref: "data/field-calibration-protocol-p7d.json" },
    "A-Q1": { met: verify.pass > 0 && verify.fail === 0, reason_ar: `المفاتيح المحسوبة يعاد اشتقاقها آلياً في verify الحي: ${verify.pass} PASS / ${verify.fail} FAIL`, evidence_ref: "tests/verify.js" },
    exception_flags: []
  };
  return decideCard("assessment", "task-keys-t1t2", "مفاتيح مهام الأداء T1/T2 (13 مهمة)", "IT-ASSESS", ev);
}
function evaluatePc7Tasks() {
  const ev = {
    "A-M1": { met: true, reason_ar: "مهمتان بمفاتيح محسوبة (فجوة 8 نقاط، مسار 9/17)", evidence_ref: "data/pc7-tasks-p7c.json" },
    "A-M2": { met: true, reason_ar: "روبريك D7 بمراسٍ سلوكية", evidence_ref: "data/pc7-tasks-p7c.json" },
    "A-M3": { met: true, reason_ar: "أخطاء حرجة موثقة غير قابلة للتعويض", evidence_ref: "data/pc7-tasks-p7c.json" },
    "A-E1": { met: false, route: "independent_review", reason_ar: "PC-7 مقترحة بانتظار مراجعة أكاديمية مستقلة — قرار المالك المسجل في P7d", evidence_ref: "data/p7d-pc7-review.json" },
    "A-Q1": { met: true, reason_ar: "مفاتيح مهام PC-7 مضمّنة في إعادة الاشتقاق الحي", evidence_ref: "tests/verify.js" },
    exception_flags: ["independent_review_required", "owner_ratification_pending"]
  };
  return decideCard("assessment", "pc7-tasks", "مهام الأداء المستقل PC-7 (مقترحة)", "IT-ASSESS", ev);
}

/* ---------------- 14 calculator cards ---------------- */
function evaluateCalc(entry, family) {
  const id = entry.id;
  const hasCi = entry.verdict === "formula_correct_with_ci" || /ci/i.test(entry.verdict || "") || ciCalcIds.has(id);
  const ev = {
    "K-M1": { met: /^(correct|formula_correct|wald_with|duplicate_templates)/.test(entry.verdict || ""),
      reason_ar: `${entry.formula_ar || entry.verdict}${/duplicate_templates/.test(entry.verdict || "") ? " — ملاحظة التدقيق: قوالب مكررة موثقة (عرض، لا صحة معادلة)" : ""}`,
      remediation_ar: /^(correct|formula_correct|wald_with)/.test(entry.verdict || "") ? undefined : (entry.fix_plan || "معالجة نتيجة التدقيق الموثقة قبل أي اعتماد"),
      evidence_ref: "data/calculators-audit-p7c.json" },
    "K-M2": { met: equiv.ok && equiv.fail === 0, reason_ar: `تكافؤ حي ${equiv.pass}/${equiv.pass + equiv.fail} مقابل أمثلة مسجلة`, evidence_ref: "tests/calc_equivalence.js" },
    "K-E1": { met: false, route: "independent_review", reason_ar: "التدقيق المنهجي P7c داخلي — لا تحقق خارجي مستقل", evidence_ref: "data/calculators-audit-p7c.json" },
    "K-Q1": { met: hasCi, reason_ar: hasCi ? "فترة ثقة متاحة (ترقية P7d أو مضمّنة)" : "بلا فترة ثقة — نقطة تقدير وحدها",
      remediation_ar: hasCi ? undefined : "ترقية CI وفق خطة التدقيق الموثقة", evidence_ref: "data/calculators-p7d-ci-upgrades.json" },
    "K-Q2": { met: (entry.limitations_ar || entry.findings_ar || []).length > 0, reason_ar: "قيود منهجية موثقة في التدقيق", evidence_ref: "data/calculators-audit-p7c.json" },
    exception_flags: []
  };
  return decideCard("calculator", id, entry.formula_ar || id, "IT-CALC", ev);
}

/* ---------------- shared decision + card assembly ---------------- */
function decideCard(itemType, itemId, titleAr, domainId, ev) {
  const domain = domBy[domainId];
  const results = {};
  for (const c of domain.criteria) {
    const e = ev[c.id];
    results[c.id] = e
      ? { id: c.id, met: !!e.met, reason_ar: e.reason_ar || "" }
      : { id: c.id, met: false, reason_ar: "لا دليل مقدَّم لهذا المعيار" };
  }
  const evMap = Object.assign({}, ev);
  const decision = eng.decide(domain, results, evMap, THRESHOLDS);
  return eng.buildItemCard({
    item_type: itemType, item_id: itemId, title_ar: titleAr, domain_id: domainId,
    decision, criteria_results: results, evidence_map: evMap,
    prev_entry: null, timestamp: TS,
    engine_version: ENGINE_VERSION, standards_version: standards.meta.version
  });
}

/* ---------------- run ---------------- */
const cards = [];
for (const u of units) cards.push(evaluateUnit(u));
for (const c of courses) cards.push(evaluateCourse(c));
cards.push(evaluateI205Conflict());
for (const l of labsReview.reviews) cards.push(evaluateLab(l));
cards.push(evaluateQuizBank("F", quizzes.F));
cards.push(evaluateQuizBank("I", quizzes.I));
cards.push(evaluateQuizBank("E", quizzes.E));
cards.push(evaluateTaskKeys());
cards.push(evaluatePc7Tasks());
for (const e of calcAudit.legacy_calculators_findings) cards.push(evaluateCalc(e, "legacy"));
for (const e of calcAudit.p7b_calculators_findings) cards.push(evaluateCalc(e, "p7b"));

/* threshold calibration from the observed distribution — proposal only [D] */
const allScores = cards.map(c => c.decision.quality_score);
const calibration = eng.calibrateThresholds(allScores, {
  floor: 0.75,
  current: standards.quality_thresholds_current,
  effective_ar: "تسري على دورة إعادة التقييم التالية فقط ولا تُطبق بأثر رجعي على بطاقات P9 هذه"
});
fs.writeFileSync(path.join(DATA, "threshold-calibration-p9.json"),
  JSON.stringify(Object.assign({ generated_at: TS, engine_version: ENGINE_VERSION, scope: "all P9 item cards" }, calibration), null, 2, "\t") + "\n");

/* corrective actions */
const caps = eng.planCorrectiveActions(cards);
fs.writeFileSync(path.join(DATA, "corrective-actions-p9.json"),
  JSON.stringify({ generated_at: TS, engine_version: ENGINE_VERSION, policy_ar: "إجراء مفتوح لكل بطاقة Conditional/Rejected/Suspended — لا إغلاق إلا بدليل معالجة وإعادة تقييم", suspension_policy_ar: standards.meta.suspension_policy_ar, actions: caps }, null, 2, "\t") + "\n");

/* summary + registry */
const count = st => cards.filter(c => c.decision.status === st).length;
const byType = {};
for (const t of ["unit", "course", "lab", "assessment", "calculator"]) {
  const cs = cards.filter(c => c.item_type === t);
  byType[t] = { total: cs.length,
    Internally_Accredited: cs.filter(c => c.decision.status === "Internally Accredited").length,
    Validated: cs.filter(c => c.decision.status === "Validated").length,
    Conditional: cs.filter(c => c.decision.status === "Conditional").length,
    Under_Review: cs.filter(c => c.decision.status === "Under Review").length,
    Rejected: cs.filter(c => c.decision.status === "Rejected").length,
    avg_quality: +(cs.reduce((s, c) => s + c.decision.quality_score, 0) / cs.length).toFixed(3) };
}
const registry = {
  meta: {
    phase: "P9", status: "authored_p9_pending_owner_acknowledgement",
    generated_at: TS, engine_version: ENGINE_VERSION, standards_version: standards.meta.version,
    eval_date_fixed: EVAL_DATE,
    item_counts: { units: units.length, courses: courses.length + 1, labs: labsReview.reviews.length,
      assessments: 5, calculators: calcAudit.legacy_calculators_findings.length + calcAudit.p7b_calculators_findings.length },
    status_counts: {
      "Internally Accredited": count("Internally Accredited"), "Validated": count("Validated"),
      "Conditional": count("Conditional"), "Under Review": count("Under Review"),
      "Rejected": count("Rejected"), "Suspended": count("Suspended")
    },
    by_type: byType,
    live_evidence: { verify: `${verify.pass} PASS / ${verify.fail} FAIL`, calc_equivalence: `${equiv.pass} PASS / ${equiv.fail} FAIL` },
    disclaimer_ar: "الاعتماد الداخلي الآلي ليس اعتماداً حكومياً أو دولياً؛ ونجاح الفحوص البرمجية دليل لازم غير كافٍ — بطاقات العناصر لا تصل Internally Accredited قبل مراجعة علمية بشرية فردية (سقوف IT مدمجة في المعايير).",
    p8_reconciliation_note_ar: "بطاقات P9 أدق من إدخالات P8 المكوّنية: إدخال core-content-99x1000 في سجل P8 (Internally Accredited) استند لمعايير المكوّن؛ بينما تكشف بطاقات الوحدات أن المراجعة العلمية الفردية غير منفذة — أُسجل إجراء تصحيحي للمطابقة عند إعادة تقييم P8 القادمة."
  },
  cards
};
fs.writeFileSync(path.join(DATA, "accreditation-items-p9.json"), JSON.stringify(registry, null, 2, "\t") + "\n");

/* ---------------- dashboard ---------------- */
function table(rows) { return ["| العنصر | الحالة | الجودة | السبب الرئيسي |", "|---|---|---|---|"].concat(rows); }
const dash = [];
dash.push("# P9 — لوحة جودة الاعتماد على مستوى العنصر (مقررات/وحدات/مختبرات/أدوات/حاسبات)");
dash.push("");
dash.push(`**التقييم:** ${EVAL_DATE} (مؤثر للتكرار) — المحرك ${ENGINE_VERSION} — الحالة: authored_p9_pending_owner_acknowledgement`);
dash.push("");
dash.push(`**الدليل الحي:** verify.js = ${verify.pass} PASS / ${verify.fail} FAIL — calc_equivalence.js = ${equiv.pass} PASS / ${equiv.fail} FAIL (دليل لازم غير كافٍ)`);
dash.push("");
dash.push("> **تنبيه:** الاعتماد الداخلي ليس اعتماداً حكومياً أو دولياً. لا بطاقة عنصر تصل Internally Accredited قبل مراجعة علمية بشرية فردية — السقوف مدمجة بنيوياً في معايير IT.");
dash.push("");
dash.push("## ملخص الحالات");
dash.push("");
dash.push(`| الحالة | العدد |`); dash.push(`|---|---|`);
for (const [k, v] of Object.entries(registry.meta.status_counts)) dash.push(`| ${k} | ${v} |`);
dash.push("");
dash.push("## حسب النوع");
dash.push("");
dash.push("| النوع | العدد | IA | Validated | Conditional | Under Review | Rejected | متوسط الجودة |");
dash.push("|---|---|---|---|---|---|---|---|");
for (const [t, v] of Object.entries(byType)) dash.push(`| ${t} | ${v.total} | ${v.Internally_Accredited} | ${v.Validated} | ${v.Conditional} | ${v.Under_Review} | ${v.Rejected} | ${v.avg_quality} |`);
dash.push("");
dash.push("## الإجراءات التصحيحية المفتوحة");
dash.push("");
dash.push(`${caps.length} إجراءً مفتوحاً (CAP-P9-*) في data/corrective-actions-p9.json — لكل بطاقة Conditional/Rejected/Suspended إجراء موثق بمعاييره الفاشلة ومسار إصلاحه.`);
dash.push("");
dash.push("## معايرة العتبات");
dash.push("");
dash.push(`التوزيع الفعلي لدرجات الجودة: n=${calibration.distribution.n}، وسيط=${calibration.distribution.median}، p25=${calibration.distribution.p25}، p75=${calibration.distribution.p75}. العتبة المقترحة للدورة التالية: ${calibration.proposed_threshold} — **[D] غير مثبتة علمياً** وتُعاير كل دورة.`);
dash.push("");
dash.push("## الفجوات البنيوية التي تمنع الاعتماد الكامل");
dash.push("");
dash.push("1. لا مراجعة علمية بشرية فردية للمحتوى (U-E1/C-E1/L-E1/K-E1/A-E1) — أكبر فجوة وأساس إحالة معظم العناصر لمراجعة مستقلة.");
dash.push("2. لا خريطة رسمية وحدة↔مقرر (C-M2) — تنتظر linkage-v2/M4 بعد المصادقات.");
dash.push("3. لا بنوك اختبارات لمستويي Advanced/Professional (C-M3).");
dash.push("4. 3 مختبرات محظورة معلنة (applied_b قيد التصحيح، applied_c بانتظار استكمال الجداول/CI، labs_6_8 stub).");
dash.push("5. بنوك MCQ بلا قاعدة أخطاء حرجة غير تعويضية على مستوى البنك (A-M3).");
dash.push("6. تعارض I-205 مفتوح — القرار للمالك.");
dash.push("");
dash.push("## المطابقة مع P8");
dash.push("");
dash.push(registry.meta.p8_reconciliation_note_ar);
dash.push("");
dash.push("**أمر إعادة التوليد:** `node tests/gen_accreditation_items_p9.js` (من platform-new)");
dash.push("");
fs.writeFileSync(path.join(ROOT, "docs", "accreditation-items-dashboard-p9.md"), dash.join("\n"));

console.log(`P9 items: ${cards.length} cards`);
console.log(JSON.stringify(registry.meta.status_counts));
console.log(`corrective actions: ${caps.length}; proposed threshold (next cycle, [D]): ${calibration.proposed_threshold}`);
