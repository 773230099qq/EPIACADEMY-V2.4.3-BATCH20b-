#!/usr/bin/env node
/* P7d — diverse-scenario tests for lib/agreement-engine.js and lib/portfolio-engine.js.
 * Expected values hand-derived (derivation noted per check). Covers: rater severity
 * bias vs absolute agreement, kappa prevalence paradox, bootstrap determinism,
 * unresolved critical errors, stale evidence, S1-only performers, growth across
 * settings, committee checks, and entry validation. */
const eng = require("../lib/agreement-engine.js");
const pfe = require("../lib/portfolio-engine.js");

let failures = 0;
function check(name, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
  if (!cond) failures++;
}
const near = (x, y, tol = 1e-6) => Math.abs(x - y) < tol;

/* ---- agreement-engine ---- */

/* Constant rater agreeing with own marginal: r1=[0,0,1,1,2,2], r2 all 0
 * → p0 = 2/6, pe = (2/6)(1) = 1/3 → κ = 0 exactly (hand-derived). */
const k0 = eng.cohenKappa([0, 0, 1, 1, 2, 2], [0, 0, 0, 0, 0, 0]);
check("constant rater aligned with marginal → κ = 0 (p0 = pe = 1/3)",
  near(k0.p0, 1 / 3) && near(k0.pe, 1 / 3) && near(k0.kappa, 0), JSON.stringify(k0));

/* Shifted ratings, quadratic weights, k=3: 4 pairs off by 1 (w=0.75) and
 * 2 pairs (2,0) off by 2 (w=0) → obs = (4×0.75+2×0)/6 = 0.5; uniform marginals
 * → exp = 2/3; κw = (0.5−2/3)/(1−2/3) = −0.5 (hand-derived; an earlier hand
 * derivation labeling this pattern "uniform one-step shift" was wrong — engine correct). */
const kw = eng.weightedKappa([0, 0, 1, 1, 2, 2], [1, 1, 2, 2, 0, 0], eng.quadraticWeights(3));
check("mixed 1-step/2-step disagreement with quadratic weights → κw = −0.5 (obs=0.5, exp=2/3)",
  near(kw.observed_weighted, 0.5) && near(kw.expected_weighted, 2 / 3) && near(kw.weighted_kappa, -0.5),
  JSON.stringify(kw));

/* Rater severity bias: rater2 = rater1 + 2 → perfectly correlated but
 * ICC(2,1) absolute agreement = 5/11 ≈ 0.4545 (MSB=10/3, MSR=8, SSE=0, MSE=0). */
const iccBias = eng.icc2_1([[1, 3], [2, 4], [3, 5], [4, 6]]);
check("rater severity bias: ICC(2,1) = 5/11 < 0.5 despite perfect linear correlation",
  near(iccBias.icc, 5 / 11) && iccBias.icc < 0.5 && near(iccBias.msb, 10 / 3) && iccBias.msr === 8,
  `icc=${iccBias.icc}`);

/* Prevalence paradox: 90% raw agreement but κ = 0.615385 (p0=0.9, pe=0.74). */
const rA = [0, 0, 0, 0, 0, 0, 0, 0, 0, 1];
const rB = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1];
const kPar = eng.cohenKappa(rA, rB);
check("prevalence paradox: percentAgreement 0.9 but κ = 0.615385",
  near(eng.percentAgreement(rA, rB), 0.9) && near(kPar.p0, 0.9) && near(kPar.pe, 0.74) &&
  near(kPar.kappa, 0.615385, 1e-5), `p0=${kPar.p0} κ=${kPar.kappa}`);

/* Bootstrap determinism: same seed → identical CI; CI contains the point estimate. */
const b1 = eng.bootstrapKappaCI(rA, rB, { B: 2000, seed: 20260102 });
const b2 = eng.bootstrapKappaCI(rA, rB, { B: 2000, seed: 20260102 });
check("bootstrap κ CI deterministic with fixed seed and contains the point estimate",
  JSON.stringify(b1) === JSON.stringify(b2) && b1.ci[0] <= b1.point + 1e-12 && b1.point <= b1.ci[1] + 1e-12,
  JSON.stringify(b1.ci));

const bi1 = eng.bootstrapIcCI([[1, 3], [2, 4], [3, 5], [4, 6]], { B: 2000, seed: 20260102 });
const bi2 = eng.bootstrapIcCI([[1, 3], [2, 4], [3, 5], [4, 6]], { B: 2000, seed: 20260102 });
check("bootstrap ICC CI deterministic and contains 5/11",
  JSON.stringify(bi1) === JSON.stringify(bi2) && bi1.ci[0] <= 5 / 11 && 5 / 11 <= bi1.ci[1],
  JSON.stringify(bi1.ci));

/* ---- portfolio-engine ---- */

/* Unresolved critical error blocks eligibility: S2 fail with planted critical error. */
const tCritical = [{ date: "2026-01-01", epa: "EPA-01", pcs: ["PC-2"], setting: "S2",
  rubric_scores: { D2: 1 }, critical_errors: ["\u0642\u0627\u0645\u0648\u0633 \u062e\u0627\u0637\u0626"], passed: false }];
const pCrit = pfe.buildCompetencyProfile(tCritical, "2026-01-15");
check("unresolved critical error: flagged per-PC and globally, PC-2 NOT eligible",
  pCrit.competency_profile["PC-2"].unresolved_critical_errors === 1 &&
  pCrit.committee_input.unresolved_critical_errors_any === true &&
  !pCrit.committee_input.distinct_eligible_pcs.includes("PC-2"));

