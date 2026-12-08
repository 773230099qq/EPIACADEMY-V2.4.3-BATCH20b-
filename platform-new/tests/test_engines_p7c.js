#!/usr/bin/env node
/* P7c engine tests — known hand-derived values, not self-consistency.
 * Agreement: kappa examples derived by hand; ICC(2,1) two-rater shift case = 5/6
 * (SSB=20, SSR=2.5, SSE=0, MSB=5, MSE=0, ICC=(5-0)/(5+2*(2.5)/5)=5/6).
 * Portfolio: synthetic timeline with deterministic expected flags. */
const A = require("../lib/agreement-engine.js");
const P = require("../lib/portfolio-engine.js");

let pass = 0, fail = 0;
function t(name, cond) {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}`);
  cond ? pass++ : fail++;
}
const close = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

/* --- kappa: hand-derived example (p0=4/6, pe=1/3 -> kappa=0.5) --- */
const r1 = [0, 0, 1, 1, 2, 2], r2 = [0, 1, 0, 1, 2, 2];
let k = A.cohenKappa(r1, r2);
t("kappa hand example = 0.5 (p0=4/6, pe=1/3)", close(k.kappa, 0.5) && close(k.p0, 4 / 6) && close(k.pe, 1 / 3));
k = A.cohenKappa([1, 2, 1, 2], [1, 2, 1, 2]);
t("kappa identical raters = 1.0", close(k.kappa, 1.0));
k = A.cohenKappa([0, 1, 0, 1], [1, 0, 1, 0]);
t("kappa full disagreement negative", k.kappa < 0);

/* --- quadratic weighted kappa: r1=[0,1,2] r2=[2,1,0], uniform marginals ->
    observed = 1/3, expected = 6/9 = 2/3, kappa = -1 (maximal disagreement) --- */
let kw = A.weightedKappa([0, 1, 2], [2, 1, 0], A.quadraticWeights(3));
t("quadratic weighted kappa reversed uniform = -1", close(kw.weighted_kappa, -1) &&
  close(kw.observed_weighted, 1 / 3) && close(kw.expected_weighted, 2 / 3));

/* --- ICC(2,1) hand-derived: constant shift -> 5/6 --- */
const icc = A.icc2_1([[1, 2], [2, 3], [3, 4], [4, 5], [5, 6]]);
t("ICC(2,1) constant-shift case = 5/6", close(icc.icc, 5 / 6));
const iccPerf = A.icc2_1([[1, 1], [2, 2], [3, 3], [4, 4], [5, 5]]);
t("ICC(2,1) identical raters = 1.0", close(iccPerf.icc, 1.0));

/* --- bootstrap: deterministic with seed; identical raters CI = [1,1] --- */
const ci1 = A.bootstrapIcCI([[1, 1], [2, 2], [3, 3], [4, 4], [5, 5]], { B: 400, seed: 7 });
t("bootstrap CI deterministic (same seed, identical raters -> [1,1])",
  close(ci1.ci[0], 1) && close(ci1.ci[1], 1));
const a1 = A.bootstrapIcCI([[1, 2], [2, 3], [3, 4], [4, 5], [5, 6]], { B: 400, seed: 7 });
const a2 = A.bootstrapIcCI([[1, 2], [2, 3], [3, 4], [4, 5], [5, 6]], { B: 400, seed: 7 });
t("bootstrap CI reproducible with fixed seed",
  JSON.stringify(a1.ci) === JSON.stringify(a2.ci) && a1.ci[0] <= a1.point && a1.point <= a1.ci[1]);
const kc1 = A.bootstrapKappaCI(r1, r2, { B: 400, seed: 11 });
t("bootstrap kappa CI contains point estimate", kc1.ci[0] <= kc1.point && kc1.point <= kc1.ci[1]);

/* --- portfolio engine: synthetic timeline --- */
const TL = [
  { date: "2025-01-10", epa: "EPA-05", pcs: ["PC-3"], setting: "S1", passed: true, rubric_scores: { D3: 1 }, critical_errors: [], reflection: "" },
  { date: "2025-03-15", epa: "EPA-05", pcs: ["PC-3"], setting: "S2", passed: true, rubric_scores: { D3: 2 }, critical_errors: [], reflection: "" },
  { date: "2025-06-01", epa: "EPA-02", pcs: ["PC-1"], setting: "S2", passed: true, rubric_scores: { D1: 3 }, critical_errors: [], reflection: "" },
  { date: "2025-09-20", epa: "EPA-01", pcs: ["PC-2"], setting: "S2", passed: false, rubric_scores: { D2: 1 }, critical_errors: ["causal from 2x2"], reflection: "" },
  { date: "2026-01-05", epa: "EPA-07", pcs: ["PC-6"], setting: "S3", passed: true, rubric_scores: { D6: 3 }, critical_errors: [], reflection: "" }
];
const prof = P.buildCompetencyProfile(TL, "2026-01-10");
t("profile: PC-2 unresolved critical error flagged", prof.competency_profile["PC-2"].unresolved_critical_errors === 1);
t("profile: PC-1/PC-3/PC-6 eligible, PC-2 not",
  prof.committee_input.distinct_eligible_pcs.includes("PC-1") &&
  prof.committee_input.distinct_eligible_pcs.includes("PC-3") &&
  prof.committee_input.distinct_eligible_pcs.includes("PC-6") &&
  !prof.committee_input.distinct_eligible_pcs.includes("PC-2"));
t("profile: breadth = 3", prof.committee_input.breadth === 3);
t("profile: settings max = S3", prof.committee_input.settings_max === "S3");
t("profile: invalid entry rejected", (() => {
  try { P.buildCompetencyProfile([{ date: "2025-01-01" }]); return false; }
  catch (e) { return true; }
})());
t("stale evidence: pass older than 18 months flagged", (() => {
  const old = [{ date: "2023-06-01", epa: "EPA-05", pcs: ["PC-3"], setting: "S2", passed: true, rubric_scores: { D3: 2 }, critical_errors: [], reflection: "" }];
  const p2 = P.buildCompetencyProfile(old, "2026-01-10");
  return p2.competency_profile["PC-3"].evidence_stale === true &&
    p2.committee_input.stale_pcs.includes("PC-3") &&
    !p2.committee_input.distinct_eligible_pcs.includes("PC-3");
})());
/* growth is measured across independent settings only (S1 guided work excluded by design) */
const growthTL = TL.concat([
  { date: "2025-11-10", epa: "EPA-05", pcs: ["PC-3"], setting: "S2", passed: true, rubric_scores: { D3: 3 }, critical_errors: [], reflection: "" }
]);
const growth = P.computeGrowthDelta(growthTL);
t("growth: D3 delta = +1 across independent performances only (2 -> 3, S1 entry excluded)",
  growth.D3.delta === 1 && growth.D3.first === 2 && growth.D3.last === 3 && growth.D3.observations === 2);
const dec = P.buildCommitteeDecisionInput(prof, { entrustment_target: 3.5 });
t("committee input: recency + critical checks wired", dec.checks.every(c => typeof c.met === "boolean"));

console.log(fail === 0 ? `\nALL ${pass} ENGINE TESTS PASSED` : `\n${fail} ENGINE TEST(S) FAILED`);
process.exit(fail === 0 ? 0 : 1);
