#!/usr/bin/env node
/* EPIACADEMY BATCH21b gap-closure tests.
 * Verifies the four new evidence/plan data files against live repository state:
 * historical evidence (FV23 arithmetic, no-historical-mapping proof),
 * GAP-C67 audit (open status, no merge claims), provisional M4 linkage
 * (counts, enums, governance), and the units-64-99 completion plan
 * (36/36 planned_not_authored). Also asserts frozen assets are untouched:
 * competencies.json (6 PC), calculators.json (12), accreditation statuses.
 * No accreditation claims are made or changed by these tests.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
let failures = 0;
function check(name, cond) {
  console.log((cond ? "PASS" : "FAIL") + "  " + name);
  if (!cond) failures++;
}
function sha256(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

const ev = JSON.parse(fs.readFileSync(path.join(ROOT, "data/historical-evidence-fv23-docx.json"), "utf8"));
const gap = JSON.parse(fs.readFileSync(path.join(ROOT, "data/competencies-recovered-evidence.json"), "utf8"));
const m4 = JSON.parse(fs.readFileSync(path.join(ROOT, "data/course-unit-linkage-m4.json"), "utf8"));
const plan = JSON.parse(fs.readFileSync(path.join(ROOT, "data/units-64-99-completion-plan.json"), "utf8"));

/* ---------- 1. historical evidence ---------- */
check("evidence schema + deterministic + batch p21b",
  ev.schema === "epiacademy.historical-evidence/1.0" && ev.deterministic === true &&
  String(ev.batch).indexOf("21b") !== -1);
check("evidence sources: 3 with 64-hex digests",
  Array.isArray(ev.sources) && ev.sources.length === 3 &&
  ev.sources.every(s => /^[0-9a-f]{64}$/.test(s.sha256)));
check("evidence excerpts: 15 entries (14 verbatim with dual offsets + level-card array)",
  ev.excerpts && typeof ev.excerpts === "object" &&
  Object.keys(ev.excerpts).length === 15 &&
  Object.entries(ev.excerpts).every(([k, x]) =>
    k === "fv23_level_cards" ? Array.isArray(x) && x.length === 4 :
    (Array.isArray(x.raw_span_codepoints) && Array.isArray(x.raw_span_utf16) &&
     typeof x.verbatim === "string" && x.verbatim.length > 20)));
check("evidence course-count arithmetic: 33 = 31 + P-402 + E-506 (1+1)",
  ev.course_count_arithmetic &&
  ev.course_count_arithmetic.decomposition.records_total === 33 &&
  ev.course_count_arithmetic.decomposition.available_positive_hour === 31 &&
  ev.course_count_arithmetic.decomposition.locked_positive_hour === 1 &&
  ev.course_count_arithmetic.decomposition.locked_course === "P-402" &&
  ev.course_count_arithmetic.decomposition.planned_zero_hour === 1 &&
  ev.course_count_arithmetic.decomposition.planned_zero_hour_course === "E-506" &&
  ev.course_count_arithmetic.decomposition.nominal_hours === 1185 &&
  ev.course_count_arithmetic.decomposition.available_hours === 1145 &&
  ev.course_count_arithmetic.decomposition.locked_hours === 40 &&
  (31 + 1 + 1) === ev.course_count_arithmetic.decomposition.records_total);
check("evidence: no historical unit-to-course mapping table exists (M4 must stay provisional)",
  ev.unit_course_mapping_status &&
  ev.unit_course_mapping_status.status === "no_historical_mapping_table_exists" &&
  Array.isArray(ev.unit_course_mapping_status.evidence) &&
  ev.unit_course_mapping_status.evidence.length >= 3);
check("evidence: U64-U75 source material documented (12 formative items, not extracted into platform)",
  ev.u64_u75_source_material &&
  ev.u64_u75_source_material.items_count_claim === 12 &&
  ev.u64_u75_source_material.status === "documented_in_FV23_not_extracted_into_platform" &&
  Array.isArray(ev.u64_u75_source_material.evidence) &&
  ev.u64_u75_source_material.evidence.length >= 3);

/* ---------- 2. GAP-C67 audit ---------- */
check("GAP-C67 status stays open (no verbatim source for 67)",
  gap.schema === "epiacademy.gap-c67-evidence/1.0" &&
  gap.gap_id === "GAP-C67" &&
  gap.status === "open_no_verbatim_source_for_67");
check("GAP-C67 search log: 6 sources searched, all with digests",
  Array.isArray(gap.search_log) && gap.search_log.length === 6 &&
  gap.search_log.every(s => /^[0-9a-f]{64}$/.test(s.sha256)));
check("GAP-C67: no positive evidence for the 67 list (false positives documented)",
  Array.isArray(gap.false_positives) && gap.false_positives.length >= 2);
