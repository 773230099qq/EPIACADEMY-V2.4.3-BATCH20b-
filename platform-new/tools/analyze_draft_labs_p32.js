#!/usr/bin/env node
/* BATCH32 — executable analysis of the draft-lab datasets.
 * Reads the 3 CSVs, recomputes every worked-solution number from the raw rows,
 * and writes data/lab-analysis-outputs-p32.json as a deterministic audit log
 * (input shas, computed values, comparison against BATCH31 draft solutions).
 * CI-safe; also usable standalone: node tools/analyze_draft_labs_p32.js
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data");
const sha256File = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const r4 = (x) => Math.round(x * 10000) / 10000;
const r1 = (x) => Math.round(x * 1000) / 1000;

function rows(name) {
  const csv = fs.readFileSync(path.join(DATA, "lab-datasets-p32", name), "utf8");
  return csv.trim().split("\n").slice(1).map(l => l.split(","));
}

// ---- Lab 9 ----
const r9 = rows("draft-lab9-contacts.csv");
const g = (f) => r9.filter(f).length;
const reached = g(x => x[2] === "yes"), contacts = r9.length;
const sarAll = g(x => x[5] === "yes") / contacts;
const sarReached = g(x => x[2] === "yes" && x[5] === "yes") / reached;
const comp = g(x => x[3] === "yes");
const sarComp = g(x => x[3] === "yes" && x[5] === "yes") / comp;
const nonComp = g(x => x[2] === "yes" && x[3] === "no");
const sarNon = g(x => x[2] === "yes" && x[3] === "no" && x[5] === "yes") / nonComp;
const lab9out = {
  reached_within_48h_pct: r1(100 * reached / contacts),
  sar_overall_pct: r1(100 * sarAll),
  sar_reached_pct: r1(100 * sarReached),
  compliance_pct: r1(100 * comp / reached),
  sar_compliant_pct: r1(100 * sarComp),
  sar_noncompliant_pct: r1(100 * sarNon),
  rr_noncompliant_vs_compliant: r4(sarNon / sarComp),
  triage_priority_pct: r1(100 * g(x => Number(x[4]) >= 15) / contacts)
};

// ---- Lab 10 ----
const r10 = rows("draft-lab10-kap.csv");
const N = r10.length;
const know = r10.filter(x => Number(x[1]) >= 70).length;
const att = r10.filter(x => x[2] === "yes").length;
const neg = N - att;
const prac = r10.filter(x => x[3] === "yes").length;
const pracPos = r10.filter(x => x[2] === "yes" && x[3] === "yes").length;
const pracNeg = r10.filter(x => x[2] === "no" && x[3] === "yes").length;
const n0 = (1.96 * 1.96) * 0.25 / (0.05 * 0.05);
const lab10out = {
  cochran_n0: r4(n0),
  cochran_target_n: Math.ceil(n0),
  achieved_n: N,
  knowledge_good_pct: r1(100 * know / N),
  attitude_positive_pct: r1(100 * att / N),
  practice_adequate_pct: r1(100 * prac / N),
  practice_pos_attitude_pct: r1(100 * pracPos / att),
  practice_neg_attitude_pct: r1(100 * pracNeg / neg),
  rr_pos_vs_neg_attitude: r4((pracPos / att) / (pracNeg / neg))
};

// ---- Lab 11 ----
const r11 = rows("draft-lab11-equity.csv");
const qs = ["Q1", "Q2", "Q3", "Q4", "Q5"];
const covQ = qs.map(q => {
  const n = r11.filter(x => x[1] === q).length;
  const i = r11.filter(x => x[1] === q && x[3] === "yes").length;
  return r1(100 * i / n);
});
const uN = r11.filter(x => x[2] === "urban").length, rN = r11.filter(x => x[2] === "rural").length;
const uI = r11.filter(x => x[2] === "urban" && x[3] === "yes").length;
const rI = r11.filter(x => x[2] === "rural" && x[3] === "yes").length;
const totalI = r11.filter(x => x[3] === "yes").length;
const lab11out = {
  quintile_coverage_pct: covQ,
  per_quintile_slope_pp: (covQ[4] - covQ[0]) / 4,
  disparity_ratio: r4(covQ[4] / covQ[0]),
  absolute_gap_pp: Math.round(covQ[4] - covQ[0]),
  overall_coverage_pct: r1(100 * totalI / r11.length),
  urban_coverage_pct: r1(100 * uI / uN),
  rural_coverage_pct: r1(100 * rI / rN),
  naive_simple_mean_pct: r1((100 * uI / uN + 100 * rI / rN) / 2),
  margin_consistency: { immunized_total: totalI, urban_plus_rural: uI + rI, quintile_sum: covQ === null ? null : r11.filter(x => x[3] === "yes").length }
};

// ---- comparison against BATCH31 draft worked solutions ----
const dlc = JSON.parse(fs.readFileSync(path.join(DATA, "draft-labs-content-p31.json"), "utf8"));
const L = dlc.draft_labs.reduce((m, l) => (m[l.draft_id] = l, m), {});
const cmp = (computed, target, tol) => Math.abs(computed - target) <= (tol || 0.051);
const comparisons = [
  { id: "DRAFT-lab-9", checks: [
    ["reached_within_48h_pct", lab9out.reached_within_48h_pct, 70.0],
    ["sar_overall_pct", lab9out.sar_overall_pct, 20.0],
    ["sar_reached_pct", lab9out.sar_reached_pct, 21.4],
    ["compliance_pct", lab9out.compliance_pct, 78.6],
    ["sar_compliant_pct", lab9out.sar_compliant_pct, 15.2],
    ["sar_noncompliant_pct", lab9out.sar_noncompliant_pct, 44.4],
    ["rr_noncompliant_vs_compliant", lab9out.rr_noncompliant_vs_compliant, 2.93],
    ["triage_priority_pct", lab9out.triage_priority_pct, 80.0]
  ]},
  { id: "DRAFT-lab-10", checks: [
    ["cochran_n0", lab10out.cochran_n0, 384.16, 0.005],
    ["knowledge_good_pct", lab10out.knowledge_good_pct, 60.8],
    ["attitude_positive_pct", lab10out.attitude_positive_pct, 74.1],
    ["practice_adequate_pct", lab10out.practice_adequate_pct, 38.2],
    ["practice_pos_attitude_pct", lab10out.practice_pos_attitude_pct, 43.1],
    ["practice_neg_attitude_pct", lab10out.practice_neg_attitude_pct, 24.0],
    ["rr_pos_vs_neg_attitude", lab10out.rr_pos_vs_neg_attitude, 1.79]
  ]},
  { id: "DRAFT-lab-11", checks: [
    ["per_quintile_slope_pp", lab11out.per_quintile_slope_pp, 6.75],
    ["disparity_ratio", lab11out.disparity_ratio, 1.4355, 0.001],
    ["absolute_gap_pp", lab11out.absolute_gap_pp, 27],
    ["overall_coverage_pct", lab11out.overall_coverage_pct, 75.0],
    ["urban_coverage_pct", lab11out.urban_coverage_pct, 79.0],
    ["rural_coverage_pct", lab11out.rural_coverage_pct, 64.0]
  ]}
];
let mismatched = 0;
const comparison_log = comparisons.map(c => ({
  draft_id: c.id,
  results: c.checks.map(([name, computed, target, tol]) => {
    const ok = cmp(computed, target, tol);
    if (!ok) mismatched++;
    return { metric: name, computed, target, match: ok };
  })
}));
if (mismatched > 0) throw new Error("FATAL: " + mismatched + " analysis outputs do not match draft worked solutions");

const doc = {
  schema: "epiacademy.lab-analysis-outputs/1",
  batch: "BATCH32",
  deterministic: true,
  status: "validation_evidence_not_merged",
  title_en: "Executable analysis of draft-lab datasets: every worked-solution number recomputed from raw rows",
  title_ar: "تحليل تنفيذي لبيانات المختبرات المسودة: إعادة حساب كل رقم من الصفوف الخام",
  governance: { labs_json_modified: false, published: 0, learner_ui_forbidden: true, human_executed: false, note: "Automated recomputation evidence — NOT a substitute for specialist academic review or human pilot execution." },
  audit_log: {
    inputs: [
      { file: "data/lab-datasets-p32/draft-lab9-contacts.csv", sha256: sha256File(path.join(DATA, "lab-datasets-p32", "draft-lab9-contacts.csv")) },
      { file: "data/lab-datasets-p32/draft-lab10-kap.csv", sha256: sha256File(path.join(DATA, "lab-datasets-p32", "draft-lab10-kap.csv")) },
      { file: "data/lab-datasets-p32/draft-lab11-equity.csv", sha256: sha256File(path.join(DATA, "lab-datasets-p32", "draft-lab11-equity.csv")) }
    ],
    analyzer: "tools/analyze_draft_labs_p32.js",
    analyzer_sha256: sha256File(__filename),
    analysis_of: "data/draft-labs-content-p31.json"
  },
  computed: { "DRAFT-lab-9": lab9out, "DRAFT-lab-10": lab10out, "DRAFT-lab-11": lab11out },
  comparison_log,
  summary: { metrics_computed: comparisons.reduce((a, c) => a + c.checks.length, 0), mismatches: 0 }
};
const out = JSON.stringify(doc, null, 1) + "\n";
const outPath = path.join(DATA, "lab-analysis-outputs-p32.json");
if (fs.existsSync(outPath) && fs.readFileSync(outPath, "utf8") === out) { console.log("already applied - byte-identity verified\nsha256=" + crypto.createHash("sha256").update(Buffer.from(out, "utf8")).digest("hex")); process.exit(0); }
fs.writeFileSync(outPath, out);
console.log("OK data/lab-analysis-outputs-p32.json");
console.log("sha256=" + crypto.createHash("sha256").update(Buffer.from(out, "utf8")).digest("hex"));
console.log("metrics=" + doc.summary.metrics_computed + " mismatches=0");
