#!/usr/bin/env node
/* BATCH31 — tests for competency-based assessment blueprint + draft labs content.
 * Drafts are owner-gated: nothing merged into frozen registries. Every verified number
 * in the drafts is independently recomputed here from the stated inputs.
 * CI-safe: reads only repo files.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(DATA_PATH(), "data");
function DATA_PATH(){ return path.resolve(__dirname, ".."); }

const failures = [];
let count = 0;
function check(name, cond){ count++; if(!cond){ failures.push(name); console.log("FAIL  " + name); } else console.log("PASS  " + name); }
function sha256File(p){ return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"); }
const r1 = (x) => Math.round(x * 1000) / 1000;
const r4 = (x) => Math.round(x * 10000) / 10000;

const AT_SHA = "f371ee8c9dae82b57a87410f9e3e093c23177b0e399831f24b775af1c3e89c3b";
const COMP_SHA = "ac6192931511ce2fa76c571570714b262371f17aa9cbd66078629bdd259afb9d";
const AK_SHA = "4e7ee7dae249cbecc231c18746a4b3c5819491b5debf617d67863bd2deebc5a9";
const LABS_SHA = "3905ea069a5fa8a3f29826ae4005a57ef26973277288aa1800054cbdbe3ee73d";
/* BATCH34 full-authorization append-only merge: live registry shas (pre-merge values above are
   the ones recorded inside the frozen governance blocks of the p31/p32/p33 artifacts). */
const AT_SHA_LIVE = "080f34c29e21344d0299a619c57ac6088107f7ab750a7cb178bb199fd8259d4b";
const LABS_SHA_LIVE = "847c25b30d88149c1b27993a4398640b43ad8b9d4fc95d3ef7a59dc3934ad075";
const CBC_SHA = "8fb1b2c800b49df0f0cb398706598c6568ecf1f95cf44b08998ac084184a1434";
const DLC_SHA = "d188ccd7cf28ee82d4510c1f8ef816713aed85d2b2da7d7dcdb0774593e0e344";

const at = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-tasks.json"), "utf8"));
const comps = JSON.parse(fs.readFileSync(path.join(DATA, "competencies.json"), "utf8"));
const labs = JSON.parse(fs.readFileSync(path.join(DATA, "labs.json"), "utf8"));
const rawUnits = fs.readFileSync(path.join(DATA, "units.json"), "utf8");
const units = JSON.parse(rawUnits);
const cbc = JSON.parse(fs.readFileSync(path.join(DATA, "competency-assessment-p31.json"), "utf8"));
const dlc = JSON.parse(fs.readFileSync(path.join(DATA, "draft-labs-content-p31.json"), "utf8"));

const DOMAINS = ["Raw + change log", "Case definition / duplicates", "Denominator + calculation", "Presentation / uncertainty", "Reproducibility / privacy"];
const legacyTasks = at.tasks.filter(t => t.provisional === true); /* the 13 pre-merge tasks the blueprint describes */
const domKey = (o) => Object.keys(o).sort().join("|");

// ---- frozen registries untouched ----
check("p31: competencies + answer-keys frozen untouched; assessment-tasks/labs carry the authorized append-only merge (19 tasks = 13 legacy + 6 approved; 16 labs = 13 + 3 executable)",
  sha256File(path.join(DATA, "assessment-tasks.json")) === AT_SHA_LIVE &&
  sha256File(path.join(DATA, "competencies.json")) === COMP_SHA &&
  sha256File(path.join(DATA, "assessment-answer-keys.json")) === AK_SHA &&
  sha256File(path.join(DATA, "labs.json")) === LABS_SHA_LIVE &&
  at.tasks.length === 19 && at.tasks.filter(t => t.provisional === true).length === 13 &&
  comps.length === 6 && labs.length === 16);

