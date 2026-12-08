#!/usr/bin/env node
/* EPIACADEMY BATCH24 — prev-linked corrected spec for the correlation calculator.
 * The BATCH22 verification (data/calculator-verification-stages-p22.json) recorded a
 * scientific-accuracy finding: the spec's expected spearman_rho = 0.75 equals the
 * no-ties shortcut 1-6*sum(d^2)/(n(n^2-1)) evaluated on midranks, although the worked
 * example's own note states y has ties (midranks 2.5 and 4.5). The exact Spearman
 * correlation (Pearson on midranks) is 0.7378647873726218.
 *
 * This generator emits a NEW prev-linked spec version (supersedes-not-edits): the
 * original file data/calculators-p7b-additions.json is read but never modified.
 * Deterministic (fixed DATE_CONSTANT) and CI-safe (reads only committed files).
 * No merge, no calculators.json change, no learner-UI change, no accreditation change.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const SPEC_PATH = path.join(ROOT, "data", "calculators-p7b-additions.json");
const STAGES_PATH = path.join(ROOT, "data", "calculator-verification-stages-p22.json");
const OUT_PATH = path.join(ROOT, "data", "calculators-p7b-additions-v2-spearman.json");
const DATE_CONSTANT = "2026-12-08";
const EXACT_RHO = 0.7378647873726218;
const SHORTCUT_RHO = 0.75;
const EXACT_PEARSON = 0.7745966692414834;

function sha256(s) { return crypto.createHash("sha256").update(s, "utf8").digest("hex"); }
function fatal(msg) { console.error("FATAL: " + msg); process.exit(1); }

/* ---------- independent from-scratch statistics (no platform calculator code reused) ---------- */
function midranks(a) {
  const order = a.map((v, i) => i).sort((i, j) => a[i] - a[j]);
  const ranks = new Array(a.length);
  let i = 0;
  while (i < order.length) {
    let j = i;
    while (j + 1 < order.length && a[order[j + 1]] === a[order[i]]) j++;
    const r = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) ranks[order[k]] = r;
    i = j + 1;
  }
  return ranks;
}
function pearson(x, y) {
  const n = x.length;
  if (n < 2) return NaN;
  const mx = x.reduce((s, v) => s + v, 0) / n;
  const my = y.reduce((s, v) => s + v, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - mx, dy = y[i] - my;
    sxy += dx * dy; sxx += dx * dx; syy += dy * dy;
  }
  if (sxx === 0 || syy === 0) return NaN;
  return sxy / Math.sqrt(sxx * syy);
}
function spearmanExact(x, y) { return pearson(midranks(x), midranks(y)); }
function spearmanNoTiesShortcut(x, y) {
  const rx = midranks(x), ry = midranks(y);
  const n = x.length;
  let d2 = 0;
  for (let i = 0; i < n; i++) d2 += (rx[i] - ry[i]) * (rx[i] - ry[i]);
  return 1 - 6 * d2 / (n * (n * n - 1));
}

/* ---------- 1. read the original spec (never modified) ---------- */
const specRaw = fs.readFileSync(SPEC_PATH, "utf8");
const spec = JSON.parse(specRaw);
const specSha = sha256(specRaw);
const corr = spec.calculators.find(c => c.id === "correlation");
if (!corr) fatal("original spec has no correlation calculator");
if (corr.worked_example.expected.spearman_rho !== SHORTCUT_RHO) {
  fatal("original recorded spearman_rho changed; refusing to build a v2 on an unexpected base state");
}

/* ---------- 2. cross-check the BATCH22 finding ---------- */
const stages = JSON.parse(fs.readFileSync(STAGES_PATH, "utf8"));
const finding = ((stages.calculators.find(c => c.calculator_id === "correlation") || {}).findings || [])
  .find(f => f.output === "spearman_rho");
if (!finding) fatal("spearman_rho finding not found in stages p22");
if (finding.exact_midrank_pearson !== EXACT_RHO || finding.recorded_expected !== SHORTCUT_RHO) {
  fatal("stages p22 finding values changed; refusing to build a v2 on an unexpected base state");
}

/* ---------- 3. live exact recomputation from the worked example ---------- */
const x = corr.worked_example.input.x;
const y = corr.worked_example.input.y;
const rhoExact = spearmanExact(x, y);
const rhoShortcut = spearmanNoTiesShortcut(x, y);
const rPearson = pearson(x, y);
if (rhoExact !== EXACT_RHO) fatal("exact midrank Spearman mismatch: " + rhoExact);
if (rhoShortcut !== SHORTCUT_RHO) fatal("no-ties shortcut mismatch: " + rhoShortcut);
if (Math.abs(rPearson - EXACT_PEARSON) > 1e-12) fatal("pearson mismatch: " + rPearson);

