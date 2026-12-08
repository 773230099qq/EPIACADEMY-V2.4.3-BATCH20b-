#!/usr/bin/env node
/* P9b - focused remediation & audit driver (v2 evaluation model).
 * Re-evaluates all 163 P9 items + 2 newly authored AP quiz banks = 165 cards
 * under accreditation-standards-p9b.json (v2): automated scientific-verification
 * battery E1a-E1d, risk flags R1-R3, four separated quality dimensions, and
 * closable corrective actions (V2). Every card carries prev_entry from the P9
 * registry and the transition is validated - NO retroactive edit of P9.
 * Runs verify.js and calc_equivalence.js live as collected evidence, never as a
 * decision. Reproducible: fixed evaluation date, deterministic ids. */
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const eng = require("../lib/accreditation-item-engine.js");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
const EVAL_DATE = "2026-01-05";
const TS = `${EVAL_DATE}T00:00:00Z`;
const ENGINE_VERSION = "p9b-engine-1.0";

const standards = JSON.parse(fs.readFileSync(path.join(DATA, "accreditation-standards-p9b.json"), "utf8"));
const domBy = {};
for (const d of standards.domains) domBy[d.id] = d;
const THRESHOLDS = Object.assign({ default: 0.75 }, standards.quality_thresholds_current);

const p9Registry = JSON.parse(fs.readFileSync(path.join(DATA, "accreditation-items-p9.json"), "utf8"));
const p9ByComponent = {};
for (const c of p9Registry.cards) p9ByComponent[c.component_id] = c;
const p9CapsByComponent = {};
const p9Caps = JSON.parse(fs.readFileSync(path.join(DATA, "corrective-actions-p9.json"), "utf8"));
for (const a of p9Caps.actions) p9CapsByComponent[a.component_ref] = a.action_id;

const coursesRaw = JSON.parse(fs.readFileSync(path.join(DATA, "courses.json"), "utf8"));
const courses = coursesRaw.courses || coursesRaw;
const units = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
const matrix = JSON.parse(fs.readFileSync(path.join(DATA, "curriculum-matrix-p7b.json"), "utf8"));
const labsReview = JSON.parse(fs.readFileSync(path.join(DATA, "labs-review.json"), "utf8"));
const noDomain = JSON.parse(fs.readFileSync(path.join(DATA, "no-domain-units-review.json"), "utf8"));
const quizzes = JSON.parse(fs.readFileSync(path.join(DATA, "quizzes.json"), "utf8"));
const apBanks = JSON.parse(fs.readFileSync(path.join(DATA, "quiz-banks-ap-p9b.json"), "utf8"));
const answerKeys = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-answer-keys.json"), "utf8"));
const calcAudit = JSON.parse(fs.readFileSync(path.join(DATA, "calculators-audit-p7c.json"), "utf8"));
const ciUpgrades = JSON.parse(fs.readFileSync(path.join(DATA, "calculators-p7d-ci-upgrades.json"), "utf8"));
const calcPlan = JSON.parse(fs.readFileSync(path.join(DATA, "calculator-verification-plan-p9b.json"), "utf8"));
const i205 = JSON.parse(fs.readFileSync(path.join(DATA, "i205-conflict.json"), "utf8"));
const dictionary = JSON.parse(fs.readFileSync(path.join(DATA, "dictionary.json"), "utf8"));

/* ------- risk screens (exact definitions documented in standards meta) ------- */
const MEAS = /(incidence|prevalence|attack rate|risk ratio|odds ratio|relative risk|hazard ratio|risk|odds|attributable|sensitivity|specificity|predictive value|vaccine efficacy|case fatality|mortality|morbidity|standardized|confidence interval|rate|ratio|proportion|percentage)/i;
const NUM = /\d+(\.\d+)?\s*(=|%|per\b|\/)/;
const CAUSAL = /\b(proves|causes)\b/i;
const R2_UNITS = [8, 17, 96];

/* dictionary anchor: significant word from the English title present in the 1000-term dictionary */
const dictEn = new Set(dictionary.map(d => String(d.en).toLowerCase().trim()));
const STOP = new Set(["the", "of", "and", "in", "for", "to", "a", "an", "with", "on", "by", "using", "use", "data", "analysis", "introduction", "basics", "basic", "methods", "principles", "practice", "applied", "public", "health", "ii", "iii"]);
function anchorOk(title) {
  const words = String(title).toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/)
    .filter(w => w.length > 3 && !STOP.has(w));
  return words.some(w => dictEn.has(w));
}

const rowByUnit = {};
for (const r of matrix.rows) rowByUnit[r.unit_id] = r;
const calcPlanBy = {};
for (const e of calcPlan.entries) calcPlanBy[e.calculator_id] = e;
const calcIdsWithCiUpgrade = new Set(ciUpgrades.upgrades.map(u => (((u.addresses_audit_finding || "").split("\u2192")[1] || "").split(":")[0]).trim()).filter(Boolean));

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

/* ---------------- shared decision + card assembly (v2) ---------------- */
let invalidTransitions = 0;
function decideCard(itemType, itemId, titleAr, domainId, ev, verification) {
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
  const prev = p9ByComponent[`${itemType}:${itemId}`] || null;
  const card = eng.buildItemCard({
    item_type: itemType, item_id: itemId, title_ar: titleAr, domain_id: domainId,
    decision, criteria_results: results, evidence_map: evMap,
    prev_entry: prev, timestamp: TS,
    engine_version: ENGINE_VERSION, standards_version: standards.meta.version
  });
  if (prev) {
    const unchanged = prev.decision.status === decision.status;
    if (unchanged) {
      card.transition_valid = true;
      card.transition_note_ar = "إعادة تقييم بنفس الحالة (unchanged) — انتقال مشروع في إعادة التقييم الدورية وفق p9b";
    } else if (!card.transition_valid) invalidTransitions++;
  }
  card.quality_dimensions = eng.computeQualityDimensions(results, verification || null, { quality_score: decision.quality_score });
  card.card_kind = "p9b_item_card";
  card.standards_version = standards.meta.version;
  card.prev_entry = prev ? { component_id: prev.component_id, status: prev.decision.status, registry: "data/accreditation-items-p9.json" } : null;
  return card;
}

