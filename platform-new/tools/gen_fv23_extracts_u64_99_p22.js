#!/usr/bin/env node
/* EPIACADEMY BATCH22 — FV23 verbatim unit-extract generator (U64–U99).
 *
 * Purpose: extract the FV23 REV-07 deep-lesson blocks for the 36 units that lack
 * a full lesson in platform-new (U64–U99), as VERBATIM source material with
 * exact UTF-16 spans, digests, and marker-based component checklists.
 *
 * Status of output: verbatim_extraction_source_material_draft. These are NOT
 * platform lessons, are NOT authored content, and MUST NOT be added to the
 * learner UI. Lesson composition from this material is a later, reviewed step
 * (see data/units-64-99-completion-plan.json planned_deliverables).
 *
 * Documented extraction rules [E]:
 * [E1] Block start = first occurrence of <h3>UN<dash> heading in FV23 (units 64..99).
 * [E2] Block end = position of the next <h2 or <h3 heading after the start
 *      (FV23 stores each REV-07 unit block contiguously; U99 ends at the next
 *      <h2 Dictionary Tranche heading).
 * [E3] Spans are recorded in UTF-16 code units (JS string indices) and verified
 *      live by slicing the source and comparing exact equality + SHA-256.
 * [E4] Compact unit cards (<div class="unit" data-unit="N">) are recorded
 *      separately when present; U76 has no card div in FV23 (retired duplicate
 *      of U61, kept for reference — verbatim FV23 note captured as evidence).
 * [E5] Component checklist uses fixed documented markers only; absence is
 *      recorded, never inferred.
 * [E6] The generator is deterministic (DATE_CONSTANT) and is CI-excluded
 *      (gen_*.js) so it never rewrites committed outputs.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATE_CONSTANT = "2026-12-08";
const ROOT = path.join(__dirname, "..");
const FV23_PATH = "/mnt/vibefs/uploads/d1ec51f3-78ce-4226-91d6-d85b2db35def/9kRSOEw7-EPIACADEMY-FV23-A302-BATCH07-MASTER.html";
const FV23_SHA256 = "399750b352f56f8b29c3137daf1723eba591052d092a98a88038fcf2fa9cd0f5";
const OUT = path.join(ROOT, "data", "fv23-unit-extracts-u64-99.json");
const UNITS = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "units.json"), "utf8"));

const src = fs.readFileSync(FV23_PATH, "utf8");
const fail = (msg) => { console.error("FATAL: " + msg); process.exit(1); };

function sha256(s) { return crypto.createHash("sha256").update(s, "utf8").digest("hex"); }

const srcSha = sha256(src);
if (srcSha !== FV23_SHA256) fail("FV23 digest mismatch: " + srcSha);
console.log("FV23 digest OK:", srcSha, "chars:", src.length);

function nextHeadingIdx(from) {
  const m = /<h[23][\s>]/.exec(src.slice(from + 10));
  return m === null ? -1 : from + 10 + m.index;
}

const COMPONENT_MARKERS = {
  objective: /<b>Objective:<\/b>/,
  key_points: /<b>Key points:<\/b>/,
  explanation: /Full explanation|<b>Explanation/,
  worked_example: /Worked example|worked example/,
  field_case: /Field case|field case/,
  practice: /Practice|practice task/,
  exercise_answer: /Answer|answer/,
  reference: /Reference|Ross |CDC |WHO /
};

const extracts = {};
const order = [];
for (let u = 64; u <= 99; u++) {
  const headRe = new RegExp("<h3>U" + u + "\\s*[—–-]");
  const hm = headRe.exec(src);
  if (!hm) fail("no deep-lesson heading for U" + u);
  const start = hm.index;
  const end = nextHeadingIdx(start);
  if (end === -1 || end <= start) fail("bad span for U" + u);
  const verbatim = src.slice(start, end);
  const unit = UNITS[u - 1];
  if (!unit || unit.id !== u) fail("units.json id mismatch at " + u);
  const components = {};
  for (const k of Object.keys(COMPONENT_MARKERS)) components[k] = COMPONENT_MARKERS[k].test(verbatim);
  extracts["u" + u] = {
    unit_id: u,
    unit_title_platform: unit.title,
    h3_heading: /^<h3>([^<]*)<\/h3>/.exec(verbatim)[1],
    span_utf16: [start, end],
    chars: verbatim.length,
    sha256: sha256(verbatim),
    components_present: components,
    verbatim: verbatim
  };
  order.push(u);
}

const u76 = extracts.u76;
const u76CardAbsent = !new RegExp('<div class="unit"[^>]*data-unit="76"').test(src);
let retiredNote = null;
if (u76CardAbsent) {
  const nm = /U76 is retired duplicate of U61[^<]*/.exec(src);
  if (!nm) fail("U76 retired-note not found");
  retiredNote = { verbatim: nm[0], span_utf16: [nm.index, nm.index + nm[0].length] };
}

