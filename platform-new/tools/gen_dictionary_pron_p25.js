#!/usr/bin/env node
/* EPIACADEMY BATCH25 — additive dictionary pronunciation completion (ids 501-1000).
 *
 * BATCH25 diagnostics finding F1: terms 1-500 carry a `pron` value while
 * terms 501-1000 carry an empty string, and site/core.js renders the
 * pronunciation line conditionally (`if (t.pron)`), so 500 of 1000 dictionary
 * cards silently lack their pronunciation line.
 *
 * Finding F5 (discovered during BATCH25 test authoring): 73 terms in the
 * ids 425-500 range carry a LATIN placeholder as `pron` (e.g. "aerosol")
 * instead of an Arabic transliteration — the same learner-visible defect
 * class as F1. Both maps are applied here:
 *   data/dictionary-pron-p25.json          (fill: ids 501-1000, 500 terms)
 *   data/dictionary-pron-latin-fix-p25.json (normalize: 73 Latin placeholders)
 *
 * The merge is strictly pron-field-only: every other field, every other term,
 * per-term key order (id,en,ar,pron,cat,example,exampleAr), the 1-space indent
 * and the no-trailing-newline serialization of dictionary.json are preserved
 * byte-for-byte. FATAL guards verify the base state; re-running after a merge
 * is idempotent (guards accept the already-applied identical values and fail
 * on any divergence).
 *
 * Deterministic (fixed DATE_CONSTANT) and CI-safe (reads only committed files).
 * dictionary.json is NOT a frozen registry; this additive completion is within
 * the delegated BATCH25 authority. Learner-visible (core.js:222 conditional
 * render disappears for the 500 completed terms).
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const DICT_PATH = path.join(ROOT, "data", "dictionary.json");
const MAP_PATH = path.join(ROOT, "data", "dictionary-pron-p25.json");
const LATIN_FIX_PATH = path.join(ROOT, "data", "dictionary-pron-latin-fix-p25.json");
const DATE_CONSTANT = "2026-12-08";

function sha256(s) { return crypto.createHash("sha256").update(s, "utf8").digest("hex"); }
function fatal(msg) { console.error("FATAL: " + msg); process.exit(1); }

const rawDict = fs.readFileSync(DICT_PATH, "utf8");
const rawMap = fs.readFileSync(MAP_PATH, "utf8");

let dict;
try { dict = JSON.parse(rawDict); } catch (e) { fatal("dictionary.json is not valid JSON: " + e.message); }
let map;
try { map = JSON.parse(rawMap); } catch (e) { fatal("dictionary-pron-p25.json is not valid JSON: " + e.message); }
const latinFix = JSON.parse(fs.readFileSync(LATIN_FIX_PATH, "utf8"));

/* ---------- FATAL guards on the pre-change base state ---------- */
if (!Array.isArray(dict)) fatal("dictionary.json is not an array");
if (dict.length !== 1000) fatal("dictionary.json must contain exactly 1000 terms, found " + dict.length);

const ids = dict.map(t => t.id);
ids.forEach((id, i) => { if (id !== i + 1) fatal("dictionary id sequence broken at index " + i + " (id=" + id + ")"); });

const EXPECTED_KEYS = ["id", "en", "ar", "pron", "cat", "example", "exampleAr"];
dict.forEach((t, i) => {
  const keys = Object.keys(t);
  if (keys.join(",") !== EXPECTED_KEYS.join(",")) fatal("term " + t.id + " key set/order unexpected: " + keys.join(","));
  if (i < 500) {
    if (typeof t.pron !== "string" || !t.pron.trim()) fatal("guard violated: term " + t.id + " (expected to have pron) has none");
    if (latinFix[String(t.id)]) {
      const target = latinFix[String(t.id)];
      if (t.pron !== target && !/[A-Za-z]/.test(t.pron)) fatal("guard violated: term " + t.id + " pron='" + t.pron + "' is neither the Latin pre-state nor the fix target");
    }
  } else {
    if (typeof t.pron !== "string") fatal("term " + t.id + " pron is not a string");
    if (t.pron !== "" && t.pron !== map[String(t.id)]) fatal("guard violated: term " + t.id + " has pron='" + t.pron + "' — neither the empty pre-state nor the map target");
  }
});

const mapIds = Object.keys(map).map(Number).sort((a, b) => a - b);
if (mapIds.length !== 500) fatal("pron map must contain exactly 500 entries, found " + mapIds.length);
mapIds.forEach((id, i) => { if (id !== 501 + i) fatal("pron map id sequence broken at position " + i + " (id=" + id + ")"); });

const ARABIC_ONLY = /^[\u0600-\u06FF\s\u0640]+$/;
function validateMap(obj, label) {
  Object.keys(obj).forEach(k => {
    const v = obj[k];
    if (typeof v !== "string" || !v.trim()) fatal(label + " entry " + k + " is empty");
    if (/[A-Za-z]/.test(v)) fatal(label + " entry " + k + " contains Latin characters");
    if (!ARABIC_ONLY.test(v)) fatal(label + " entry " + k + " is not Arabic-script-only");
  });
}
validateMap(map, "pron map");
validateMap(latinFix, "latin-fix map");
const latinFixIds = Object.keys(latinFix).map(Number).sort((a, b) => a - b);
latinFixIds.forEach(id => {
  if (id < 1 || id > 500) fatal("latin-fix map id out of range: " + id);
  const cur = dict[id - 1].pron;
  if (/[A-Za-z]/.test(cur) === false && cur !== latinFix[String(id)]) fatal("latin-fix target " + id + " no longer matches base state");
});

/* ---------- strictly pron-field-only merge (both maps) ---------- */
for (const t of dict) {
  if (t.id >= 501 && t.id <= 1000) {
    t.pron = map[String(t.id)];
  }
  if (latinFix[String(t.id)]) {
    t.pron = latinFix[String(t.id)];
  }
}

const out = JSON.stringify(dict, null, 1);
if (out.includes("undefined")) fatal("serialization produced an undefined placeholder");

/* Preserve dictionary.json's existing serialization convention: 1-space indent,
 * NO trailing newline (verified: units.json and courses.json share it). */
fs.writeFileSync(DICT_PATH, out, "utf8");

const after = JSON.parse(fs.readFileSync(DICT_PATH, "utf8"));
if (after.length !== 1000) fatal("post-write length check failed");
const withPron = after.filter(t => typeof t.pron === "string" && t.pron.trim()).length;
const withArabicPron = after.filter(t => ARABIC_ONLY.test(t.pron)).length;
if (withPron !== 1000) fatal("post-write pron-coverage check failed: " + withPron + "/1000");
if (withArabicPron !== 1000) fatal("post-write Arabic-only pron check failed: " + withArabicPron + "/1000");

console.log("BATCH25 dictionary pron completion");
console.log("  date_constant   : " + DATE_CONSTANT);
console.log("  dictionary sha256 (pre)  : " + sha256(rawDict));
console.log("  dictionary sha256 (post) : " + sha256(fs.readFileSync(DICT_PATH, "utf8")));
console.log("  bytes            : " + Buffer.byteLength(fs.readFileSync(DICT_PATH, "utf8"), "utf8"));
console.log("  pron coverage    : " + withPron + "/1000");
console.log("  arabic-only pron : " + withArabicPron + "/1000");
console.log("  pron filled      : 500 (ids 501-1000, finding F1)");
console.log("  pron normalized  : 73 (Latin placeholders ids 425-500, finding F5)");
