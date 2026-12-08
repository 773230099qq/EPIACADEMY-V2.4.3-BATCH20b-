#!/usr/bin/env node
/* P9c - specialist review package generator (prepared, NOT executed).
 * Owner decision (recorded): prepare the specialist review package for the two
 * authored Advanced/Professional quiz banks and the 64 R1/R3-flagged units.
 * P10 admin interface stays suspended. This script EXTRACTS the exact passages
 * requiring human specialist judgment from the real repository evidence:
 *   - Section A: full AP bank items (keys, explanations, critical errors).
 *   - Section B: per flagged unit, every computational statement (NUM screen),
 *     every measure statement with digits (MEAS screen), and every causal
 *     statement (CAUSAL screen) - the same documented P9b screens.
 * It fills NOTHING: all reviewer fields stay null. It changes NO status. It
 * never touches the frozen P9 registry and never runs the P9 generator.
 * Reproducible: fixed date, deterministic extraction, SHA-256 evidence digests. */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
const EVAL_DATE = "2026-01-05";
const PACKAGE_VERSION = "p9c-review-package-1.0";

function sha256File(p) {
  return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
}

/* ---- sources (read-only) ---- */
const units = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
const unitById = {};
for (const u of units) unitById["U" + String(u.id).padStart(3, "0")] = u;
const apBanks = JSON.parse(fs.readFileSync(path.join(DATA, "quiz-banks-ap-p9b.json"), "utf8"));
const p9bRegistry = JSON.parse(fs.readFileSync(path.join(DATA, "accreditation-items-p9b.json"), "utf8"));
const standards = JSON.parse(fs.readFileSync(path.join(DATA, "accreditation-standards-p9b.json"), "utf8"));

/* ---- documented P9b screens (identical definitions, see standards meta) ---- */
const MEAS = /(incidence|prevalence|attack rate|risk ratio|odds ratio|relative risk|hazard ratio|risk|odds|attributable|sensitivity|specificity|predictive value|vaccine efficacy|case fatality|mortality|morbidity|standardized|confidence interval|rate|ratio|proportion|percentage)/i;
const NUM = /\d+(\.\d+)?\s*(=|%|per\b|\/)/;
const CAUSAL = /\b(proves|causes)\b/i;
const FLAG_DEFS = standards.meta.risk_flags;

/* ---- registry: the 64 Under-Review units and their U-E1 flags ---- */
const urCards = p9bRegistry.cards.filter(c => c.item_type === "unit" && c.decision.status === "Under Review");
const FLAG_RE = /R1_computational_content|R2_open_linkage_decisions|R3_causal_language/g;
const registryFlags = {};
for (const c of urCards) {
  const gap = (c.gaps || []).find(g => g.criterion_id === "U-E1");
  const reason = gap ? gap.reason_ar : "";
  registryFlags[c.item_id] = (reason.match(FLAG_RE) || []);
}

/* ---- live recomputation must match the frozen registry (FATAL otherwise) ---- */
function recomputeFlags(u) {
  const content = u.content || "";
  const flags = [];
  if (MEAS.test(content) && NUM.test(content)) flags.push("R1_computational_content");
  if (CAUSAL.test(content)) flags.push("R3_causal_language");
  return flags;
}
let flagMismatches = 0;
for (const c of urCards) {
  const u = unitById[c.item_id];
  if (!u) { console.error(`FATAL: unit ${c.item_id} missing from units.json`); process.exit(1); }
  const live = recomputeFlags(u).filter(f => f !== "R2_open_linkage_decisions");
  const reg = (registryFlags[c.item_id] || []).filter(f => f !== "R2_open_linkage_decisions");
  const same = live.length === reg.length && live.every(f => reg.includes(f));
  if (!same) { flagMismatches++; console.error(`FATAL: flag mismatch for ${c.item_id}: live=${live} registry=${reg}`); }
}
if (flagMismatches > 0) process.exit(1);

/* ---- statement extraction ---- */
function stripTags(s) { return s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(); }
function segments(content) {
  const txt = stripTags(content);
  return txt.split(/(?<=[.!?؟])\s+/).map(s => s.trim()).filter(s => s.length >= 15);
}
function langOf(content, seg) {
  const idx = content.indexOf("AR:");
  const plain = stripTags(seg);
  if (idx === -1) return "EN";
  const plainAr = stripTags(content.slice(idx));
  return plainAr.includes(plain) ? "AR" : "EN";
}
function extractUnitReview(u, flags) {
  const content = u.content || "";
  const segs = segments(content);
  const numeric = [], measures = [], causal = [];
  for (const s of segs) {
    const lang = langOf(content, s);
    if (NUM.test(s)) numeric.push({ statement: s, lang });
    else if (MEAS.test(s) && /\d/.test(s)) measures.push({ statement: s, lang });
    if (CAUSAL.test(s)) causal.push({ statement: s, lang });
  }
  return { numeric, measures, causal };
}