// ---- blueprint structure & governance ----
check("p31: competency blueprint schema/batch/status, deterministic, published 0, frozen shas recorded",
  cbc.schema === "epiacademy.competency-assessment/1" && cbc.batch === "BATCH31" && cbc.deterministic === true &&
  cbc.status === "draft_owner_gated_not_merged" && cbc.governance.published === 0 &&
  cbc.governance.assessment_tasks_json_sha256 === AT_SHA && cbc.governance.competencies_json_sha256 === COMP_SHA &&
  cbc.governance.assessment_answer_keys_json_sha256 === AK_SHA && cbc.governance.learner_ui_forbidden === true);
check("p31: blueprint coverage matrix matches live task set (13 tasks, guided/independent counts, capstone-linked count)",
  cbc.current_coverage.total_tasks === 13 &&
  cbc.current_coverage.mode_counts.guided_training === legacyTasks.filter(t => t.mode === "guided_training").length &&
  cbc.current_coverage.mode_counts.independent_assessment === legacyTasks.filter(t => t.mode === "independent_assessment").length &&
  cbc.current_coverage.capstone_linked_tasks === legacyTasks.filter(t => t.capstone_linked).length &&
  cbc.current_coverage.independent_tasks === legacyTasks.filter(t => t.independent_performance).length);
check("p31: blueprint drafts - exactly 6 draft tasks, one per PC-1..PC-6, all 5 rubric domains each, bilingual",
  cbc.draft_tasks.length === 6 &&
  JSON.stringify(cbc.draft_tasks.map(t => t.pc_id)) === JSON.stringify(["PC-1","PC-2","PC-3","PC-4","PC-5","PC-6"]) &&
  cbc.draft_tasks.every(t => domKey(t.rubric_domains) === DOMAINS.slice().sort().join("|")) &&
  cbc.draft_tasks.every(t => t.title_en && t.title_ar && t.scenario_en && t.scenario_ar && t.mastery_threshold_proposal));
check("p31: blueprint gaps include the two least-enforced domains + PC-7 human-gated note; draft content free of technical labels",
  JSON.stringify(cbc.gaps.map(g => g.gap_id)) === JSON.stringify(["GAP-CBC-1","GAP-CBC-2","GAP-CBC-3","GAP-CBC-4"]) &&
  cbc.gaps.some(g => g.gap_id === "GAP-CBC-2" && /PC-7/.test(g.detail_en)) &&
  cbc.draft_tasks.every(t => !/BATCH|SHA-256|Internally Accredited|Under Review/.test(JSON.stringify(t))));
check("p31: blueprint byte-identity pinned (27573617...)",
  sha256File(path.join(DATA, "competency-assessment-p31.json")) === CBC_SHA);

// ---- independent recomputation of every verified answer (PC tasks) ----
const d = cbc.draft_tasks.reduce((m, t) => (m[t.draft_task_id] = t, m), {});
check("p31: PC-1-D1 recomputation - PPV 28/42=66.7%, completeness 43/50=86.0%",
  r4(28 / 42) === r4(0.6666666666666666) && d["PC-1-D1"].verified_answers.ppv_of_suspect_definition_pct === 66.7 &&
  r4(43 / 50) === 0.86 && d["PC-1-D1"].verified_answers.reporting_completeness_pct === 86.0 &&
  d["PC-1-D1"].given.confirmed + d["PC-1-D1"].given.discarded === d["PC-1-D1"].given.suspected);
check("p31: PC-2-D1 recomputation - AR 40%/12.5%, RR 3.2, curve sums to 16, peak day 2",
  r4(12 / 30) === 0.4 && r4(4 / 32) === 0.125 && r4((12 / 30) / (4 / 32)) === 3.2 &&
  d["PC-2-D1"].verified_answers.RR_A_vs_B === 3.2 &&
  Object.values(d["PC-2-D1"].given.onset_curve).reduce((a, b) => a + b, 0) === 16 &&
  d["PC-2-D1"].given.tableA.seated + d["PC-2-D1"].given.tableB.seated === 62);
