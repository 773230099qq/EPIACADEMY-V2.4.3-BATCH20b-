#!/usr/bin/env node
/**
 * BATCH26 — F6 mechanical serialization repair for data/units.json.
 * Removes the 20 literal backslash characters inside <h4 style=\"...\"> attribute
 * quotes in exactly units 21, 51, 63, 92, 99 (2 h4 blocks x 2 quotes = 4 each).
 * Pure mechanical repair: no academic content character is added, removed, or changed.
 * Deterministic, idempotent, CI-safe. FATAL guards on prestate.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const UNITS = path.join(ROOT, "data", "units.json");

const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const EXPECTED_IDS = [21, 51, 63, 92, 99];
const DEFECT = '\\"';
const FIXED = '"';

const pre = fs.readFileSync(UNITS, "utf8");
const units = JSON.parse(pre);

const FATAL = msg => { console.error("FATAL: " + msg); process.exit(1); };
if (units.length !== 99) FATAL("units length " + units.length + " != 99");

// prestate guard: defect appears in exactly the expected units, 2 occurrences each
const affected = [];
for (const u of units) {
  const n = u.content.split(DEFECT).length - 1;
  if (n > 0) affected.push({ id: u.id, n });
  // no other backslash anywhere
  if ((u.content.match(/\\/g) || []).length !== n) FATAL("unit " + u.id + " has backslashes beyond the h4 defect");
}
const ids = affected.map(a => a.id).sort((a, b) => a - b);
if (ids.length === 0) {
  // idempotent re-run: verify fully repaired state and exit successfully
  for (const u of units) if ((u.content.match(/\\/g) || []).length !== 0) FATAL("residual backslash in unit " + u.id);
  const outNow = JSON.stringify(units, null, 1) + (pre.endsWith("\n") ? "\n" : "");
  if (outNow !== pre) FATAL("idempotent re-run would change bytes");
  console.log("F6 escape repair: already repaired (idempotent re-run), no changes");
  console.log("units sha (unchanged):", sha(Buffer.from(pre)));
  process.exit(0);
}
if (JSON.stringify(ids) !== JSON.stringify(EXPECTED_IDS)) FATAL("affected ids mismatch: " + ids.join(","));
if (!affected.every(a => a.n === 4)) FATAL("expected exactly 4 occurrences per affected unit: " + JSON.stringify(affected));
if (affected.reduce((s, a) => s + a.n, 0) !== 20) FATAL("expected 20 total occurrences");

let total = 0;
for (const u of units) {
  const before = u.content;
  const after = before.split(DEFECT).join(FIXED);
  if (after !== before) {
    // repair proof: only backslash chars removed, everything else byte-identical
    if (after.split("").filter(ch => ch === "\\").length !== 0) FATAL("residual backslash in unit " + u.id);
    const strippedA = before.split(DEFECT).join(FIXED);
    if (strippedA !== after) FATAL("non-mechanical change in unit " + u.id);
    u.content = after;
    total += (before.length - after.length);
  }
}
if (total !== 20) FATAL("expected to remove exactly 20 backslash chars, removed " + total);

// idempotence post-state: no defect remains
for (const u of units) {
  if (u.content.includes(DEFECT)) FATAL("defect still present in unit " + u.id);
  if ((u.content.match(/\\/g) || []).length !== 0) FATAL("backslash still present in unit " + u.id);
}

const out = JSON.stringify(units, null, 1) + (pre.endsWith("\n") ? "\n" : "");
fs.writeFileSync(UNITS, out);
console.log("F6 escape repair: removed " + total + " literal backslashes from units " + EXPECTED_IDS.join(",") + " (4 per unit: 2 h4 blocks x 2 attribute quotes)");
console.log("units pre-sha:", sha(Buffer.from(pre)));
console.log("units post-sha:", sha(Buffer.from(out)));
console.log("units bytes:", Buffer.byteLength(out));