const review_focus_units = [
  "دقة كل عبارة رقمية: صحة الحساب، ووحدات القياس، ومقام/بسط المؤشر، والقيم المرجعية المذكورة.",
  "تعريف كل مؤشر وبائي مذكور وتفسيره في سياق الوحدة (attack rate، CFR، RR، نسب، ...).",
  "اللغة السببية: هل يثبت المصدر المستخدم علاقة سببية تبرّر صيغة proves/causes، أم يجب تخفيفها إلى صيغة ارتباط موثقة؟",
  "الاتساق بين النسختين EN وAR في الأرقام والاستنتاجات.",
  "القرار لكل وحدة: accurate_as_is / needs_revision (مع النص المقترح لكل عبارة) / escalate_owner."
];
const review_focus_ap = [
  "صحة المفتاح (c) علمياً وبناءً على المراجع الوبائية المعتمدة.",
  "صحة الشرح (ex) وتبريره للمفتاح ورفضه للبدائل الجوهرية.",
  "واقعية البدائل المضلِّلة وعدم وجود بديل ثانٍ يمكن الدفاع عنه.",
  "صحة الخطأ الحرج (critical_error_ar) وأمانة اعتباره عائقاً غير تعويضياً.",
  "مطابقة البند لمستوى Advanced/Professional ومخرجاته.",
  "وفق open_questions_ar: مراجعة ذاتية أولاً، ثم مُحكِّمَان مستقلان على الأقل، وبوّابتا المستويين تتطلبان جلسة modified Angoff بستة محكمين فأكثر قبل الاستخدام."
];

function reviewerFields() {
  return {
    reviewer_id: null, review_date: null, decision: null,
    notes_ar: "", corrected_statement_or_content: null, references: []
  };
}

/* ---- Section A: AP banks (full items, nothing filled) ---- */
const banksSection = apBanks.banks.map(b => ({
  bank_id: b.bank_id, level: b.level, title_ar: b.title_ar,
  bank_critical_error_rule: apBanks.meta.critical_error_rule,
  source_status: apBanks.meta.status,
  review_focus_ar: review_focus_ap,
  items: b.items.map((it, i) => ({
    item_index: i + 1, q: it.q, options: it.a, key: it.c,
    critical_error_ar: it.critical_error_ar, explanation: it.ex,
    review_decision: reviewerFields()
  }))
}));

/* ---- Section B: 64 flagged units ---- */
let totalNumeric = 0, totalMeasures = 0, totalCausal = 0;
const unitsSection = urCards.map(c => {
  const u = unitById[c.item_id];
  const flags = registryFlags[c.item_id];
  const ex = extractUnitReview(u, flags);
  totalNumeric += ex.numeric.length; totalMeasures += ex.measures.length; totalCausal += ex.causal.length;
  return {
    unit_id: c.item_id, title: u.title, level: u.level,
    registry_status: c.decision.status,
    risk_flags: flags,
    risk_flag_definitions: flags.map(f => ({ flag: f, documented_definition: FLAG_DEFS[f] })),
    statements: {
      computational: ex.numeric,
      measure_with_digits: ex.measures,
      causal_language: ex.causal
    },
    statements_count: ex.numeric.length + ex.measures.length + ex.causal.length,
    review_focus_ar: review_focus_units,
    review_decision: reviewerFields()
  };
});

/* ---- package assembly ---- */
const evidenceSources = ["units.json", "quiz-banks-ap-p9b.json", "accreditation-items-p9b.json", "accreditation-standards-p9b.json"]
  .map(f => ({ file: `data/${f}`, sha256: sha256File(path.join(DATA, f)) }));

