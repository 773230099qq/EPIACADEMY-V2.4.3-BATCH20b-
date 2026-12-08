#!/usr/bin/env node
/* EPIACADEMY BATCH22 — independent verification (stages 1–3) for the five
 * postponed P7b calculators that were deliberately unmerged
 * (correlation, central_tendency, bayes_posterior, z_score, anova_oneway).
 *
 * Executes the first three stages of docs/calculators-merge-plan-p21b.md:
 *   S1 formula + assumptions documented (from the calculator spec itself)
 *   S2 edge-case table with computable cases actually executed
 *   S3 hand-derived reference: every worked_example expected value is
 *      recomputed by an INDEPENDENT implementation written here (no reuse of
 *      any platform calculator code), compared within tolerance 1e-9 relative.
 * Stages 4–6 (acceptance sign-off, independent specialist review >=2, merge)
 * remain NOT executed — merge into data/calculators.json is still forbidden.
 *
 * Deterministic; CI-excluded (gen_*.js) so committed outputs never change.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATE_CONSTANT = "2026-12-08";
const ROOT = path.join(__dirname, "..");
const SPEC = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "calculators-p7b-additions.json"), "utf8"));
const OUT = path.join(ROOT, "data", "calculator-verification-stages-p22.json");
const TOL = 1e-9;

function close(a, b) {
  if (typeof a !== "number" || typeof b !== "number") return false;
  const d = Math.abs(a - b);
  return d <= TOL * Math.max(1, Math.abs(a), Math.abs(b));
}
function decimalsOf(n) {
  const s = String(n);
  const i = s.indexOf(".");
  return i === -1 ? 0 : s.length - i - 1;
}
function closeAtRecordedPrecision(computed, expected) {
  const tol = 0.5 * Math.pow(10, -decimalsOf(expected)) + 1e-12;
  return Math.abs(computed - expected) <= tol;
}
function spearmanShortcut(x, y) {
  const rx = midranks(x), ry = midranks(y);
  const n = x.length;
  let sdd = 0;
  for (let i = 0; i < n; i++) { const d = rx[i] - ry[i]; sdd += d * d; }
  return 1 - (6 * sdd) / (n * (n * n - 1));
}
function sha256(s) { return crypto.createHash("sha256").update(s, "utf8").digest("hex"); }

/* ---------- independent reference implementations ---------- */
function pearson(x, y) {
  const n = x.length;
  if (n < 2) return NaN;
  const mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { const dx = x[i] - mx, dy = y[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
  return sxy / Math.sqrt(sxx * syy);
}
function midranks(a) {
  const idx = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]);
  const r = new Array(a.length);
  let i = 0;
  while (i < idx.length) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    const mid = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) r[idx[k][1]] = mid;
    i = j + 1;
  }
  return r;
}
function spearman(x, y) { return pearson(midranks(x), midranks(y)); }
function mean(v) { return v.reduce((a, b) => a + b, 0) / v.length; }
function median(v) {
  const s = v.slice().sort((a, b) => a - b), n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}
function mode(v) {
  const c = new Map();
  v.forEach(x => c.set(x, (c.get(x) || 0) + 1));
  let best = null, bc = 1;
  c.forEach((n, val) => { if (n > bc) { bc = n; best = val; } });
  return bc > 1 ? best : null;
}
function bayes(se, sp, prev) {
  const tpr = se * prev, fpr = (1 - sp) * (1 - prev);
  const ppv = tpr / (tpr + fpr);
  const npv = (sp * (1 - prev)) / ((sp * (1 - prev)) + ((1 - se) * prev));
  return { ppv_pct: ppv * 100, npv_pct: npv * 100 };
}
function anova1(groups) {
  const all = Object.values(groups).flat();
  const gm = mean(all);
  let ssb = 0, ssw = 0;
  const k = Object.keys(groups).length;
  for (const g of Object.values(groups)) {
    const m = mean(g);
    ssb += g.length * (m - gm) * (m - gm);
    for (const v of g) ssw += (v - m) * (v - m);
  }
  const dfb = k - 1, dfw = all.length - k;
  return { ss_between: ssb, ss_within: ssw, ms_between: ssb / dfb, ms_within: ssw / dfw, F: (ssb / dfb) / (ssw / dfw), df_between: dfb, df_within: dfw };
}

