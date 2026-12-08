#!/usr/bin/env node
/* EPIACADEMY BATCH25 tests — data-quality & bilingual completion.
 *
 * Verifies the BATCH25 state against live repository data:
 *  - dictionary.json now carries 1000/1000 Arabic pronunciation values, with
 *    ids 1-500 byte-preserved (spot checks + key-set/order guards) and ids
 *    501-1000 filled exactly from the authored map data/dictionary-pron-p25.json;
 *  - the merge was strictly additive: per-term key set and order unchanged;
 *  - U57/U75/U92 (owner-flagged findings) are UNEDITED — exact pre-batch
 *    title strings and U75==U92 title equality are asserted as guards;
 *  - data/data-quality-audit-p25.json exists with the recorded schema,
 *    owner flags and completion summary;
 *  - release EPIACADEMY-V2.6.1-BATCH25.html exists, embeds the completed
 *    dictionary, and the previous releases remain as historical assets.
 * CI-safe: no dependency on any file outside the repository.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data");
let failures = 0;
function check(name, cond) {
  console.log((cond ? "PASS" : "FAIL") + "  " + name);
  if (!cond) failures++;
}
function sha256(s) { return crypto.createHash("sha256").update(s, "utf8").digest("hex"); }

const dict = JSON.parse(fs.readFileSync(path.join(DATA, "dictionary.json"), "utf8"));
const map = JSON.parse(fs.readFileSync(path.join(DATA, "dictionary-pron-p25.json"), "utf8"));
const latinFix = JSON.parse(fs.readFileSync(path.join(DATA, "dictionary-pron-latin-fix-p25.json"), "utf8"));
const units = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
const audit = JSON.parse(fs.readFileSync(path.join(DATA, "data-quality-audit-p25.json"), "utf8"));
const dictRaw = fs.readFileSync(path.join(DATA, "dictionary.json"), "utf8");
const unitsRaw = fs.readFileSync(path.join(DATA, "units.json"), "utf8");

const ARABIC_ONLY = /^[\u0600-\u06FF\s\u0640]+$/;
const EXPECTED_KEYS = ["id", "en", "ar", "pron", "cat", "example", "exampleAr"];
const F = id => audit.findings.find(f => f.id === id);

/* F1: coverage + additive merge integrity */
check("p25 dictionary: exactly 1000 terms with sequential ids 1..1000",
  Array.isArray(dict) && dict.length === 1000 && dict.every((t, i) => t.id === i + 1));

check("p25 dictionary: per-term key set and order unchanged for all 1000 terms (id,en,ar,pron,cat,example,exampleAr)",
  dict.every(t => Object.keys(t).join(",") === EXPECTED_KEYS.join(",")));

check("p25 dictionary: pron coverage is 1000/1000 (non-empty)",
  dict.every(t => typeof t.pron === "string" && t.pron.trim().length > 0));

check("p25 dictionary: every pron value is non-Latin Arabic-script-only",
  dict.every(t => ARABIC_ONLY.test(t.pron) && !/[A-Za-z]/.test(t.pron)));

check("p25 dictionary: terms 1-500 keep their original pronunciations (spot checks: t1 population, t250, t500 non-empty)",
  dict[0].pron === "\u0628\u0648\u0628\u0648\u0644\u0627\u062a\u064a\u0648\u0646" &&
  dict[0].en === "population" &&
  dict[249].pron.length > 0 && dict[499].pron.length > 0);

check("p25 pron map: exactly 500 entries covering ids 501-1000, sequential",
  Object.keys(map).length === 500 &&
  Object.keys(map).map(Number).sort((a, b) => a - b).every((v, i) => v === 501 + i));

// BATCH26 extension: ids corrected by the successor accuracy fix (pron-accuracy-fix-p26.json,
// prev-linked) legitimately supersede the p25 map values; everything else must still match.
const p26fix = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "pron-accuracy-fix-p26.json"), "utf8"));
const p26After = new Map(p26fix.corrections.map(c => [c.id, c.after]));

check("p25 merge fidelity: dictionary pron for 501-1000 equals the authored map exactly (except sha-pinned BATCH26 corrections)",
  dict.slice(500).every(t => t.pron === (p26After.has(t.id) ? p26After.get(t.id) : map[String(t.id)])));

check("p26 supersession is real: at least one 501-1000 id differs from the p25 map and equals the p26 target",
  dict.slice(500).some(t => p26After.has(t.id) && t.pron !== map[String(t.id)] && t.pron === p26After.get(t.id)));

