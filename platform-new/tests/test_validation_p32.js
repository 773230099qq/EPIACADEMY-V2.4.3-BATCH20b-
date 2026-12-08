#!/usr/bin/env node
/* BATCH32 — practical validation of the competency assessment + draft labs.
 * (a) 6 draft tasks tested from an unseen-learner perspective: clarity, data sufficiency,
 *     correctness, rubric discrimination (18 simulated responses, dual rater engines).
 * (b) Validity/reliability evidence: engine consistency + simulated kappa, with an explicit
 *     statement that HUMAN inter-rater reliability was NOT executed.
 * (c) 3 draft labs converted to executable experiments: row-level CSVs, analyzer recomputing
 *     every worked-solution number from raw rows, audit log, deterministic outputs.
 * Drafts stay owner-gated (published: 0); frozen registries byte-untouched.
 * CI-safe: reads only repo files.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data");

const failures = [];
let count = 0;
function check(name, cond){ count++; if(!cond){ failures.push(name); console.log("FAIL  " + name); } else console.log("PASS  " + name); }
function sha256File(p){ return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"); }
function readCsv(p){
  const lines = fs.readFileSync(p, "utf8").trim().split("\n");
  const head = lines[0].split(",");
  return lines.slice(1).map(l => { const c = l.split(","); const o = {}; head.forEach((h,i)=>o[h]=c[i]); return o; });
}

const AT_SHA = "080f34c29e21344d0299a619c57ac6088107f7ab750a7cb178bb199fd8259d4b"; /* post-merge live (BATCH34 append-only) */
const COMP_SHA = "ac6192931511ce2fa76c571570714b262371f17aa9cbd66078629bdd259afb9d";
const AK_SHA = "4e7ee7dae249cbecc231c18746a4b3c5819491b5debf617d67863bd2deebc5a9";
const LABS_SHA = "847c25b30d88149c1b27993a4398640b43ad8b9d4fc95d3ef7a59dc3934ad075"; /* post-merge live (BATCH34 append-only) */
const CBC_SHA = "8fb1b2c800b49df0f0cb398706598c6568ecf1f95cf44b08998ac084184a1434";
const DLC_SHA = "d188ccd7cf28ee82d4510c1f8ef816713aed85d2b2da7d7dcdb0774593e0e344";
const MANIFEST_SHA = "0967a90b23226707fbfeefdc49ccf81e506f95a8f2d275c42954ba8de7a549a6";
const ANALYSIS_SHA = "f4affdbc930c80773d0669902e975acbb16e6ea425218267a15109971b41115e";
const LAB9_SHA = "802a2e7bab7e6ec8352d153511161fe82f7b201f204a3dc22dc11a5d0ec03ede";
const LAB10_SHA = "d05f7c11c4dc9b7b75f1817120e6a0619cbc33fb8e5b1191ed6ccdb060b0ba12";
const LAB11_SHA = "154452857bf178b5917ca4f1a7a33871dc80ac44917d9ca4320b2b27a35e6b3f";
const UNITS_SHA = "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e";

const units = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
const tv = JSON.parse(fs.readFileSync(path.join(DATA, "task-validation-p32.json"), "utf8"));
const manifest = JSON.parse(fs.readFileSync(path.join(DATA, "lab-datasets-manifest-p32.json"), "utf8"));
const analysis = JSON.parse(fs.readFileSync(path.join(DATA, "lab-analysis-outputs-p32.json"), "utf8"));

// ---- frozen registries + pinned p31 drafts ----
check("p32: competencies + answer-keys frozen untouched; assessment-tasks/labs carry the authorized append-only merge (pre-merge shas preserved in recovery snapshots)",
  sha256File(path.join(DATA, "assessment-tasks.json")) === AT_SHA &&
  sha256File(path.join(DATA, "competencies.json")) === COMP_SHA &&
  sha256File(path.join(DATA, "assessment-answer-keys.json")) === AK_SHA &&
  sha256File(path.join(DATA, "labs.json")) === LABS_SHA);