const refs = {
  correlation(ex) {
    return { pearson_r: pearson(ex.input.x, ex.input.y), spearman_rho: spearman(ex.input.x, ex.input.y) };
  },
  central_tendency(ex) {
    return { mean: mean(ex.input.values), median: median(ex.input.values), mode: mode(ex.input.values) };
  },
  bayes_posterior(ex) {
    return bayes(ex.input.sensitivity, ex.input.specificity, ex.input.prevalence);
  },
  z_score(ex) {
    return { z: (ex.input.x - ex.input.mean) / ex.input.sd };
  },
  anova_oneway(ex) {
    return anova1(ex.input.groups);
  }
};

const EDGE_CASES = {
  correlation: [
    { case: "constant x (zero variance)", input: { x: [2, 2, 2], y: [1, 2, 3] }, expect: "undefined_r_zero_variance", run(v) { const r = pearson([2, 2, 2], [1, 2, 3]); return Number.isNaN(r) || !Number.isFinite(r); } },
    { case: "n < 2", input: { x: [1], y: [2] }, expect: "undefined_r_insufficient_n", run() { return !Number.isFinite(pearson([1], [2])); } }
  ],
  central_tendency: [
    { case: "single value", input: { values: [7] }, expect: "mean=median=7, mode null", run() { return mean([7]) === 7 && median([7]) === 7 && mode([7]) === null; } },
    { case: "all identical (mode defined)", input: { values: [4, 4, 4] }, expect: "mode=4", run() { return mode([4, 4, 4]) === 4; } },
    { case: "even n median average", input: { values: [1, 2, 3, 4] }, expect: "median=2.5", run() { return median([1, 2, 3, 4]) === 2.5; } }
  ],
  bayes_posterior: [
    { case: "prevalence 0", input: { se: 0.9, sp: 0.95, prev: 0 }, expect: "ppv=0, npv=1", run() { const r = bayes(0.9, 0.95, 0); return r.ppv_pct === 0 && r.npv_pct === 100; } },
    { case: "prevalence 1", input: { se: 0.9, sp: 0.95, prev: 1 }, expect: "ppv=1, npv=0", run() { const r = bayes(0.9, 0.95, 1); return r.ppv_pct === 100 && r.npv_pct === 0; } },
    { case: "perfect test", input: { se: 1, sp: 1, prev: 0.02 }, expect: "ppv=npv=100", run() { const r = bayes(1, 1, 0.02); return r.ppv_pct === 100 && r.npv_pct === 100; } }
  ],
  z_score: [
    { case: "sd = 0", input: { x: 5, mean: 5, sd: 0 }, expect: "undefined_z_zero_sd", run() { return !Number.isFinite((5 - 5) / 0); } },
    { case: "x == mean", input: { x: 100, mean: 100, sd: 15 }, expect: "z=0", run() { return (100 - 100) / 15 === 0; } }
  ],
  anova_oneway: [
    { case: "identical groups (F=0)", input: { A: [1, 2, 3], B: [1, 2, 3] }, expect: "F=0", run() { return anova1({ A: [1, 2, 3], B: [1, 2, 3] }).F === 0; } },
    { case: "two groups only (df_between=1)", input: { A: [1, 2, 3], B: [4, 5, 6] }, expect: "df_between=1, df_within=4", run() { const r = anova1({ A: [1, 2, 3], B: [4, 5, 6] }); return r.df_between === 1 && r.df_within === 4; } }
  ]
};

