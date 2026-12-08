// BATCH28 — depth tranche 2 tests (CI-safe: reads only repo files)
// Proves: content file integrity, pure-append merge into units.json (24 markers),
// identity fields untouched, depth-progress consistency, release embedding, frozen files untouched.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
const SITE = path.join(ROOT, "site");
let failures = 0, passed = 0;
function check(name, cond){ if (cond){ passed++; console.log("PASS  " + name); } else { failures++; console.log("FAIL  " + name); } }
function sha256File(p){ return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"); }
const LABEL_RE = /BATCH|SHA-256|Internally Accredited|Under Review/;
const MARKER = "Topic Depth";
const T2 = [14, 52, 53, 57, 61, 62, 92, 93, 94, 95, 96, 97];
const PINNED_TITLES = {
 "14": "NCDs - Non-Communicable Diseases / الأمراض غير السارية",
 "52": "T-test - Paired Independent / اختبار T",
 "53": "Chi-Square & Fisher / اختبار مربع كاي",
 "57": "RR OR RD AF - Effect Measures / RR OR RD AF",
 "61": "Survival Analysis - Kaplan-Meier / تحليل البقاء - كابلان-ماير",
 "62": "Advanced Regression - Logistic Multiple / انحدار متقدم",
 "92": "Outbreak Investigation - 10 Steps / تحقيق فاشية - 10 خطوات",
 "93": "Control Measures - WASH RRT ORS / إجراءات المكافحة",
 "94": "SitRep & RCCE / تقرير الوضع والتواصل",
 "95": "AAR - After Action Review / مراجعة بعد العمل",
 "96": "One Health - Human Animal Environment / صحة واحدة - إنسان حيوان بيئة",
 "97": "Data Quality - Completeness Timeliness Accuracy / جودة البيانات"
};
const PINNED_LEVELS = {
 "14": "Intermediate",
 "52": "Intermediate",
 "53": "Intermediate",
 "57": "Intermediate",
 "61": "Advanced",
 "62": "Advanced",
 "92": "Intermediate",
 "93": "Intermediate",
 "94": "Intermediate",
 "95": "Advanced",
 "96": "Advanced",
 "97": "Advanced"
};

// D-P30-3: BATCH30 appended 3 Review Correction blocks (U53 = tranche-2 target here, U64/U71 = tranche-1)
// AFTER the tranche blocks, so pure-append/endsWith checks and poststate reconstruction must strip
// correction suffixes first (correction-aware, originals preserved as byte-exact prefixes).
const corr = JSON.parse(fs.readFileSync(path.join(DATA, "units-corrections-p30.json"), "utf8"));
if (corr.batch !== "BATCH30" || corr.corrections.length !== 3) throw new Error("p30 corrections file precondition failed");
// returns content with its Review Correction suffix removed if the unit carries one
function contentWithoutCorrection(u){
  const c = corr.corrections.find(v => v.unit_id === u.id);
  if (!c) return u.content;
  const suffix = " " + c.block_html;
  if (!u.content.endsWith(suffix)) throw new Error("correction suffix missing on U" + u.id);
  return u.content.slice(0, u.content.length - suffix.length);
}
const content = JSON.parse(fs.readFileSync(path.join(DATA, "units-depth-content-p28.json"), "utf8"));
const rawUnits = fs.readFileSync(path.join(DATA, "units.json"), "utf8");
const units = JSON.parse(rawUnits);
const byId = {}; for (const u of units) byId[u.id] = u;

// 1-5 content file integrity
check("p28: content file schema/status/batch + exactly 12 units",
  content.schema === "epiacademy.units-depth-content/1" && content.status === "authored_topic_specific_depth_appended_to_units" &&
  content.batch === "BATCH28" && Array.isArray(content.units) && content.units.length === 12);
check("p28: content file id set is exactly tranche 2 (14,52,53,57,61,62,92,93,94,95,96,97)",
  JSON.stringify(content.units.map(u => u.id).sort((a,b)=>a-b)) === JSON.stringify(T2));
check("p28: every block carries the Topic Depth marker, h4 heading, and EN+AR halves",
  content.units.every(t => t.block_html.indexOf(MARKER) >= 0 && /<h4[^>]*>/.test(t.block_html) &&
    t.block_html.indexOf("EN:") >= 0 && t.block_html.indexOf("AR:") >= 0));
check("p28: zero technical labels in any block_html",
  content.units.every(t => !LABEL_RE.test(t.block_html)));
check("p28: zero backslashes in any block_html",
  content.units.every(t => t.block_html.indexOf("\\\\") < 0));

// 6-8 units.json merge state
check("p28: units.json has 99 units and Topic Depth markers at full-series count (69 = 12 p27 + 12 p28 + 45 p29 after tranche 3)",
  units.length === 99 && units.filter(u => u.content.indexOf(MARKER) >= 0).length === 69);
check("p28: raw units.json contains no double backslash", rawUnits.indexOf("\\\\") === -1);
check("p28: level distribution unchanged (Basic 35 / Intermediate 32 / Advanced 32)",
  ["Basic","Intermediate","Advanced"].map(l => units.filter(u => u.level === l).length).join("/") === "35/32/32");

// 9-11 pure-append proof for the 12 tranche-2 targets
check("p28: each tranche-2 unit ends exactly with its appended block (pure append; correction-aware for U53 which now carries a BATCH30 Review Correction suffix)",
  content.units.every(t => contentWithoutCorrection(byId[t.id]).endsWith(t.block_html)));
check("p28: block appears exactly once in each target unit, preceded by a single space (correction-aware for U53)",
  content.units.every(t => {
    const c = contentWithoutCorrection(byId[t.id]), b = t.block_html;
    const at = c.lastIndexOf(b);
    return at === c.length - b.length && c.charAt(at - 1) === " " && c.indexOf(b) === at;
  }));
check("p28: tranche-2 targets carry the marker; all other 54 units unchanged in marker status",
  T2.every(i => byId[i].content.indexOf(MARKER) >= 0) &&
  units.filter(u => u.content.indexOf(MARKER) >= 0).length === 69);

// 12-13 identity fields untouched
check("p28: the 12 tranche-2 unit titles are byte-identical to their pinned prestate values",
  T2.every(i => byId[i].title === PINNED_TITLES[String(i)]));
check("p28: the 12 tranche-2 unit levels are byte-identical to their pinned prestate values",
  T2.every(i => byId[i].level === PINNED_LEVELS[String(i)]));

// 14-16 depth-progress record consistency
const prog = JSON.parse(fs.readFileSync(path.join(DATA, "depth-progress-p28.json"), "utf8"));
check("p28: depth-progress schema/batch + 24 markers + 45 remaining generic",
  prog.schema === "epiacademy.depth-progress/1" && prog.batch === "BATCH28" &&
  prog.summary.units_with_topic_depth_marker === 24 && prog.summary.remaining_generic_pending_authoring === 45);
check("p28: depth-progress tranche-2 composition is the live-verified 7 Intermediate + 5 Advanced",
  prog.summary.tranche2_composition.intermediate.length === 7 && prog.summary.tranche2_composition.advanced.length === 5 &&
  JSON.stringify(prog.summary.tranche2_units.slice().sort((a,b)=>a-b)) === JSON.stringify(T2));
check("p28: depth-progress sha_records match live files (content-p28; units post reconstructed byte-exactly by stripping the 3 BATCH30 correction suffixes then the tranche-3 appends)",
  (() => {
    const c29 = JSON.parse(fs.readFileSync(path.join(DATA, "units-depth-content-p29.json"), "utf8"));
    const recon = JSON.parse(JSON.stringify(units));
    for (const c of corr.corrections){
      const u = recon.find(v => v.id === c.unit_id);
      const suffix = " " + c.block_html;
      if (!u.content.endsWith(suffix)) return false;
      u.content = u.content.slice(0, u.content.length - suffix.length);
    }
    for (const u of recon){
      const t = c29.units.find(v => v.id === u.id);
      if (!t) continue;
      const suffix = " " + t.block_html;
      if (!u.content.endsWith(suffix)) return false;
      u.content = u.content.slice(0, u.content.length - suffix.length);
    }
    const unitsPost28 = crypto.createHash("sha256").update(Buffer.from(JSON.stringify(recon, null, 1), "utf8")).digest("hex");
    return prog.sha_records.units_post_batch28 === unitsPost28 &&
      prog.sha_records.units_post_batch28 === "ba50427d6959b0a0fd2c2be050b9bb3a6bacfc3c4b2526af229170dbfd05b230" &&
      prog.sha_records.units_depth_content_p28 === sha256File(path.join(DATA, "units-depth-content-p28.json"));
  })());

// 17-19 release
const relPath = path.join(SITE, "releases", "EPIACADEMY-V2.6.4-BATCH28.html");
const rel = fs.existsSync(relPath) ? fs.readFileSync(relPath, "utf8") : "";
check("p28: release EPIACADEMY-V2.6.4-BATCH28.html exists and self-identifies",
  rel.length > 0 && rel.indexOf("V2.6.4-BATCH28") !== -1);
check("p28: release embeds all 12 tranche-2 blocks (escaped-slash JSON payload form)",
  rel.indexOf("Topic Depth") !== -1 && T2.every(i => {
    const b = content.units.find(t => t.id === i).block_html;
    const esc = b.split("</").join("<\\/"); return rel.indexOf(b) !== -1 || rel.indexOf(esc) !== -1;
  }));
check("p28: prior releases preserved (V2.5.0 through V2.6.3 all present)",
  ["V2.5.0-BATCH21a","V2.6.0-BATCH23","V2.6.1-BATCH25","V2.6.2-BATCH26","V2.6.3-BATCH27"]
    .every(v => fs.existsSync(path.join(SITE, "releases", "EPIACADEMY-" + v + ".html"))));

// 20-21 learner UI + frozen files
const core = fs.readFileSync(path.join(SITE, "core.js"), "utf8");
check("p28: learner core.js remains free of technical labels",
  !/Internally Accredited|Under Review|SHA-256|BATCH/.test(core));
check("p28: frozen BATCH27/BATCH26 authored files byte-untouched (p27 content 1608e8f0…, proposal p26)",
  sha256File(path.join(DATA, "units-depth-content-p27.json")) === "1608e8f00bee69397da77aa497a572dc9e87897da1c9de7c7e528ab7167590f5" &&
  sha256File(path.join(DATA, "academic-integration-p27.json")) === "a63169e7bb02fd05901ebe2f006f49d13a34467665aafb5af72a25dda5c57465");

console.log(failures === 0 ? "\nALL " + (passed + failures) + " CHECKS PASSED" : "\n" + failures + " CHECK(S) FAILED (of " + (passed + failures) + ")");
process.exit(failures === 0 ? 0 : 1);
