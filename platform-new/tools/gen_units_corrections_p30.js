// BATCH30 — append-only units.json review corrections (deterministic, NOT in CI; gen_*.js excluded)
// Appends 3 "Review Correction" blocks (U53, U64, U71) documenting arithmetic defects found by the
// BATCH30 integrated review. PURE APPEND: new === old + " " + block; originals preserved byte-for-byte;
// titles/objectives/levels/other fields byte-untouched. Prestate = post-BATCH29 units.json (52f00161…).
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
function sha256(buf){ return crypto.createHash("sha256").update(buf).digest("hex"); }
function fatal(msg){ console.error("FATAL: " + msg); process.exit(1); }
const UNITS_PRE_SHA = "52f001617789805103546733dbef6f9b7e3278d939d5e77aad8e87fbd7f8104c";
const MARKER = "Review Correction";
const TD_MARKER = "Topic Depth";
const LABEL_RE = /BATCH|SHA-256|Internally Accredited|Under Review/;

const corr = JSON.parse(fs.readFileSync(path.join(DATA, "units-corrections-p30.json"), "utf8"));
if (corr.batch !== "BATCH30" || !Array.isArray(corr.corrections) || corr.corrections.length !== 3) fatal("corrections file malformed");
const blocks = {};
for (const t of corr.corrections){
  if (typeof t.unit_id !== "number" || !t.block_html) fatal("malformed correction entry");
  if (blocks[t.unit_id]) fatal("duplicate correction for unit " + t.unit_id);
  if (t.block_html.indexOf(MARKER) < 0) fatal("correction for unit " + t.unit_id + " missing marker");
  if (t.block_html.indexOf("Topic Depth") >= 0) fatal("correction must not carry the Topic Depth marker");
  if (LABEL_RE.test(t.block_html)) fatal("technical label in correction for unit " + t.unit_id);
  if (t.block_html.indexOf("\\\\") >= 0) fatal("backslash defect in correction for unit " + t.unit_id);
  blocks[t.unit_id] = t.block_html;
}
const TARGET_IDS = Object.keys(blocks).map(Number).sort((a,b)=>a-b);
if (JSON.stringify(TARGET_IDS) !== JSON.stringify([53,64,71])) fatal("targets must be exactly 53, 64, 71");

const unitsPath = path.join(DATA, "units.json");
const pre = fs.readFileSync(unitsPath, "utf8");
const preSha = sha256(pre);
if (preSha !== UNITS_PRE_SHA) {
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
      if (!u.content.endsWith(suffix)) fatal("idempotency check: unit " + u.id + " does not end with the expected correction block");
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
  if (byId[id].content.indexOf(MARKER) >= 0) fatal("target unit " + id + " already carries a correction");
  if (byId[id].content.indexOf(TD_MARKER) < 0) fatal("target unit " + id + " unexpectedly lacks its Topic Depth block");
}
// prestate census: 69 Topic Depth markers, 0 Review Correction markers
const tdCount = units.filter(u => u.content.indexOf(TD_MARKER) >= 0).length;
if (tdCount !== 69) fatal("prestate must carry exactly 69 Topic Depth markers, got " + tdCount);
if (units.some(u => u.content.indexOf(MARKER) >= 0)) fatal("prestate must carry zero Review Correction markers");

const preSnap = {};
for (const u of units) preSnap[u.id] = { title: u.title, objectives: JSON.stringify(u.objectives), level: u.level, category: u.category };

function buildExpected(unitsArr, blocksMap){
  const arr = JSON.parse(JSON.stringify(unitsArr));
  for (const u of arr){
    const b = blocksMap[u.id];
    if (!b) continue;
    u.content = u.content + " " + b;
  }
  return JSON.stringify(arr, null, 1);
}

const expected = buildExpected(units, blocks);
const newUnits = JSON.parse(expected);
for (const id of TARGET_IDS){
  const nu = newUnits.find(v => v.id === id);
  const ou = units.find(v => v.id === id);
  if (nu.content !== ou.content + " " + blocks[id]) fatal("pure-append violated for unit " + id);
  if (!nu.content.startsWith(ou.content)) fatal("old content must be a prefix of new content (unit " + id + ")");
  if (nu.content.indexOf("\\\\") >= 0) fatal("double-backslash introduced in unit " + id);
}
for (const u of newUnits){
  const p = preSnap[u.id];
  if (u.title !== p.title || JSON.stringify(u.objectives) !== p.objectives || u.level !== p.level || u.category !== p.category) fatal("identity/level fields changed for unit " + u.id);
  if (!TARGET_IDS.includes(u.id) && u.content !== byId[u.id].content) fatal("non-target unit " + u.id + " content changed");
}
if (newUnits.filter(u => u.content.indexOf(TD_MARKER) >= 0).length !== 69) fatal("Topic Depth marker count must remain 69");
if (newUnits.filter(u => u.content.indexOf(MARKER) >= 0).length !== 3) fatal("exactly 3 Review Correction markers after merge");
if (expected.endsWith("\n")) fatal("units.json must have NO trailing newline");

fs.writeFileSync(unitsPath, expected);
console.log("merged 3 Review Correction blocks append-only into data/units.json");
console.log("pre sha256:  " + preSha);
console.log("post sha256: " + sha256(fs.readFileSync(unitsPath, "utf8")));
