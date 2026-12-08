#!/usr/bin/env node
/* EPIACADEMY BATCH24 tests.
 * Verifies the prev-linked corrected calculator spec (data/calculators-p7b-additions-v2-spearman.json)
 * against live repository state: the original spec is byte-preserved, the Spearman
 * expected value is corrected to the exact ties-aware value 0.7378647873726218 with the
 * no-ties shortcut 0.75 recorded as rejected-as-exact, the four other calculators are
 * carried verbatim, the correction is cross-linked to the BATCH22 finding in
 * data/calculator-verification-stages-p22.json, and there is no merge, no
 * calculators.json change and no learner-UI exposure. CI-safe: no dependency on any
 * file outside the repository. No accreditation claims are made or changed.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
let failures = 0;
function check(name, cond) {
  console.log((cond ? "PASS" : "FAIL") + "  " + name);
  if (!cond) failures++;
}
function sha256(s) { return crypto.createHash("sha256").update(s, "utf8").digest("hex"); }

const orig = JSON.parse(fs.readFileSync(path.join(ROOT, "data/calculators-p7b-additions.json"), "utf8"));
const origRaw = fs.readFileSync(path.join(ROOT, "data/calculators-p7b-additions.json"), "utf8");
const v2 = JSON.parse(fs.readFileSync(path.join(ROOT, "data/calculators-p7b-additions-v2-spearman.json"), "utf8"));
const stages = JSON.parse(fs.readFileSync(path.join(ROOT, "data/calculator-verification-stages-p22.json"), "utf8"));

/* ---------- 1. original spec preserved (supersedes-not-edits) ---------- */
const origCorr = orig.calculators.find(c => c.id === "correlation");
check("p24 original spec untouched: spearman_rho still 0.75, status still authored_p7b_pending_approval",
  origCorr.worked_example.expected.spearman_rho === 0.75 &&
  orig.meta.status === "authored_p7b_pending_approval");
check("p24 supersedes.sha256 matches the live sha256 of the original file",
  v2.meta.supersedes.file === "data/calculators-p7b-additions.json" &&
  v2.meta.supersedes.sha256 === sha256(origRaw) &&
  v2.meta.supersedes.supersede_mode === "prev_linked_new_version_no_retroactive_edit");

/* ---------- 2. v2 structure ---------- */
check("p24 v2 schema/status/batch/date_constant",
  v2.schema === "epiacademy.calculators-p7b-additions/1.1" &&
  v2.meta.status === "corrected_prev_linked_pending_specialist_review" &&
  v2.meta.batch === "BATCH24" && v2.meta.corrected === "2026-12-08");
const unchanged = v2.summary.calculators_unchanged_verbatim;
check("p24 only the correlation calculator is modified; the other four are carried verbatim",
  v2.summary.calculators_total === 5 &&
  Array.isArray(v2.summary.corrected_outputs) && v2.summary.corrected_outputs.length === 1 &&
  v2.summary.corrected_outputs[0].output === "spearman_rho" &&
  unchanged.length === 4 &&
  unchanged.every(id => {
    const a = orig.calculators.find(c => c.id === id);
    const b = v2.calculators.find(c => c.id === id);
    return JSON.stringify(a) === JSON.stringify(b);
  }));

/* ---------- 3. corrected expected values ---------- */
const c2 = v2.calculators.find(c => c.id === "correlation");
const e = c2.worked_example.expected;
check("p24 corrected spearman_rho is the exact ties-aware value 0.7378647873726218 with 4dp display 0.7379",
  e.spearman_rho === 0.7378647873726218 && e.spearman_rho_display_4dp === 0.7379 &&
  e.spearman_method === "exact_spearman_pearson_on_midranks_ties_aware");
check("p24 the recorded 0.75 is kept only as a labeled rejected no-ties shortcut, never as the expected value",
  e.spearman_no_ties_shortcut_value === 0.75 &&
  e.spearman_no_ties_shortcut_status === "rejected_as_exact_value_applicable_only_without_ties" &&
  e.spearman_rho !== 0.75);
check("p24 pearson_r recorded 0.7746 plus exact 0.7745966692414834",
  e.pearson_r === 0.7746 && e.pearson_r_exact === 0.7745966692414834);
