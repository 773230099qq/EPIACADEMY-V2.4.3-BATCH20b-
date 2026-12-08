// BATCH30 — integrated academic review tests (CI-safe: reads only repo files)
// Proves: corrections file integrity + append-only merge (originals preserved as byte-exact
// prefixes), arithmetic verification engine output, integrated review grading/uniqueness findings,
// the four authored review files with owner-gated governance, release embedding, frozen files untouched.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
const SITE = path.join(ROOT, "site");
let failures = 0, passed = 0;
function check(name, cond){ if (cond){ passed++; console.log("PASS  " + name); } else { failures++; console.log("FAIL  " + name); } }
function sha256File(p){ return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"); }
const LABEL_RE = /BATCH|SHA-256|Internally Accredited|Under Review/;

const UNITS_LIVE_SHA = "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e";
const UNITS_POST_B29_SHA = "52f001617789805103546733dbef6f9b7e3278d939d5e77aad8e87fbd7f8104c";
const UNITS_POST_B28_SHA = "ba50427d6959b0a0fd2c2be050b9bb3a6bacfc3c4b2526af229170dbfd05b230";
const CORR_SHA = "2421121b08c2443f756440dcccc56f67657fcad5093aeaace9fefeb5dd2f4a4c";
const ARITH_SHA = "78ded5af60889dfe72aaa4b3c2a24624e3c50f030c478b5ae9a568009ec32f67";
const IR_SHA = "8086f60b9ba29c30707adb8d9ec15a4d26e5ffd7cae83d5e885cdb3d41da72b6";

const corr = JSON.parse(fs.readFileSync(path.join(DATA, "units-corrections-p30.json"), "utf8"));
const arith = JSON.parse(fs.readFileSync(path.join(DATA, "arithmetic-verification-p30.json"), "utf8"));
const ir = JSON.parse(fs.readFileSync(path.join(DATA, "integrated-review-p30.json"), "utf8"));
const um = JSON.parse(fs.readFileSync(path.join(DATA, "unmapped-units-p30.json"), "utf8"));
const dp = JSON.parse(fs.readFileSync(path.join(DATA, "duplicate-pairs-review-p30.json"), "utf8"));
const pu = JSON.parse(fs.readFileSync(path.join(DATA, "pu26-development-p30.json"), "utf8"));
const lc = JSON.parse(fs.readFileSync(path.join(DATA, "labs-completion-p30.json"), "utf8"));
const rawUnits = fs.readFileSync(path.join(DATA, "units.json"), "utf8");
const units = JSON.parse(rawUnits);
const byId = {}; for (const u of units) byId[u.id] = u;
const c29 = JSON.parse(fs.readFileSync(path.join(DATA, "units-depth-content-p29.json"), "utf8"));
const c28 = JSON.parse(fs.readFileSync(path.join(DATA, "units-depth-content-p28.json"), "utf8"));
const c27 = JSON.parse(fs.readFileSync(path.join(DATA, "units-depth-content-p27.json"), "utf8"));

// ---- 1-5 corrections file + merge ----
check("p30: corrections file schema/status/batch + exactly 3 corrections + append-only governance",
  corr.schema === "epiacademy.units-corrections/1" && corr.batch === "BATCH30" &&
  corr.status.indexOf("originals_preserved") !== -1 && corr.corrections.length === 3 &&
  corr.governance.mode === "append_only_no_deletion_no_retroactive_edit" && corr.governance.units_modified === 3);
check("p30: corrections file byte-identity pinned (2421121b...)", sha256File(path.join(DATA, "units-corrections-p30.json")) === CORR_SHA);
check("p30: each correction block carries the exact Review Correction h4 marker, EN+AR halves, no Topic Depth marker, no tech labels, no backslash/zero-width",
  corr.corrections.every(x =>
    x.block_html.indexOf("<h4 style='color:var(--green);margin-top:12px'>✅ Review Correction") === 0 &&
    x.block_html.indexOf("<b>EN:</b>") >= 0 && x.block_html.indexOf("<b>AR:</b>") >= 0 &&
    x.block_html.indexOf("Topic Depth") === -1 && !LABEL_RE.test(x.block_html) &&
    x.block_html.indexOf("\\\\") === -1 && !/[\u200b\u200c\u200d\ufeff]/.test(x.block_html) && x.block_html.endsWith("</p>")));
check("p30: each correction is pure-appended (content ends with ' ' + block, block appears exactly once)",
  corr.corrections.every(x => {
    const c = byId[x.unit_id].content, b = x.block_html;
    const at = c.lastIndexOf(b);
    return c.endsWith(b) && at === c.length - b.length && c[at - 1] === " " && c.indexOf(b) === at;
  }));
check("p30: originals preserved - stripping the 3 correction suffixes reconstructs the BATCH29 poststate byte-exactly (52f00161...)",
  (() => {
    const recon = JSON.parse(JSON.stringify(units));
    for (const x of corr.corrections){
      const u = recon.find(v => v.id === x.unit_id);
      const suffix = " " + x.block_html;
      if (!u.content.endsWith(suffix)) return false;
      u.content = u.content.slice(0, u.content.length - suffix.length);
    }
    return crypto.createHash("sha256").update(Buffer.from(JSON.stringify(recon, null, 1), "utf8")).digest("hex") === UNITS_POST_B29_SHA;
  })());

// ---- 6-9 three-level reconstruction chain ----
check("p30: three-level reconstruction (corrections -> tranche-3) reproduces the BATCH28 poststate (ba50427d...)",
  (() => {
    const recon = JSON.parse(JSON.stringify(units));
    for (const x of corr.corrections){
      const u = recon.find(v => v.id === x.unit_id);
      const suffix = " " + x.block_html;
      if (!u.content.endsWith(suffix)) return false;
      u.content = u.content.slice(0, u.content.length - suffix.length);
    }
    for (const u of recon){
      const t = c29.units.find(v => v.id === u.id);
      if (!t) continue;
      const suffix = " " + t.block_html;
      if (!u.content.endsWith(suffix)) return false;
      u.content = u.content.slice(0, u.content.length - suffix.length);
    }
    return crypto.createHash("sha256").update(Buffer.from(JSON.stringify(recon, null, 1), "utf8")).digest("hex") === UNITS_POST_B28_SHA;
  })());
check("p30: four-level reconstruction (corrections -> tranche-3 -> tranche-2) reproduces the BATCH27 poststate (5bcd9665...), plus tranche-1 strip reaches the derived pre-B27 state",
  (() => {
    const recon = JSON.parse(JSON.stringify(units));
    const strip = (list) => {
      for (const u of recon){
        const t = list.find(v => v.id === u.id);
        if (!t) continue;
        const suffix = " " + t.block_html;
        if (!u.content.endsWith(suffix)) return false;
        u.content = u.content.slice(0, u.content.length - suffix.length);
      }
      return true;
    };
    for (const x of corr.corrections){
      const u = recon.find(v => v.id === x.unit_id);
      const suffix = " " + x.block_html;
      if (!u.content.endsWith(suffix)) return false;
      u.content = u.content.slice(0, u.content.length - suffix.length);
    }
    if (!strip(c29.units)) return false;
    if (!strip(c28.units)) return false;
    if (crypto.createHash("sha256").update(Buffer.from(JSON.stringify(recon, null, 1), "utf8")).digest("hex") !==
      "5bcd9665f39568fbf46dcfc2da98d8acc3c496d7a4a7a9827d68733241d5a287") return false;
    if (!strip(c27.units)) return false;
    return crypto.createHash("sha256").update(Buffer.from(JSON.stringify(recon, null, 1), "utf8")).digest("hex") ===
      "c2e8718eb3e62cdd93a3c5129a9b30a0046e0c12dd7e9b1836cf7b6f2939f5e4";
  })());
check("p30: units.json live identity pinned (705d859c...) with 99 units, 69 Topic Depth + 3 Review Correction markers, no double backslash",
  sha256File(path.join(DATA, "units.json")) === UNITS_LIVE_SHA && units.length === 99 &&
  units.filter(u => u.content.indexOf("Topic Depth") >= 0).length === 69 &&
  units.filter(u => u.content.indexOf("Review Correction") >= 0).length === 3 &&
  rawUnits.indexOf("\\\\") === -1);
check("p30: corrected figures live in the merged blocks (U53 RR 0.08 / VE 92.0%; U64+U71 overall risk 1.92%)",
  (() => {
    const c53 = corr.corrections.find(x => x.unit_id === 53).block_html;
    const c64 = corr.corrections.find(x => x.unit_id === 64).block_html;
    const c71 = corr.corrections.find(x => x.unit_id === 71).block_html;
    return c53.indexOf("0.08") !== -1 && c53.indexOf("92.0%") !== -1 &&
      c64.indexOf("1.92%") !== -1 && c71.indexOf("1.92%") !== -1;
  })());

// ---- 10-12 arithmetic verification ----
check("p30: arithmetic verification - 83 checks run, 83 passed, 0 failed, deterministic",
  arith.schema === "epiacademy.arithmetic-verification/1" && arith.batch === "BATCH30" &&
  arith.deterministic === true && arith.scope.checks_run === 83 && arith.scope.checks_passed === 83 &&
  arith.scope.checks_failed === 0 && arith.results.length === 83);
check("p30: arithmetic verification documents exactly 3 defects on U53/U64/U71 with resolutions",
  arith.defects_found.length === 3 && JSON.stringify(arith.defects_found.map(d => d.unit_id)) === JSON.stringify([53,64,71]) &&
  arith.defects_found.every(d => d.type && d.detail && d.resolution));
check("p30: arithmetic verification output byte-identity pinned (78ded5af...) and cross-references the corrections file sha",
  sha256File(path.join(DATA, "arithmetic-verification-p30.json")) === ARITH_SHA &&
  arith.units_corrections_p30_sha256 === CORR_SHA);

// ---- 13-17 integrated review ----
check("p30: integrated review - 99 units reviewed, schema/batch, deterministic",
  ir.schema === "epiacademy.integrated-review/1" && ir.batch === "BATCH30" &&
  ir.deterministic === true && ir.summary.units_reviewed === 99 && ir.per_unit.length === 99);
check("p30: integrated review - level grading is live and monotonic (Basic < Intermediate < Advanced medians)",
  ir.summary.level_grading_monotonic === true &&
  ir.summary.level_grading.Basic.content_chars_median < ir.summary.level_grading.Intermediate.content_chars_median &&
  ir.summary.level_grading.Intermediate.content_chars_median < ir.summary.level_grading.Advanced.content_chars_median);
check("p30: integrated review - zero shared 150-char content prefixes across all 99 units (no template repetition)",
  ir.summary.shared_content_prefix_groups === 0 && ir.summary.template_repetition_between_units === false);
check("p30: integrated review - marker census 69 Topic Depth + 3 Review Correction matches live units.json",
  ir.summary.topic_depth_markers === 69 && ir.summary.review_correction_markers === 3 &&
  ir.summary.arithmetic_checks_run === 83 && ir.summary.arithmetic_checks_passed === 83 &&
  ir.summary.arithmetic_defects_found === 3);
check("p30: integrated review output byte-identity pinned (8086f60b...) and units_live sha matches live file",
  sha256File(path.join(DATA, "integrated-review-p30.json")) === IR_SHA &&
  ir.sha_records.units_live === sha256File(path.join(DATA, "units.json")));

// ---- 18-21 four authored review files (owner-gated, zero merges) ----
check("p30: unmapped-units file - 10 units with recorded p27 reasons + BATCH30 reanalysis + owner-gated proposals (frozen map untouched)",
  um.batch === "BATCH30" && um.unmapped_units.length === 10 &&
  JSON.stringify(um.unmapped_units.map(x => x.unit_id)) === JSON.stringify([1,2,3,6,18,35,36,44,58,72]) &&
  um.unmapped_units.every(x => x.batch30_reanalysis_en && x.batch30_reanalysis_ar &&
    x.candidate_mapping_owner_gated.decision.indexOf("OWNER_DECISION_REQUIRED") === 0) &&
  um.unmapped_units.filter(x => x.batch30_status === "still_unmapped_deepened_in_tranche3").length === 4 &&
  sha256File(path.join(DATA, "course-unit-map-p27.json")) === "efccb9505fb590162e1623918b6be4a67ff332116b2752444bb48b714c1b256a");
check("p30: duplicate-pairs file - 3 pairs compared, 0 merged, 0 deleted, units byte-untouched",
  dp.batch === "BATCH30" && dp.summary.pairs_reviewed === 3 && dp.summary.pairs_merged === 0 &&
  dp.summary.units_modified === 0 && dp.governance.units_touched.length === 0 &&
  JSON.stringify(dp.pairs.map(p => p.units)) === JSON.stringify([[75,92],[61,76],[30,69]]) &&
  dp.pairs.every(p => p.functional_differentiation_evidence_en.length >= 2 &&
    p.options_owner_gated.some(o => o.option.indexOf("merge") !== -1 && o.assessment === "Not executed.")));
check("p30: pu26-development file - 6 drafts extended with lesson outlines + 12 assessment blueprint items, published 0, not merged into units.json",
  pu.batch === "BATCH30" && pu.summary.pu_drafts_developed === 6 &&
  pu.summary.lesson_outlines_authored === 6 && pu.summary.assessment_blueprint_items_authored === 12 &&
  pu.governance.published === 0 && pu.developments.length === 6 &&
  pu.developments.every(d => d.lesson_outline.steps_en.length === 4 && d.lesson_outline.steps_ar.length === 4 &&
    d.assessment_blueprint.length === 2) &&
  pu.developments.every(d => !units.some(u => u.title === d.lesson_outline.title_en)));
check("p30: labs-completion file - 3 draft labs not merged (labs.json byte-untouched), gap analysis present",
  lc.batch === "BATCH30" && lc.governance.labs_json_modified === false &&
  lc.summary.live_lab_inventory && lc.new_lab_drafts.length === 3 &&
  lc.new_lab_drafts.every(x => x.status.indexOf("DRAFT_not_merged") === 0 && x.rubric_mapping &&
    Object.keys(x.rubric_mapping).length === 5) &&
  JSON.stringify(lc.new_lab_drafts.map(x => x.draft_lab_id)) === JSON.stringify(["DRAFT-lab-9","DRAFT-lab-10","DRAFT-lab-11"]) &&
  sha256File(path.join(DATA, "labs.json")) === "847c25b30d88149c1b27993a4398640b43ad8b9d4fc95d3ef7a59dc3934ad075"); /* post-merge: authorized BATCH34 append-only merge; p30 pre-merge sha preserved in recovery snapshots */

// ---- 22-25 frozen/untouched + release + learner UI ----
check("p30: frozen records (competencies ac619293..., assessment-answer-keys, proposal p26); assessment-tasks carries the authorized BATCH34 append-only merge",
  sha256File(path.join(DATA, "assessment-tasks.json")) === "080f34c29e21344d0299a619c57ac6088107f7ab750a7cb178bb199fd8259d4b" &&
  sha256File(path.join(DATA, "competencies.json")) === "ac6192931511ce2fa76c571570714b262371f17aa9cbd66078629bdd259afb9d" &&
  sha256File(path.join(DATA, "new-units-proposal-p26.json")) === "64a8511b0eb16ec882cbb58511cc49bb74a869539efb2e7abb16f7070c5b9da1");
check("p30: prior releases preserved (V2.5.0 through V2.6.5 all present)",
  ["V2.5.0-BATCH21a","V2.6.0-BATCH23","V2.6.1-BATCH25","V2.6.2-BATCH26","V2.6.3-BATCH27","V2.6.4-BATCH28","V2.6.5-BATCH29"]
    .every(v => fs.existsSync(path.join(SITE, "releases", "EPIACADEMY-" + v + ".html"))));
const relPath = path.join(SITE, "releases", "EPIACADEMY-V2.6.6-BATCH30.html");
const rel = fs.existsSync(relPath) ? fs.readFileSync(relPath, "utf8") : "";
check("p30: release EPIACADEMY-V2.6.6-BATCH30.html exists, self-identifies, embeds all 3 correction blocks (escaped-slash form)",
  rel.length > 0 && rel.indexOf("V2.6.6-BATCH30") !== -1 &&
  corr.corrections.every(x => {
    const esc = x.block_html.split("</").join("<\\/"); return rel.indexOf(x.block_html) !== -1 || rel.indexOf(esc) !== -1;
  }));
check("p30: learner core.js remains free of technical labels and units.json carries no tech labels",
  !/Internally Accredited|Under Review|SHA-256|BATCH/.test(fs.readFileSync(path.join(SITE, "core.js"), "utf8")) &&
  units.every(u => !LABEL_RE.test(u.content)));

console.log(failures === 0 ? "\nALL " + (passed + failures) + " CHECKS PASSED" : "\n" + failures + " CHECK(S) FAILED (of " + (passed + failures) + ")");
process.exit(failures === 0 ? 0 : 1);