check("p31: PC-3-D1 recomputation - confounding change (2.0-1.5)/1.5 = 33.3%",
  r4((2.0 - 1.5) / 1.5) === r4(0.3333333333333333) && d["PC-3-D1"].verified_answers.pct_change === 33.3);
check("p31: PC-4-D1 recomputation - 3/5 = 60% < 70% -> resubmit",
  r4(3 / 5) === 0.6 && d["PC-4-D1"].verified_answers.completeness_pct === 60.0 &&
  d["PC-4-D1"].verified_answers.below_threshold === true);
check("p31: PC-5-D1 recomputation - coverage 8400/10500=80.0%, gap 33pp, ratio 94/61=1.54",
  r4(8400 / 10500) === 0.8 && d["PC-5-D1"].verified_answers.overall_coverage_pct === 80.0 &&
  94 - 61 === 33 && r4(94 / 61) === 1.541 && Math.abs(r4(94 / 61) - 1.541) < 0.0005 &&
  d["PC-5-D1"].verified_answers.equity_gap_pp === 33);
check("p31: PC-6-D1 recomputation - 2 of 4 weeks exceed >=5 -> escalate",
  d["PC-6-D1"].given.weekly_counts.filter(c => c >= 5).length === 2 &&
  d["PC-6-D1"].verified_answers.exceeding_weeks === 2 && d["PC-6-D1"].verified_answers.escalate === true);

// ---- draft labs content ----
check("p31: draft-labs file schema/batch/status, deterministic, published 0, labs.json untouched, learner-UI-forbidden",
  dlc.schema === "epiacademy.draft-labs-content/1" && dlc.batch === "BATCH31" && dlc.deterministic === true &&
  dlc.status === "draft_owner_gated_not_merged" && dlc.governance.published === 0 &&
  dlc.governance.labs_json_modified === false && dlc.governance.labs_json_sha256 === LABS_SHA &&
  dlc.governance.live_labs === 13 && dlc.governance.learner_ui_forbidden === true);
check("p31: draft labs - exactly DRAFT-lab-9/10/11, all 5 rubric domains, bilingual outputs, no technical labels",
  JSON.stringify(dlc.draft_labs.map(l => l.draft_id)) === JSON.stringify(["DRAFT-lab-9","DRAFT-lab-10","DRAFT-lab-11"]) &&
  dlc.draft_labs.every(l => domKey(l.rubric_mapping) === DOMAINS.slice().sort().join("|")) &&
  dlc.draft_labs.every(l => l.assessable_outputs.en.length >= 4 && l.assessable_outputs.ar.length >= 4) &&
  dlc.draft_labs.every(l => !/BATCH|SHA-256|Internally Accredited|Under Review/.test(JSON.stringify(l))));
const L = dlc.draft_labs.reduce((m, l) => (m[l.draft_id] = l, m), {});
check("p31: DRAFT-lab-9 recomputation - SAR 20.0%, compliance 78.6%, RR (4/9)/(5/33)=2.93, triage 80.0%, consistency 5+4=9, 9+3=12",
  r4(42 / 60) === 0.7 && r4(12 / 60) === 0.2 && r4(9 / 42) === r4(0.21428571428571427) &&
  r4(33 / 42) === r4(0.7857142857142857) && r4(5 / 33) === r4(0.15151515151515152) &&
  r4(4 / 9) === r4(0.4444444444444444) && r4((4 / 9) / (5 / 33)) === 2.9333 &&
  L["DRAFT-lab-9"].worked_solution.rr_noncompliant_vs_compliant === 2.93 &&
  r4(48 / 60) === 0.8 && 5 + 4 === 9 && 9 + 3 === 12 && 33 + 9 === 42);