const pkg = {
  meta: {
    package_id: "specialist-review-package-p9c",
    version: PACKAGE_VERSION,
    generated_by: "tests/gen_specialist_review_package_p9c.js",
    evaluation_date: EVAL_DATE,
    status: "prepared_not_executed",
    purpose_ar: "حزمة مراجعة متخصصة مُجهَّزة (وليست منفَّذة) لبنوك الاختبارات المؤلَّفة Advanced/Professional والوحدات المعلَّمة بأعلام R1/R3. تُستخرج العبارات المتطلبة لحكم بشري متخصص من الأدلة الفعلية في المستودع، وتبقى جميع حقول المراجع فارغة، ولا تتغير أي حالة اعتماد بتوليد هذه الحزمة.",
    owner_decision_ar: "قرار المالك المسجل: اختيار النطاق (ب) فقط — تجهيز حزمة المراجعة المتخصصة في ملف مستقل، بدون تعديل أو دمج في main، وبدون واجهة P10 الآن. تبقى P10 معلّقة حتى اعتماد الحزمة، ولا يُدَّعى أي اكتمال أو اعتماد.",
    scope: {
      flagged_units: unitsSection.length,
      ap_banks: banksSection.length,
      ap_items: banksSection.reduce((n, b) => n + b.items.length, 0),
      computational_statements: totalNumeric,
      measure_with_digits_statements: totalMeasures,
      causal_statements: totalCausal
    },
    decision_options: ["accurate_as_is", "needs_revision", "escalate_owner"],
    constraints_ar: [
      "هذه الحزمة تحضير للمراجعة وليست مراجعة منفَّذة — status=prepared_not_executed.",
      "لا تمنح الحزمة أي حالة اعتماد: تبقى جميع العناصر Under Review حتى دورة تقييم جديدة موثقة.",
      "سجل P9 المجمد لا يُمَس، ومولّد P9 لا يُشغَّل (docs/p9b-report.md §7).",
      "لا تعديل بأثر رجعي: نتائج المراجعة تُغذّى كأدلة في دورة تقييم جديدة فقط.",
      "تنزيل الحزمة أو تعبئتها لا يعني معايرة ميدانية ولا فاعلية تعليمية مثبتة."
    ],
    evidence_sources: evidenceSources
  },
  reviewer_instructions: {
    independence_ar: "المراجع مستقل عن مؤلف المحتوى وعن مولّدات المنصة. الحكم البشري المتخصص مطلوب حصراً في العبارات المحالة؛ لا يُطلب إعادة تقييم بنيوي.",
    protocol_ar: [
      "افتح data/specialist-review-package-p9c.json وراجع meta.scope ثم reviewer_instructions.",
      "القسم A (بنوك AP): راجع كل بند وفق review_focus_ar؛ عبّئ review_decision لكل بند.",
      "القسم B (الوحدات المعلَّمة): راجع كل عبارة في statements وفق review_focus_units؛ عبّئ review_decision على مستوى الوحدة مع تصحيح العبارات المطلوبة في corrected_statement_or_content.",
      "خيارات القرار: accurate_as_is (دقيقة كما هي)، needs_revision (تحتاج تعديلاً — أرفق النص المقترح)، escalate_owner (إحالة للمالك).",
      "أي عبارة تتضمن تعارضاً أو مخاطرة علمية جوهرية تُحال escalate_owner ولا تُحسم داخلياً.",
      "بعد اكتمال المراجعة: تُسجَّل القرارات كأدلة موثقة وتُغذّى في دورة تقييم جديدة (إصدار جديد) — بلا أي تعديل رجعي على سجلات P9/P9b."
    ],
    ap_bank_requirements_ar: apBanks.meta.open_questions_ar
  },
  sections: {
    A_ap_banks: banksSection,
    B_flagged_units: unitsSection
  },
  signoff: {
    status: "not_signed",
    reviewers: [],
    note_ar: "لا يُعتمد أي قسم من الحزمة إلا بعد اكتمال المراجعة وتسجيل القرارات، ويبقى أثر المراجعة إضافة موثقة لا استبدالاً لأي سجل سابق."
  }
};

fs.writeFileSync(path.join(DATA, "specialist-review-package-p9c.json"),
  JSON.stringify(pkg, null, "\t") + "\n", { encoding: "utf8" });