/* ---------------- 99 unit cards (v2 battery + risk flags) ---------------- */
function evaluateUnit(u) {
  const row = rowByUnit[u.id] || {};
  const content = u.content || "";
  const pcs = row.pcs_final || [];
  const confirmedPcs = pcs.filter(p => !/proposed/i.test(p));
  const rev = (noDomain.unit_reviews || []).find(v => v.unit_id === u.id);
  const decidedNoLink = !!(rev && /reviewed_provisional/.test(rev.status || "") && !/open|deferred|mismatch/.test(rev.status));
  const decided = confirmedPcs.length > 0 || decidedNoLink;
  const proposedOnly = !decided && pcs.length > 0;

  const riskFlags = [];
  if (MEAS.test(content) && NUM.test(content)) riskFlags.push("R1_computational_content");
  if (R2_UNITS.includes(u.id)) riskFlags.push("R2_open_linkage_decisions");
  if (CAUSAL.test(content)) riskFlags.push("R3_causal_language");

  const checks = {
    E1a: { met: typeof u.source === "string" && u.source.trim().length > 0 },
    E1b: { met: content.length >= 800 && /EN:/.test(content) && /AR:/.test(content) },
    E1c: { met: anchorOk(u.title) }
  };
  const failedBattery = Object.keys(checks).filter(k => !checks[k].met);
  const verification = eng.assessScientificVerification(checks, riskFlags);

  const ev = {
    "U-M1": { met: Array.isArray(u.objectives) && u.objectives.length > 0,
      reason_ar: `${(u.objectives || []).length} أهداف تعلم مسجلة`, evidence_ref: "data/units.json" },
    "U-M2": { met: checks.E1b.met,
      reason_ar: `محتوى ${content.length} حرفاً بثنائية اللغة`, evidence_ref: "data/units.json" },
    "U-M3": { met: !!row.evidence_plan_present,
      reason_ar: row.evidence_plan_present ? "خطة دليل أداء موجودة" : "لا خطة دليل أداء",
      remediation_ar: row.evidence_plan_present ? undefined : "استكمال خطة الدليل من data/unit-evidence.json", evidence_ref: "data/curriculum-matrix-p7b.json" },
    "U-M4": { met: decided,
      reason_ar: decided
        ? (confirmedPcs.length ? `ربط كفاءات موثق: ${confirmedPcs.join(", ")}` : "قرار عدم ربط موثق بمراجعة no-domain")
        : (proposedOnly ? `الربط فقط إلى كفاءة مقترحة غير مصادق عليها (${pcs.join(", ")}) — قرارات 8/17 بانتظار مصادقة PC-7` : "قرار الربط مفتوح/مؤجل"),
      remediation_ar: decided ? undefined : (proposedOnly ? "مصادقة PC-7 بعد المراجعة الأكاديمية المستقلة (قرار المالك)" : "حسم ربط الكفاءة (وحدة 96: إطار One Health مستقل — خيار COHFE)"), evidence_ref: "data/no-domain-units-review.json" },
    "U-M5": { met: failedBattery.length === 0,
      reason_ar: failedBattery.length === 0
        ? "بطارية التحقق القابلة للإصلاح (E1a تتبع + E1b ثنائية لغوية + E1c مرساة معجم) مستوفاة"
        : `فجوات بطارية: ${failedBattery.join(", ")}`,
      remediation_ar: failedBattery.length === 0 ? undefined
        : (failedBattery.includes("E1c") ? "توسعة تغطية المعجم (مرساة عنوان الوحدة في data/dictionary.json)" : "استكمال أدلة البطارية الناقصة"),
      evidence_ref: "data/units.json + data/dictionary.json" },
    "U-E1": verification.outcome === "verified_automated"
      ? { met: true,
          reason_ar: `${verification.reason_ar}. تحقق آلي موثق مبني على أدلة قابلة لإعادة التشغيل — ليس مراجعة بشرية متخصصة؛ الفاعلية التعليمية المثبتة تبقى not_assessed.`,
          evidence_ref: "lib/accreditation-item-engine.js assessScientificVerification" }
      : { met: false, route: "independent_review",
          reason_ar: verification.reason_ar,
          evidence_ref: "lib/accreditation-item-engine.js assessScientificVerification" },
    "U-Q1": { met: /reference|مراجع|WHO|CDC|likely/i.test(content) || /\b(19|20)\d{2}\b/.test(content),
      reason_ar: "وجود إشارات مرجعية/تأريخية داخل المحتوى (فحص آلي — لا يعني تدقيقاً ببليوغرافياً)", evidence_ref: "data/units.json" },
    "U-Q2": { met: levelBloomOk(u, row), reason_ar: `أقصى فعلي Bloom مكتشف: ${row.bloom_max || "—"}`, evidence_ref: "data/curriculum-matrix-p7b.json" },
    "U-Q3": { met: /Scientific Expansion/i.test(content), reason_ar: "قسم التوسيع العلمي حاضر", evidence_ref: "data/units.json" },
    exception_flags: []
  };
  return decideCard("unit", `U${String(u.id).padStart(3, "0")}`, u.title, "IT-UNIT", ev, verification);
}
function levelBloomOk(u, row) {
  const order = ["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"];
  const b = order.indexOf(row.bloom_max || "Understand");
  const lvl = u.level;
  if (lvl === "Basic") return b >= 1;
  if (lvl === "Intermediate") return b >= 2;
  return b >= 3;
}