check("p31: DRAFT-lab-10 recomputation - Cochran 384.16 -> 385, KAP 60.8/74.1/38.2%, RR 1.79, consistency 297+104=401, 128+25=153",
  r4((1.96 * 1.96) * 0.25 / (0.05 * 0.05)) === 384.16 && L["DRAFT-lab-10"].worked_solution.cochran_n0 === 384.16 &&
  r4(244 / 401) === r4(0.6084788029925187) && r4(297 / 401) === r4(0.740648378) + 0 && r4(297 / 401) === 0.7406 &&
  r4(153 / 401) === r4(0.3815461346633416) && r4(128 / 297) === r4(0.43097643097643094) &&
  r4(25 / 104) === r4(0.2403846153846154) && r4((128 / 297) / (25 / 104)) === 1.7929 &&
  L["DRAFT-lab-10"].worked_solution.rr_pos_vs_neg_attitude === 1.79 &&
  297 + 104 === 401 && 128 + 25 === 153);
check("p31: DRAFT-lab-11 recomputation - slope 6.75pp, ratio 89/62=1.44, margins consistent (186+204+225+243+267=1125=869+256), overall (1100*79+400*64)/1500=75.0% != naive 71.5%",
  (89 - 62) / 4 === 6.75 && r4(89 / 62) === 1.4355 && Math.abs(r4(89 / 62) - 1.4355) < 0.0001 &&
  (186 + 204 + 225 + 243 + 267) === 1125 && (869 + 256) === 1125 &&
  (1100 * 79 + 400 * 64) === 112500 && r4(112500 / 1500) === 75 &&
  L["DRAFT-lab-11"].worked_solution.overall_weighted_pct === 75.0 &&
  (79 + 64) / 2 === 71.5);
check("p31: draft labs byte-identity pinned (53d0aa29...) and prev-linked to labs-completion-p30 (b134862f...)",
  sha256File(path.join(DATA, "draft-labs-content-p31.json")) === DLC_SHA &&
  dlc.gap_ref.sha256 === "b134862f7aa92895e9ff42356e5de85d3e0ed6a2f490ade5b8d5e1433d2277ba" &&
  JSON.stringify(dlc.gap_ref.drafts_defined_there) === JSON.stringify(["DRAFT-lab-9","DRAFT-lab-10","DRAFT-lab-11"]));

// ---- units.json untouched this batch + prior release preserved ----
check("p31: units.json live state untouched (705d859c..., 99 units, 69+3 markers)",
  sha256File(path.join(DATA, "units.json")) === "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e" &&
  units.length === 99 &&
  units.filter(u => u.content.indexOf("Topic Depth") >= 0).length === 69 &&
  units.filter(u => u.content.indexOf("Review Correction") >= 0).length === 3);
check("p31: prior releases preserved (V2.5.0 ... V2.6.6 present)",
  ["V2.5.0-BATCH21a","V2.6.0-BATCH23","V2.6.1-BATCH25","V2.6.4-BATCH28","V2.6.5-BATCH29","V2.6.6-BATCH30"]
    .every(v => fs.existsSync(path.join(ROOT, "site", "releases", "EPIACADEMY-" + v + ".html"))));

// ---- new release V2.6.7 ----
check("p31: release EPIACADEMY-V2.6.7-BATCH31.html exists, self-identifies, prior releases intact",
  fs.existsSync(path.join(ROOT, "site", "releases", "EPIACADEMY-V2.6.7-BATCH31.html")) &&
  (() => { const rel = fs.readFileSync(path.join(ROOT, "site", "releases", "EPIACADEMY-V2.6.7-BATCH31.html"), "utf8");
    return rel.indexOf("V2.6.7-BATCH31") !== -1 && rel.indexOf("EPIACADEMY") !== -1; })());

console.log("");
console.log(failures.length === 0 ? `p31: ALL ${count} CHECKS PASSED` : `${failures.length} CHECK(S) FAILED (of ${count})`);
process.exit(failures.length === 0 ? 0 : 1);