/* ---- reviewer-facing Arabic guide ---- */
const g = [];
g.push("# حزمة المراجعة المتخصصة — P9c (مُجهَّزة، غير منفَّذة)");
g.push("");
g.push(`**الحالة**: \`prepared_not_executed\` · **الإصدار**: \`${PACKAGE_VERSION}\` · **تاريخ التحضير**: ${EVAL_DATE} · **المولّد**: \`tests/gen_specialist_review_package_p9c.js\``);
g.push("");
g.push("> قرار المالك المسجل: تجهيز الحزمة كملف مستقل **بدون تعديل أو دمج في main** وبدون واجهة P10. تبقى P10 معلّقة حتى اعتماد الحزمة، ولا يُدَّعى أي اكتمال أو اعتماد.");
g.push("");
g.push("## 1) الغاية والحدود");
g.push("");
g.push("تجمع هذه الحزمة — في ملف واحد مستقل (`data/specialist-review-package-p9c.json`) — كل ما يتطلب **حكماً بشرياً متخصصاً** من نتائج P9b، مستخرجة حرفياً من أدلة المستودع. الحزمة تحضير للمراجعة وليست مراجعة منفَّذة: جميع حقول المراجع فارغة، ولا تتغير أي حالة اعتماد بتوليدها، وتبقى جميع العناصر المعنية Under Review.");
g.push("");
g.push("## 2) نطاق الحزمة (أرقام فعلية من الأدلة)");
g.push("");
g.push(`| القسم | النطاق | العدد |`);
g.push(`|---|---|---|`);
g.push(`| A — بنوك AP المؤلَّفة | بنوك | ${banksSection.length} |`);
g.push(`| A — بنود البنوك | بنود (5 لكل بنك) | ${banksSection.reduce((n, b) => n + b.items.length, 0)} |`);
g.push(`| B — وحدات معلَّمة R1/R3 | وحدات Under Review | ${unitsSection.length} |`);
g.push(`| B — عبارات حسابية (شاشة NUM) | عبارة | ${totalNumeric} |`);
g.push(`| B — عبارات قياس بأرقام (شاشة MEAS) | عبارة | ${totalMeasures} |`);
g.push(`| B — عبارات لغة سببية (شاشة CAUSAL) | عبارة | ${totalCausal} |`);
g.push("");
g.push("تعريفات الأعلام الموثقة في `data/accreditation-standards-p9b.json` (meta.risk_flags) — نفس شاشات P9b حرفياً، وأُعيد اشتقاقها حياً ومطابقتها بالسجل (FATAL عند أي اختلاف).");
g.push("");
g.push("## 3) بروتوكول المراجعة");
g.push("");
pkg.reviewer_instructions.protocol_ar.forEach((s, i) => g.push(`${i + 1}. ${s}`));
g.push("");
g.push("## 4) القسم A — بنوك الاختبارات المؤلَّفة");
g.push("");
g.push("بنكا Advanced وProfessional مؤلَّفان حديثاً داخل P9b (ليسا مستخرجين من مصدر تاريخي) بحالة `authored_p9b_pending_specialist_review`. لكل بند: السؤال، البدائل الأربعة، المفتاح، الشرح، والخطأ الحرج. متطلبات المراجعة وفق نص الحزمة الأصلية: مراجعة ذاتية أولاً، ثم **مُحكِّمَان مستقلان على الأقل**، وبوّابتا المستويين تتطلبان **جلسة modified Angoff بستة محكمين فأكثر** قبل أي استخدام بوّابي.");
g.push("");
g.push("## 5) القسم B — الوحدات المعلَّمة (R1/R3)");
g.push("");
g.push("لكل وحدة: أعلامها مع تعريفاتها الموثقة، ثم كل عباراتها الرقمية/القياسية/السببية المستخرجة حرفياً مع كتلة اللغة (EN/AR). مطلوب: التحقق من دقة الحساب ووحدات القياس وتعريف المؤشرات وتفسيرها، وقرار صريح حول كل صيغة سببية (إبقاؤها فقط إذا ثبتت السببية من المصدر، وإلا اقتراح صيغة ارتباط موثقة). قرارات الحسم المفتوحة (تعارض، مخاطرة علمية جوهرية) تُحال `escalate_owner` ولا تُحسم داخلياً.");
g.push("");
g.push("## 6) ماذا يحدث بعد اكتمال المراجعة");
g.push("");
g.push("تُسجَّل القرارات كأدلة موثقة (نسخة مستقلة مع بصمات) وتُغذّى في **دورة تقييم جديدة** تُنتج إصداراً جديداً من البطاقات — بلا أي تعديل رجعي على سجل P9 المجمد أو سجل P9b. المراجعة البشرية لا ترفع أي حالة آلياً بنفسها.");
g.push("");
g.push("## 7) إعادة إنتاج الحزمة");
g.push("");
g.push("```bash");
g.push("node tests/gen_specialist_review_package_p9c.js");
g.push("node tests/verify.js");
g.push("node tests/test_specialist_review_package_p9c.js");
g.push("```");
g.push("");
g.push("المصادر المستخدمة مع بصماتها SHA-256 مسجلة في `meta.evidence_sources` داخل ملف الحزمة.");
fs.writeFileSync(path.join(ROOT, "docs", "specialist-review-package-p9c.md"), g.join("\n") + "\n", { encoding: "utf8" });

console.log(`P9c specialist review package: ${unitsSection.length} flagged units + ${banksSection.length} AP banks (${banksSection.reduce((n, b) => n + b.items.length, 0)} items)`);
console.log(`statements: computational=${totalNumeric}, measure_with_digits=${totalMeasures}, causal=${totalCausal}`);
console.log(`status: prepared_not_executed — no status changed, P9 registry untouched`);
