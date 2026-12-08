// BATCH27 — academic integration tests (CI-safe; no external reads; deterministic)
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
const SITE = path.join(ROOT, "site");
let failures = 0, total = 0;
function check(name, cond){ total++; if (!cond){ failures++; console.log("FAIL: " + name); } }
function sha256File(p){ return crypto.createHash("sha256").update(fs.readFileSync(p, "utf8")).digest("hex"); }
function load(f){ return JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")); }

const map = load("course-unit-map-p27.json");
const audit = load("depth-audit-p27.json");
const depthContent = load("units-depth-content-p27.json");
const puDev = load("new-units-development-p27.json");
const proposal26 = load("new-units-proposal-p26.json");
const master = load("academic-integration-p27.json");
const units = load("units.json");
// D-P30-3: BATCH30 appended 3 Review Correction blocks (U53 tranche-2, U64/U71 tranche-1) AFTER the
// tranche blocks; pure-append checks and poststate reconstruction are correction-aware.
const corr = load("units-corrections-p30.json");
if (corr.batch !== "BATCH30" || corr.corrections.length !== 3) throw new Error("p30 corrections file precondition failed");
// returns content with its Review Correction suffix removed if the unit carries one
function contentWithoutCorrection(u){
  const c = corr.corrections.find(v => v.unit_id === u.id);
  if (!c) return u.content;
  const suffix = " " + c.block_html;
  if (!u.content.endsWith(suffix)) throw new Error("correction suffix missing on U" + u.id);
  return u.content.slice(0, u.content.length - suffix.length);
}

// ---- course-unit map ----
check("p27 map: schema/batch/deterministic", map.schema === "epiacademy.course-unit-map/1" && map.batch === "BATCH27" && map.deterministic === true);
check("p27 map: status is curated data layer awaiting specialist review", map.status === "curated_data_layer_only_awaiting_specialist_review");
check("p27 map: 31 courses all mapped with >=1 unit", Array.isArray(map.courses) && map.courses.length === 31 && map.courses.every(c => c.units && c.units.length >= 1));
check("p27 map: every course has >=1 core edge", map.courses.every(c => c.units.some(e => e.role === "core")));
check("p27 map: 186 edges = 73 core + 113 supporting", map.summary.edges_total === 186 && map.summary.core_edges === 73 && map.summary.supporting_edges === 113 && map.summary.core_edges + map.summary.supporting_edges === map.summary.edges_total);
check("p27 map: every edge carries bilingual justification >=40 chars each side", map.courses.every(c => c.units.every(e => typeof e.why_en === "string" && e.why_en.length >= 40 && typeof e.why_ar === "string" && e.why_ar.length >= 40)));
check("p27 map: PC coverage all 6 PCs >=2 courses each", (() => {
  const cov = {};
  for (const c of map.courses) for (const ca of (c.competency_assignments || [])) (cov[ca.pc] = cov[ca.pc] || []).push(c.code);
  return ["PC-1","PC-2","PC-3","PC-4","PC-5","PC-6"].every(pc => (cov[pc] || []).length >= 2) && map.summary.pcs_covered === 6;
})());
check("p27 map: m4 cross-validation 23 confirmed / 163 curated-only / source m4-v2 provisional", (() => {
  const m = map.m4_cross_validation;
  return m.confirmed_by_keyword_evidence === 23 && m.curated_only === 163 &&
    m.source.file === "data/course-unit-linkage-m4-v2.json" && m.source.total_links === 29;
})());
check("p27 map: m4 not-adopted = 6 records with course/unit_id/bilingual reasons", (() => {
  const m = map.m4_cross_validation;
  return Array.isArray(m.not_adopted) && m.not_adopted.length === 6 &&
    m.not_adopted.every(r => r.course && typeof r.unit_id === "number" && typeof r.reason_en === "string" && r.reason_en.length > 20 && typeof r.reason_ar === "string" && r.reason_ar.length > 20);
})());
check("p27 map: 89/99 mapped, 10 unmapped with bilingual reasons", (() => {
  const expected = [1,2,3,6,18,35,36,44,58,72];
  const got = map.unmapped_units.map(u => u.unit_id).sort((a,b)=>a-b);
  return map.summary.units_mapped === 89 && map.summary.units_unmapped === 10 &&
    JSON.stringify(got) === JSON.stringify(expected) &&
    map.unmapped_units.every(u => typeof u.reason_en === "string" && u.reason_en.length >= 40 && typeof u.reason_ar === "string" && u.reason_ar.length >= 40);
})());
check("p27 map: duplication_flags = 4 co-occurrence + 1 cross-course (U30/U69); all 3 pairs still live in units.json", (() => {
  const fl = map.duplication_flags;
  const ids = new Set(units.map(u => u.id));
  const co = fl.filter(f => JSON.stringify(f.pair) !== JSON.stringify([30,69]));
  const cross = fl.filter(f => JSON.stringify(f.pair) === JSON.stringify([30,69]));
  return fl.length === 5 && co.length === 4 && cross.length === 1 &&
    [75,92,61,76,30,69].every(id => ids.has(id)) &&
    fl.every(f => typeof f.note_en === "string" && f.note_en.length > 20 && typeof f.note_ar === "string" && f.note_ar.length > 20);
})());
check("p27 map: prev-links and sha_records present", !!map.prev_links && !!map.sha_records && map.sha_records.units_pre === "c2e8718eb3e62cdd93a3c5129a9b30a0046e0c12dd7e9b1836cf7b6f2939f5e4");

// ---- depth audit ----
check("p27 audit: schema/batch + 99 per-unit records", audit.schema === "epiacademy.depth-audit/1" && audit.batch === "BATCH27" && audit.per_unit_audit.length === 99);
check("p27 audit: 35 substantive / 64 generic / 2 level-skeletons / sizes [8,8,7,6,6]", (() => {
  const s = audit.summary;
  return s.substantive_units === 35 && s.generic_units === 64 && s.generic_skeletons === 2 &&
    s.generic_intermediate_units === 32 && s.generic_advanced_units === 32 &&
    JSON.stringify(s.substantive_group_sizes) === JSON.stringify([8,8,7,6,6]) && s.distinct_normalized_se_strings === 7;
})());
check("p27 audit: tranche composition 5 generic-Intermediate + 2 generic-Advanced + 5 Basic enhancements", (() => {
  const c = audit.developed_tranche.composition;
  return JSON.stringify(c.generic_intermediate) === JSON.stringify([70,71,72,73,74]) &&
    JSON.stringify(c.generic_advanced) === JSON.stringify([76,78]) &&
    JSON.stringify(c.substantive_basic_enhanced) === JSON.stringify([64,65,66,67,68]) &&
    audit.summary.remaining_generic_pending_authoring === 57;
})());
check("p27 audit: three honest discrepancy disclosures (D-P27-1 35/64, D-P27-2 5 groups, D-P27-3 57 remaining)", (() => {
  const d = audit.discrepancy_disclosures;
  return d.length === 3 && d[0].id === "D-P27-1" && d[0].resolution === "live_recount_authoritative_35_64" &&
    d[1].id === "D-P27-2" && d[1].resolution === "documented_metric_live_recount_authoritative_5_groups" &&
    d[2].id === "D-P27-3" && d[2].resolution === "live_classification_authoritative_57_remaining";
})());
check("p27 audit: U52 misalignment exemplar (T-test unit carrying Lahj cholera RR 1.56 example)", audit.misalignment_exemplar.unit_id === 52 && audit.misalignment_exemplar.evidence.lahj_mentioned === true && audit.misalignment_exemplar.evidence.rr_1_56_mentioned === true);

// ---- units.json depth merge (append-only proof) ----
const TRANCHE_IDS = [64,65,66,67,68,70,71,72,73,74,76,78];
const PINNED = {
  64: ["Association Measures - RR OR RD AF / قياسات الارتباط", "Basic"],
  65: ["Bias - Selection Information / التحيز - اختيار معلومات", "Basic"],
  66: ["Confounding - Control Methods / الإرباك - طرق التحكم", "Basic"],
  67: ["Causal Inference - Bradford Hill / الاستدلال السببي - برادفورد هيل", "Basic"],
  68: ["Interpretation - Statistical vs Clinical / التفسير - إحصائي مقابل سريري", "Basic"],
  70: ["Cohort Studies / الدراسات الأترابية", "Intermediate"],
  71: ["Case-Control Studies / دراسات حالات شواهد", "Intermediate"],
  72: ["Cross-Sectional Studies / دراسات مقطعية", "Intermediate"],
  73: ["Incidence Prevalence / الحدوث والانتشار", "Intermediate"],
  74: ["Screening - Sensitivity Specificity / الفرز - حساسية نوعية", "Intermediate"],
  76: ["Survival Analysis - Kaplan-Meier / تحليل البقاء", "Advanced"],
  78: ["Interaction & Effect Modification / التفاعل وتعديل التأثير", "Advanced"]
};
check("p27 units: 99 units, marker set === tranche-1 + tranche-2 + tranche-3 union (69 total)", (() => {
  // BATCH28 appended 12 and BATCH29 appended 45 further blocks to disjoint units;
  // the p27 tranche set remains fully marked and pure-appended.
  const T2 = [14, 52, 53, 57, 61, 62, 92, 93, 94, 95, 96, 97];
  const c29 = JSON.parse(fs.readFileSync(path.join(DATA, "units-depth-content-p29.json"), "utf8"));
  if (c29.batch !== "BATCH29" || !Array.isArray(c29.units) || c29.units.length !== 45) return false;
  const T3 = c29.units.map(u => u.id);
  const marked = units.filter(u => u.content.indexOf("Topic Depth") >= 0).map(u => u.id).sort((a,b)=>a-b);
  return units.length === 99 && JSON.stringify(marked) === JSON.stringify(TRANCHE_IDS.concat(T2).concat(T3).sort((a,b)=>a-b));
})());
check("p27 units: pure-append proof - for each tranche unit content ends with ' ' + block and block appears exactly once (correction-aware for U64/U71 which carry BATCH30 Review Correction suffixes)", (() => {
  return TRANCHE_IDS.every(id => {
    const u = units.find(v => v.id === id);
    const b = depthContent.units.find(t => t.id === id).block_html;
    const c = contentWithoutCorrection(u);
    const at = c.lastIndexOf(b);
    return c.endsWith(b) && at === c.length - b.length && c[at - 1] === " " &&
      c.indexOf(b) === at;
  });
})());
check("p27 units: pre-merge content tail preserved (U64 original ending intact before appended block)", (() => {
  const u = units.find(v => v.id === 64);
  return u.content.indexOf("تفسير RR بدون CI.</p> <h4") !== -1;
})());
check("p27 units: titles/levels of the 12 tranche units byte-unchanged vs pinned values", TRANCHE_IDS.every(id => {
  const u = units.find(v => v.id === id);
  return u.title === PINNED[id][0] && u.level === PINNED[id][1];
}));
check("p27 units: level distribution unchanged (Basic 35 / Intermediate 32 / Advanced 32)", (() => {
  const lv = { Basic: 0, Intermediate: 0, Advanced: 0 };
  for (const u of units) lv[u.level]++;
  return lv.Basic === 35 && lv.Intermediate === 32 && lv.Advanced === 32;
})());
check("p27 units: zero double-backslash defects and zero technical labels", (() => {
  const raw = fs.readFileSync(path.join(DATA, "units.json"), "utf8");
  const badEsc = raw.indexOf("\\\\") !== -1;
  const labels = units.some(u => /BATCH|SHA-256|Internally Accredited|Under Review/.test(u.content));
  return !badEsc && !labels;
})());

// ---- PU development layer (drafts, not merged) ----
check("p27 PU: 6 draft units with live prerequisite ids", (() => {
  const ids = new Set(units.map(u => u.id));
  return puDev.units.length === 6 &&
    puDev.units.every(p => Array.isArray(p.prerequisites_unit_ids) && p.prerequisites_unit_ids.length >= 2 && p.prerequisites_unit_ids.every(pr => ids.has(pr)));
})());
check("p27 PU: governance - drafts not merged, requires owner ratification, D-B23-1 not reversed", (() => {
  const g = puDev.governance;
  const titles = units.map(u => u.title);
  const notMerged = puDev.units.every(p => !titles.includes(p.title_en) && !titles.includes(p.title_ar));
  return g.not_merged_into_units_json === true && g.not_in_learner_ui === true &&
    g.requires_owner_ratification_one_by_one === true && g.d_b23_1_not_reversed === true && notMerged;
})());
check("p27 PU: proposal p26 byte-untouched (sha pinned)", sha256File(path.join(DATA, "new-units-proposal-p26.json")) === "64a8511b0eb16ec882cbb58511cc49bb74a869539efb2e7abb16f7070c5b9da1");
check("p27 PU: development layer extends proposal p26 (all 6 ids present in proposal)", (() => {
  const propIds = new Set(proposal26.proposed_units.map(p => p.id));
  return puDev.units.every(p => propIds.has(p.id));
})());

// ---- master integration file ----
check("p27 master: schema/batch/status + summary consistency", master.schema === "epiacademy.academic-integration/1" && master.batch === "BATCH27" && master.status.indexOf("awaiting_specialist_review") !== -1 && master.summary.units_total === 99 && master.summary.edges_total === 186);
check("p27 master: sha_records match recomputed file digests (units poststate reconstructed by three-level suffix stripping)", (() => {
  // BATCH28 appended 12 and BATCH29 appended 45 blocks to disjoint units (pure append), and BATCH30
  // appended 3 Review Correction suffixes on top (U53/U64/U71), so the BATCH27 poststate is
  // reconstructed byte-exactly by stripping correction suffixes first (proving the BATCH29 poststate
  // 52f00161...), then tranche-3 suffixes (proving the BATCH28 poststate ba50427d...), then tranche-2
  // suffixes; the frozen master record is unchanged.
  const c29 = JSON.parse(fs.readFileSync(path.join(DATA, "units-depth-content-p29.json"), "utf8"));
  const c28 = JSON.parse(fs.readFileSync(path.join(DATA, "units-depth-content-p28.json"), "utf8"));
  const recon = JSON.parse(JSON.stringify(units));
  for (const c of corr.corrections){
    const u = recon.find(v => v.id === c.unit_id);
    const suffix = " " + c.block_html;
    if (!u.content.endsWith(suffix)) return false;
    u.content = u.content.slice(0, u.content.length - suffix.length);
  }
  const unitsPost29 = crypto.createHash("sha256").update(Buffer.from(JSON.stringify(recon, null, 1), "utf8")).digest("hex");
  if (unitsPost29 !== "52f001617789805103546733dbef6f9b7e3278d939d5e77aad8e87fbd7f8104c") return false;
  for (const u of recon){
    const t3 = c29.units.find(v => v.id === u.id);
    if (t3){
      const suffix = " " + t3.block_html;
      if (!u.content.endsWith(suffix)) return false;
      u.content = u.content.slice(0, u.content.length - suffix.length);
    }
  }
  const unitsPost28 = crypto.createHash("sha256").update(Buffer.from(JSON.stringify(recon, null, 1), "utf8")).digest("hex");
  if (unitsPost28 !== "ba50427d6959b0a0fd2c2be050b9bb3a6bacfc3c4b2526af229170dbfd05b230") return false;
  for (const u of recon){
    const t2 = c28.units.find(v => v.id === u.id);
    if (!t2) continue;
    const suffix = " " + t2.block_html;
    if (!u.content.endsWith(suffix)) return false;
    u.content = u.content.slice(0, u.content.length - suffix.length);
  }
  const unitsPost27 = crypto.createHash("sha256").update(Buffer.from(JSON.stringify(recon, null, 1), "utf8")).digest("hex");
  return master.sha_records.units_json_poststate_sha256 === unitsPost27 &&
    master.sha_records.course_unit_map_p27_sha256 === sha256File(path.join(DATA, "course-unit-map-p27.json")) &&
    master.sha_records.depth_audit_p27_sha256 === sha256File(path.join(DATA, "depth-audit-p27.json")) &&
    master.sha_records.units_depth_content_p27_sha256 === sha256File(path.join(DATA, "units-depth-content-p27.json")) &&
    master.sha_records.new_units_development_p27_sha256 === sha256File(path.join(DATA, "new-units-development-p27.json"));
})());
check("p27 master: prev-links to BATCH26 (units prestate + academic-review-p26 + proposal-p26)", master.prev_links.batch === "BATCH26" && master.prev_links.release === "V2.6.2-BATCH26" && master.prev_links.units_json_prestate_sha256 === "c2e8718eb3e62cdd93a3c5129a9b30a0046e0c12dd7e9b1836cf7b6f2939f5e4");
check("p27 master: units.json post sha pinned (5bcd9665...)", master.sha_records.units_json_poststate_sha256 === "5bcd9665f39568fbf46dcfc2da98d8acc3c496d7a4a7a9827d68733241d5a287");

// ---- release and learner UI ----
check("p27 release: V2.6.3-BATCH27 exists, self-identifies, embeds Topic Depth blocks", (() => {
  const rel = path.join(SITE, "releases", "EPIACADEMY-V2.6.3-BATCH27.html");
  const t = fs.readFileSync(rel, "utf8");
  return t.indexOf("V2.6.3-BATCH27") !== -1 && t.indexOf("Topic Depth") !== -1 && t.indexOf("تعميق علمي موضوعي") !== -1;
})());
check("p27 release: all prior releases preserved (V2.5.0/V2.6.0/V2.6.1/V2.6.2)", ["EPIACADEMY-V2.5.0-BATCH21a.html","EPIACADEMY-V2.6.0-BATCH23.html","EPIACADEMY-V2.6.1-BATCH25.html","EPIACADEMY-V2.6.2-BATCH26.html"].every(f => fs.existsSync(path.join(SITE, "releases", f))));
check("p27 learner UI: core.js free of technical labels", (() => {
  const core = fs.readFileSync(path.join(SITE, "core.js"), "utf8");
  return !/Internally Accredited|Under Review|SHA-256|BATCH/.test(core);
})());

console.log("\ntest_academic_integration_p27: " + (total - failures) + "/" + total + " checks passed");
process.exit(failures === 0 ? 0 : 1);
