#!/usr/bin/env node
/* EPIACADEMY BATCH21a final-reconciliation audit tests.
 * Verifies data/final-audit-batch21a.json against live repository evidence:
 * counts, absence explanations, calculator composition, competency gap,
 * coverage honesty, historical fidelity, and the single-file release.
 * No accreditation claims are made or tested.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const REPO = path.resolve(ROOT, "..");

let failures = 0;
function check(name, cond) {
  console.log((cond ? "PASS" : "FAIL") + "  " + name);
  if (!cond) failures++;
}

const audit = JSON.parse(fs.readFileSync(path.join(ROOT, "data/final-audit-batch21a.json"), "utf8"));
const S = audit.sections;

check("audit status is reconciliation-only (no accreditation change)",
  audit.status === "reconciliation_evidence_only_no_accreditation_change");

/* 1. courses */
const cr = S.course_reconciliation;
const courses = JSON.parse(fs.readFileSync(path.join(ROOT, "data/courses.json"), "utf8"));
check("course reconciliation: 31 full + 3 absent explanations + I-205 open",
  cr.full_courses_found === 31 && courses.courses.length === 31 &&
  Array.isArray(cr.absent_full_headings) && cr.absent_full_headings.length === 3 &&
  cr.absent_full_headings.some(x => x.indexOf("P-402") !== -1) &&
  cr.absent_full_headings.some(x => x.indexOf("E-505") !== -1) &&
  cr.absent_full_headings.some(x => x.indexOf("E-506") !== -1) &&
  cr.i205_conflict.indexOf("I-205") !== -1 && cr.i205_resolution.indexOf("open") !== -1);
check("P9 course cards = 32 (31 + I-205 conflict card)",
  cr.p9_course_cards === 32);

/* 2. calculators */
const ca = S.calculators;
const calcs = JSON.parse(fs.readFileSync(path.join(ROOT, "data/calculators.json"), "utf8"));
const p9 = JSON.parse(fs.readFileSync(path.join(ROOT, "data/accreditation-items-p9.json"), "utf8"));
const p9Calc = p9.cards.filter(c => c.item_type === "calculator").length;
check("calculators: 12 legacy interactive in release, 14 P9 cards, 5 authored-unmerged with reason",
  ca.legacy_interactive_in_release === 12 && calcs.length === 12 && p9Calc === 14 &&
  ca.not_merged.length === 5 && ca.not_merged.every(x => x.merged_into_release === false && x.reason_ar.length > 20));

/* 3. competencies */
const co = S.competencies;
check("competencies: 6 practical PC-1..PC-6, historical 67 open as GAP-C67, no replacement claim",
  co.practical_count === 6 && co.practical_displayed.join(",") === "PC-1,PC-2,PC-3,PC-4,PC-5,PC-6" &&
  co.historical_register === 67 && co.historical_status === "GAP-C67 — open" &&
  co.relationship_ar.indexOf("ليست استبدالاً") !== -1);

/* 4. coverage honesty */
const cov = S.coverage_map;
check("coverage map: provisional with honesty flags, unit->course not established (M4)",
  cov.provisional === true && cov.honesty_flags.length >= 4 &&
  cov.units.every(u => u.course_code === null && u.course_linkage_status === "not_established_pending_M4") &&
  cov.summary.units_with_course_link === 0);
check("coverage map counts: 99 units, 63 with full lesson, 36 without, quiz banks on all 99",
  cov.summary.units === 99 && cov.summary.units_with_full_lesson === 63 &&
  cov.summary.units_without_full_lesson === 36 && cov.summary.units_with_quiz_bank === 99);
check("coverage map lesson files exist for all 63 claimed rows",
  cov.units.filter(u => u.full_lesson_available).every(u =>
    fs.existsSync(path.join(ROOT, "data", "lessons", u.lesson + ".html"))));

/* 5. historical fidelity — recomputed live, not trusted from the file */
function norm(s) {
  return String(s)
    .replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<").replace(/>/g, ">")
    .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
const corpus = ["20a", "20b", "20c"].map(v =>
  norm(fs.readFileSync(path.join(REPO, "recovery/EPIACADEMY-V2.4.3-BATCH" + v + "-RECOVERY.html"), "utf8")));
const units = JSON.parse(fs.readFileSync(path.join(ROOT, "data/units.json"), "utf8"));
const liveUnits = units.filter(u => corpus.some(c => c.includes(norm(u.content || "").slice(0, 60)))).length;
const hf = S.historical_fidelity;
check("historical fidelity recomputed live: units " + liveUnits + "/99 matches recorded " + hf.units_found + "/99",
  liveUnits === 99 && hf.units_found === 99 && hf.lessons_found === 63 &&
  hf.course_titles_found === 31 && hf.dictionary_terms === 1000);
check("historical corpus digests recorded and valid",
  hf.corpus.every(h => /^[0-9a-f]{64}$/.test(h.sha256) &&
    crypto.createHash("sha256").update(fs.readFileSync(path.join(REPO, h.file))).digest("hex") === h.sha256));

/* 6. single-file release */
const sf = S.single_file_release;
const rel = fs.readFileSync(path.join(ROOT, "site/releases/EPIACADEMY-V2.5.0-BATCH21a.html"), "utf8");
const relSha = crypto.createHash("sha256").update(rel).digest("hex");
check("release: size + SHA-256 match live file, learner UI present, single EMBED",
  sf.bytes === Buffer.byteLength(rel, "utf8") && sf.sha256 === relSha &&
  sf.contains_new_learner_ui === true && sf.embed_bootstrap_count === 1 &&
  rel.indexOf('data-view="courses"') !== -1);
check("release embeds the full asset set (99/1000/31/63/12) and no unratified AP banks",
  sf.embedded_units === 99 && sf.embedded_dictionary === 1000 && sf.embedded_courses === 31 &&
  sf.embedded_lessons === 63 && sf.embedded_calculators === 12 &&
  rel.indexOf("quiz-bank-AP-Advanced") === -1 && rel.indexOf("quiz-bank-AP-Professional") === -1);

console.log(failures === 0 ? "\nALL CHECKS PASSED" : "\n" + failures + " CHECK(S) FAILED");
process.exit(failures === 0 ? 0 : 1);
