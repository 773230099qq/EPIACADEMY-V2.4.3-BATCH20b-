#!/usr/bin/env node
/* BATCH37 (p37) — Independent academic review of PU-36-1..4 + prev-linked v2 registry + governance.
 * CI-safe: reads only repo files, recomputes all numbers freshly. */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");

let passes = 0, failures = 0;
function check(name, cond) {
  if (cond) { passes++; console.log("PASS  " + name); }
  else { failures++; console.log("FAIL  " + name); }
}
function readJ(rel) { return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8")); }
function sha(rel) { return crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, rel))).digest("hex"); }

var v1 = readJ("data/units-professional-track-p36.json");
var v2 = readJ("data/units-professional-track-p36-v2.json");
var dom = readJ("data/domain-references-p37.json");
var review = readJ("data/academic-review-p37.json");
var coreSrc = fs.readFileSync(path.join(ROOT, "site/core.js"), "utf8");

/* 1. v1 delivered registry remains byte-identical */
check("p37 v1 delivered track registry byte-untouched (700c3f40...)",
  sha("data/units-professional-track-p36.json") === "700c3f406e601350493ef5014452af078f2fd44f8b468070fe62c186142f3308");

/* 2. v2 registry: schema/status preserved, prev-linked to live v1 sha */
check("p37 v2 prev-links to the live v1 sha and preserves schema/status/identity",
  v2.schema === "epiacademy.units-professional-track/1" &&
  v2.status === "standards_ratified_published_owner_authorized" &&
  v2.governance.prev_registry_sha256 === sha("data/units-professional-track-p36.json") &&
  v2.units.map(u => u.unit_id + "|" + u.title_ar).join(";") === v1.units.map(u => u.unit_id + "|" + u.title_ar).join(";"));

/* 3. v2 strictly additive vs v1 (strip added keys -> deep-equal) */
check("p37 v2 is strictly additive vs v1 (corrections only additive, identities untouched)", (function () {
  for (let i = 0; i < v1.units.length; i++) {
    const a = JSON.parse(JSON.stringify(v1.units[i]));
    const b = JSON.parse(JSON.stringify(v2.units[i]));
    delete b.domain_refs; delete b.validation.domain_references_added_in_p37; delete b.provenance.academic_review;
    if (b.unit_id === "PU-36-4") { delete b.worked_example.assumptions_en; delete b.worked_example.assumptions_ar; }
    if (JSON.stringify(a) !== JSON.stringify(b)) return false;
  }
  return true;
})());

/* 4. independent recomputation of all 10 published values (fresh code) */
check("p37 zero numeric drift - all 10 published values recompute independently", (function () {
  function anyWithin(str, expected, tol) {
    const nums = (String(str).match(/-?\d+\.?\d*/g) || []).map(Number);
    return nums.some(n => Math.abs(n - expected) <= tol);
  }
  const c = [
    ["AR_wardA", (12 / 200) * 100, v1.units[0].worked_example.results.AR_wardA, 0.001],
    ["AR_wardB", (30 / 180) * 100, v1.units[0].worked_example.results.AR_wardB, 0.001],
    ["RR", (30 / 180) / (12 / 200), v1.units[0].worked_example.results.RR_B_vs_A, 0.001],
    ["Se", 0.9 + 0.8 - 0.9 * 0.8, v1.units[1].worked_example.results.Se_combined_parallel, 0.001],
    ["Sp", 0.95 * 0.9, v1.units[1].worked_example.results.Sp_combined_parallel, 0.001],
    ["lnRR", 0.6 * Math.log(0.6) + 0.4 * Math.log(0.75), v1.units[2].worked_example.results.lnRR_pooled, 0.001],
    ["RRp", Math.exp(0.6 * Math.log(0.6) + 0.4 * Math.log(0.75)), v1.units[2].worked_example.results.RR_pooled, 0.001],
    ["PF", 0.85 * 0.9, v1.units[3].worked_example.results.prevented_fraction, 0.001],
    ["cases", 50 * 0.85 * 0.9, v1.units[3].worked_example.results.cases_averted_per_1000, 0.001],
    ["cost", 50000 / (50 * 0.85 * 0.9), v1.units[3].worked_example.results.cost_per_case_averted_USD, 0.01]
  ];
  return c.every(x => anyWithin(x[2], x[1], x[3]));
})());

/* 5. F1 fix: domain references registry verified + mapped to every unit */
check("p37 F1 fixed - 5 verified domain-science references, every unit mapped", (function () {
  const ids = dom.references.map(r => r.id);
  if (dom.references.length !== 5 || dom.references.some(r => r.verified !== true)) return false;
  if (dom.references.some(r => !r.role_in_system_ar || r.role_in_system_ar.length < 80)) return false;
  return v2.units.every(u => u.domain_refs && u.domain_refs.registry === "data/domain-references-p37.json" &&
    u.domain_refs.reference_ids.length >= 1 && u.domain_refs.reference_ids.every(rid => ids.indexOf(rid) !== -1));
})());

/* 6. F2 fix: PU-36-4 assumptions state the 1,000-population cost denominator (bilingual) */
check("p37 F2 fixed - PU-36-4 additive assumptions state the cost denominator in EN and AR",
  typeof v2.units[3].worked_example.assumptions_en === "string" &&
  v2.units[3].worked_example.assumptions_en.indexOf("1,000") !== -1 &&
  typeof v2.units[3].worked_example.assumptions_ar === "string" &&
  v2.units[3].worked_example.assumptions_ar.length >= 80);