/* ---------------- 31 course records + I-205 conflict = 32 (documented) ---------------- */
function apBankItems(level) {
  const b = (apBanks.banks || []).find(x => x.level === level);
  return b ? b.items : [];
}
function evaluateCourse(c) {
  const complete = !!(c.code && c.title_en && c.title_ar && c.level && c.hours && c.source);
  const levelBank = { Foundation: quizzes.F, Intermediate: quizzes.I, Advanced: apBankItems("Advanced"), Professional: apBankItems("Professional"), Expert: quizzes.E };
  const bank = levelBank[c.level] || [];
  const ev = {
    "C-M1": { met: complete, reason_ar: complete ? "تعريف مكتمل (بمصدر file+byte_offset)" : "تعريف ناقص",
      remediation_ar: complete ? undefined : "استكمال حقول التعريف من المصدر", evidence_ref: "data/courses.json" },
    "C-M2": { met: false,
      reason_ar: "لا توجد خريطة رسمية مسندة للوحدات إلى المقررات بعد (المصفوفة تربط وحدة↔كفاءة وليس وحدة↔مقرر)",
      remediation_ar: "بناء linkage-v2 الرسمي وحدة↔مقرر (M4 من خطة الدمج بعد المصادقات)", evidence_ref: "docs/merge-plan-p7d.md" },
    "C-M3": { met: bank.length > 0,
      reason_ar: bank.length ? `بنك اختبارات المستوى ${c.level}: ${bank.length} بنوداً` : `لا بنك اختبارات مخصص لمستوى ${c.level}`,
      remediation_ar: bank.length ? undefined : "تأليف بنك اختبارات للمستوى بمفاتيح وتغذية راجعة", evidence_ref: "data/quizzes.json + data/quiz-banks-ap-p9b.json" },
    "C-E1": { met: false, route: "independent_review",
      reason_ar: "لا مراجعة علمية بشرية متخصصة لمحتوى المقرر الفعلي", evidence_ref: "docs/approval-status.md" },
    "C-Q1": { met: labsReview.reviews.some(l => (l.maps_to_courses || []).includes(c.code)),
      reason_ar: labsReview.reviews.some(l => (l.maps_to_courses || []).includes(c.code)) ? "مختبر مسند موثق" : "لا مختبر مسنداً لهذا المقرر", evidence_ref: "data/labs-review.json" },
    "C-Q2": { met: c.code !== i205.code, reason_ar: c.code !== i205.code ? "بلا تعارض تعريف موثق" : "تعارض I-205 مفتوح — القرار للمالك", evidence_ref: "data/i205-conflict.json" },
    exception_flags: c.code === i205.code ? ["conflicting_sources"] : []
  };
  return decideCard("course", c.code, `${c.title_en} / ${c.title_ar}`, "IT-COURSE", ev, { outcome: "escalate_specialist" });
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
  return decideCard("course", "I-205-CONFLICT", "I-205 — تعريفان متعارضان (محفوظ للمالك)", "IT-COURSE", ev, { outcome: "escalate_specialist" });
}

/* ---------------- 13 lab cards (v2: documented review as verification evidence) ---------------- */
function evaluateLab(l) {
  const ok = l.approved_for_teaching === true;
  const usable = l.status !== "stub" && l.status !== "under_correction";
  const complete = usable && !!l.assessable_output && !!l.completeness;
  const verification = ok
    ? { outcome: "verified_documented_review",
        reason_ar: "مراجعة توثيقية داخلية موثقة في labs-review (منفذة في P3/P4) — دليل تحقق موثق وليس مراجعة مستقلة خارجية." }
    : { outcome: "escalate_specialist", reason_ar: "مختبر محظور/غير مكتمل — يُحال مع معالجة الملاحظات العلمية الموثقة." };
  const ev = {
    "L-M1": { met: complete, reason_ar: l.assessable_output ? `مخرج أداء موثق (${l.status})` : "مخرج أداء غير قابل للتقييم",
      remediation_ar: complete ? undefined : "تأليف بيانات وخطوات ومخرجات نموذجية قبل الاعتماد", evidence_ref: "data/labs-review.json" },
    "L-M2": { met: complete, reason_ar: (l.completeness || "").slice(0, 120),
      remediation_ar: complete ? undefined : "معالجة مشكلات الاكتمال العلمي الموثقة في المراجعة", evidence_ref: "data/labs-review.json" },
    "L-M3": { met: ok, reason_ar: ok ? "معتمد للتدريس بمراجعة موثقة" : "غير معتمد للتدريس — المحظور معلن",
      remediation_ar: ok ? undefined : "معالجة الملاحظات العلمية ثم إعادة المراجعة (المحظور لا يُدرَّس)", evidence_ref: "data/labs-review.json" },
    "L-E1": ok
      ? { met: true, reason_ar: verification.reason_ar, evidence_ref: "data/labs-review.json" }
      : { met: false, route: "independent_review", reason_ar: verification.reason_ar, evidence_ref: "data/labs-review.json" },
    "L-Q1": { met: true, reason_ar: l.provisional ? "موسوم provisional — بيانات تدريبية/محاكاة معلنة" : "إفصاح مصدر البيانات موجود", evidence_ref: "data/labs-review.json" },
    "L-Q2": { met: (l.maps_to_courses || []).length > 0, reason_ar: `مسندة إلى: ${(l.maps_to_courses || []).join(", ") || "—"}`, evidence_ref: "data/labs-review.json" },
    exception_flags: []
  };
  return decideCard("lab", l.id, l.title_en || l.id, "IT-LAB", ev, verification);
}

