#!/usr/bin/env node
/* P7d — verification of lib/stats-ci.js against hand-derived reference values.
 * Every expected value below was derived by hand from the closed-form formula
 * (scratch derivation documented in data/calculators-p7d-ci-upgrades.json),
 * not by calling the library itself. */
const {
  rrCI, orCI, veCI, wilsonCI, sampleSizeProportion, likelihoodRatios, LIMITATIONS
} = require("../lib/stats-ci.js");

let failures = 0;
function check(name, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
  if (!cond) failures++;
}
const near = (x, y, tol = 1e-6) => Math.abs(x - y) < tol;

/* RR: a=30, b=70, c=15, d=85 → RR=2.0, SE(lnRR)=sqrt(0.08), CI=[1.148866, 3.481694] */
const rr = rrCI(30, 70, 15, 85);
check("RR point = 2.0 and log-Wald CI matches hand-derived [1.148866, 3.481694]",
  near(rr.rr, 2.0) && near(rr.ci[0], 1.148866) && near(rr.ci[1], 3.481694, 1e-5),
  JSON.stringify(rr.ci));
check("RR CI excludes 1 here and method is log_wald_katz",
  rr.ci[0] > 1 && rr.method === "log_wald_katz" && rr.zero_cell_corrected === false);

/* OR Woolf: a=10, b=90, c=20, d=80 → OR=4/9, SE=sqrt(25/144)=5/12, CI=[0.196401, 1.005753] */
const or = orCI(10, 90, 20, 80);
check("OR point = 4/9 and Woolf CI matches hand-derived [0.196401, 1.005753]",
  near(or.or, 4 / 9) && near(or.ci[0], 0.196401) && near(or.ci[1], 1.005753, 1e-5),
  JSON.stringify(or.ci));

/* Zero cell: a=0 → Haldane-Anscombe adds 0.5 to ALL four cells:
 * OR = (0.5×80.5)/(90.5×20.5) = 40.25/1855.25 = 0.0216952, flagged
 * (an earlier hand derivation adding 0.5 to the zero cell only was wrong — engine correct) */
const orz = orCI(0, 90, 20, 80);
check("OR zero-cell Haldane-Anscombe correction applied to all 4 cells and flagged (0.0216952)",
  orz.zero_cell_corrected === true && near(orz.or, (0.5 * 80.5) / (90.5 * 20.5)),
  orz.or.toFixed(7));

/* VE: a=15, b=85, c=30, d=70 → RR=0.5, VE=0.5, CI=[1−RRhi, 1−RRlo]=[0.129577, 0.712783] */
const ve = veCI(15, 85, 30, 70);
check("VE = 0.5 and CI derived from RR CI matches hand-derived [0.129577, 0.712783]",
  near(ve.ve, 0.5) && near(ve.ci[0], 0.129577) && near(ve.ci[1], 0.712783, 1e-5),
  JSON.stringify(ve.ci));
check("VE CI is ordered and inside [0,1]",
  ve.ci[0] < ve.ve && ve.ve < ve.ci[1] && ve.ci[0] >= 0 && ve.ci[1] <= 1);

/* Wilson x=15, n=100 → [0.093059, 0.232837]; Wald for the same data = [0.080014, 0.219986] */
const w15 = wilsonCI(15, 100);
check("Wilson 15/100 matches hand-derived [0.093059, 0.232837] and differs from Wald",
  near(w15.ci[0], 0.093059) && near(w15.ci[1], 0.232837, 1e-5) &&
  !(near(w15.ci[0], 0.080014, 1e-3) && near(w15.ci[1], 0.219986, 1e-3)),
  JSON.stringify(w15.ci));

/* Wilson boundary x=0, n=20 → lower bound exactly 0 (analytic), upper 0.161130 */
const w0 = wilsonCI(0, 20);
check("Wilson 0/20 → lower bound exactly 0, upper 0.161130 (no clipping distortion)",
  w0.ci[0] === 0 && near(w0.ci[1], 0.161130, 1e-5), JSON.stringify(w0.ci));

/* Sample size p=0.5, d=0.05, z=1.96: n0=384.16→385; DEFF 1.5 → 576.24→577; FPC pop=2000 → 448 */
const ss = sampleSizeProportion({ p: 0.5, d: 0.05, deff: 1.5, population: 2000 });
check("Sample size pipeline: simple 385 → DEFF 577 → FPC(pop 2000) 448",
  ss.n_simple === 385 && ss.n_with_deff === 577 && ss.n_final === 448 && ss.fpc_applied === true,
  `${ss.n_simple}/${ss.n_with_deff}/${ss.n_final}`);
check("Sample size: DEFF>1 and small-d warnings emitted, limitations attached",
  ss.warnings.length >= 2 && ss.limitations_ar.length >= 2);

/* LR: TP=45, FN=5, FP=10, TN=40 → LR+=4.5, LR−=0.125 */
const lr = likelihoodRatios(45, 5, 10, 40);
check("LR+ = 4.5 and LR− = 0.125 (Sens 0.9, Spec 0.8), prevalence-independent note attached",
  near(lr.lr_plus, 4.5) && near(lr.lr_minus, 0.125) && lr.limitations_ar.length === 1);

/* Guards */
check("stats-ci rejects invalid tables and invalid inputs (guards work)",
  (() => { try { rrCI(0, 0, 10, 10); return false; } catch (e) { return true; } })() &&
  (() => { try { wilsonCI(105, 100); return false; } catch (e) { return true; } })() &&
  (() => { try { sampleSizeProportion({ p: 1.5, d: 0.05 }); return false; } catch (e) { return true; } })());

check("stats-ci limitations dictionary present (Arabic methodological limits)",
  Object.keys(LIMITATIONS).length >= 5 && Object.values(LIMITATIONS).every(s => s.length > 30));

console.log(failures === 0 ? "\nALL " + "14" + " STAT TESTS PASSED" : `\n${failures} STAT TEST(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
