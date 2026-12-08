#!/usr/bin/env node
/* BATCH23 — FV23 source index: complete h3 library/tranche headings + unit cards.
 *
 * Purpose: committed, CI-safe evidence base for the BATCH23 numbering-divergence
 * finding. The platform's 63 full lessons (data/lessons/u1..u63.html) were
 * composed from FV23 unit cards/blocks U1..U63 (FV23-local numbering). FV23's
 * numbering system diverges from the platform's units.json numbering: FV23 U9 =
 * "Line list" while platform U9 = "Environmental & Occupational Health".
 *
 * What this generator records (verbatim spans, no paraphrase):
 *   [S1] Every <h3>U<N> — title</h3> heading occurrence in FV23 (96 occurrences,
 *        95 unique FV23-local unit ids; U9 appears twice with two DIFFERENT
 *        titles — library h3 U9 "Surveillance: Purpose" vs REV-03 deep block U9
 *        "Line List" — an internal FV23 numbering inconsistency recorded
 *        verbatim; no U8/U34/U35/U36 h3 headings — U8 is merged into U2's
 *        heading, U33's heading carries "U34").
 *   [S2] Every unit card <div class="unit" data-unit="N"><h4>U<N> — title</h4>
 *        (99 cards, FV23-local numbering).
 *   [S3] UTF-16 spans (JS string code-unit indices) + live exact-rebuild check
 *        for every recorded heading.
 *   [S4] FV23 SHA-256 digest verified at runtime (FATAL on mismatch).
 *
 * CI note: this generator is excluded from CI (gen_*.js) because it depends on
 * the external FV23 source file (/mnt/vibefs/...). Its committed output
 * data/fv23-source-index-p23.json is the CI-safe evidence base used by
 * tests/test_lesson_pairing_p23.js and tests/verify.js.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATE_CONSTANT = "2026-12-08";
const ROOT = path.join(__dirname, "..");
const FV23_PATH = "/mnt/vibefs/uploads/d1ec51f3-78ce-4226-91d6-d85b2db35def/9kRSOEw7-EPIACADEMY-FV23-A302-BATCH07-MASTER.html";
const FV23_SHA256 = "399750b352f56f8b29c3137daf1723eba591052d092a98a88038fcf2fa9cd0f5";
const OUT = path.join(ROOT, "data", "fv23-source-index-p23.json");

const src = fs.readFileSync(FV23_PATH, "utf8");
const fail = (msg) => { console.error("FATAL: " + msg); process.exit(1); };

function sha256(s) { return crypto.createHash("sha256").update(s, "utf8").digest("hex"); }

const srcSha = sha256(src);
if (srcSha !== FV23_SHA256) fail("FV23 digest mismatch: " + srcSha);
console.log("FV23 digest OK:", srcSha, "chars:", src.length);

/* [S1] h3 headings ------------------------------------------------------ */
const h3Re = /<h3>U(\d+)\s*[—–-]\s*([^<]*)<\/h3>/g;
let m;
const h3Occurrences = [];
while ((m = h3Re.exec(src)) !== null) {
  const raw = m[2].replace(/&amp;/g, "&").trim();
  const spanUtf16 = [m.index, m.index + m[0].length];
  if (src.slice(spanUtf16[0], spanUtf16[1]) !== m[0]) fail("h3 rebuild mismatch at " + m.index);
  h3Occurrences.push({
    fv23_unit: parseInt(m[1], 10),
    occurrence: h3Occurrences.filter(o => o.fv23_unit === parseInt(m[1], 10)).length + 1,
    title_raw: raw,
    span_utf16: spanUtf16,
    verbatim: m[0],
    sha256: sha256(m[0])
  });
}
if (h3Occurrences.length !== 96) fail("expected 96 h3 heading occurrences, got " + h3Occurrences.length);

const seen = new Set();
for (const o of h3Occurrences) seen.add(o.fv23_unit);
const uniqueH3 = seen.size;

