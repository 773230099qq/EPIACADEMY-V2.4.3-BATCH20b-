/* EPIACADEMY calculators — independent component.
   Pure engine (no DOM): EPIACADEMY_CALC.compute(def, values) -> string.
   Definitions: data/calculators.json. Formulas and guard messages reproduce
   the verified legacy calculators calc1–calc12 (equivalence-tested). */
(function (root) {
  "use strict";

  var DENOM_ZERO = "Protection: denominator 0 — no result. / حماية: المقام صفر — بلا نتيجة.";
  var NEG = "Protection: inputs cannot be negative. / حماية: المدخلات لا يمكن أن تكون سالبة.";

  function num(values, key) {
    var v = values ? values[key] : undefined;
    if (v === null || v === undefined || v === "") return null;
    var n = parseFloat(v);
    return isNaN(n) ? null : n;
  }
  function guard(d) {
    return d === null || d === 0 ? DENOM_ZERO : null;
  }
  function fmt(x, d) { return x.toFixed(d); }

  var templates = {

    ratio: function (def, p, vals) {
      var a = num(vals, def.inputs[0].key), b = num(vals, def.inputs[1].key);
      var g = guard(b);
      if (g || a === null) return g || p.missing;
      if (a < 0 || b < 0) return NEG;
      var v = fmt(a / b * p.multiplier, p.decimals);
      return p.out_en.replace("{v}", v) + " / " + p.out_ar.replace("{v}", v) + " " + p.tip;
    },

    percent: function (def, p, vals) {
      var a = num(vals, def.inputs[0].key), b = num(vals, def.inputs[1].key);
      var g = guard(b);
      if (g || a === null) return g || p.missing;
      if (a < 0 || b < 0) return NEG;
      if (a > b) return p.upper_guard;
      var v = fmt(a / b * 100, p.decimals);
      return p.out_en.replace("{v}", v) + " / " + p.out_ar.replace("{v}", v) + " " + p.tip;
    },

    rr: function (def, p, vals) {
      var a = num(vals, def.inputs[0].key), b = num(vals, def.inputs[1].key);
      var g = guard(b);
      if (g || a === null) return g || p.missing;
      if (a < 0 || b < 0 || a > 1 || b > 1) return p.range_guard;
      var o = a / b;
      var note = o > 1 ? p.hi : o === 1 ? p.eq : p.lo;
      return "RR = " + fmt(o, p.decimals) + ". / نسبة الخطر = " + fmt(o, p.decimals) + "." + note;
    },

    odds_ratio: function (def, p, vals) {
      var a = num(vals, def.inputs[0].key), b = num(vals, def.inputs[1].key),
          c = num(vals, def.inputs[2].key), d = num(vals, def.inputs[3].key);
      if (a === null || b === null || c === null || d === null) return p.missing;
      if (a < 0 || b < 0 || c < 0 || d < 0) return NEG;
      if (b * c === 0) return DENOM_ZERO.replace("— no result.", "");
      var note = (a === 0 || b === 0 || c === 0 || d === 0) ? p.zero_cell : "";
      var v = fmt(a * d / (b * c), p.decimals);
      return "OR = " + v + ". / نسبة الأرجحية = " + v + "." + note;
    },

    diagnostic: function (def, p, vals) {
      var tp = num(vals, def.inputs[0].key), fp = num(vals, def.inputs[1].key),
          fn = num(vals, def.inputs[2].key), tn = num(vals, def.inputs[3].key);
      if (tp === null || fp === null || fn === null || tn === null) return p.missing;
      if (tp < 0 || fp < 0 || fn < 0 || tn < 0) return NEG;
      function pct(x, y) {
        return x + y === 0 ? "—" : (x / (x + y) * 100).toFixed(1) + "%";
      }
      return "Sens " + pct(tp, fn) + " | Spec " + pct(tn, fp) +
        " | PPV " + pct(tp, fp) + " | NPV " + pct(tn, fn) + ". " + p.tip;
    },

    sample_size_prop: function (def, p, vals) {
      var pr = num(vals, def.inputs[0].key), d = num(vals, def.inputs[1].key);
      if (pr === null || d === null || d === 0) return p.missing;
      if (pr <= 0 || pr >= 1) return p.p_range_guard;
      if (d < 0) return p.d_guard;
      var n = p.z2 * pr * (1 - pr) / (d * d);
      return "n ≈ " + Math.ceil(n) + ". / حجم العينة ≈ " + Math.ceil(n) + ". " + p.tip;
    },

    wald_ci: function (def, p, vals) {
      var c = num(vals, def.inputs[0].key), n = num(vals, def.inputs[1].key);
      if (c === null || n === null || n === 0) return p.missing;
      if (c < 0 || n < 0 || c > n) return p.range_guard;
      var pr = c / n, se = Math.sqrt(pr * (1 - pr) / n);
      var lo = Math.max(0, pr - 1.96 * se), hi = Math.min(1, pr + 1.96 * se);
      var tip = (n < 30 || pr < 0.1 || pr > 0.9) ? p.small_n_tip : "";
      return "p=" + (100 * pr).toFixed(2) + "%  95% CI " + (100 * lo).toFixed(2) +
        "% to " + (100 * hi).toFixed(2) + "%." + tip;
    },

    vaccine_efficacy: function (def, p, vals) {
      var a = num(vals, def.inputs[0].key), b = num(vals, def.inputs[1].key);
      if (a === null || b === null || b === 0) return p.missing;
      if (a < 0 || b < 0 || a > 1 || b > 1) return p.range_guard;
      var ve = 100 * (1 - a / b);
      var note = ve < 0 ? p.neg_note : p.pos_note;
      return "VE = " + fmt(ve, p.decimals) + "%. / فعالية اللقاح = " + fmt(ve, p.decimals) + "%." + note;
    },

    standardized_rate: function (def, p, vals) {
      var r1 = num(vals, def.inputs[0].key), w1 = num(vals, def.inputs[1].key),
          r2 = num(vals, def.inputs[2].key), w2 = num(vals, def.inputs[3].key);
      if (r1 === null || w1 === null || r2 === null || w2 === null || w1 + w2 === 0) return p.missing;
      if (r1 < 0 || w1 < 0 || r2 < 0 || w2 < 0) return NEG;
      if (w1 !== 0 && w2 !== 0) {
        var v = fmt((r1 * w1 + r2 * w2) / (w1 + w2), p.decimals);
        return "Standardised rate = " + v + ". / المعدل الموحد = " + v + ". " + p.tip;
      }
      return p.strata_guard;
    }
  };

  function compute(def, values) {
    var t = templates[def.template];
    if (!t) throw new Error("Unknown calculator template: " + def.template);
    return t(def, def.params, values);
  }

  var api = { compute: compute, num: num };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.EPIACADEMY_CALC = api;
})(typeof window !== "undefined" ? window : globalThis);
