// BATCH29 — append-only units.json depth merge, tranche 3 (deterministic, NOT in CI; gen_*.js excluded)
// Appends 45 authored topic-specific "Topic Depth" blocks to units.json content, completing
// generic-unit depth coverage (tranche-1 p27: 12 units, tranche-2 p28: 12 units, tranche-3 p29: 45 units).
// Governance: PURE APPEND — for each target unit newContent === oldContent + " " + block;
// titles/objectives/levels/other fields byte-untouched; nothing deleted or replaced.
// Prestate = post-BATCH28 units.json (ba50427d…), which carries exactly 24 markers
// (tranche-1 p27 ids + tranche-2 p28 ids).
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
function sha256(buf){ return crypto.createHash("sha256").update(buf).digest("hex"); }
function fatal(msg){ console.error("FATAL: " + msg); process.exit(1); }
const UNITS_PRE_SHA = "ba50427d6959b0a0fd2c2be050b9bb3a6bacfc3c4b2526af229170dbfd05b230";
const P28_IDS = [14,52,53,57,61,62,92,93,94,95,96,97]; // tranche-2 (BATCH28) targets, for prestate checks
const P27_IDS = [64,65,66,67,68,70,71,72,73,74,76,78]; // tranche-1 (BATCH27) targets
const MARKER = "Topic Depth";
const LABEL_RE = /BATCH|SHA-256|Internally Accredited|Under Review/;

const depthContent = JSON.parse(fs.readFileSync(path.join(DATA, "units-depth-content-p29.json"), "utf8"));
if (depthContent.batch !== "BATCH29") fatal("depth content batch mismatch");
if (!Array.isArray(depthContent.units) || depthContent.units.length !== 45) fatal("depth content must carry exactly 45 units");
if (depthContent.marker !== MARKER) fatal("depth content marker mismatch");
const blocks = {}; // id -> block_html
for (const t of depthContent.units){
  if (typeof t.id !== "number" || !t.block_html) fatal("malformed depth entry");
  if (blocks[t.id]) fatal("duplicate depth entry for unit " + t.id);
  if (t.block_html.indexOf(MARKER) < 0) fatal("block for unit " + t.id + " missing marker");
  if (LABEL_RE.test(t.block_html)) fatal("technical label in block for unit " + t.id);
  if (t.block_html.indexOf("\\\\") >= 0) fatal("backslash defect in block for unit " + t.id);
  if (!/<h4[^>]*>/.test(t.block_html) || t.block_html.indexOf("AR:") < 0 || t.block_html.indexOf("EN:") < 0) fatal("block for unit " + t.id + " must be bilingual with h4 heading");
  blocks[t.id] = t.block_html;
}
const TARGET_IDS = Object.keys(blocks).map(Number).sort((a,b)=>a-b);
for (const id of TARGET_IDS) if (P28_IDS.includes(id) || P27_IDS.includes(id)) fatal("tranche-3 target overlaps earlier tranche id " + id);

const unitsPath = path.join(DATA, "units.json");
const pre = fs.readFileSync(unitsPath, "utf8");
const preSha = sha256(pre);
if (preSha !== UNITS_PRE_SHA) {
  // idempotency path: reconstruct the prestate by stripping the known appended suffixes,
  // then rebuild the expected post bytes from that prestate and compare byte-for-byte
  const units = JSON.parse(pre);
  const allDone = TARGET_IDS.every(id => {
    const u = units.find(v => v.id === id);
    return u && u.content.indexOf(MARKER) >= 0;
  });
  if (allDone){
    const reconstructed = JSON.parse(JSON.stringify(units));
    for (const u of reconstructed){
      const b = blocks[u.id];
      if (!b) continue;
      const suffix = " " + b;
      if (!u.content.endsWith(suffix)) fatal("idempotency check: unit " + u.id + " does not end with the expected appended block");
      u.content = u.content.slice(0, u.content.length - suffix.length);
    }
    const expected = buildExpected(reconstructed, blocks);
    if (pre === expected){ console.log("already applied — byte-identity verified, no change"); console.log("units.json sha256: " + preSha); process.exit(0); }
    fatal("units.json is not at prestate and does not match the expected post-state bytes");
  }
  fatal("units.json prestate sha mismatch: got " + preSha + " expected " + UNITS_PRE_SHA);
}

const units = JSON.parse(pre);
if (!Array.isArray(units) || units.length !== 99) fatal("expected 99 units");
const byId = {}; for (const u of units) byId[u.id] = u;
for (const id of TARGET_IDS){
  if (!byId[id]) fatal("target unit " + id + " not found");
  if (byId[id].content.indexOf(MARKER) >= 0) fatal("target unit " + id + " already contains marker");
}
// prestate: exactly the 24 tranche-1 + tranche-2 units carry the marker; no others
const preMarker = units.filter(u => u.content.indexOf(MARKER) >= 0).map(u => u.id).sort((a,b)=>a-b);
const EXPECTED_PRE_MARKERS = P27_IDS.concat(P28_IDS).sort((a,b)=>a-b);
if (JSON.stringify(preMarker) !== JSON.stringify(EXPECTED_PRE_MARKERS)) fatal("prestate markers are not exactly the 24 tranche-1+2 units, got " + JSON.stringify(preMarker));
if (preMarker.length !== 24) fatal("prestate must carry exactly 24 markers");

// snapshot pre-state fields that must remain byte-untouched (objectives deep-copied: it is an array)
const preSnap = {};
for (const u of units) preSnap[u.id] = { title: u.title, objectives: JSON.stringify(u.objectives), level: u.level, category: u.category, id: u.id };

function buildExpected(unitsArr, blocksMap){
  const arr = JSON.parse(JSON.stringify(unitsArr));
  for (const u of arr){
    const b = blocksMap[u.id];
    if (!b) continue;
    // PURE APPEND with a single space separator: new === old + " " + block
    u.content = u.content + " " + b;
  }
  return JSON.stringify(arr, null, 1);
}

const expected = buildExpected(units, blocks);

// verify pure-append property on the parsed result before writing
const newUnits = JSON.parse(expected);
for (const id of TARGET_IDS){
  const nu = newUnits.find(v => v.id === id);
  const ou = units.find(v => v.id === id);
  if (nu.content !== ou.content + " " + blocks[id]) fatal("pure-append violated for unit " + id);
  if (!nu.content.startsWith(ou.content)) fatal("old content must be a prefix of new content (unit " + id + ")");
  if (nu.content.indexOf("\\\\") >= 0) fatal("double-backslash introduced in unit " + id);
}
// untouched fields + untouched units
for (const u of newUnits){
  const p = preSnap[u.id];
  if (u.title !== p.title || JSON.stringify(u.objectives) !== p.objectives || u.level !== p.level || u.category !== p.category) fatal("identity/level fields changed for unit " + u.id);
  if (!TARGET_IDS.includes(u.id) && u.content !== byId[u.id].content) fatal("non-target unit " + u.id + " content changed");
}
const markerCount = newUnits.filter(u => u.content.indexOf(MARKER) >= 0).length;
if (markerCount !== 69) fatal("exactly 69 units must contain the marker after tranche 3, got " + markerCount);
if (expected.endsWith("\n")) fatal("units.json must have NO trailing newline");

fs.writeFileSync(unitsPath, expected);
const postSha = sha256(fs.readFileSync(unitsPath, "utf8"));
console.log("merged 45 tranche-3 Topic Depth blocks append-only into data/units.json");
console.log("pre sha256:  " + preSha);
console.log("post sha256: " + postSha);