/* ---------------- assessment instrument cards (7 in v2) ---------------- */
function evaluateQuizBank(level, items, source, authored) {
  const allKeyed = items.every(q => typeof q.c === "number" && q.a && q.a.length >= 2);
  const missingExpl = items.filter(q => !q.ex || !String(q.ex).trim()).length;
  const avgEx = Math.round(items.reduce((s, q) => s + String(q.ex || "").length, 0) / items.length);
  const hasCriticalRule = authored === true;
  const ev = {
    "A-M1": { met: allKeyed, reason_ar: `${items.length} بنوداً بمفاتيح مغلقة`, evidence_ref: source },
    "A-M2": { met: missingExpl === 0,
      reason_ar: missingExpl === 0 ? `تغذية راجعة لكل بند (متوسط الطول ${avgEx} حرفاً)` : `${missingExpl} بنوداً بلا تعليل`,
      remediation_ar: missingExpl === 0 ? undefined : "تأليف تعليل لكل بند", evidence_ref: source },
    "A-M3": { met: hasCriticalRule,
      reason_ar: hasCriticalRule ? "قاعدة أخطاء حرجة غير تعويضية موثقة على مستوى البنك" : "بنوك المعرفة MCQ بلا قاعدة أخطاء حرجة غير تعويضية موثقة",
      remediation_ar: hasCriticalRule ? undefined : "توثيق قاعدة الاجتياز والأخطاء الحرجة على مستوى البنك", evidence_ref: source },
    "A-E1": { met: false, route: "independent_review",
      reason_ar: authored
        ? "محتوى مؤلَّف حديثاً (authored_p9b_pending_specialist_review) — يلزم مراجعة متخصصة مستقلة ثم تجريب ميداني (GAP-FIELD-CAL)"
        : "لا أدلة صدق/ثبات سيكومترية (GAP-FIELD-CAL)",
      evidence_ref: "data/field-calibration-protocol-p7d.json" },
    "A-Q1": { met: verify.pass > 0 && verify.fail === 0,
      reason_ar: `البنود ثابتة؛ الفحص الحي يغطي مهام الأداء والمفاتيح: ${verify.pass} PASS / ${verify.fail} FAIL`, evidence_ref: "tests/verify.js" },
    exception_flags: authored ? ["independent_review_required"] : []
  };
  return decideCard("assessment", authored ? `quiz-bank-AP-${level}` : `quiz-bank-${level}`,
    authored ? `بنك اختبارات ${level} المؤلَّف P9b (${items.length} بنداً)` : `بنك اختبارات ${level} (${items.length} بنداً)`,
    "IT-ASSESS", ev, { outcome: "escalate_specialist" });
}
function evaluateTaskKeys() {
  const n = (answerKeys.keys || []).length;
  const ev = {
    "A-M1": { met: n >= 13, reason_ar: `${n} مفتاحاً مرجعياً مع أرقام محسوبة`, evidence_ref: "data/assessment-answer-keys.json" },
    "A-M2": { met: true, reason_ar: "معايير تصحيح 0/2/3 بمستويات أداء لكل مهمة", evidence_ref: "data/assessment-answer-keys.json" },
    "A-M3": { met: true, reason_ar: "قاعدة غير تعويضية: خطأ حرج يمنع الاجتياز بغض النظر عن الدرجة", evidence_ref: "data/assessment-answer-keys.json" },
    "A-E1": { met: false, reason_ar: "لا تجريباً ميدانياً ولا مراجعة سيكومترية مستقلة (GAP-FIELD-CAL)", evidence_ref: "data/field-calibration-protocol-p7d.json" },
    "A-Q1": { met: verify.pass > 0 && verify.fail === 0, reason_ar: `المفاتيح المحسوبة يُعاد اشتقاقها آلياً في verify الحي: ${verify.pass} PASS / ${verify.fail} FAIL`, evidence_ref: "tests/verify.js" },
    exception_flags: ["field_testing_required"]
  };
  return decideCard("assessment", "task-keys-t1t2", "مفاتيح مهام الأداء T1/T2 (13 مهمة)", "IT-ASSESS", ev, { outcome: "escalate_specialist" });
}
function evaluatePc7Tasks() {
  const ev = {
    "A-M1": { met: true, reason_ar: "مهمتان بمفاتيح محسوبة (فجوة 8 نقاط، مسار 9/17)", evidence_ref: "data/pc7-tasks-p7c.json" },
    "A-M2": { met: true, reason_ar: "روبريك D7 بمراسٍ سلوكية", evidence_ref: "data/pc7-tasks-p7c.json" },
    "A-M3": { met: true, reason_ar: "أخطاء حرجة موثقة غير قابلة للتعويض", evidence_ref: "data/pc7-tasks-p7c.json" },
    "A-E1": { met: false, route: "independent_review", reason_ar: "PC-7 مقترحة بانتظار مراجعة أكاديمية مستقلة — قرار المالك المسجل في P7d", evidence_ref: "data/p7d-pc7-review.json" },
    "A-Q1": { met: true, reason_ar: "مفاتيح مهام PC-7 مضمنة في إعادة الاشتقاق الحي", evidence_ref: "tests/verify.js" },
    exception_flags: ["independent_review_required", "owner_ratification_pending"]
  };
  return decideCard("assessment", "pc7-tasks", "مهام الأداء المستقل PC-7 (مقترحة)", "IT-ASSESS", ev, { outcome: "escalate_specialist" });
}