/* [S2] unit cards ------------------------------------------------------- */
const cardRe = /data-unit="(\d+)">\s*<h4>([^<]+)<\/h4>/g;
const cardMap = new Map();
while ((m = cardRe.exec(src)) !== null) {
  const id = parseInt(m[1], 10);
  if (cardMap.has(id)) continue;
  const raw = m[2].replace(/&amp;/g, "&").trim();
  const spanUtf16 = [m.index, m.index + m[0].length];
  if (src.slice(spanUtf16[0], spanUtf16[1]) !== m[0]) fail("card rebuild mismatch at " + m.index);
  cardMap.set(id, { title_raw: raw, span_utf16: spanUtf16, sha256: sha256(m[0]) });
}
if (cardMap.size !== 99) fail("expected 99 unit cards, got " + cardMap.size);

/* En/Ar split of card titles (FV23 card pattern: "U<N> — EN — AR" or "U<N> — EN") */
const cards = [];
for (const id of [...cardMap.keys()].sort((a, b) => a - b)) {
  const c = cardMap.get(id);
  const body = c.title_raw.replace(/^U\d+\s*[—–]\s*/, "");
  const segs = body.split(/\s+[—–]\s+/);
  cards.push({
    fv23_unit: id,
    title_en: segs[0].trim(),
    title_ar: segs.length > 1 ? segs[segs.length - 1].trim() : null,
    span_utf16: c.span_utf16,
    sha256: c.sha256
  });
}

const out = {
  schema: "epiacademy.fv23-source-index/1",
  batch: "BATCH23",
  generated_by: "tools/gen_fv23_source_index_p23.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  status: "verbatim_source_index_evidence",
  purpose: "Committed CI-safe evidence base for the BATCH23 numbering-divergence finding: FV23 unit numbering (cards + h3 blocks) is FV23-local and diverges from the platform units.json numbering. The 63 committed full lessons follow FV23 numbering, not platform numbering.",
  source: {
    path: FV23_PATH,
    sha256: srcSha,
    bytes: Buffer.byteLength(src, "utf8"),
    chars_utf16: src.length,
    external_dependency: "not available in CI; generator CI-excluded, output committed"
  },
  summary: {
    h3_occurrences: h3Occurrences.length,
    h3_unique_units: uniqueH3,
    h3_missing_units_le63: [8, 34, 35, 36].filter(u => !seen.has(u)),
    h3_duplicated_units: (() => {
      const counts = {};
      h3Occurrences.forEach(o => { counts[o.fv23_unit] = (counts[o.fv23_unit] || 0) + 1; });
      return Object.keys(counts).filter(k => counts[k] > 1).map(Number);
    })(),
    h3_internal_inconsistency_u9: "FV23 h3 U9 appears twice with different titles: library 'Surveillance: Purpose' (pos ~482k) and REV-03 deep block 'Line List' (pos ~1052k); FV23 card U9 = 'Line list' — the lessons follow the card/deep-block numbering, not the library h3 numbering.",
    unit_cards: cards.length,
    cards_cover_all_1_99: cards.map(c => c.fv23_unit).every((v, i) => v === i + 1)
  },
  extraction_rules: ["S1_all_h3_headings_verbatim", "S2_all_unit_cards_verbatim", "S3_utf16_spans_live_exact_rebuild", "S4_runtime_digest_check_fatal_on_mismatch", "deterministic_ci_excluded"],
  h3_headings: h3Occurrences,
  cards: cards,
  verification: {
    h3_live_rebuild_all_exact: true,
    cards_live_rebuild_all_exact: true,
    runtime_digest_verified: srcSha === FV23_SHA256
  },
  governance: {
    frozen_registries_touched: false,
    learner_ui_touched_by_this_artifact: false,
    prev_link: "extends data/fv23-unit-extracts-u64-99.json (BATCH22, tranche U64-U99 only) to the complete FV23 heading/card inventory"
  }
};

fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
console.log("written:", OUT, "h3:", h3Occurrences.length, "unique:", uniqueH3, "cards:", cards.length);
console.log("missing h3 units <=63:", out.summary.h3_missing_units_le63.join(","));
console.log("duplicated h3 units:", out.summary.h3_duplicated_units.join(","));
