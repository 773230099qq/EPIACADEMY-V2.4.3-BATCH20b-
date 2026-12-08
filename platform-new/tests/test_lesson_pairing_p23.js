#!/usr/bin/env node
/* EPIACADEMY BATCH23 tests — numbering-divergence repair (decision D-B23-1).
 *
 * Verifies, against live repository state only (CI-safe):
 *   1. FV23 source index (96 h3 occurrences / 95 unique ids / 99 cards,
 *      span-shape and digest consistency, recorded FV23 digest).
 *   2. Curated FV23→platform topic map (edge/target/confidence validity,
 *      every card 1..99 accounted for as edge or none_found).
 *   3. Numbering audit (63 lessons, FV23 card titles consistent with the
 *      source index, identity-match flags consistent with the topic map,
 *      lesson files exist, topic snippets present).
 *   4. Lesson assignment (schema/status, lesson files exist, every assignment
 *      justified by topic-map edges, primary ∈ lesson_files, summary counts
 *      consistent, withheld lessons documented with reason).
 *   5. Learner shell integration (core.js consumes the manifest; identity gate
 *      removed) and single-file release integration (V2.6.0-BATCH23 embeds the
 *      manifest + 63 lessons + 99 units).
 *
 * No lesson file is modified by these checks; no accreditation status changes;
 * no claim is made that p21b/p22 artifacts were edited (they stay byte-untouched).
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

const idx = JSON.parse(fs.readFileSync(path.join(ROOT, "data/fv23-source-index-p23.json"), "utf8"));
const map = JSON.parse(fs.readFileSync(path.join(ROOT, "data/fv23-platform-topic-map-p23.json"), "utf8"));
const audit = JSON.parse(fs.readFileSync(path.join(ROOT, "data/fv23-numbering-audit-p23.json"), "utf8"));
const asg = JSON.parse(fs.readFileSync(path.join(ROOT, "data/lesson-assignment-p23.json"), "utf8"));
const unitsRaw = JSON.parse(fs.readFileSync(path.join(ROOT, "data/units.json"), "utf8"));
const units = Array.isArray(unitsRaw) ? unitsRaw : unitsRaw.units;
const unitIds = new Set(units.map(u => u.id));

/* ---------- 1. FV23 source index ---------- */
check("source index: schema + deterministic + committed FV23 digest matches p22 generator constant",
  idx.schema === "epiacademy.fv23-source-index/1" && idx.deterministic === true &&
  idx.source.sha256 === "399750b352f56f8b29c3137daf1723eba591052d092a98a88038fcf2fa9cd0f5");
check("source index: 96 h3 occurrences, 95 unique ids, U9 duplicated, U8/U34/U35/U36 absent (<=63)",
  idx.summary.h3_occurrences === 96 && idx.summary.h3_unique_units === 95 &&
  JSON.stringify(idx.summary.h3_duplicated_units) === "[9]" &&
  JSON.stringify(idx.summary.h3_missing_units_le63) === "[8,34,35,36]");
check("source index: 99 cards covering 1..99 with span/sha256 shape",
  idx.summary.unit_cards === 99 && idx.summary.cards_cover_all_1_99 === true &&
  idx.cards.every(c => c.span_utf16[1] > c.span_utf16[0] && /^[0-9a-f]{64}$/.test(c.sha256) &&
    c.title_en && c.title_en.length > 0));
check("source index: h3 span shape consistent (start<end, sha256 present, occurrence recorded)",
  idx.h3_headings.every(h => h.span_utf16[1] > h.span_utf16[0] &&
    /^[0-9a-f]{64}$/.test(h.sha256) && h.occurrence >= 1));
check("source index: live-rebuild verification flags recorded true",
  idx.verification.h3_live_rebuild_all_exact === true &&
  idx.verification.cards_live_rebuild_all_exact === true &&
  idx.verification.runtime_digest_verified === true);