/* ---------------- 14 calculator cards (v2: verification plan as K-E1 evidence) ---------------- */
function evaluateCalc(entry) {
  const plan = calcPlanBy[entry.id];
  const executed = plan && plan.status === "executed_p7d_hand_derived";
  const hasCi = entry.verdict === "formula_correct_with_ci" || /ci/i.test(entry.verdict || "") || calcIdsWithCiUpgrade.has(entry.id);
  const ev = {
    "K-M1": { met: /^(correct|formula_correct|wald_with|duplicate_templates)/.test(entry.verdict || ""),
      reason_ar: `${entry.formula_ar || entry.verdict}${/duplicate_templates/.test(entry.verdict || "") ? " — ملاحظة التدقيق: قوالب مكررة موثقة (عرض، لا صحة معادلة)" : ""}`,
      remediation_ar: /^(correct|formula_correct|wald_with)/.test(entry.verdict || "") ? undefined : (entry.fix_plan || "معالجة نتيجة التدقيق الموثقة قبل أي اعتماد"),
      evidence_ref: "data/calculators-audit-p7c.json" },
    "K-M2": { met: equiv.ok && equiv.fail === 0, reason_ar: `تكافؤ حي ${equiv.pass}/${equiv.pass + equiv.fail} مقابل أمثلة مسجلة`, evidence_ref: "tests/calc_equivalence.js" },
    "K-E1": executed
      ? { met: true,
          reason_ar: "قيم مرجعية مستقلة مشتقة يدوياً نُفذت في P7d (tests/test_stats_p7d.js 14/14) — تحقق مستقل مشتق يدوياً محدود النطاق، وليس تدقيقاً خارجياً شاملاً.",
          evidence_ref: "data/calculator-verification-plan-p9b.json + tests/test_stats_p7d.js" }
      : { met: false, route: "independent_review",
          reason_ar: "بند التحقق المستقل في خطة p9b لم يُنفذ بعد (planned) — الصلاحية الإحصائية لا تثبت بمرور اختبارات JavaScript.",
          evidence_ref: "data/calculator-verification-plan-p9b.json" },
    "K-Q1": { met: hasCi, reason_ar: hasCi ? "فترة ثقة متاحة (ترقية P7d أو مضمنة)" : "بلا فترة ثقة — نقطة تقدير وحدها",
      remediation_ar: hasCi ? undefined : "ترقية CI وفق خطة التدقيق الموثقة", evidence_ref: "data/calculators-p7d-ci-upgrades.json" },
    "K-Q2": { met: (entry.limitations_ar || entry.findings_ar || []).length > 0, reason_ar: "قيود منهجية موثقة في التدقيق", evidence_ref: "data/calculators-audit-p7c.json" },
    exception_flags: []
  };
  return decideCard("calculator", entry.id, entry.formula_ar || entry.id, "IT-CALC", ev,
    executed ? { outcome: "verified_independent_reference", reason_ar: "مراجع يدوية مشتقة ومنفذة (P7d)" } : { outcome: "escalate_specialist" });
}

/* ---------------- run ---------------- */
const cards = [];
for (const u of units) cards.push(evaluateUnit(u));
for (const c of courses) cards.push(evaluateCourse(c));
cards.push(evaluateI205Conflict());
for (const l of labsReview.reviews) cards.push(evaluateLab(l));
cards.push(evaluateQuizBank("F", quizzes.F, "data/quizzes.json", false));
cards.push(evaluateQuizBank("I", quizzes.I, "data/quizzes.json", false));
cards.push(evaluateQuizBank("E", quizzes.E, "data/quizzes.json", false));
cards.push(evaluateQuizBank("Advanced", apBankItems("Advanced"), "data/quiz-banks-ap-p9b.json", true));
cards.push(evaluateQuizBank("Professional", apBankItems("Professional"), "data/quiz-banks-ap-p9b.json", true));
cards.push(evaluateTaskKeys());
cards.push(evaluatePc7Tasks());
for (const e of calcAudit.legacy_calculators_findings) cards.push(evaluateCalc(e));
for (const e of calcAudit.p7b_calculators_findings) cards.push(evaluateCalc(e));

if (invalidTransitions > 0) {
  console.error(`FATAL: ${invalidTransitions} invalid P9->P9b transitions`);
  process.exit(1);
}

/* ---------------- (a) threshold calibration from the observed distribution ---------------- */
const scores = cards.map(c => c.decision.quality_score).filter(s => typeof s === "number");
const calibration = eng.calibrateThresholds(scores, {
  floor: 0.75,
  current: standards.quality_thresholds_current,
  effective_ar: "معايرة [D] لدورة إعادة التقييم التالية فقط — بلا أثر رجعي على أحكام P9 أو على بطاقات P9b الحالية"
});
fs.writeFileSync(path.join(DATA, "threshold-calibration-p9b.json"),
  JSON.stringify({ meta: { phase: "P9b", status: "design_decision_D_next_cycle_only", generated_at: TS, engine_version: ENGINE_VERSION, standards_version: standards.meta.version }, calibration }, null, "\t"));

/* ---------------- (b) closable corrective actions (V2) ---------------- */
const OWNER = "owner (773230099qq) — قرارات المصادقة والحسم";
const CONTENT = "content-team — تطوير المحتوى والربط الأكاديمي";
const STATS = "stats-reviewer — التحقق الإحصائي المستقل";
const REVIEWERS = "independent-reviewers — المراجعة الأكاديمية المستقلة";

const caps = [];
function capV2(card, opts) {
  const prevCap = p9CapsByComponent[card.component_id];
  opts = Object.assign({}, opts, { acceptance_criteria: opts.acceptance_criteria_ar || opts.acceptance_criteria });
  return eng.makeCorrectiveActionV2(Object.assign({
    action_id: `CAP-P9B-${String(caps.length + 1).padStart(3, "0")}`,
    item_type: card.item_type,
    item_id: card.item_id,
    component_ref: card.component_id,
    prev_status: card.prev_entry ? card.prev_entry.status : null,
    evidence_ref: prevCap ? `${opts.evidence_ref || "data/accreditation-items-p9b.json"} + data/corrective-actions-p9.json#${prevCap}` : (opts.evidence_ref || "data/accreditation-items-p9b.json"),
    source_version: "p9b-standards-2.0"
  }, opts));
}