check("p24 ties note and correction ref present; interpretation updated to the strong band with 0.7379",
  typeof e.spearman_note === "string" && e.spearman_note.indexOf("ties") !== -1 &&
  e.correction_ref.indexOf("BATCH24") !== -1 &&
  c2.worked_example.interpretation_ar.indexOf("0.7379") !== -1 &&
  c2.worked_example.interpretation_ar.indexOf("0.70-1.00") !== -1);
check("p24 spec documents the exact midrank algorithm and the no-ties-only scope of the shortcut",
  typeof c2.params.spearman_algorithm_ar === "string" &&
  c2.params.spearman_algorithm_ar.indexOf("midranks") !== -1 &&
  c2.params.spearman_algorithm_ar.indexOf("\u0628\u0644\u0627 \u062a\u0639\u0627\u062f\u0644\u0627\u062a") !== -1);

/* ---------- 4. independent live recomputation (from scratch) ---------- */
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
  const mx = x.reduce((s, v) => s + v, 0) / n;
  const my = y.reduce((s, v) => s + v, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { const dx = x[i] - mx, dy = y[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
  return sxy / Math.sqrt(sxx * syy);
}
const x = c2.worked_example.input.x;
const y = c2.worked_example.input.y;
const ry = midranks(y);
check("p24 live midranks of y are [1, 2.5, 4.5, 2.5, 4.5] as the spec note states",
  JSON.stringify(ry) === JSON.stringify([1, 2.5, 4.5, 2.5, 4.5]));
const rhoExact = pearson(midranks(x), ry);
let d2 = 0;
const rx = midranks(x);
for (let i = 0; i < x.length; i++) d2 += (rx[i] - ry[i]) * (rx[i] - ry[i]);
const rhoShortcut = 1 - 6 * d2 / (x.length * (x.length * x.length - 1));
check("p24 live recomputation: exact rho 0.7378647873726218, shortcut 0.75, and the two genuinely differ",
  rhoExact === 0.7378647873726218 && rhoShortcut === 0.75 && rhoExact !== rhoShortcut &&
  e.spearman_rho === rhoExact);

/* ---------- 5. evidence linkage to the BATCH22 finding ---------- */
const f = ((stages.calculators.find(c => c.calculator_id === "correlation") || {}).findings || [])
  .find(f => f.output === "spearman_rho");
check("p24 correction matches the BATCH22 finding exactly (recorded 0.75 vs exact 0.7378647873726218)",
  f && f.recorded_expected === 0.75 && f.exact_midrank_pearson === 0.7378647873726218 &&
  v2.meta.supersedes.evidence_ref === "data/calculator-verification-stages-p22.json" &&
  v2.meta.supersedes.finding_output === "spearman_rho");
check("p24 change_log preserves the original entries and appends a documented BATCH24 correction",
  v2.change_log.length === orig.change_log.length + 1 &&
  v2.change_log.slice(0, orig.change_log.length).every((cl, i) => JSON.stringify(cl) === JSON.stringify(orig.change_log[i])) &&
  v2.change_log[v2.change_log.length - 1].classification === "D" &&
  v2.change_log[v2.change_log.length - 1].evidence.indexOf("spearman_rho") !== -1);

/* ---------- 6. governance: no merge, no learner exposure ---------- */
const cjson = JSON.parse(fs.readFileSync(path.join(ROOT, "data/calculators.json"), "utf8"));
const calcSite = fs.readFileSync(path.join(ROOT, "site/calculators.js"), "utf8");
const coreSite = fs.readFileSync(path.join(ROOT, "site/core.js"), "utf8");
const release = fs.readFileSync(path.join(ROOT, "site/releases/EPIACADEMY-V2.6.0-BATCH23.html"), "utf8");
const calcCount = Array.isArray(cjson) ? cjson.length : (cjson.calculators ? cjson.calculators.length : (cjson.count || Object.keys(cjson).length));
check("p24 calculators.json still has 12 calculators",
  calcCount === 12);
const v2Name = "calculators-p7b-additions-v2-spearman.json";
check("p24 no learner-UI exposure: v2 filename absent from calculators.js, core.js and the V2.6.0 release",
  calcSite.indexOf(v2Name) === -1 && coreSite.indexOf(v2Name) === -1 && release.indexOf(v2Name) === -1);
check("p24 summary declares no merge and no learner exposure",
  v2.summary.merged_into_calculators_json === false && v2.summary.learner_ui_exposure === false &&
  v2.summary.merge_gating.indexOf("stages 4-6") !== -1);

console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
