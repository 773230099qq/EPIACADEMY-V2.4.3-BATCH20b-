#!/usr/bin/env node
/* Expert Track tests (p35). Verifies the six fully-developed PU-26 units, the
 * standards-based ratification register, learner safety, frozen registries and
 * the release embed. Worked-example numbers are RECOMPUTED independently here
 * from the published inputs (not copied from the generator). */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data");
const RELEASE = path.join(ROOT, "site", "releases", "EPIACADEMY-V2.8.0-BATCH35.html");

let failures = 0;
function check(name, cond) {
  const ok = !!cond;
  console.log((ok ? "PASS" : "FAIL") + " - " + name);
  if (!ok) failures++;
}
function r2(x) { return Math.round(x * 100) / 100; }
function r4(x) { return Math.round(x * 10000) / 10000; }
function sha256File(p) { return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"); }

const track = JSON.parse(fs.readFileSync(path.join(DATA, "units-expert-track-p35.json"), "utf8"));
const rat = JSON.parse(fs.readFileSync(path.join(DATA, "expert-track-ratification-p35.json"), "utf8"));
const p27 = JSON.parse(fs.readFileSync(path.join(DATA, "new-units-development-p27.json"), "utf8"));
const unitsFrozen = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
const courses = JSON.parse(fs.readFileSync(path.join(DATA, "courses.json"), "utf8"));
const refs = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-design-references.json"), "utf8"));

/* 1 registry shape */
check("p35: track registry - schema/status/6 units and owner authorization present",
  track.schema === "epiacademy.units-expert-track/1" &&
  track.status === "standards_ratified_published_owner_authorized" &&
  track.units.length === 6 &&
  track.governance.owner_authorization.indexOf("افوضك واعطيك الصلاحيه كامل") !== -1 &&
  track.governance.ratification_model.indexOf("standards-based") !== -1);

check("p35: unit identities PU-26-1..6, levels 4 Expert + 2 Advanced, categories within units.json taxonomy",
  track.units.map(u => u.unit_id).join(",") === "PU-26-1,PU-26-2,PU-26-3,PU-26-4,PU-26-5,PU-26-6" &&
  track.units.filter(u => u.level === "Expert").length === 4 &&
  track.units.filter(u => u.level === "Advanced").length === 2 &&
  track.units.every(u => unitsFrozen.some(x => x.category.split(" - ")[0] === u.category)));

check("p35: each unit has 3 bilingual objectives and substantial EN+AR content with scientific expansion",
  track.units.every(u => u.objectives.length === 3 &&
    u.objectives.every(o => o.indexOf("/") !== -1) &&
    u.content.length >= 2500 &&
    u.content.indexOf("EN:") !== -1 && u.content.indexOf("AR:") !== -1 &&
    u.content.indexOf("Scientific Expansion") !== -1));

/* 2 blueprint fidelity + graph fidelity */
const p27By = {};
p27.units.forEach(u => { p27By[u.proposal_id] = u; });
check("p35: assessment blueprints preserved verbatim from the frozen p27 blueprints",
  track.units.every(u => JSON.stringify(u.assessment_blueprint) === JSON.stringify(p27By[u.unit_id].assessment_blueprint)));

check("p35: prerequisites resolve to live units.json ids and target courses resolve to live courses.json codes",
  track.units.every(u =>
    u.prerequisites_unit_ids.every(pid => unitsFrozen.some(x => x.id === pid)) &&
    u.prerequisites_rationale === p27By[u.unit_id].prerequisites_rationale &&
    u.target_courses.every(tc => courses.courses.some(c => c.code === tc))));

check("p35: prerequisite graph acyclic across the six track units (no PU references another PU)",
  track.units.every(u => u.prerequisites_unit_ids.every(pid => pid < 100)));

/* 3 worked-example numbers recomputed INDEPENDENTLY */
const by = {};
track.units.forEach(u => { by[u.unit_id] = u; });

check("p35/u1: R=1.8, r=0.1176, doubling 5.90 d, 4-generation projection 314.93, required reduction 44.4%",
  by["PU-26-1"].worked_example.results.R_per_generation === "1.80" &&
  Math.abs(parseFloat(by["PU-26-1"].worked_example.results.r_per_day) - Math.log(1.8) / 5) < 0.0001 &&
  Math.abs(parseFloat(by["PU-26-1"].worked_example.results.doubling_days) - Math.log(2) / (Math.log(1.8) / 5)) < 0.01 &&
  Math.abs(parseFloat(by["PU-26-1"].worked_example.results.cases_after_4_generations) - 30 * Math.pow(1.8, 4)) < 0.01 &&
  Math.abs(parseFloat(by["PU-26-1"].worked_example.results.transmission_reduction_needed) - (1 - 1 / 1.8) * 100) < 0.05);

check("p35/u2: fixed-interval R=2.8292, gamma-interval R=2.6962, sensitivity R=2.1815 (all recomputed)",
  Math.abs(parseFloat(by["PU-26-2"].worked_example.results.R_fixed_interval) - Math.exp(0.20 * 5.2)) < 0.001 &&
  (() => { const k = Math.pow(5.2 / 1.6, 2), th = Math.pow(1.6, 2) / 5.2;
    return Math.abs(parseFloat(by["PU-26-2"].worked_example.results.R_gamma_interval) - Math.pow(1 + 0.20 * (Math.pow(1.6, 2) / 5.2), Math.pow(5.2 / 1.6, 2))) < 0.001; })() &&
  Math.abs(parseFloat(by["PU-26-2"].worked_example.results.R_fixed_sensitivity_r015) - Math.exp(0.15 * 5.2)) < 0.001);

check("p35/u3: HIT 75.0%, required coverage 88.24%, Re at 80% = 1.28, HIT(R0=5) 80.0%",
  by["PU-26-3"].worked_example.results.herd_immunity_threshold === "75.0%" &&
  Math.abs(parseFloat(by["PU-26-3"].worked_example.results.required_coverage) - (0.75 / 0.85) * 100) < 0.01 &&
  Math.abs(parseFloat(by["PU-26-3"].worked_example.results.Re_at_coverage_80) - r2(4 * (1 - 0.80 * 0.85))) < 0.001 &&
  by["PU-26-3"].worked_example.results.HIT_for_R0_5 === ((1 - 1 / 5) * 100).toFixed(1) + "%");

check("p35/u4: VEF 0.80, 10-point gap, RR 0.20, population AR 0.088, population reduction 56.0%",
  Math.abs(parseFloat(by["PU-26-4"].worked_example.results.VEF_field) - (1 - 0.04 / 0.20)) < 0.001 &&
  by["PU-26-4"].worked_example.results.gap_vs_trial_points === "10" &&
  Math.abs(parseFloat(by["PU-26-4"].worked_example.results.RR_field) - 0.04 / 0.20) < 0.001 &&
  Math.abs(parseFloat(by["PU-26-4"].worked_example.results.population_AR) - (0.70 * 0.04 + 0.30 * 0.20)) < 0.0001 &&
  Math.abs(parseFloat(by["PU-26-4"].worked_example.results.population_reduction) - (1 - (0.70 * 0.04 + 0.30 * 0.20) / 0.20) * 100) < 0.05);

check("p35/u5: beta 0.60, r 0.40, doubling 1.73 d, peak susceptibles 3333.33, final size 0.9402 (independent bisection)",
  Math.abs(parseFloat(by["PU-26-5"].worked_example.results.beta_per_day) - 3 / 5) < 0.001 &&
  Math.abs(parseFloat(by["PU-26-5"].worked_example.results.r_per_day) - (3 / 5 - 1 / 5)) < 0.001 &&
  Math.abs(parseFloat(by["PU-26-5"].worked_example.results.doubling_days) - Math.log(2) / 0.4) < 0.01 &&
  Math.abs(parseFloat(by["PU-26-5"].worked_example.results.peak_susceptibles) - 10000 / 3) < 0.01 &&
  (() => { let lo = 0, hi = 1; for (let i = 0; i < 300; i++) { const m = (lo + hi) / 2; if (m > 1 - Math.exp(-3 * m)) hi = m; else lo = m; }
    return Math.abs(parseFloat(by["PU-26-5"].worked_example.results.final_size_fraction) - (lo + hi) / 2) < 0.001; })());

check("p35/u6: scenario Re 2.64/1.96/1.28, threshold 88.24%, sensitivity 1.60, combined 0.90 (all recomputed)",
  Math.abs(parseFloat(by["PU-26-6"].worked_example.results.Re_c40) - r2(4 * (1 - 0.40 * 0.85))) < 0.001 &&
  Math.abs(parseFloat(by["PU-26-6"].worked_example.results.Re_c60) - r2(4 * (1 - 0.60 * 0.85))) < 0.001 &&
  Math.abs(parseFloat(by["PU-26-6"].worked_example.results.Re_c80) - r2(4 * (1 - 0.80 * 0.85))) < 0.001 &&
  Math.abs(parseFloat(by["PU-26-6"].worked_example.results.threshold_coverage) - (0.75 / 0.85) * 100) < 0.01 &&
  Math.abs(parseFloat(by["PU-26-6"].worked_example.results.Re_VE75_c80) - r2(4 * (1 - 0.80 * 0.75))) < 0.001 &&
  Math.abs(parseFloat(by["PU-26-6"].worked_example.results.Re_combined) - r2(4 * 0.7 * (1 - 0.80 * 0.85))) < 0.001);

check("p35: every worked example has >=4 solution steps and the steps quote the key published values",
  track.units.every(u => u.worked_example.steps_ar.length >= 4) &&
  by["PU-26-1"].worked_example.steps_ar.some(s => s.indexOf("44.4") !== -1) &&
  by["PU-26-2"].worked_example.steps_ar.some(s => s.indexOf("2.83") !== -1 && s.indexOf("2.70") !== -1) &&
  by["PU-26-5"].worked_example.steps_ar.some(s => s.indexOf("0.9402") !== -1) &&
  by["PU-26-6"].worked_example.steps_ar.some(s => s.indexOf("0.90") !== -1));

/* 4 ratification register */
check("p35: ratification register - status, 6 entries, 4 refs each, all refs exist in the verified REF registry",
  rat.schema === "epiacademy.expert-track-ratification/1" &&
  rat.status === "standards_based_ratification_active" &&
  rat.ratifications.length === 6 &&
  rat.ratifications.every(x => x.standards_refs.reference_ids.length === 4 &&
    x.standards_refs.registry === "data/assessment-design-references.json" &&
    x.standards_refs.reference_ids.every(rid => refs.references.some(r => r.id === rid)) &&
    x.decision === "standards_based_ratification_active"));

check("p35: every reference justification is a substantive bilingual justification (>=40 chars)",
  rat.ratifications.every(x => Object.values(x.reference_justifications).every(j => j.length >= 40 && j.indexOf("/") !== -1)));

check("p35: ratification register pins the exact track-file sha it ratifies",
  rat.source_track_sha256_at_generation === sha256File(path.join(DATA, "units-expert-track-p35.json")));

/* 5 learner safety + frozen registries */
const labelRe = /BATCH|SHA-256|Internally Accredited|Under Review/;
check("p35: learner-facing track content free of technical labels and free of answer-gated material",
  track.units.every(u => !labelRe.test(u.content + u.worked_example.interpretation_ar + JSON.stringify(u.objectives) + JSON.stringify(u.worked_example.steps_ar))) &&
  JSON.stringify(track.units.map(u => u.content)).indexOf("verified_answers") === -1);

check("p35: frozen registries untouched - units 705d859c..., p27 blueprint ad09958d..., refs 94965d51...",
  sha256File(path.join(DATA, "units.json")) === "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e" &&
  sha256File(path.join(DATA, "new-units-development-p27.json")) === "ad09958dd0e6b6bf0028ed5905e46fb926bce94dffcd90a5b33429bb89601e3d" &&
  sha256File(path.join(DATA, "assessment-design-references.json")) === "94965d5105e3f77c0760fb63d15fea5a3d2209b2999f4525aaa2fe89c3770d9a");

check("p35: track sha_records embed the live frozen shas",
  track.sha_records.new_units_development_p27_sha256 === sha256File(path.join(DATA, "new-units-development-p27.json")) &&
  track.sha_records.units_json_frozen_sha256 === sha256File(path.join(DATA, "units.json")));

/* 6 learner UI wiring */
const coreSrc = fs.readFileSync(path.join(ROOT, "site", "core.js"), "utf8");
const indexSrc = fs.readFileSync(path.join(ROOT, "site", "index.html"), "utf8");
check("p35: learner UI wired - expert view, nav button, renderer and data fetch present; core.js passes the technical-label gate",
  coreSrc.indexOf("function renderExpertTrack()") !== -1 &&
  coreSrc.indexOf("fetchData(\"units-expert-track-p35.json\")") !== -1 &&
  coreSrc.indexOf('v === "expert"') !== -1 &&
  indexSrc.indexOf('data-view="expert"') !== -1 &&
  indexSrc.indexOf('id="view-expert"') !== -1 &&
  !labelRe.test(coreSrc) && !labelRe.test(indexSrc));

check("p35: renderer never exposes withheld or answers-gated fields (no verified_answers in core.js at all)",
  coreSrc.indexOf("verified_answers") === -1);

/* 7 release embed */
const release = fs.existsSync(RELEASE) ? fs.readFileSync(RELEASE, "utf8") : null;
check("p35: release V2.8.0 exists, self-identifies, embeds the expert track dataset and the learner view title, and preserves the prior V2.7.0 release",
  release !== null &&
  release.indexOf("V2.8.0") !== -1 &&
  release.indexOf("units-expert-track-p35.json") !== -1 &&
  release.indexOf("مسار الخبير") !== -1 &&
  release.indexOf("ديناميكيات الانتقال ونمذجة الفاشيات") !== -1 &&
  fs.existsSync(path.join(ROOT, "site", "releases", "EPIACADEMY-V2.7.0-BATCH34.html")));

check("p35: embedded expert track carries all six units with worked examples (payload integrity inside release)",
  release !== null &&
  ["PU-26-1", "PU-26-2", "PU-26-3", "PU-26-4", "PU-26-5", "PU-26-6"].every(pid => release.indexOf(pid) !== -1) &&
  release.indexOf("final_size_fraction") !== -1 &&
  release.indexOf("herd_immunity_threshold") !== -1 &&
  release.indexOf("0.9402") !== -1);

check("p35: prior releases V2.5.0 through V2.7.0 all still present (cumulative preservation)",
  ["V2.5.0", "V2.6.0", "V2.6.1", "V2.6.8", "V2.6.9", "V2.7.0"].every(v =>
    fs.readdirSync(path.join(ROOT, "site", "releases")).some(f => f.indexOf(v) !== -1)));

console.log(failures === 0 ? "\nALL P35 CHECKS PASSED" : "\n" + failures + " P35 CHECK(S) FAILED");
process.exit(failures === 0 ? 0 : 1);