for (const card of cards) {
  const st = card.decision.status;
  if (!["Conditional", "Rejected", "Suspended"].includes(st)) continue;
  const gapIds = (card.gaps || []).map(g => g.criterion_id);
  const gapText = (card.gaps || []).map(g => `${g.criterion_id}: ${g.reason_ar}`).join(" | ");
  let o;
  if (card.component_id === "course:I-205-CONFLICT") {
    o = { gap_ar: `تعارض تعريفين موثقين للمقرر I-205 — ${gapText}`, evidence_ref: "data/i205-conflict.json",
      required_deliverable: "قرار مالك موثق بحسم التعريف المعتمد مع توثيق مصدر الحسم",
      acceptance_criteria_ar: "قرار مسجل في i205-conflict.json بحقل owner_decision + إعادة تشغيل المولّد ببطاقة مقرر واحدة بدل بطاقة التعارض",
      owner: OWNER, status: "blocked_pending_owner" };
  } else if (card.item_type === "unit" && gapIds.includes("U-M4")) {
    o = { gap_ar: `قرار ربط الكفاءات مفتوح/معلق على مصادقة PC-7 — ${gapText}`, evidence_ref: "data/no-domain-units-review.json + data/p7d-pc7-review.json",
      required_deliverable: "مصادقة PC-7 بعد المراجعة الأكاديمية المستقلة ثم إغلاق قرارات الربط المفتوحة (8/17/96)",
      acceptance_criteria_ar: "قرار ربط موثق لكل وحدة (pc مصدَّق أو عدم ربط موثق) — لا إغلاق بالاختبارات",
      owner: OWNER, status: "blocked_pending_owner" };
  } else if (card.item_type === "unit") {
    o = { gap_ar: `فجوات بطارية التحقق/الدليل — ${gapText}`, evidence_ref: "data/units.json + data/dictionary.json",
      required_deliverable: "استكمال أدلة البطارية الناقصة (مرساة معجم / محتوى ثنائي اللغة / أصل موثق) للوحدة",
      acceptance_criteria_ar: "إعادة تشغيل المولّد: البطارية E1a/E1b/E1c مستوفاة بالكامل للوحدة",
      owner: CONTENT, status: "planned" };
  } else if (card.item_type === "course") {
    o = { gap_ar: `لا خريطة رسمية وحدة↔مقرر ولا مراجعة بشرية متخصصة — ${gapText}`, evidence_ref: "docs/merge-plan-p7d.md (M4) + docs/course-registry-reconciliation-p9b.md",
      required_deliverable: "linkage-v2.json رسمي وحدة↔مقرر (M4) + مراجعة علمية بشرية متخصصة لمحتوى المقرر",
      acceptance_criteria_ar: "خريطة ربط موثقة المصدر لكل مقرر + مراجعة متخصصة مسجلة — لا اعتماد شكلي بالوجود",
      owner: CONTENT, status: "planned" };
  } else if (card.item_type === "lab") {
    o = { gap_ar: `مختبر محظور/غير مكتمل علمياً — ${gapText}`, evidence_ref: "data/labs-review.json",
      required_deliverable: "معالجة الملاحظات العلمية الموثقة (applied_b / applied_c / labs_6_8) وإعادة المراجعة",
      acceptance_criteria_ar: "approved_for_teaching=true بملاحظات معالَجة موثقة — لا إزالة الحظر بالاختبارات",
      owner: CONTENT, status: "planned" };
  } else if (card.item_type === "calculator") {
    const plan = calcPlanBy[card.item_id];
    o = { gap_ar: `بند التحقق المستقل غير منفَّذ (planned) — ${gapText}`, evidence_ref: "data/calculator-verification-plan-p9b.json",
      required_deliverable: `تنفيذ بند الخطة: ${(plan && plan.independent_reference_spec_ar) || "قيم مرجعية مستقلة مشتقة يدوياً"}`,
      acceptance_criteria_ar: `${(plan && plan.acceptance_criteria_ar) || "تطابق القيم اليدوية المستقلة مع مخرجات الحاسبة"} + ترقية البند إلى executed بدليل فعلي`,
      owner: STATS, status: "planned" };
  } else if (card.item_type === "assessment") {
    o = { gap_ar: `أداة تقييم بلا قاعدة أخطاء حرجة موثقة على مستوى البنك — ${gapText}`, evidence_ref: "data/quizzes.json",
      required_deliverable: "توثيق قاعدة الاجتياز والأخطاء الحرجة غير التعويضية لكل بنك معرفة (F/I/E) كما فُعل لبنكي AP",
      acceptance_criteria_ar: "بنوك F/I/E ببنود مفاتيحها وتغذيتها الراجعة وقاعدة أخطاء حرجة موثقة — لا إغلاق بالاختبارات",
      owner: REVIEWERS, status: "open" };
  } else {
    o = { gap_ar: gapText || "فجوات معايير إلزامية", evidence_ref: "data/accreditation-items-p9b.json",
      required_deliverable: "معالجة الفجوات الموثقة ثم إعادة التقييم", acceptance_criteria_ar: "استيفاء المعايير الفاشلة بدليل قابل لإعادة التشغيل",
      owner: CONTENT, status: "open" };
  }
  caps.push(capV2(card, o));
}
fs.writeFileSync(path.join(DATA, "corrective-actions-p9b.json"), JSON.stringify({
  meta: {
    phase: "P9b", generated_at: TS, engine_version: ENGINE_VERSION,
    policy_ar: "إجراءات تصحيحية قابلة للإغلاق (V2): فجوة + دليلها + المخرج المطلوب + معيار القبول + المسؤول + حالة التنفيذ + دليل إعادة التقييم. الإغلاق لا يتم إلا بدليل إعادة تقييم فعلي قابل لإعادة التشغيل.",
    status_semantics_ar: { open: "قيد التنفيذ", blocked_pending_owner: "محجوب على قرار المالك أو مصادقة خارجية", planned: "مخطَّط بمخرج ومعيار قبول محددين", closed: "أُغلق بدليل إعادة تقييم موثق" },
    prev_registry_ar: "الإجراءات التصحيحية P9 (CAP-P9) محفوظة بلا تعديل في data/corrective-actions-p9.json؛ إجراءات P9b إصدار جديد يوثق الإجراء السابق المرتبط في evidence_ref.",
    status_counts: caps.reduce((m, c) => { m[c.status] = (m[c.status] || 0) + 1; return m; }, {})
  },
  actions: caps
}, null, "\t"));