check("p32: p31 drafts pinned (competency-assessment 8fb1b2c8..., draft-labs-content d188ccd7... post-D-P32-1 correction)",
  sha256File(path.join(DATA, "competency-assessment-p31.json")) === CBC_SHA &&
  sha256File(path.join(DATA, "draft-labs-content-p31.json")) === DLC_SHA);

// ---- task validation file: schema, governance, prev link ----
check("p32: task-validation-p32.json schema/batch/deterministic, status validation_evidence_not_merged, published 0, learner-UI-forbidden",
  tv.schema === "epiacademy.task-validation/1" && tv.batch === "BATCH32" && tv.deterministic === true &&
  tv.status === "validation_evidence_not_merged" && tv.governance.published === 0 &&
  tv.governance.learner_ui_forbidden === true &&
  tv.governance.assessment_tasks_json_modified === false && tv.governance.competencies_json_modified === false);
check("p32: task-validation prev-links competency-assessment-p31 8fb1b2c8...",
  tv.governance.prev_link && tv.governance.prev_link["data/competency-assessment-p31.json"] === CBC_SHA);

// ---- unseen-learner simulation: 6 tasks x 3 levels ----
check("p32: 6 draft tasks simulated x 3 unseen-learner levels = 18 responses, all engines_agree 18/18",
  tv.per_task.length === 6 &&
  tv.per_task.every(t => Object.keys(t.levels).length === 3) &&
  tv.per_task.every(t => Object.values(t.levels).every(l => l.engines_agree === true)) &&
  tv.validation_summary.consistency.responses_scored === 18 &&
  tv.validation_summary.consistency.engine_domain_agreement === "18/18");
check("p32: verdict agreement between engine A and engine B on all 18 responses",
  tv.per_task.every(t => Object.values(t.levels).every(l => l.verdict_A.pass === l.verdict_B.pass)));
check("p32: clarity checks all true for all 6 tasks (bilingual, 5 rubric domains, mastery threshold, critical errors, no technical labels)",
  tv.per_task.every(t => Object.values(t.clarity).every(x => x === true)));
check("p32: data sufficiency — every answer derivable from stated inputs alone",
  tv.per_task.every(t => t.data_sufficiency.every_answer_derivable === true));
check("p32: correctness — each task's primary answer independently recomputed and matches the verified answers",
  tv.per_task.every(t => typeof t.correctness.primary_metric === "string" &&
    typeof t.correctness.independent_recomputation === "string" && t.correctness.independent_recomputation.length > 0 &&
    t.correctness.matches_verified_answers === true));

// ---- discrimination ----
check("p32: rubric discrimination — strong passes, weak fails, >=3 domains separate strong/weak, on all 6 tasks",
  tv.per_task.every(t => t.discrimination.discriminative === true &&
    t.discrimination.strong_passes === true && t.discrimination.weak_fails === true &&
    t.discrimination.domains_separating_strong_weak >= 3));
check("p32: strong/weak verdicts hold under BOTH engines for all 6 tasks",
  tv.per_task.every(t => t.levels.strong.verdict_A.pass === true && t.levels.strong.verdict_B.pass === true &&
    t.levels.weak.verdict_A.pass === false && t.levels.weak.verdict_B.pass === false));

// ---- reliability evidence: simulated only ----
check("p32: reliability evidence = simulated dual-engine kappa, with HUMAN inter-rater reliability explicitly NOT EXECUTED",
  typeof tv.validation_summary.consistency.cohen_kappa_simulated === "number" &&
  tv.validation_summary.consistency.cohen_kappa_simulated >= 0 &&
  /NOT EXECUTED/.test(tv.validation_summary.consistency.human_inter_rater_reliability) &&
  /SIMULATED/.test(tv.validation_summary.consistency.method_note_en));