/* ---------- 4. build the corrected v2 spec (supersedes-not-edits) ---------- */
const v2 = {
  schema: "epiacademy.calculators-p7b-additions/1.1",
  meta: {
    phase: spec.meta.phase,
    batch: "BATCH24",
    created: spec.meta.created,
    corrected: DATE_CONSTANT,
    corrected_by: "tools/gen_calculator_spec_v2_p24.js",
    purpose_ar: "إصدار موصَف مُصحَّح prev-linked لحاسبة الارتباط: تصحيح قيمة spearman_rho المتوقعة من 0.75 (اختصار بلا تعادلات) إلى القيمة الدقيقة 0.7378647873726218 (سبيرمان = بيرسون على المراتب الوسطى، واعي بالتعادلات)، استجابةً لنتيجة التحقق المستقل في data/calculator-verification-stages-p22.json. بقية الحاسبات الأربع منقولة حرفياً دون تغيير.",
    relationship_to_legacy: spec.meta.relationship_to_legacy,
    verification_rule_ar: spec.meta.verification_rule_ar,
    status: "corrected_prev_linked_pending_specialist_review",
    supersedes: {
      file: "data/calculators-p7b-additions.json",
      sha256: specSha,
      supersede_mode: "prev_linked_new_version_no_retroactive_edit",
      evidence_ref: "data/calculator-verification-stages-p22.json",
      finding_output: "spearman_rho",
      finding_severity: "scientific_accuracy"
    }
  },
  summary: {
    calculators_total: spec.calculators.length,
    calculators_modified: ["correlation"],
    corrected_outputs: [{ calculator_id: "correlation", output: "spearman_rho", from: SHORTCUT_RHO, to: EXACT_RHO, display_4dp: 0.7379 }],
    calculators_unchanged_verbatim: spec.calculators.map(c => c.id).filter(id => id !== "correlation"),
    recorded_shortcut_rejected_as_exact: true,
    merged_into_calculators_json: false,
    learner_ui_exposure: false,
    merge_gating: "stages 4-6 of data/calculator-verification-stages-p22.json remain open; >=2 independent specialist reviewers required"
  },
  calculators: spec.calculators.map(c => {
    if (c.id !== "correlation") return c;
    const c2 = JSON.parse(JSON.stringify(c));
    c2.params.spearman_algorithm_ar = "التعريف الدقيق: مراتب وسطى (midranks) لكل متغير، ثم معامل بيرسون على المراتب — هذه هي صيغة سبيرمان المعتمدة عند وجود تعادلات؛ صيغة 1-6*مجموع فروق المراتب التربيعية/(ن(ن²-1)) هي اختصار صحيح فقط بلا تعادلات.";
    c2.worked_example.expected = {
      pearson_r: 0.7746,
      pearson_r_exact: EXACT_PEARSON,
      spearman_rho: EXACT_RHO,
      spearman_rho_display_4dp: 0.7379,
      spearman_method: "exact_spearman_pearson_on_midranks_ties_aware",
      spearman_note: "y has ties at 4 and 5 -> midranks 2.5 and 4.5; exact Spearman is the Pearson correlation on these midranks",
      spearman_no_ties_shortcut_value: SHORTCUT_RHO,
      spearman_no_ties_shortcut_status: "rejected_as_exact_value_applicable_only_without_ties",
      correction_ref: "BATCH24 prev-linked correction of the recorded 0.75 per the spearman_rho finding in data/calculator-verification-stages-p22.json"
    };
    c2.worked_example.interpretation_ar = "ارتباط قوي موجب (بيرسون 0.7746) وقوي (سبيرمان الدقيق 0.7379 ضمن نطاق 0.70-1.00)؛ الفرق بينهما ناتج عن العلاقة غير الخطية تماماً.";
    return c2;
  }),
  change_log: spec.change_log.concat([{
    date: DATE_CONSTANT,
    change_ar: "تصحيح prev-linked (BATCH24): قيمة spearman_rho المتوقعة في مثال حاسبة الارتباط صححت من 0.75 (اختصار بلا تعادلات) إلى القيمة الدقيقة 0.7378647873726218 (0.7379 على 4 خانات) مع توثيق الصيغة الدقيقة واعتماد المراتب الوسطى، وإضافة pearson_r_exact، وتصحيح سطر التفسير إلى النطاق القوي، ورفض قيمة الاختصار كقيمة دقيقة. الملف الأصلي data/calculators-p7b-additions.json بقي بلا مساس حرفياً.",
    classification: "D",
    evidence: "data/calculator-verification-stages-p22.json -> calculators[correlation].findings[spearman_rho]"
  }]),
  governance: "No merge into calculators.json (stays 12), no learner-UI exposure, no accreditation status change. This v2 file is the superseding candidate spec; the merge of the five P7b calculators remains gated on stages 4-6 with >=2 independent specialist reviewers. The original spec file is preserved byte-identical as a prev-linked record."
};

/* ---------- 5. deterministic write ---------- */
fs.writeFileSync(OUT_PATH, JSON.stringify(v2, null, 1) + "\n");
console.log("Wrote", OUT_PATH, fs.statSync(OUT_PATH).size + " bytes");
console.log("sha256(output):", sha256(fs.readFileSync(OUT_PATH)));
console.log("supersedes sha256(original):", specSha);
console.log("exact rho:", rhoExact, "| shortcut:", rhoShortcut, "| pearson:", rPearson);