/* Stale evidence: independent pass 24 months before asOf (> 18) → stale, ineligible. */
const tStale = [{ date: "2024-01-05", epa: "EPA-02", pcs: ["PC-1"], setting: "S2",
  rubric_scores: { D1: 3 }, critical_errors: [], passed: true }];
const pStale = pfe.buildCompetencyProfile(tStale, "2026-01-05");
check("stale evidence (24 months > 18): flagged in stale_pcs and excluded from eligibility",
  pStale.competency_profile["PC-1"].evidence_stale === true &&
  pStale.committee_input.stale_pcs.includes("PC-1") &&
  !pStale.committee_input.distinct_eligible_pcs.includes("PC-1"));

/* S1-only performer: many guided passes, zero independent performances → ineligible,
 * settings ceiling stays S1 → independent_setting_reached check fails. */
const tS1 = [1, 2, 3].map(i => ({ date: `2025-06-0${i}`, epa: "EPA-03", pcs: ["PC-4"],
  setting: "S1", rubric_scores: { D4: 3 }, critical_errors: [], passed: true }));
const pS1 = pfe.buildCompetencyProfile(tS1, "2026-01-01");
check("S1-only performer: passed_independent = 0, not eligible, settings_max = S1",
  pS1.competency_profile["PC-4"].passed_independent === 0 &&
  pS1.competency_profile["PC-4"].independent_performances === 0 &&
  pS1.committee_input.settings_max === "S1" &&
  !pS1.committee_input.distinct_eligible_pcs.includes("PC-4"));

/* Growth across independent settings only: S1 excluded by design; S2→S3 delta = +2. */
const tGrowth = [
  { date: "2025-01-10", epa: "EPA-05", pcs: ["PC-3"], setting: "S1", rubric_scores: { D3: 1 }, critical_errors: [], passed: true },
  { date: "2025-09-10", epa: "EPA-05", pcs: ["PC-3"], setting: "S2", rubric_scores: { D3: 1 }, critical_errors: [], passed: true },
  { date: "2025-12-10", epa: "EPA-05", pcs: ["PC-3"], setting: "S3", rubric_scores: { D3: 3 }, critical_errors: [], passed: true }
];
const g = pfe.computeGrowthDelta(tGrowth);
check("growth delta computed on S2/S3 only: first=1, last=3, delta=+2, S1 observation excluded",
  g.D3.first === 1 && g.D3.last === 3 && g.D3.delta === 2 && g.D3.observations === 2,
  JSON.stringify(g.D3));

/* Committee checks: breadth 2 vs target 4 → breadth_vs_target NOT met; critical/recency clean. */
const tBreadth = [
  { date: "2025-10-01", epa: "EPA-02", pcs: ["PC-1"], setting: "S2", rubric_scores: { D1: 3 }, critical_errors: [], passed: true },
  { date: "2025-11-01", epa: "EPA-05", pcs: ["PC-3"], setting: "S2", rubric_scores: { D3: 2 }, critical_errors: [], passed: true }
];
const pB = pfe.buildCompetencyProfile(tBreadth, "2026-01-01");
const dLow = pfe.buildCommitteeDecisionInput(pB, { entrustment_target: 4 });
check("committee input: breadth 2 vs target 4 → breadth check fails, other three checks pass",
  dLow.checks.find(c => c.id === "breadth_vs_target").met === false &&
  dLow.checks.find(c => c.id === "no_unresolved_critical").met === true &&
  dLow.checks.find(c => c.id === "evidence_recency").met === true &&
  dLow.checks.find(c => c.id === "independent_setting_reached").met === true);

/* Healthy profile: 2 eligible PCs, target 2 → all four checks met. */
const dOk = pfe.buildCommitteeDecisionInput(pB, { entrustment_target: 2 });
check("committee input: breadth 2 vs target 2 → all four checks met",
  dOk.checks.every(c => c.met === true) && pB.committee_input.breadth === 2);

/* Entry validation: missing rubric_scores, bad setting, empty pcs all rejected;
 * buildCompetencyProfile throws on any invalid entry. */
const bad1 = { date: "2025-01-01", epa: "EPA-01", pcs: ["PC-2"], setting: "S4", rubric_scores: { D2: 1 }, passed: true };
const bad2 = { date: "2025-01-01", epa: "EPA-01", pcs: [], setting: "S2", rubric_scores: { D2: 1 }, passed: true };
const bad3 = { date: "2025-01-01", epa: "EPA-01", pcs: ["PC-2"], setting: "S2", passed: true };
check("entry validation rejects bad setting / empty pcs / missing rubric_scores; profile throws on invalid timeline",
  pfe.validateEntry(bad1) === false && pfe.validateEntry(bad2) === false && pfe.validateEntry(bad3) === false &&
  (() => { try { pfe.buildCompetencyProfile([bad1]); return false; } catch (e) { return true; } })());

/* monthsBetween month-granularity: 2025-12-31 → 2026-01-01 = 1 month (coarse by design;
 * staleness margin of 18 months makes this coarseness conservative-safe). */
check("monthsBetween crosses year boundary at month granularity (1, not 0)",
  pfe.monthsBetween("2025-12-31", "2026-01-01") === 1);

console.log(failures === 0 ? "\nALL 14 ENGINE SCENARIO TESTS PASSED" : `\n${failures} ENGINE SCENARIO TEST(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