check("p32: automated-vs-human separation block present (automated executed items + human-required items incl. pilot and human raters)",
  Array.isArray(tv.automated_vs_human.automated_executed) && tv.automated_vs_human.automated_executed.length >= 4 &&
  Array.isArray(tv.automated_vs_human.human_required) &&
  tv.automated_vs_human.human_required.some(s => /pilot/i.test(s)) &&
  tv.automated_vs_human.human_required.some(s => /inter-rater/i.test(s)));

// ---- datasets: manifest + CSVs ----
check("p32: lab-datasets manifest pinned 0967a90b..., schema/batch/status draft_owner_gated_not_merged, labs.json untouched, prev-link d188ccd7...",
  sha256File(path.join(DATA, "lab-datasets-manifest-p32.json")) === MANIFEST_SHA &&
  manifest.schema === "epiacademy.lab-datasets-manifest/1" && manifest.batch === "BATCH32" &&
  manifest.status === "draft_owner_gated_not_merged" && manifest.governance.labs_json_modified === false &&
  manifest.governance.published === 0 && manifest.prev_links["data/draft-labs-content-p31.json"] === DLC_SHA);
check("p32: 3 executable CSVs exist with pinned shas (lab9 802a2e7b..., lab10 d05f7c11..., lab11 15445285...)",
  sha256File(path.join(DATA, "lab-datasets-p32", "draft-lab9-contacts.csv")) === LAB9_SHA &&
  sha256File(path.join(DATA, "lab-datasets-p32", "draft-lab10-kap.csv")) === LAB10_SHA &&
  sha256File(path.join(DATA, "lab-datasets-p32", "draft-lab11-equity.csv")) === LAB11_SHA);

// ---- row-level re-derivation of dataset aggregates (independent of generator) ----
const r9 = readCsv(path.join(DATA, "lab-datasets-p32", "draft-lab9-contacts.csv"));
const reached = r9.filter(r => r.reached_48h === "yes").length;
const complied = r9.filter(r => r.complied === "yes").length;
const sec = r9.filter(r => r.secondary_case === "yes").length;
const secReached = r9.filter(r => r.secondary_case === "yes" && r.reached_48h === "yes").length;
const secComp = r9.filter(r => r.secondary_case === "yes" && r.reached_48h === "yes" && r.complied === "yes").length;
const secNon = r9.filter(r => r.secondary_case === "yes" && r.reached_48h === "yes" && r.complied === "no").length;
const secNot = r9.filter(r => r.secondary_case === "yes" && r.reached_48h === "no").length;
const expo = r9.filter(r => Number(r.exposure_min_cumulative) >= 15).length;
check("p32: lab9 aggregates re-derived from raw rows (60/42/33/12/9/5/4/3/48)",
  r9.length === 60 && reached === 42 && complied === 33 && sec === 12 && secReached === 9 &&
  secComp === 5 && secNon === 4 && secNot === 3 && expo === 48);

const r10 = readCsv(path.join(DATA, "lab-datasets-p32", "draft-lab10-kap.csv"));
const know = r10.filter(r => Number(r.knowledge_score_pct) >= 70).length;
const att = r10.filter(r => r.attitude_positive === "yes").length;
const prac = r10.filter(r => r.practice_adequate === "yes").length;
const pracPos = r10.filter(r => r.practice_adequate === "yes" && r.attitude_positive === "yes").length;
const pracNeg = r10.filter(r => r.practice_adequate === "yes" && r.attitude_positive === "no").length;
check("p32: lab10 aggregates re-derived from raw rows (401/244/297/153/128/25)",
  r10.length === 401 && know === 244 && att === 297 && prac === 153 && pracPos === 128 && pracNeg === 25);