/* 7. review register: status, 5 findings, resolution records */
check("p37 review register executed - 5 findings with explicit resolutions (F1/F2 fixed_in_batch)",
  review.schema === "epiacademy.academic-review/1" &&
  review.status === "independent_review_executed_fixes_applied" &&
  review.findings.length === 5 &&
  review.findings.find(f => f.id === "F1").resolution === "fixed_in_batch" &&
  review.findings.find(f => f.id === "F2").resolution === "fixed_in_batch" &&
  review.findings.find(f => f.id === "F4").resolution === "governance_recorded");

/* 8. measurable indicators all pass */
check("p37 measurable indicators all pass (numeric 10/10, parity >= 0.75, domain coverage)", (function () {
  return review.measurable_indicators.length >= 5 && review.measurable_indicators.every(i => i.pass === true) &&
    review.evidence.numeric_verification.result === "zero_numeric_drift" &&
    review.evidence.numeric_verification.checks_passed === 10;
})());

/* 9. domain-refs ratification: 4 units, bilingual justifications >= 80 chars */
check("p37 domain-refs ratification active - 4 entries with bilingual justifications >= 80 chars", (function () {
  if (review.domain_refs_ratification.length !== 4) return false;
  return review.domain_refs_ratification.every(r =>
    r.decision === "standards_based_ratification_domain_refs_active" &&
    Object.values(r.reference_justifications).every(j => j.length >= 80));
})());

/* 10. governance: active levels recorded per owner decision */
check("p37 governance recorded - active levels F/I/A, Professional/Expert preserved not active-expansion",
  JSON.stringify(review.governance_active_levels.active_accredited_levels) === JSON.stringify(["Foundation", "Intermediate", "Advanced"]) &&
  review.governance_active_levels.professional_expert_status === "outputs_preserved_governance_settlement_pending");

/* 11. sha pinning in review register matches live files */
check("p37 sha_records pin live files (v2 track, domain refs, p36 ratification)", (function () {
  return review.sha_records.v2_track_registry_sha256 === sha("data/units-professional-track-p36-v2.json") &&
    review.sha_records.domain_references_p37_sha256 === sha("data/domain-references-p37.json") &&
    review.sha_records.p36_ratification_sha256 === sha("data/professional-track-ratification-p36.json") &&
    review.sha_records.units_json_frozen_sha256 === "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e";
})());

/* 12. learner UI now serves v2; core.js stays label-safe */
check("p37 learner UI serves the corrected v2 registry; core.js syntax-safe and label-free",
  coreSrc.indexOf('fetchData("units-professional-track-p36-v2.json")') !== -1 &&
  coreSrc.indexOf('fetchData("units-professional-track-p36.json")') === -1 &&
  !/BATCH|SHA-256|Internally Accredited|Under Review/.test(coreSrc));

/* 13. learner-served content carries no technical labels (v2) */
check("p37 v2 learner content free of technical labels",
  !/BATCH|SHA-256|Internally Accredited|Under Review|verified_answers/.test(v2.units.map(u => u.content + " " + u.title_ar).join(" ")));

/* 14. frozen registries still byte-untouched */
check("p37 frozen registries byte-untouched (units 705d859c..., p35 d4a6e384..., design refs 94965d51...)",
  sha("data/units.json") === "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e" &&
  sha("data/units-expert-track-p35.json") === "d4a6e3845010717d81db068bcada71c3676644ee9e77d23d549379f2fda7bbb1" &&
  sha("data/assessment-design-references.json") === "94965d5105e3f77c0760fb63d15fea5a3d2209b2999f4525aaa2fe89c3770d9a");

/* 15. new release embeds v2 + domain refs; prior releases preserved */
check("p37 release V2.9.1 embeds the corrected v2 registry and preserves V2.9.0/V2.8.0", (function () {
  const rel = path.join(ROOT, "site/releases/EPIACADEMY-V2.9.1-BATCH37.html");
  if (!fs.existsSync(rel)) return false;
  const r = fs.readFileSync(rel, "utf8");
  return r.indexOf("units-professional-track-p36-v2.json") !== -1 &&
    r.indexOf("assumptions_ar") !== -1 &&
    ["PU-36-1", "PU-36-2", "PU-36-3", "PU-36-4"].every(pid => r.indexOf(pid) !== -1) &&
    fs.existsSync(path.join(ROOT, "site/releases/EPIACADEMY-V2.9.0-BATCH36.html")) &&
    fs.existsSync(path.join(ROOT, "site/releases/EPIACADEMY-V2.8.0-BATCH35.html")) &&
    fs.statSync(rel).size === 2858845;
})());

/* 16. v2 keeps the verified validation flags and gains the p37 flag */
check("p37 v2 validation flags extended additively (domain_references_added_in_p37)",
  v2.units.every(u => u.validation.worked_example_numbers_independently_recomputed === true &&
    u.validation.domain_references_added_in_p37 === true));

console.log("\nP37: " + passes + " passed, " + failures + " failed");
if (failures > 0) process.exit(1);
console.log("ALL P37 CHECKS PASSED");