/* ---------- 2. topic map ---------- */
const edgeCards = map.edges.map(e => e.fv23_card);
check("topic map: schema + provisional review status + 78 edges + 21 none_found = 99 cards accounted",
  map.schema === "epiacademy.fv23-platform-topic-map/1" &&
  map.status === "curated_evidence_based_provisional_pending_specialist_review" &&
  map.edges.length === 78 && map.summary.cards_none_found === 21 &&
  map.summary.cards_none_found + map.summary.cards_with_target === 99);
check("topic map: no duplicate fv23_card edges, all targets valid unit ids, confidence enum",
  new Set(edgeCards).size === edgeCards.length &&
  map.edges.every(e => e.platform_units.every(p => unitIds.has(p))) &&
  map.edges.every(e => ["high", "medium", "low"].indexOf(e.confidence) !== -1) &&
  map.edges.every(e => e.evidence && e.evidence.length > 10));
check("topic map: none_found list has no overlap with edges and covers 1..99",
  map.summary.none_found_ids.every(id => !edgeCards.includes(id)) &&
  new Set(edgeCards.concat(map.summary.none_found_ids)).size === 99);

/* ---------- 3. numbering audit ---------- */
check("audit: schema + divergence finding + 63 lessons audited",
  audit.schema === "epiacademy.fv23-numbering-audit/1" &&
  audit.summary.lessons_audited === 63 && audit.lessons.length === 63);
check("audit: identity pairing topic-correct only for lessons 6 and 15 (coincidences), 61 mismatches",
  audit.summary.identity_pairing_confirmed === 2 && audit.summary.identity_pairing_mismatch === 61 &&
  audit.lessons.filter(l => l.identity_pairing_topic_correct).map(l => l.lesson_id).join(",") === "6,15");
check("audit: per-lesson FV23 card title matches committed source-index card title",
  audit.lessons.every(l =>
    l.fv23_card_title_en === idx.cards[l.fv23_card_id - 1].title_en &&
    l.fv23_card_id === l.lesson_id));
check("audit: every lesson file exists and carries a topic snippet",
  audit.lessons.every(l => fs.existsSync(path.join(ROOT, "data", l.lesson_file)) &&
    l.lesson_topic_snippet && l.lesson_topic_snippet.length > 20));
check("audit: identity-match flags consistent with topic map edges",
  audit.lessons.every(l => {
    const e = map.edges.find(x => x.fv23_card === l.lesson_id);
    const targets = e ? e.platform_units : [];
    return JSON.stringify(l.repaired_targets) === JSON.stringify(targets) &&
      l.identity_pairing_topic_correct === targets.includes(l.lesson_id);
  }));
check("audit: 6 lessons withheld (no verified platform target) with documented status",
  audit.summary.lessons_withheld_no_platform_target === 6 &&
  audit.lessons.filter(l => l.status === "no_verified_platform_target_lesson_withheld_from_learner_ui")
    .map(l => l.lesson_id).join(",") === "46,47,48,49,59,60");
check("audit: no-retroactive-edit prev-links recorded for p21b plan + p22 extracts",
  audit.finding.contradicted_prior_artifacts.length === 2 &&
  audit.governance.prev_link.indexOf("units-64-99-completion-plan") !== -1 &&
  audit.governance.prev_link.indexOf("fv23-unit-extracts-u64-99") !== -1);

/* ---------- 4. lesson assignment ---------- */
const asgFiles = new Set();
Object.values(asg.assignments).forEach(a => a.lesson_files.forEach(f => asgFiles.add(f)));
check("assignment: schema + provisional status + decision D-B23-1 recorded with supersedes",
  asg.schema === "epiacademy.lesson-assignment/1" &&
  asg.status === "provisional_pending_specialist_review" && asg.decision === "D-B23-1" &&
  asg.supersedes.indexOf("identity pairing") !== -1);
check("assignment: all assigned lesson files exist and were audited as repaired/confirmed",
  [...asgFiles].every(f => fs.existsSync(path.join(ROOT, "data", f))) &&
  asgFiles.size === 57 &&
  [...asgFiles].every(f => {
    const id = parseInt(f.match(/u(\d+)\.html/)[1], 10);
    const l = audit.lessons[id - 1];
    return l.status === "identity_mismatch_repaired_by_D-B23-1" ||
           l.status === "identity_pairing_confirmed";
  }));
