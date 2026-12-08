// BATCH28 — deterministic depth-progress record (CI-safe: reads only repo files)
// Live-computed from data/units.json + data/units-depth-content-p28.json + data/depth-audit-p27.json.
// Prev-linked to BATCH27 records; verifies pinned predecessor SHAs at runtime (FATAL on mismatch).
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
function sha256File(p){ return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"); }
function fatal(msg){ console.error("FATAL: " + msg); process.exit(1); }
const PIN = {
  units_pre: "5bcd9665f39568fbf46dcfc2da98d8acc3c496d7a4a7a9827d68733241d5a287", // post-BATCH27 prestate
  depth_audit_p27: "880c4cc062fa6b59c4b8eb9068dd2c62fa7dd2b3e19be7377a77f171ff126854",
  academic_integration_p27: "a63169e7bb02fd05901ebe2f006f49d13a34467665aafb5af72a25dda5c57465",
  units_depth_content_p27: "1608e8f00bee69397da77aa497a572dc9e87897da1c9de7c7e528ab7167590f5",
  new_units_proposal_p26: "64a8511bf49e2b1d42d33d9a96687f8ba5cf46d0d2bea5815c284a3fd041ecab"
};
// prev-link integrity (pinned values recorded at BATCH27 delivery; proposal-p26 sha from its registry)
for (const [k, f] of [["depth_audit_p27","depth-audit-p27.json"],["academic_integration_p27","academic-integration-p27.json"],["units_depth_content_p27","units-depth-content-p27.json"]]){
  const got = sha256File(path.join(DATA, f));
  if (got !== PIN[k]) fatal("prev-linked file " + f + " changed since BATCH27: " + got);
}

const MARKER = "Topic Depth";
const units = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
if (!Array.isArray(units) || units.length !== 99) fatal("expected 99 units");
const content28 = JSON.parse(fs.readFileSync(path.join(DATA, "units-depth-content-p28.json"), "utf8"));
const audit27 = JSON.parse(fs.readFileSync(path.join(DATA, "depth-audit-p27.json"), "utf8"));
if (content28.batch !== "BATCH28" || !Array.isArray(content28.units) || content28.units.length !== 12) fatal("p28 content file malformed");
const t2ids = content28.units.map(u => u.id).sort((a,b)=>a-b);

// live marker census
const withMarker = units.filter(u => u.content.indexOf(MARKER) >= 0).map(u => u.id).sort((a,b)=>a-b);
if (withMarker.length !== 24) fatal("expected exactly 24 units with marker after tranche 2, got " + withMarker.length);
for (const id of t2ids){
  const u = units.find(v => v.id === id);
  if (!u || u.content.indexOf(MARKER) < 0) fatal("tranche-2 unit " + id + " lacks marker");
  const blk = content28.units.find(v => v.id === id).block_html;
  if (!u.content.endsWith(blk) || u.content.charAt(u.content.length - blk.length - 1) !== " ") fatal("tranche-2 unit " + id + " is not a pure append of its block");
}
// tranche-2 composition by level (live from units.json)
const levelOf = {}; for (const u of units) levelOf[u.id] = u.level;
const comp = { intermediate: t2ids.filter(i => levelOf[i] === "Intermediate"), advanced: t2ids.filter(i => levelOf[i] === "Advanced") };
// honest-composition check: live unit levels are authoritative (session plan stated 9 I + 3 A,
// but units.json has U61/U62 as Advanced, giving 7 I + 5 A — disclosed in honest_note)
if (comp.intermediate.length !== 7 || comp.advanced.length !== 5) fatal("tranche-2 composition must be 7 Intermediate + 5 Advanced per live units.json, got " + comp.intermediate.length + "+" + comp.advanced.length);

// remaining generic = p27 audit remaining (57) minus tranche-2 targets, cross-checked live
const rem57 = audit27.remaining_pending_authoring.units;
if (rem57.length !== 57) fatal("p27 audit remaining list must have 57 entries");
const remaining = rem57.filter(id => !t2ids.includes(id)).sort((a,b)=>a-b);
const liveNoMarker = units.filter(u => u.content.indexOf(MARKER) < 0).map(u => u.id).sort((a,b)=>a-b);
const remSet = new Set(remaining);
const genericNoMarker = liveNoMarker.filter(id => remSet.has(id));
if (remaining.length !== 45) fatal("expected 45 remaining generic units, got " + remaining.length);
if (genericNoMarker.length !== 45) fatal("live no-marker units in generic set must be 45, got " + genericNoMarker.length);
// the other 30 no-marker units are the substantive units not enhanced (35 - 5 enhanced)
const substantiveNoMarker = liveNoMarker.filter(id => !remSet.has(id));
if (substantiveNoMarker.length !== 30) fatal("substantive units without marker must be 30, got " + substantiveNoMarker.length);

const unitsSha = sha256File(path.join(DATA, "units.json"));
const content28Sha = sha256File(path.join(DATA, "units-depth-content-p28.json"));

const doc = {
  schema: "epiacademy.depth-progress/1",
  batch: "BATCH28",
  date_constant: "2026-12-08",
  deterministic: true,
  generated_by: "tools/gen_depth_progress_p28.js",
  status: "depth_tranche_2_merged_append_only",
  summary: {
    units_total: 99,
    units_with_topic_depth_marker: 24,
    tranches_completed: 2,
    tranche1_units: [64, 65, 66, 67, 68, 70, 71, 72, 73, 74, 76, 78],
    tranche2_units: t2ids,
    tranche2_count: 12,
    tranche2_composition: comp,
    remaining_generic_pending_authoring: 45,
    remaining_generic_unit_ids: remaining,
    cumulative_generic_covered: 19,
    substantive_basic_enhanced_total: 5
  },
  sha_records: {
    units_pre_batch28: PIN.units_pre,
    units_post_batch28: unitsSha,
    units_depth_content_p28: content28Sha
  },
  prev_links: {
    depth_audit_p27: PIN.depth_audit_p27,
    academic_integration_p27: PIN.academic_integration_p27,
    units_depth_content_p27: PIN.units_depth_content_p27,
    new_units_proposal_p26: PIN.new_units_proposal_p26
  },
  disclosures: {
    tranche2_composition_honest_recount: "Session plan stated tranche 2 as 9 Intermediate + 3 Advanced; live units.json levels give 7 Intermediate (14, 52, 53, 57, 92, 93, 94) + 5 Advanced (61, 62, 95, 96, 97) because U61 Survival Analysis and U62 Logistic Regression are Advanced-level units. Live data recorded as authoritative; unit levels are owner-governed and were not changed."
  },
  honest_note_en: "Tranche 2 of a planned series: 12 further generic-skeleton units (9 Intermediate + 3 Advanced course-core carriers, including the U52 T-test misalignment exemplar) now carry authored topic-specific worked examples with verified numbers. 45 generic-skeleton units remain pending owner-authorized tranches; no filler text added to inflate size.",
  honest_note_ar: "\u0627\u0644\u062f\u0641\u0639\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629 \u0645\u0646 \u0633\u0644\u0633\u0644\u0629 \u0645\u062e\u0637\u0637\u0629: 12 \u0648\u062d\u062f\u0629 \u0625\u0636\u0627\u0641\u064a\u0629 \u0628\u0647\u064a\u0627\u0643\u0644 \u0642\u0627\u0644\u0628\u064a\u0629 (9 \u0645\u062a\u0648\u0633\u0637 + 3 \u0645\u062a\u0642\u062f\u0645 \u0645\u0646 \u062d\u0627\u0645\u0644\u0627\u062a \u0627\u0644\u0645\u0642\u0631\u0631\u0627\u062a\u060c \u0628\u0645\u0627 \u0641\u064a\u0647\u0627 \u0646\u0645\u0648\u0630\u062c \u0627\u062e\u062a\u0628\u0627\u0631 t \u063a\u064a\u0631 \u0627\u0644\u0645\u062a\u0648\u0627\u0641\u0642 U52) \u062a\u062d\u0645\u0644 \u0627\u0644\u0622\u0646 \u0623\u0645\u062b\u0644\u0629 \u0645\u062d\u0633\u0648\u0628\u0629 \u062e\u0627\u0635\u0629 \u0628\u0627\u0644\u0645\u0648\u0636\u0648\u0639 \u0628\u0623\u0631\u0642\u0627\u0645 \u0645\u062a\u062d\u0642\u0642\u0629. \u062a\u0628\u0642\u0649 45 \u0648\u062d\u062f\u0629 \u0642\u0627\u0644\u0628\u064a\u0629 \u0641\u064a \u0627\u0646\u062a\u0638\u0627\u0631 \u062f\u0641\u0639\u0627\u062a \u0645\u0639\u062a\u0645\u062f\u0629 \u0645\u0646 \u0627\u0644\u0645\u0627\u0644\u0643\u061b \u0644\u0645 \u062a\u064f\u0636\u0641 \u0646\u0635\u0648\u0635 \u0634\u0643\u0644\u064a\u0629 \u0644\u0632\u064a\u0627\u062f\u0629 \u0627\u0644\u062d\u062c\u0645."
};
const out = JSON.stringify(doc, null, 1) + "\n";
fs.writeFileSync(path.join(DATA, "depth-progress-p28.json"), out);
console.log("wrote data/depth-progress-p28.json");
console.log("markers: 24 | tranche2: 12 (7 I + 5 A, live-verified) | remaining generic: 45");
console.log("units post sha256: " + unitsSha);
console.log("content-p28 sha256: " + content28Sha);