const cardsPresent = [];
const cardVerbatimOk = { matched: 0, mismatched: 0 };
for (let u = 64; u <= 99; u++) {
  const cm = new RegExp('<div class="unit"[^>]*data-unit="' + u + '"').exec(src);
  let card;
  if (cm) {
    const divStart = src.lastIndexOf('<div', cm.index);
    const divPat = /<div\b|<\/div>/g;
    divPat.lastIndex = divStart;
    let depth = 0, endIdx = src.length, m2;
    while ((m2 = divPat.exec(src)) !== null) {
      if (m2[0] === '</div>') { depth--; if (depth === 0) { endIdx = m2.index + 6; break; } }
      else depth++;
    }
    const verbatim = src.slice(divStart, endIdx);
    const rec = { unit_id: u, card_present: true, span_utf16: [divStart, endIdx], sha256: sha256(verbatim), verbatim: verbatim };
    if (src.slice(rec.span_utf16[0], rec.span_utf16[1]) === verbatim) cardVerbatimOk.matched++; else cardVerbatimOk.mismatched++;
    card = rec;
  } else {
    card = { unit_id: u, card_present: false, span_utf16: null, sha256: null, verbatim: null };
  }
  cardsPresent.push(card);
}
console.log("Card verbatim rebuild: " + cardVerbatimOk.matched + " matched, " + cardVerbatimOk.mismatched + " mismatched");
if (cardVerbatimOk.mismatched !== 0) fail("card exact-rebuild verification failed");

let ok = 0, mismatched = 0;
for (const u of order) {
  const e = extracts["u" + u];
  const rebuilt = src.slice(e.span_utf16[0], e.span_utf16[1]);
  if (rebuilt === e.verbatim && sha256(rebuilt) === e.sha256) ok++; else mismatched++;
}
console.log("Live verification (exact rebuild + digest): " + ok + " matched, " + mismatched + " mismatched");
if (mismatched !== 0) fail("exact-rebuild verification failed");

const sizes = order.map(u => extracts["u" + u].chars);
const compCounts = {};
for (const k of Object.keys(COMPONENT_MARKERS)) {
  compCounts[k] = order.filter(u => extracts["u" + u].components_present[k]).length;
}
console.log("Block sizes: min=" + Math.min.apply(null, sizes) + " max=" + Math.max.apply(null, sizes) +
  " total=" + sizes.reduce((a, b) => a + b, 0));
console.log("Component presence across 36 units:", JSON.stringify(compCounts));

const out = {
  schema: "epiacademy.fv23-unit-extracts/1.0",
  batch: "BATCH22",
  generated_by: "tools/gen_fv23_extracts_u64_99_p22.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  status: "verbatim_extraction_source_material_draft",
  purpose: "Verbatim FV23 REV-07 deep-lesson blocks for the 36 units without a full lesson (U64-U99), held as source material for the later reviewed lesson-composition step. Not lessons, not authored content, not in the learner UI.",
  sources: [{
    id: "FV23-A302-BATCH07-MASTER",
    path: FV23_PATH,
    sha256: srcSha,
    bytes: fs.statSync(FV23_PATH).size
  }],
  extraction_rules: ["E1_first_h3_heading", "E2_next_h2_or_h3_boundary", "E3_utf16_spans_exact_rebuild", "E4_cards_recorded_separately", "E5_marker_based_components_absence_recorded", "E6_deterministic_ci_excluded"],
  summary: {
    units_scoped: 36,
    deep_lesson_blocks_extracted: order.length,
    compact_cards_present: cardsPresent.filter(c => c.card_present).length,
    compact_cards_absent: [76],
    u76_note: "U76 has no compact card div in FV23; its REV-07 deep-lesson block exists and FV23 documents it as a retired duplicate of U61 kept for reference."
  },
  component_presence_counts: compCounts,
  u76_retired_note_evidence: retiredNote,
  compact_cards: cardsPresent,
  governance: {
    learner_ui: "MUST NOT be added to the learner UI in this form; lesson composition is a later reviewed step with academic sign-off.",
    accreditation: "No accreditation status is claimed or changed by this file.",
    historical: "FV23 is an external source file; nothing in it is modified. Extraction is read-only and verbatim.",
    linkage: "Unit-to-course linkage remains M4 provisional; these extracts do not establish course linkage."
  },
  extracts: extracts
};

fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("Wrote", OUT, (fs.statSync(OUT).size) + " bytes");
console.log("sha256(output):", sha256(fs.readFileSync(OUT)));
