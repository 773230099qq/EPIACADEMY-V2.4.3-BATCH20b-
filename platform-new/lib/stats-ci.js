/* P7d: confidence-interval and design-effect statistics layer for the
 * epidemiological calculators. Pure functions, no dependencies.
 * Adds exactly what calculators-audit-p7c.json documented as missing:
 *   - CI for RR (log-Wald, Katz) and OR (Woolf) with Haldane-Anscombe 0.5
 *     zero-cell correction, and VE CI derived from the RR CI
 *   - Wilson score interval for proportions (no clipping distortion; the
 *     analytic Wilson bounds already lie inside [0,1])
 *   - DEFF + finite population correction for sample size
 *   - Likelihood ratios LR+/LR-
 * Legacy site/calculators.js and data/calculators.json are NOT modified:
 * this is an additive layer to be wired into the calculator UI at build time. */

const LIMITATIONS = {
  log_wald_ci_ar: "فترة الثقة اللوغاريتمية (Katz/Woolf) تقريب طبيعي على مقياس ln — تحتاج عدداً كافياً من الحالات في كل مجموعة؛ مع خلايا صفرية تُطبَّق تصحيح Haldane-Anscombe 0.5 وتُعلَّم النتيجة، والبديل الأدق هو الطرق الدقيقة (exact) خارج هذه الطبقة.",
  wilson_vs_wald_ar: "Wilson يُفضَّل على Wald عند العينات الصغيرة أو النسب القريبة من 0/1؛ حدود Wilson تحليلياً داخل [0,1] دائماً، فأي تقييد هنا معالجة حدود عددية لا إخفاء تشويه.",
  deff_default_ar: "DEFF الافتراضي 1.0 يعني عينة بسيطة؛ أي قيمة >1 يجب تبريرها من مسوح سابقة في سياق مشابه — القيمة الافتراضية ليست ادعاءً بأن التصميم عنقودي.",
  fpc_rule_ar: "تصحيح المجتمع المحدود FPC يؤثر معنوياً فقط عندما تتجاوز العينة نحو 5% من المجتمع؛ توثيق قاعدة تقريبية شائعة لا معيار ملزم.",
  lr_prevalence_ar: "LR+ وLR− لا يعتمدان على الانتشار (بعكس PPV/NPV) لكنهما يظلان خواص الفحص فقط ولا يقدّران قيمة التشخيص في سياق ميداني دون التفكير بالاحتمال السابق."
};

function validateTable(a, b, c, d) {
  return [a, b, c, d].every(v => typeof v === "number" && isFinite(v) && v >= 0) &&
    (a + b) > 0 && (c + d) > 0;
}

function rrCI(a, b, c, d, z = 1.96) {
  if (!validateTable(a, b, c, d)) throw new Error("invalid 2x2 table");
  let [ca, cb, cc, cd] = [a, b, c, d];
  const corrected = (ca === 0 || cb === 0 || cc === 0 || cd === 0);
  if (corrected) { ca += 0.5; cb += 0.5; cc += 0.5; cd += 0.5; }
  const rr = (ca / (ca + cb)) / (cc / (cc + cd));
  const se = Math.sqrt(1 / ca - 1 / (ca + cb) + 1 / cc - 1 / (cc + cd));
  return {
    rr, ci: [Math.exp(Math.log(rr) - z * se), Math.exp(Math.log(rr) + z * se)],
    method: "log_wald_katz", zero_cell_corrected: corrected, z,
    limitations_ar: [LIMITATIONS.log_wald_ci_ar]
  };
}

function orCI(a, b, c, d, z = 1.96) {
  if (!validateTable(a, b, c, d)) throw new Error("invalid 2x2 table");
  let [ca, cb, cc, cd] = [a, b, c, d];
  const corrected = (ca === 0 || cb === 0 || cc === 0 || cd === 0);
  if (corrected) { ca += 0.5; cb += 0.5; cc += 0.5; cd += 0.5; }
  const or = (ca * cd) / (cb * cc);
  const se = Math.sqrt(1 / ca + 1 / cb + 1 / cc + 1 / cd);
  return {
    or, ci: [Math.exp(Math.log(or) - z * se), Math.exp(Math.log(or) + z * se)],
    method: "log_wald_woolf", zero_cell_corrected: corrected, z,
    limitations_ar: [LIMITATIONS.log_wald_ci_ar]
  };
}

