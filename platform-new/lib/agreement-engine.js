/* P7c: inter-rater agreement engine (pure functions, no dependencies).
 * Statistics chosen by instrument data type per docs/p7b-decisions.md section 5:
 *   - ordinal rubric scores (0-3): Cohen's kappa (unweighted) + quadratic weighted kappa
 *   - continuous scores: ICC(2,1) (Shrout-Fleiss absolute agreement, single rater)
 *   - CIs: deterministic seeded bootstrap (percentile, B resamples)
 * Limitations reported with every result: kappa prevalence paradox, small-n CI width.
 * References: Cohen 1960; Fleiss-Cohen 1973 weights; Shrout & Fleiss 1979; Koo & Li 2016;
 * McHugh 2012 (interpretation + prevalence caveats). Point estimates are literature formulas;
 * bootstrap CIs are a design decision [D] until a calibration cohort exists. */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function percentAgreement(r1, r2) {
  if (!Array.isArray(r1) || !Array.isArray(r2) || r1.length === 0 || r1.length !== r2.length)
    throw new Error("two equal-length non-empty rating arrays required");
  let agree = 0;
  for (let i = 0; i < r1.length; i++) if (r1[i] === r2[i]) agree++;
  return agree / r1.length;
}

function cohenKappa(r1, r2) {
  const n = r1.length;
  const cats = [...new Set([...r1, ...r2])].sort();
  let p0 = 0;
  const m1 = {}, m2 = {};
  for (const c of cats) { m1[c] = 0; m2[c] = 0; }
  for (let i = 0; i < n; i++) {
    if (r1[i] === r2[i]) p0++;
    m1[r1[i]]++; m2[r2[i]]++;
  }
  p0 /= n;
  let pe = 0;
  for (const c of cats) pe += (m1[c] / n) * (m2[c] / n);
  const kappa = pe === 1 ? 0 : (p0 - pe) / (1 - pe);
  return { p0, pe, kappa };
}

function weightedKappa(r1, r2, weightFn) {
  const n = r1.length;
  const cats = [...new Set([...r1, ...r2])].sort((a, b) => a - b);
  const k = cats.length;
  const idx = {}; cats.forEach((c, i) => (idx[c] = i));
  let ow = 0;
  const m1 = new Array(k).fill(0), m2 = new Array(k).fill(0);
  for (let i = 0; i < n; i++) {
    ow += weightFn(idx[r1[i]], idx[r2[i]], k);
    m1[idx[r1[i]]]++; m2[idx[r2[i]]]++;
  }
  ow /= n;
  let ew = 0;
  for (let i = 0; i < k; i++)
    for (let j = 0; j < k; j++)
      ew += (m1[i] / n) * (m2[j] / n) * weightFn(i, j, k);
  const kw = ew === 1 ? 0 : (ow - ew) / (1 - ew);
  return { observed_weighted: ow, expected_weighted: ew, weighted_kappa: kw };
}

function quadraticWeights(k) {
  return (i, j) => 1 - (i - j) * (i - j) / ((k - 1) * (k - 1));
}

/* ICC(2,1): two-way random effects, absolute agreement, single rater (Shrout-Fleiss). */
function icc2_1(matrix) {
  const n = matrix.length, k = matrix[0].length;
  let grand = 0;
  for (const row of matrix) for (const x of row) grand += x;
  grand /= n * k;
  const subjMean = matrix.map(r => r.reduce((a, b) => a + b, 0) / k);
  const raterMean = Array.from({ length: k }, (_, j) =>
    matrix.reduce((a, r) => a + r[j], 0) / n);
  let ssb = 0, ssr = 0, sst = 0;
  for (let i = 0; i < n; i++) ssb += k * (subjMean[i] - grand) ** 2;
  for (let j = 0; j < k; j++) ssr += n * (raterMean[j] - grand) ** 2;
  for (const row of matrix) for (const x of row) sst += (x - grand) ** 2;
  const sse = sst - ssb - ssr;
  const msb = ssb / (n - 1), msr = ssr / (k - 1), mse = sse / ((n - 1) * (k - 1));
  const denom = msb + (k - 1) * mse + k * (msr - mse) / n;
  return { icc: denom === 0 ? 1 : (msb - mse) / denom, msb, msr, mse, n, k };
}

/* Deterministic bootstrap CI. rows: n x k rating matrix (ICC) or two arrays (kappa). */
function bootstrapIcCI(matrix, opts) {
  const o = opts || {};
  const B = o.B || 2000, seed = o.seed || 20260102, alpha = o.alpha || 0.05;
  const rnd = mulberry32(seed);
  const n = matrix.length, k = matrix[0].length;
  const stats = [];
  for (let b = 0; b < B; b++) {
    const sample = [];
    for (let i = 0; i < n; i++) sample.push(matrix[Math.floor(rnd() * n)].slice());
    stats.push(icc2_1(sample).icc);
  }
  stats.sort((a, b) => a - b);
  return {
    point: icc2_1(matrix).icc,
    ci: [stats[Math.floor(alpha / 2 * B)], stats[Math.floor((1 - alpha / 2) * B) - 1]],
    method: `percentile bootstrap, B=${B}, seed=${seed}, ICC(2,1)`
  };
}

function bootstrapKappaCI(r1, r2, opts) {
  const o = opts || {};
  const B = o.B || 2000, seed = o.seed || 20260102, alpha = o.alpha || 0.05;
  const rnd = mulberry32(seed);
  const n = r1.length;
  const stats = [];
  for (let b = 0; b < B; b++) {
    const s1 = [], s2 = [];
    for (let i = 0; i < n; i++) { const j = Math.floor(rnd() * n); s1.push(r1[j]); s2.push(r2[j]); }
    stats.push(cohenKappa(s1, s2).kappa);
  }
  stats.sort((a, b) => a - b);
  return {
    point: cohenKappa(r1, r2).kappa,
    ci: [stats[Math.floor(alpha / 2 * B)], stats[Math.floor((1 - alpha / 2) * B) - 1]],
    method: `percentile bootstrap, B=${B}, seed=${seed}, Cohen kappa`
  };
}

const LIMITATIONS = {
  kappa_ar: "قيود: κ يتأثر بتفاوت الانتشار (prevalence paradox) — مع تفاوت حاد في التوزيعات قد يبدو منخفضًا رغم اتفاق عالٍ؛ يُقرأ مع p0 دائمًا. عتبات Landis-Koch اصطلاحية لا قوانين.",
  icc_ar: "قيود: ICC(2,1) يفترض تباينات أخطاء متجانسة؛ يُحكم على الحد الأدنى لفترة الثقة 95% وفق Koo & Li 2016 وليس على النقطة.",
  bootstrap_ar: "فترة الثقة بوابةً معاينة إعادة المعاينة (bootstrap) — تصميم أكاديمي حتى وجود عينة معايرة حقيقية؛ البذرة مثبتة لإعادة الإنتاج."
};

module.exports = {
  mulberry32, percentAgreement, cohenKappa, weightedKappa, quadraticWeights,
  icc2_1, bootstrapIcCI, bootstrapKappaCI, LIMITATIONS
};