const r11 = readCsv(path.join(DATA, "lab-datasets-p32", "draft-lab11-equity.csv"));
const immQ = [1,2,3,4,5].map(q => r11.filter(r => r.wealth_quintile === "Q" + q && r.immunized === "yes").length);
const immU = r11.filter(r => r.residence === "urban" && r.immunized === "yes").length;
const immR = r11.filter(r => r.residence === "rural" && r.immunized === "yes").length;
const urbN = r11.filter(r => r.residence === "urban").length;
const rurN = r11.filter(r => r.residence === "rural").length;
const immTotal = r11.filter(r => r.immunized === "yes").length;
check("p32: lab11 aggregates re-derived from raw rows (1500 children; quintiles 186/204/225/243/267; urban 869/rural 256; urban_n 1100/rural_n 400; total 1125 = 75.0%)",
  r11.length === 1500 && JSON.stringify(immQ) === "[186,204,225,243,267]" &&
  immU === 869 && immR === 256 && urbN === 1100 && rurN === 400 && immTotal === 1125 &&
  immU + immR === immTotal && Math.round(1000 * immTotal / 1500) / 10 === 75.0);

// ---- analyzer outputs + audit log ----
check("p32: analyzer output pinned f4affdbc..., deterministic, 21 metrics computed, 0 mismatches vs draft worked solutions",
  sha256File(path.join(DATA, "lab-analysis-outputs-p32.json")) === ANALYSIS_SHA &&
  analysis.deterministic === true && analysis.summary.metrics_computed === 21 && analysis.summary.mismatches === 0 &&
  analysis.comparison_log.reduce((s,c) => s + c.results.length, 0) === 21 &&
  analysis.comparison_log.every(c => c.results.every(r => r.match === true)));
check("p32: analyzer audit log records input CSV shas + analyzer sha + analysis_of link, human_executed false",
  analysis.audit_log.inputs.length === 3 &&
  analysis.audit_log.inputs.map(i => i.sha256).join() === [LAB9_SHA, LAB10_SHA, LAB11_SHA].join() &&
  typeof analysis.audit_log.analyzer_sha256 === "string" && analysis.audit_log.analyzer_sha256.length === 64 &&
  analysis.audit_log.analysis_of === "data/draft-labs-content-p31.json" &&
  analysis.governance.human_executed === false && analysis.governance.published === 0);

// ---- cumulative preservation ----
check("p32: units.json live 705d859c... with 99 units and 69 Topic Depth + 3 Review Correction markers",
  sha256File(path.join(DATA, "units.json")) === UNITS_SHA && units.length === 99 &&
  units.filter(u => u.content.indexOf("Topic Depth") >= 0).length === 69 &&
  units.filter(u => u.content.indexOf("Review Correction") >= 0).length === 3);
check("p32: prior releases preserved (V2.5.0 ... V2.6.7 present)",
  ["V2.5.0-BATCH21a","V2.6.0-BATCH23","V2.6.1-BATCH25","V2.6.4-BATCH28","V2.6.5-BATCH29","V2.6.6-BATCH30","V2.6.7-BATCH31"]
    .every(v => fs.existsSync(path.join(ROOT, "site", "releases", "EPIACADEMY-" + v + ".html"))));

// ---- new release V2.6.8 ----
check("p32: release EPIACADEMY-V2.6.8-BATCH32.html exists and self-identifies",
  fs.existsSync(path.join(ROOT, "site", "releases", "EPIACADEMY-V2.6.8-BATCH32.html")) &&
  (() => { const rel = fs.readFileSync(path.join(ROOT, "site", "releases", "EPIACADEMY-V2.6.8-BATCH32.html"), "utf8");
    return rel.indexOf("V2.6.8-BATCH32") !== -1 && rel.indexOf("EPIACADEMY") !== -1; })());

console.log("");
console.log(failures.length === 0 ? `p32: ALL ${count} CHECKS PASSED` : `${failures.length} CHECK(S) FAILED (of ${count})`);
process.exit(failures.length === 0 ? 0 : 1);