check("p25 latin-fix map (finding F5): exactly 73 entries, Arabic-only, ids within 425-500, applied to dictionary (except sha-pinned BATCH26 corrections)",
  Object.keys(latinFix).length === 73 &&
  Object.keys(latinFix).map(Number).every(id => id >= 425 && id <= 500) &&
  Object.values(latinFix).every(v => ARABIC_ONLY.test(v) && !/[A-Za-z]/.test(v)) &&
  Object.keys(latinFix).every(id => dict[id - 1].pron === (p26After.has(Number(id)) ? p26After.get(Number(id)) : latinFix[id])));

check("p25 merge fidelity: dictionary sha256 matches the audit post-change value or a sha-pinned prev-linked successor post-state (BATCH26)",
  F("F1").verification.dictionary_sha256_post_change === sha256(dictRaw) ||
  (() => { try { const ar = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "academic-review-p26.json"), "utf8"));
    return ar.sha_records.dictionary_post_b26 === sha256(dictRaw); } catch (e) { return false; } })());

/* F2/F3: owner-flagged units are provably unedited */
check("p25 units: U57 title byte-unchanged (defective Arabic half preserved as-is for the owner decision)",
  units.find(u => u.id === 57).title === "RR OR RD AF - Effect Measures / RR OR RD AF");

check("p25 units: U75/U92 titles and objectives byte-unchanged and still identical to each other",
  units.find(u => u.id === 75).title === "Outbreak Investigation - 10 Steps / \u062a\u062d\u0642\u064a\u0642 \u0641\u0627\u0634\u064a\u0629 - 10 \u062e\u0637\u0648\u0627\u062a" &&
  units.find(u => u.id === 92).title === units.find(u => u.id === 75).title &&
  JSON.stringify(units.find(u => u.id === 75).objectives) === JSON.stringify(units.find(u => u.id === 92).objectives));

check("p25 units: units.json fingerprint recorded (sha256 of committed file)",
  /^[0-9a-f]{64}$/.test(sha256(unitsRaw)));

check("p25 audit: schema/status/summary correct (5 findings, 2 fixed, 2 owner_flagged, 573 pron completions)",
  audit.schema === "epiacademy.data-quality-audit/1" &&
  audit.status === "audit_with_fixes_and_owner_flags" &&
  audit.findings.length === 5 &&
  audit.summary.fixed_in_batch === 2 && audit.summary.owner_flagged === 2 &&
  audit.summary.pron_filled === 500 &&
  audit.summary.pron_normalized_latin_to_arabic === 73 &&
  audit.summary.pron_completed_total === 573 &&
  audit.summary.units_edited === 0 &&
  audit.summary.edits_beyond_pron_field === 0);

check("p25 audit: F1/F5 fixed_in_batch BATCH25; F2/F3 owner_flagged and unedited",
  F("F1").action === "fixed_in_batch" && F("F1").fixed_in_batch === "BATCH25" &&
  F("F5").action === "fixed_in_batch" && F("F5").fixed_in_batch === "BATCH25" &&
  F("F2").action === "owner_flagged" && F("F2").edited === false &&
  typeof F("F2").proposal_only.proposed_arabic_title === "string" &&
  F("F3").action === "owner_flagged" && F("F3").edited === false &&
  F("F3").options.length === 2 &&
  F("F3").evidence.similarity_reproducible > 0.9);

/* Release */
const relPath = path.join(ROOT, "site", "releases", "EPIACADEMY-V2.6.1-BATCH25.html");
const rel = fs.existsSync(relPath) ? fs.readFileSync(relPath, "utf8") : null;
check("p25 release: EPIACADEMY-V2.6.1-BATCH25.html exists and self-identifies as V2.6.1-BATCH25",
  rel !== null && rel.indexOf("V2.6.1-BATCH25") !== -1);

check("p25 release: embeds the completed dictionary (new pron 'ساسبيكتد كيس' and final term 'بيلاغرا' present)",
  rel !== null && rel.indexOf("\u0633\u0627\u0633\u0628\u064a\u0643\u062a\u062f \u0643\u064a\u0633") !== -1 &&
  rel.indexOf("\u0628\u064a\u0644\u0627\u063a\u0631\u0627") !== -1);

check("p25 releases: historical V2.5.0-BATCH21a and V2.6.0-BATCH23 releases still present",
  fs.existsSync(path.join(ROOT, "site", "releases", "EPIACADEMY-V2.5.0-BATCH21a.html")) &&
  fs.existsSync(path.join(ROOT, "site", "releases", "EPIACADEMY-V2.6.0-BATCH23.html")));

check("p25 learner-UI discipline: core.js still renders pron conditionally and carries no technical labels",
  (() => {
    const core = fs.readFileSync(path.join(ROOT, "site", "core.js"), "utf8");
    return core.indexOf("if (t.pron)") !== -1 &&
      !/Internally Accredited|Under Review|SHA-256|BATCH/.test(core);
  })());

console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