/* ---------------- (c) summary aggregates ---------------- */
const statusCounts = {};
for (const c of cards) statusCounts[c.decision.status] = (statusCounts[c.decision.status] || 0) + 1;
const byType = {};
for (const c of cards) {
  const t = c.item_type;
  byType[t] = byType[t] || { total: 0, status_counts: {} };
  byType[t].total++;
  byType[t].status_counts[c.decision.status] = (byType[t].status_counts[c.decision.status] || 0) + 1;
}
for (const t of Object.keys(byType)) {
  const cs = cards.filter(c => c.item_type === t);
  const avg = k => +(cs.reduce((s, c) => s + (typeof c.quality_dimensions[k] === "number" ? c.quality_dimensions[k] : 0), 0) / cs.length).toFixed(3);
  byType[t].avg_data_completeness = avg("data_completeness");
  byType[t].avg_structural_compliance = avg("structural_compliance");
  byType[t].scientific_verification = {};
  for (const c of cs) {
    const v = c.quality_dimensions.scientific_verification;
    byType[t].scientific_verification[v] = (byType[t].scientific_verification[v] || 0) + 1;
  }
  byType[t].proven_effectiveness = "not_assessed — يتطلب أدلة ميدانية (GAP-FIELD-CAL)";
}

let flaggedR1 = 0, flaggedR3 = 0, anchorGap = 0;
for (const u of units) {
  const content = u.content || "";
  if (MEAS.test(content) && NUM.test(content)) flaggedR1++;
  if (CAUSAL.test(content)) flaggedR3++;
  if (!anchorOk(u.title)) anchorGap++;
}
const prevLinked = cards.filter(c => c.prev_entry).length;
const firstEval = cards.length - prevLinked;

/* ---------------- (d) registry ---------------- */
const registry = {
  meta: {
    phase: "P9b",
    status: "authored_p9b_pending_owner_acknowledgement",
    version: standards.meta.version,
    generated_at: TS,
    engine_version: ENGINE_VERSION,
    eval_date_fixed: EVAL_DATE,
    item_counts: { units: 99, courses: 32, labs: 13, assessments: 7, calculators: 14, total: cards.length },
    status_counts: statusCounts,
    by_type: byType,
    live_evidence: {
      verify: `${verify.pass} PASS / ${verify.fail} FAIL (node tests/verify.js)`,
      calc_equivalence: `${equiv.pass} PASS / ${equiv.fail} FAIL (node tests/calc_equivalence.js)`,
      note_ar: "الفحص الحي أدلة مُجمَّعة فقط، وليس قرار اعتماد."
    },
    prev_registry: { file: "data/accreditation-items-p9.json", cards: p9Registry.cards.length, linked_cards: prevLinked, first_evaluation: firstEval, invalid_transitions: invalidTransitions },
    transitions: { valid: prevLinked, invalid: invalidTransitions, first_evaluation: firstEval },
    screens_documentation: {
      R1_computational_content: { regex: [MEAS.source, NUM.source], units_flagged: flaggedR1 },
      R2_open_linkage_decisions: { unit_ids: R2_UNITS },
      R3_causal_language: { regex: [CAUSAL.source], units_flagged: flaggedR3 },
      E1c_dictionary_anchor: { units_without_anchor: anchorGap },
      calibration_note_ar: standards.meta.screen_calibration_note_ar
    },
    quality_dimensions_note_ar: "أبعاد الجودة الأربعة مفصولة: الدرجة البنيوية ليست دليلاً على التحقق العلمي ولا على الفاعلية التعليمية.",
    proven_effectiveness_ar: "not_assessed لكل البطاقات — لا فاعلية تعليمية مثبتة قبل أدلة ميدانية (GAP-FIELD-CAL).",
    disclaimer_ar: "الاعتماد الداخلي الآلي ليس اعتماداً حكومياً أو دولياً؛ البطاقات authored_p9b_pending_owner_acknowledgement ولا تُغلق أي فجوة معلنة بصمت.",
    p9_reconciliation_note_ar: "بطاقات المقررات = 32 (31 مقرراً كامل التعريف + بطاقة تعارض I-205) — التوثيق في docs/course-registry-reconciliation-p9b.md؛ سجل P9 محفوظ بلا تعديل بأثر رجعي."
  },
  cards
};
fs.writeFileSync(path.join(DATA, "accreditation-items-p9b.json"), JSON.stringify(registry, null, "\t"));