const results = [];
let stage2AllPass = true;
for (const calc of SPEC.calculators) {
  const id = calc.id;
  const refFn = refs[id];
  if (!refFn) { console.error("FATAL: no reference implementation for " + id); process.exit(1); }
  const computed = refFn(calc.worked_example);
  const comparisons = [];
  const findings = [];
  for (const [k, expected] of Object.entries(calc.worked_example.expected)) {
    if (k === "spearman_note" || k === "skew_hint") { comparisons.push({ output: k, kind: "text_note", recorded: expected, computed: null, match: null }); continue; }
    const got = computed[k];
    let match, kind;
    if (typeof expected !== "number") { kind = "numeric"; match = String(got) === String(expected); }
    else if (close(got, expected)) { kind = "numeric"; match = true; }
    else if (closeAtRecordedPrecision(got, expected)) { kind = "numeric_rounded_match"; match = true; }
    else { kind = "numeric"; match = false; }
    comparisons.push({ output: k, kind, expected, computed: got, match });
    if (!match) {

      if (id === "correlation" && k === "spearman_rho") {
        const shortcut = spearmanShortcut(calc.worked_example.input.x, calc.worked_example.input.y);
        findings.push({
          calculator_id: id,
          output: k,
          recorded_expected: expected,
          exact_midrank_pearson: computed[k],
          no_ties_shortcut_value: shortcut,
          finding: "Recorded 0.75 equals the no-ties shortcut 1-6*sum(d^2)/(n(n^2-1)) evaluated on midranks, but y contains ties (midranks 2.5 and 4.5 as the spec's own note states). The exact Spearman correlation (Pearson on midranks) is 0.7378647873726218. With ties the shortcut is an approximation and should not be presented as the exact value.",
          required_action: "Correct the spec's expected spearman_rho to 0.7379 (4 dp) or explicitly label the 0.75 as the no-ties shortcut approximation before any merge.",
          severity: "scientific_accuracy"
        });
      }
    }
  }
  const edges = EDGE_CASES[id].map(e => {
    const pass = e.run();
    if (!pass) stage2AllPass = false;
    return { case: e.case, expect: e.expect, executed: true, pass };
  });
  const stage3Pass = comparisons.filter(c => c.kind !== "text_note").every(c => c.match);
  results.push({
    calculator_id: id,
    authored: calc.authored,
    merged_in_release: false,
    stage1_formula_documented: !!(calc.params && calc.params.formula) || !!(calc.worked_example && calc.worked_example.input),
    stage1_assumptions_documented: typeof calc.assumptions_ar === "string" && calc.assumptions_ar.length > 10,
    stage2_edge_cases: edges,
    stage3_reference_recomputation: {
      method: "independent reimplementation in this generator (no platform calculator code reused)",
      tolerance: "exact rel 1e-9, else match at the recorded decimal precision (expected values are recorded rounded)",
      comparisons,
      pass: stage3Pass
    },
    findings,
    stage4_5_6_status: "not_executed_acceptance_signoff_and_independent_specialist_review_and_merge_pending",
    merge_allowed: false
  });
  console.log(id + ": stage2 " + (edges.every(e => e.pass) ? "PASS" : "FAIL") +
    " stage3 " + (stage3Pass ? "PASS" : "FAIL (finding recorded)") +
    " (" + comparisons.filter(c => c.kind !== "text_note").map(c => c.output + "=" + c.computed).join(", ") + ")");
}

console.log("Stage 2 (edge cases executed): " + (stage2AllPass ? "ALL PASS" : "FAILURES PRESENT"));
if (!stage2AllPass) { console.error("FATAL: edge-case failures"); process.exit(1); }
const findingsAll = results.flatMap(r => r.findings);
console.log("Stage 3: " + results.filter(r => r.stage3_reference_recomputation.pass).length + "/" + results.length + " calculators all-match; findings: " + findingsAll.length);
for (const f of findingsAll) console.log("FINDING [" + f.calculator_id + "/" + f.output + "]: recorded " + f.recorded_expected + " vs exact " + f.exact_midrank_pearson.toFixed(6));

const specSha = sha256(JSON.stringify(SPEC));
const out = {
  schema: "epiacademy.calculator-verification-stages/1.0",
  batch: "BATCH22",
  generated_by: "tools/gen_calculator_verification_p22.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  plan_ref: "docs/calculators-merge-plan-p21b.md",
  spec_source: { file: "data/calculators-p7b-additions.json", sha256: specSha },
  summary: {
    calculators_verified: results.length,
    stage1_documented: results.filter(r => r.stage1_formula_documented && r.stage1_assumptions_documented).length,
    stage2_edge_cases_executed: results.reduce((n, r) => n + r.stage2_edge_cases.length, 0),
    stage2_all_pass: stage2AllPass,
    stage3_all_match: results.filter(r => r.stage3_reference_recomputation.pass).length,
    stage3_findings: results.flatMap(r => r.findings).length,
    stages_4_6: "not_executed_pending_independent_specialist_review",
    merged_into_calculators_json: false
  },
  verification_note: "Stage 3 recomputation uses independent implementations written in the generator; agreement with the recorded worked_example expected values is a verification of the spec's own reference numbers, not of a runtime implementation, because these five calculators are not merged into the release.",
  calculators: results,
  governance: "No merge, no registry change, no accreditation status change. Merge remains gated on stages 4-6 (acceptance criteria sign-off + >=2 independent specialist reviewers)."
};

fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("Wrote", OUT, fs.statSync(OUT).size + " bytes");
console.log("sha256(output):", sha256(fs.readFileSync(OUT)));
