#!/usr/bin/env node
/* EPIACADEMY BATCH22 tests.
 * Verifies the five new BATCH22 data files against live repository state:
 * FV23 verbatim unit extracts (U64-U99, structural + digest consistency),
 * calculator verification stages 1-3 (including the recorded Spearman finding),
 * the I-205 conflict register with its reversible decision, the specialist
 * review package for recovered competency assets, and the M4 v2 linkage
 * (level consistency, delta vs v1, gating). CI-safe: no dependency on any
 * file outside the repository. No accreditation claims are made or changed.
 */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
let failures = 0;
function check(name, cond) {
  console.log((cond ? "PASS" : "FAIL") + "  " + name);
  if (!cond) failures++;
}

const ex = JSON.parse(fs.readFileSync(path.join(ROOT, "data/fv23-unit-extracts-u64-99.json"), "utf8"));
const calcv = JSON.parse(fs.readFileSync(path.join(ROOT, "data/calculator-verification-stages-p22.json"), "utf8"));
const reg = JSON.parse(fs.readFileSync(path.join(ROOT, "data/conflict-register-i205.json"), "utf8"));
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "data/specialist-review-package-competencies-p22.json"), "utf8"));
const m4v2 = JSON.parse(fs.readFileSync(path.join(ROOT, "data/course-unit-linkage-m4-v2.json"), "utf8"));

/* ---------- 1. FV23 unit extracts ---------- */
const ids = Object.keys(ex.extracts).map(k => parseInt(k.slice(1), 10)).sort((a, b) => a - b);
check("extracts: schema + draft status + all 36 units U64-U99",
  ex.schema === "epiacademy.fv23-unit-extracts/1.0" &&
  ex.status === "verbatim_extraction_source_material_draft" &&
  ids.length === 36 && ids[0] === 64 && ids[35] === 99);
check("extracts: every block has consistent span/chars/verbatim/sha256 + matching unit id",
  Object.values(ex.extracts).every(v =>
    v.span_utf16[1] - v.span_utf16[0] === v.chars &&
    v.verbatim.length === v.chars &&
    v.verbatim.startsWith("<h3>U" + v.unit_id) &&
    /^[0-9a-f]{64}$/.test(v.sha256) &&
    v.h3_heading.indexOf("U" + v.unit_id) === 0 &&
    typeof v.components_present === "object"));
check("extracts: FV23 source recorded with the known digest + 35/36 compact cards (U76 absent)",
  ex.sources.length === 1 && ex.sources[0].sha256 === "399750b352f56f8b29c3137daf1723eba591052d092a98a88038fcf2fa9cd0f5" &&
  ex.summary.compact_cards_present === 35 &&
  ex.summary.compact_cards_absent.length === 1 && ex.summary.compact_cards_absent[0] === 76 &&
  ex.u76_retired_note_evidence && ex.u76_retired_note_evidence.verbatim.indexOf("retired duplicate of U61") !== -1);
check("extracts: governance forbids learner-UI placement and lesson claims",
  ex.governance.learner_ui.indexOf("MUST NOT") !== -1 &&
  ex.governance.accreditation.indexOf("No accreditation status") !== -1 &&
  Object.values(ex.extracts).every(v => v.components_present.reference === true));

/* ---------- 2. calculator verification stages ---------- */
check("calculator verification: 5 postponed calculators, stages 1-3 executed, 4-6 not",
  calcv.schema === "epiacademy.calculator-verification-stages/1.0" &&
  calcv.calculators.length === 5 &&
  calcv.summary.stage2_all_pass === true &&
  calcv.summary.stage3_all_match === 4 &&
  calcv.summary.stages_4_6.indexOf("not_executed") !== -1 &&
  calcv.summary.merged_into_calculators_json === false);
check("calculator verification: Spearman finding documented with exact value + required action",
  (() => {
    const c = calcv.calculators.find(x => x.calculator_id === "correlation");
    const f = c.findings[0];
    return c.stage3_reference_recomputation.pass === false &&
      f.output === "spearman_rho" && f.recorded_expected === 0.75 &&
      Math.abs(f.exact_midrank_pearson - 0.7378647873726218) < 1e-12 &&
      f.required_action.indexOf("0.7379") !== -1 &&
      c.merge_allowed === false;
  })());