check("assignment: every assignment is justified by topic-map edges (unit receives only lessons whose card maps to it)",
  Object.keys(asg.assignments).every(k => {
    const unitId = parseInt(k.slice(1), 10);
    const a = asg.assignments[k];
    return a.lesson_files.every(f => {
      const card = parseInt(f.match(/u(\d+)\.html/)[1], 10);
      const e = map.edges.find(x => x.fv23_card === card);
      return e && e.platform_units.includes(unitId) && (e.confidence === "high" || e.confidence === "medium");
    }) && a.lesson_files.length === a.fv23_sources.length &&
       a.lesson_files.indexOf(a.primary) === 0;
  }));
check("assignment: summary counts consistent (44 units, 57 lessons in UI, 6 withheld)",
  asg.summary.units_with_lessons === Object.keys(asg.assignments).length &&
  asg.summary.lessons_in_learner_ui === asgFiles.size &&
  asg.summary.lessons_total === 63 &&
  asg.summary.lessons_withheld === 6 &&
  asg.summary.withheld_files.length === 6);
check("assignment: withheld lessons documented with reason and match audit withheld set",
  Object.keys(asg.unassigned_lessons).length === 6 &&
  Object.keys(asg.unassigned_lessons).every(f => asg.summary.withheld_files.includes(f)) &&
  Object.values(asg.unassigned_lessons).every(u => u.reason && u.candidate_action));
check("assignment: no learner-UI exposure of p22 draft extracts (no lessons keyed to units 64-99 sources beyond existing files)",
  [...asgFiles].every(f => parseInt(f.match(/u(\d+)\.html/)[1], 10) <= 63));

/* ---------- 5. learner shell + release integration ---------- */
const core = fs.readFileSync(path.join(ROOT, "site/core.js"), "utf8");
check("learner shell: identity gate removed, manifest consumed in boot and renderUnit",
  core.indexOf("u.id <= 63") === -1 &&
  core.indexOf("lesson-assignment-p23.json") !== -1 &&
  core.indexOf('state.lessonMap.assignments["u" + u.id]') !== -1);
const relPath = path.join(ROOT, "site/releases/EPIACADEMY-V2.6.0-BATCH23.html");
const relExists = fs.existsSync(relPath);
const rel = relExists ? fs.readFileSync(relPath, "utf8") : "";
(function () {
  let emb = null;
  if (relExists) {
    const start = rel.indexOf("window.EPIACADEMY_EMBED = ");
    const end = rel.indexOf(";\n</script>", start);
    try { emb = JSON.parse(rel.slice(start + 26, end).replace(/<\\\//g, "</")); } catch (e) {}
  }
  const d = emb && emb.data ? emb.data : {};
  check("release V2.6.0-BATCH23: embeds 99 units + manifest + 63 lessons (no content loss)",
    !!emb && Array.isArray(d["data/units.json"]) && d["data/units.json"].length === 99 &&
    !!d["data/lesson-assignment-p23.json"] &&
    d["data/lesson-assignment-p23.json"].schema === "epiacademy.lesson-assignment/1" &&
    Object.keys(d).filter(k => /^data\/lessons\/u\d+\.html$/.test(k)).length === 63);
})();
check("prior single-file release V2.5.0-BATCH21a still present (historical asset untouched)",
  fs.existsSync(path.join(ROOT, "site/releases/EPIACADEMY-V2.5.0-BATCH21a.html")));
check("p21b plan + p22 extracts byte-untouched by this batch (files still parse with original schemas)",
  JSON.parse(fs.readFileSync(path.join(ROOT, "data/units-64-99-completion-plan.json"), "utf8")).status === "plan_only_no_content_authored" &&
  JSON.parse(fs.readFileSync(path.join(ROOT, "data/fv23-unit-extracts-u64-99.json"), "utf8")).status === "verbatim_extraction_source_material_draft");

console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