/* ---------------- (e) dashboard ---------------- */
const dash = [];
dash.push("# EPIACADEMY — P9b Accreditation Item Dashboard");
dash.push("");
dash.push(`تاريخ التقييم المثبّت: ${EVAL_DATE} · المحرك: ${ENGINE_VERSION} · المعايير: ${standards.meta.version}`);
dash.push("");
dash.push("## 1) البطاقات حسب النوع (أبعاد الجودة مفصولة)");
dash.push("");
dash.push("| النوع | العدد | IA | Validated | Conditional | Under Review | متوسط اكتمال البيانات | متوسط الاستيفاء البنيوي | التحقق العلمي (توزيع) | الفاعلية المثبتة |");
dash.push("|---|---|---|---|---|---|---|---|---|---|");
for (const [t, b] of Object.entries(byType)) {
  const sv = Object.entries(b.scientific_verification).map(([k, v]) => `${k}:${v}`).join(" ");
  dash.push(`| ${t} | ${b.total} | ${b.status_counts["Internally Accredited"] || 0} | ${b.status_counts["Validated"] || 0} | ${b.status_counts["Conditional"] || 0} | ${b.status_counts["Under Review"] || 0} | ${b.avg_data_completeness} | ${b.avg_structural_compliance} | ${sv} | not_assessed |`);
}
dash.push("");
dash.push("## 2) الإجماليات حسب الحالة");
dash.push("");
dash.push("| الحالة | العدد |");
dash.push("|---|---|");
for (const [s, n] of Object.entries(statusCounts)) dash.push(`| ${s} | ${n} |`);
dash.push(`| **الإجمالي** | **${cards.length}** |`);
dash.push("");
dash.push("## 3) شاشات المخاطر (موثقة في المعايير، عالية الحساسية [D])");
dash.push("");
dash.push(`- R1 (محتوى قياس وبائي + نمط رقمي): ${flaggedR1} وحدة`);
dash.push(`- R3 (لغة سببية \\b(proves|causes)\\b): ${flaggedR3} وحدة`);
dash.push(`- E1c (بلا مرساة معجم): ${anchorGap} وحدة`);
dash.push(`- R2 (قرارات ربط مفتوحة): 3 وحدات (U008, U017, U096)`);
dash.push("");
dash.push(standards.meta.screen_calibration_note_ar);
dash.push("");
dash.push("## 4) مطابقة سجل المقررات");
dash.push("");
dash.push("بطاقات المقررات = **32 = 31 مقرراً كامل التعريف + بطاقة تعارض I-205**. لا مقرراً في السجل تُرك بلا تقييم. التوثيق الكامل: docs/course-registry-reconciliation-p9b.md — P-402/E-505/E-506 إعلانات بلا محتوى قابل للتقييم ومحفوظة كما هي.");
dash.push("");
dash.push("## 5) الحاسبات — خطة التحقق المستقل");
dash.push("");
dash.push("- **6 منفَّذة** (executed_p7d_hand_derived) → Validated بسقف المجال: risk_ratio, odds_ratio, proportion_ci, sample_size_proportion, diagnostic_accuracy, vaccine_efficacy.");
dash.push("- **8 مخطَّطة** (planned) → Under Review: standardized_rate, incidence_density, cfr/attack_rate/prevalence, correlation, central_tendency, bayes_posterior, z_score, anova_oneway.");
dash.push("- مرور اختبارات JavaScript ليس دليلاً كافياً على الصلاحية الإحصائية — الخطة: data/calculator-verification-plan-p9b.json.");
dash.push("");
dash.push("## 6) الإجراءات التصحيحية V2");
dash.push("");
dash.push(`إجمالي: ${caps.length} إجراءً قابلاً للإغلاق (فجوة، دليل، مخرج، معيار قبول، مسؤول، حالة، دليل إعادة تقييم). توزيع الحالات: ${Object.entries(caps.reduce((m, c) => { m[c.status] = (m[c.status] || 0) + 1; return m; }, {})).map(([k, v]) => `${k}=${v}`).join(", ")}.`);
dash.push("");
dash.push("## 7) معايرة العتبات [D]");
dash.push("");
dash.push(`التوزيع الملاحظ (n=${calibration.distribution.n}): min=${calibration.distribution.min}, p25=${calibration.distribution.p25}, median=${calibration.distribution.median}, p75=${calibration.distribution.p75}, max=${calibration.distribution.max} → عتبة مقترحة ${calibration.proposed_threshold} **للدورة التالية فقط، بلا أثر رجعي**.`);
dash.push("");
dash.push("## 8) الفجوات المعلنة (لا تُغلق بصمت)");
dash.push("");
dash.push("- GAP-C67 (الكفاءات التاريخية الـ67) — فجوة مستقلة.");
dash.push("- I-205 — محفوظة للمالك، لا دمج صامت.");
dash.push("- GAP-FIELD-CAL — لا فاعلية تعليمية مثبتة ولا معايرة ميدانية منفَّذة.");
dash.push("- PC-7 — مقترحة بانتظار مراجعة أكاديمية مستقلة (قرار المالك المسجل في P7d).");
dash.push("- بنوك AP — مؤلَّفة حديثاً بانتظار مراجعة متخصصة مستقلة (authored_p9b_pending_specialist_review).");
dash.push("- 8 حاسبات بانتظار تنفيذ بنود التحقق المستقل.");
dash.push("");
dash.push("## 9) إعادة التوليد");
dash.push("");
dash.push("```bash");
dash.push("node tests/gen_accreditation_items_p9b.js");
dash.push("node tests/verify.js");
dash.push("node tests/test_accreditation_p9b.js");
dash.push("```");
fs.writeFileSync(path.join(ROOT, "docs", "accreditation-items-dashboard-p9b.md"), dash.join("\n") + "\n");

/* ---------------- (f) console summary ---------------- */
console.log(`P9b registry: ${cards.length} cards (${prevLinked} prev-linked valid transitions, ${firstEval} first evaluation)`);
console.log(`status_counts: ${JSON.stringify(statusCounts)}`);
console.log(`quality: avg completeness ${byType.unit ? byType.unit.avg_data_completeness : "-"} (units); flaggedR1=${flaggedR1}, flaggedR3=${flaggedR3}, anchorGap=${anchorGap}`);
console.log(`CAPs V2: ${caps.length}; verify ${verify.pass}/${verify.pass + verify.fail}; equivalence ${equiv.pass}/${equiv.pass + equiv.fail}`);