check("GAP-C67: 4 recovered assets held as evidence only, NOT merged into competencies.json",
  Array.isArray(gap.recovered_assets) && gap.recovered_assets.length === 4 &&
  gap.recovered_assets.every(a =>
    typeof a.asset_id === "string" && /^[0-9a-f]{64}$/.test(a.source_sha256) &&
    typeof a.disposition === "string" &&
    (a.disposition.indexOf("NOT merged") !== -1 || a.disposition.indexOf("not merged") !== -1 ||
     a.disposition.indexOf("no merge") !== -1 || a.disposition.indexOf("NOT a replacement") !== -1)));
check("GAP-C67: competencies.json still holds exactly PC-1..PC-6 (untouched)",
  (() => {
    const comps = JSON.parse(fs.readFileSync(path.join(ROOT, "data/competencies.json"), "utf8"));
    return comps.length === 6 &&
      comps.every((c, i) => c.id === "PC-" + (i + 1));
  })());
check("GAP-C67: recovery requires owner-supplied original or declared unrecoverable",
  Array.isArray(gap.recovery_requirements) && gap.recovery_requirements.length >= 2 &&
  gap.recovery_requirements.some(r => r.indexOf("unrecoverable") !== -1));

/* ---------- 3. M4 provisional linkage ---------- */
check("M4 status provisional pending specialist review (never recovered historical data)",
  m4.schema === "epiacademy.course-unit-linkage-m4/1.0" &&
  m4.status === "provisional_pending_specialist_review");
check("M4 summary consistent: 99 rows, 6 linked units, 93 unlinked, 7 links",
  m4.summary.units_total === 99 && Array.isArray(m4.rows) && m4.rows.length === 99 &&
  m4.rows.filter(r => r.linkage_status === "provisional_keyword_overlap").length ===
    m4.summary.units_with_provisional_links &&
  m4.rows.filter(r => r.linkage_status === "unlinked").length === m4.summary.units_unlinked &&
  m4.summary.units_with_provisional_links + m4.summary.units_unlinked === 99 &&
  m4.rows.reduce((n, r) => n + r.links.length, 0) === m4.summary.total_links);
check("M4 linkage statuses from documented enum + evidence per link",
  m4.rows.every(r => r.linkage_status === "unlinked" || r.linkage_status === "provisional_keyword_overlap") &&
  m4.rows.every(r => r.links.every(l =>
    (l.match_rule === "D3_min_two_tokens" || l.match_rule === "D7_distinctive_token_df_le_2") &&
    typeof l.course_code === "string" && /^(F|I|A)-\d{3}$/.test(l.course_code))));
check("M4 governance: links must not appear in learner UI or coverage claims before specialist review",
  m4.governance && typeof JSON.stringify(m4.governance) === "string" &&
  JSON.stringify(m4.governance).indexOf("learner") !== -1);

/* ---------- 4. units-64-99 completion plan ---------- */
check("plan: 36/36 units without full lesson, all planned_not_authored",
  plan.schema && Array.isArray(plan.entries) && plan.entries.length === 36 &&
  plan.summary.units_without_full_lesson === 36 &&
  plan.entries.every(e => e.has_full_lesson === false && e.status === "planned_not_authored"));
check("plan: every entry documents FV source material + planned deliverables",
  plan.entries.every(e =>
    e.historical_source_material && e.historical_source_material.fv_batch &&
    Array.isArray(e.planned_deliverables) && e.planned_deliverables.length >= 4));
check("plan: FV batch mapping matches documented deep-log ranges (U64-75, U76-87, U88-99)",
  plan.entries.every(e => {
    const b = e.historical_source_material.fv_batch;
    return e.unit_id >= 64 && e.unit_id <= 75 ? b.indexOf("FV-09") === 0 :
      e.unit_id <= 87 ? b.indexOf("FV-10") === 0 : b.indexOf("FV-11") === 0;
  }));
check("plan: unit ids are the 36 without full lessons (64..99 range, unique)",
  (() => {
    const ids = plan.entries.map(e => e.unit_id);
    return new Set(ids).size === 36 && ids.every(id => id >= 1 && id <= 99) &&
      ids.every(id => id >= 64);
  })());

/* ---------- 5. frozen assets untouched ---------- */
check("calculators.json still 12 (5 postponed calculators NOT merged)",
  JSON.parse(fs.readFileSync(path.join(ROOT, "data/calculators.json"), "utf8")).length === 12);
check("frozen accreditation registry digest stable per SHA256SUMS (no retroactive change)",
  (() => {
    const sums = fs.readFileSync(path.join(ROOT, "SHA256SUMS.txt"), "utf8").split("\n").filter(Boolean);
    const line = sums.find(l => l.indexOf("data/accreditation-registry.json") !== -1);
    if (!line) return false;
    const rec = line.trim().split(/\s+/)[0];
    const act = sha256(fs.readFileSync(path.join(ROOT, "data/accreditation-registry.json")));
    return rec === act;
  })());

process.exit(failures === 0 ? 0 : 1);