check("calculator verification: every calculator edge cases executed+passed, merge blocked",
  calcv.calculators.every(c =>
    c.stage2_edge_cases.length >= 2 && c.stage2_edge_cases.every(e => e.executed && e.pass) &&
    c.stage3_reference_recomputation.comparisons.length >= 1 && c.merge_allowed === false));
check("calculator verification: calculators.json still 12 (no merge)",
  JSON.parse(fs.readFileSync(path.join(ROOT, "data/calculators.json"), "utf8")).length === 12);

/* ---------- 3. I-205 conflict register ---------- */
check("conflict register: three definitions recorded, reversible decision, no identity change",
  reg.schema === "epiacademy.conflict-register/1.0" &&
  reg.definitions_in_conflict.length === 3 &&
  reg.definitions_in_conflict[0].definition.indexOf("Outbreak") !== -1 &&
  reg.decision.identity_change === false && reg.decision.reversible === true &&
  reg.status === "recorded_resolution_reversible_owner_delegated" &&
  reg.verification.i205_present === true && reg.verification.i209_present === true);
check("conflict register: escalation rule preserves owner authority over course identity",
  reg.decision.escalation_rule.indexOf("owner approval") !== -1);

/* ---------- 4. competency review package ---------- */
check("review package: prepared_not_executed, 2 V5 candidate assets, unsigned, PC-1..PC-6 untouched",
  pkg.status === "prepared_not_executed" &&
  pkg.candidate_assets.length === 2 &&
  pkg.candidate_assets.every(a => a.asset_id.indexOf("REC-V5-") === 0) &&
  pkg.signoff.signoff === "not_signed" &&
  JSON.stringify(pkg.current_ratiated_framework.competencies) === JSON.stringify(["PC-1", "PC-2", "PC-3", "PC-4", "PC-5", "PC-6"]) &&
  pkg.explicit_non_goals.some(g => g.indexOf("GAP-C67") !== -1));

/* ---------- 5. M4 v2 ---------- */
check("M4 v2: new version supersedes (not edits) v1; summary consistent",
  m4v2.schema === "epiacademy.course-unit-linkage-m4/1.1" &&
  m4v2.status === "provisional_pending_specialist_review" &&
  m4v2.supersedes.file === "data/course-unit-linkage-m4.json" &&
  m4v2.rows.length === 99 &&
  m4v2.rows.filter(r => r.linkage_status === "provisional_keyword_overlap").length === m4v2.summary.units_with_provisional_links &&
  m4v2.rows.reduce((n, r) => n + r.links.length, 0) === m4v2.summary.total_links);
check("M4 v2: level compatibility holds for every link (Basic->F, Intermediate->I, Advanced->A)",
  m4v2.rows.every(r => r.links.every(l =>
    (r.unit_level === "Basic" && /^F-/.test(l.course_code)) ||
    (r.unit_level === "Intermediate" && /^I-/.test(l.course_code)) ||
    (r.unit_level === "Advanced" && /^A-/.test(l.course_code)))));
check("M4 v2: delta vs v1 recorded; v1 file still present with its original 7 links",
  m4v2.summary.v1_total_links === 7 &&
  typeof m4v2.summary.units_changed_vs_v1 === "number" &&
  (() => {
    const v1 = JSON.parse(fs.readFileSync(path.join(ROOT, "data/course-unit-linkage-m4.json"), "utf8"));
    return v1.schema === "epiacademy.course-unit-linkage-m4/1.0" && v1.summary.total_links === 7;
  })());
check("M4 v2: negative finding (zero course-code mentions) recorded + gating unchanged",
  m4v2.course_code_cross_reference_finding.mentions_found === 0 &&
  m4v2.governance.review_required_before_any_use.indexOf("learner") !== -1);

process.exit(failures === 0 ? 0 : 1);