function veCI(a, b, c, d, z = 1.96) {
  const r = rrCI(a, b, c, d, z);
  return {
    ve: 1 - r.rr, ci: [1 - r.ci[1], 1 - r.ci[0]],
    method: "derived_from_rr_ci", zero_cell_corrected: r.zero_cell_corrected, z,
    limitations_ar: [LIMITATIONS.log_wald_ci_ar]
  };
}

function wilsonCI(x, n, z = 1.96) {
  if (typeof x !== "number" || typeof n !== "number" || n <= 0 || x < 0 || x > n)
    throw new Error("invalid proportion inputs");
  const p = x / n, D = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / D;
  const half = (z / D) * Math.sqrt(p * (1 - p) / n + (z * z) / (4 * n * n));
  return {
    ci: [Math.max(0, center - half), Math.min(1, center + half)],
    method: "wilson_score", z, limitations_ar: [LIMITATIONS.wilson_vs_wald_ar]
  };
}

function sampleSizeProportion(opts) {
  const { p, d, z = 1.96, deff = 1.0, population = null } = opts || {};
  if (!(typeof p === "number" && p > 0 && p < 1)) throw new Error("p must be in (0,1)");
  if (!(typeof d === "number" && d > 0)) throw new Error("d must be > 0");
  if (!(typeof deff === "number" && deff >= 1)) throw new Error("deff must be >= 1");
  if (population !== null && !(typeof population === "number" && population > 0))
    throw new Error("population must be > 0");
  const n0 = (z * z * p * (1 - p)) / (d * d);
  const nSimple = Math.ceil(n0);
  const n1 = n0 * deff;
  const nWithDeff = Math.ceil(n1);
  const warnings = [];
  if (d < 0.02) warnings.push("دقة مطلوبة صغيرة جداً (d<0.02) — حجم العينة الناتج غالباً غير قابل للتنفيذ ميدانياً في مسوح الفاشيات.");
  let nFinal = nWithDeff;
  let fpc_applied = false;
  if (population) {
    const frac = n1 / population;
    if (frac > 0.05) {
      nFinal = Math.ceil(n1 / (1 + (n1 - 1) / population));
      fpc_applied = true;
      warnings.push(`FPC طُبِّق لأن العينة تمثل ${(frac * 100).toFixed(1)}% من المجتمع (>5%).`);
    } else {
      warnings.push("FPC لم يُطبَّق: العينة أقل من ~5% من المجتمع — أثره مهمل.");
    }
  }
  if (deff > 1) warnings.push("DEFF>1 يفترض تصميماً عنقودياً — يجب تبرير القيمة من مسوح سابقة، وهي قرار تصميمي [D] لا معيار ملزم.");
  return {
    n_simple: nSimple, n_with_deff: nWithDeff, n_final: nFinal,
    fpc_applied, warnings, limitations_ar: [LIMITATIONS.deff_default_ar, LIMITATIONS.fpc_rule_ar]
  };
}

function likelihoodRatios(tp, fn, fp, tn) {
  const sens = tp / (tp + fn), spec = tn / (tn + fp);
  const fpr = 1 - spec;
  const ok = sens > 0 && fpr > 0 && fn > 0 && spec > 0;
  if (!ok) return { lr_plus: null, lr_minus: null,
    note_ar: "خلايا صفرية تمنع حساب LR — استخدم تصحيح استمرارية أو قيّم يدوياً.",
    limitations_ar: [LIMITATIONS.lr_prevalence_ar] };
  return {
    lr_plus: sens / fpr, lr_minus: (1 - sens) / spec,
    limitations_ar: [LIMITATIONS.lr_prevalence_ar]
  };
}

module.exports = { LIMITATIONS, rrCI, orCI, veCI, wilsonCI, sampleSizeProportion, likelihoodRatios };
