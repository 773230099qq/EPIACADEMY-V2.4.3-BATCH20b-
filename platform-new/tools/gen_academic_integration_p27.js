// BATCH27 — academic-integration master record generator (deterministic, CI-safe)
// Produces the prev-linked master data layer tying together the course-unit map,
// the depth audit, the depth content tranche, and the PU-26-1..6 development layer.
// Modifies nothing else; all inputs are read-only here.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
function sha256(buf){ return crypto.createHash("sha256").update(buf).digest("hex"); }
function fatal(msg){ console.error("FATAL: " + msg); process.exit(1); }
const DATE_CONSTANT = "2026-12-08";

// pinned digests (all verified live at generation time)
const PINS = {
  units_pre: "c2e8718eb3e62cdd93a3c5129a9b30a0046e0c12dd7e9b1836cf7b6f2939f5e4",
  units_post: "5bcd9665f39568fbf46dcfc2da98d8acc3c496d7a4a7a9827d68733241d5a287",
  course_unit_map_p27: "efccb9505fb590162e1623918b6be4a67ff332116b2752444bb48b714c1b256a",
  depth_audit_p27: "880c4cc062fa6b59c4b8eb9068dd2c62fa7dd2b3e19be7377a77f171ff126854",
  units_depth_content_p27: "1608e8f00bee69397da77aa497a572dc9e87897da1c9de7c7e528ab7167590f5",
  new_units_development_p27: "ad09958dd0e6b6bf0028ed5905e46fb926bce94dffcd90a5b33429bb89601e3d",
  new_units_proposal_p26: "64a8511b0eb16ec882cbb58511cc49bb74a869539efb2e7abb16f7070c5b9da1",
  academic_review_p26: "c190ff33246d5f08ed12072517f93a8dbc47635d1b67bbac95996ced2b1bd3c5"
};
const EXPECTED_SUMMARY = {
  map: { courses_total: 31, courses_mapped: 31, edges_total: 186, core_edges: 73, supporting_edges: 113, units_total: 99, units_mapped: 89, units_unmapped: 10, pcs_covered: 6, m4_confirmed_by_keyword_evidence: 23, m4_not_adopted: 6, duplication_co_occurrence_flags: 4 },
  depth: { units_total: 99, distinct_normalized_se_strings: 7, substantive_units: 35, generic_units: 64, generic_skeletons: 2, substantive_group_sizes: [8,8,7,6,6], developed_tranche_batch27: 12, developed_tranche_generic_units: 7, developed_tranche_substantive_enhanced_units: 5, remaining_generic_pending_authoring: 57 }
};

function loadJson(name){ return JSON.parse(fs.readFileSync(path.join(DATA, name), "utf8")); }
function checkPin(name, file, key){
  const actual = sha256(fs.readFileSync(path.join(DATA, file), "utf8"));
  if (actual !== PINS[key]) fatal(name + " sha mismatch: got " + actual + " expected " + PINS[key]);
}

const map = loadJson("course-unit-map-p27.json");
const audit = loadJson("depth-audit-p27.json");
const depthContent = loadJson("units-depth-content-p27.json");
const puDev = loadJson("new-units-development-p27.json");
const proposal26 = loadJson("new-units-proposal-p26.json");
const review26 = loadJson("academic-review-p26.json");
const units = loadJson("units.json");

checkPin("course-unit-map-p27.json", "course-unit-map-p27.json", "course_unit_map_p27");
checkPin("depth-audit-p27.json", "depth-audit-p27.json", "depth_audit_p27");
checkPin("units-depth-content-p27.json", "units-depth-content-p27.json", "units_depth_content_p27");
checkPin("new-units-development-p27.json", "new-units-development-p27.json", "new_units_development_p27");
checkPin("new-units-proposal-p26.json", "new-units-proposal-p26.json", "new_units_proposal_p26");
checkPin("academic-review-p26.json", "academic-review-p26.json", "academic_review_p26");
const unitsSha = sha256(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
if (unitsSha !== PINS.units_post) fatal("units.json post-state sha mismatch: got " + unitsSha);
if (units.length !== 99) fatal("expected 99 units");

// cross-file consistency
for (const k of Object.keys(EXPECTED_SUMMARY.map)){ if (JSON.stringify(map.summary[k]) !== JSON.stringify(EXPECTED_SUMMARY.map[k])) fatal("course-unit-map summary field " + k + " drifted"); }
for (const k of Object.keys(EXPECTED_SUMMARY.depth)){ if (JSON.stringify(audit.summary[k]) !== JSON.stringify(EXPECTED_SUMMARY.depth[k])) fatal("depth-audit summary field " + k + " drifted"); }
const MARKER = "Topic Depth";
const markerUnits = units.filter(u => u.content.indexOf(MARKER) >= 0).map(u => u.id).sort((a,b)=>a-b);
const trancheIds = depthContent.units.map(u => u.id).sort((a,b)=>a-b);
if (JSON.stringify(markerUnits) !== JSON.stringify(trancheIds)) fatal("units.json marker set must equal the tranche set");
if (puDev.units.length !== 6) fatal("PU development layer must carry 6 units");
const liveIds = new Set(units.map(u => u.id));
for (const p of puDev.units){ for (const pr of (p.prerequisites_unit_ids||[])){ if (!liveIds.has(pr)) fatal("PU " + p.id + " prerequisite " + pr + " not live"); } }
if (!map.governance || map.governance.duplicate_pairs_retained_unmerged !== true) fatal("map governance must retain duplicate pairs unmerged");
if (audit.developed_tranche.source_file_sha256 !== PINS.units_depth_content_p27) fatal("audit must reference the pinned depth-content sha");

const doc = {
  schema: "epiacademy.academic-integration/1",
  batch: "BATCH27",
  generated_by: "tools/gen_academic_integration_p27.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  status: "academic_integration_data_layer_complete_awaiting_specialist_review_and_owner_ratification_items",
  title_en: "EPIACADEMY Academic Integration — Course-Unit Mapping, Unit Depth Development, New-Unit Development (BATCH27)",
  title_ar: "التكامل الأكاديمي — خريطة المقررات-الوحدات، تطوير عمق الوحدات، تطوير الوحدات الجديدة (BATCH27)",
  governance: {
    learner_ui_untouched: true,
    map_is_data_layer_only_not_surfaced_in_learner_ui: true,
    competencies_json_read_only: true,
    no_unit_or_course_identity_change: true,
    units_json_change_append_only: true,
    units_json_change_scope: "12 Topic Depth blocks appended to existing content; titles/objectives/levels byte-untouched; nothing deleted or replaced",
    duplicate_pairs_retained_unmerged: true,
    pu_units_remain_drafts_not_published: true,
    d_b23_1_not_reversed: true,
    frozen_records_untouched: true,
    no_retroactive_edit: true
  },
  components: {
    course_unit_map: {
      file: "data/course-unit-map-p27.json",
      role_en: "Comprehensive curated course-unit mapping: 31 courses, 186 justified bilingual edges (73 core / 113 supporting), level-compatibility policy, competency coverage PC-1..6, m4-v2 cross-validation, duplication co-occurrence flags, 10 documented unmapped units.",
      role_ar: "خريطة منسّقة شاملة للمقررات-الوحدات: 31 مقررًا، 186 ارتباطًا مبررًا بلغتين (73 جوهريًا / 113 داعمًا)، سياسة توافق المستويات، تغطية الكفاءات PC-1..6، تحقق متقاطع مع m4-v2، أعلام التكرار، و10 وحدات غير مرتبطة موثقة."
    },
    depth_audit: {
      file: "data/depth-audit-p27.json",
      role_en: "Derived depth audit of all 99 scientific-expansion regions: 35 substantive category-level Basic groups (5 skeletons), 64 generic units in exactly 2 level-skeletons, U52 misalignment exemplar, level-appropriate depth policy, 3 honest discrepancy disclosures.",
      role_ar: "تدقيق اشتقاقي لعمق مناطق التوسع العلمي للوحدات الـ99: 35 وحدة جوهرية في 5 هياكل أساسية على مستوى الفئة، 64 وحدة قالبية في هيكلين حسب المستوى، نموذج عدم التوافق U52، سياسة عمق مناسبة للمستوى، و3 إفصاحات صادقة عن التعارضات."
    },
    depth_content_tranche: {
      file: "data/units-depth-content-p27.json",
      role_en: "12 authored topic-specific bilingual depth blocks (tranche 1): 7 generic-skeleton units remediated + 5 substantive-Basic units enhanced; merged append-only into units.json.",
      role_ar: "12 كتلة تعميق مؤلَّفة خاصة بالموضوع بلغتين (الدفعة الأولى): معالجة 7 وحدات قالبية + تعميق 5 وحدات أساسية جوهرية؛ دُمجت إلحاقًا فقط في units.json."
    },
    new_units_development: {
      file: "data/new-units-development-p27.json",
      role_en: "Development layer for the 6 ratification-ready draft units PU-26-1..6: prerequisites, target courses, assessment blueprints, expanded outlines — still drafts, not merged, not learner-visible.",
      role_ar: "طبقة تطوير للوحدات المسودة الست الجاهزة للاعتماد PU-26-1..6: المتطلبات السابقة، المقررات المستهدفة، مخططات التقييم، المخططات الموسعة — تبقى مسودات غير مدمجة وغير مرئية للمتعلم."
    }
  },
  summary: {
    courses_total: 31,
    courses_mapped: 31,
    edges_total: 186,
    core_edges: 73,
    supporting_edges: 113,
    units_total: 99,
    units_mapped: 89,
    units_unmapped: 10,
    unmapped_unit_ids: [1,2,3,6,18,35,36,44,58,72],
    pcs_covered: 6,
    m4_confirmed_by_keyword_evidence: 23,
    m4_not_adopted: 6,
    duplication_co_occurrence_flags: 4,
    depth_substantive_units: 35,
    depth_generic_units: 64,
    depth_generic_skeletons: 2,
    depth_tranche1_units: 12,
    depth_tranche1_generic_remediated: 7,
    depth_tranche1_basic_enhanced: 5,
    depth_remaining_generic_pending_authoring: 57,
    pu_draft_units_developed: 6,
    units_json_bytes_post: fs.readFileSync(path.join(DATA, "units.json")).length
  },
  owner_decision_menu: [
    { item_en: "U57 defective AR title (duplicate of EN acronyms)", status: "owner_flagged_untouched", proposal: "replace AR half with a real Arabic title — owner decision" },
    { item_en: "Three high-similarity duplicate pairs U75/U92 (0.900911), U61/U76 (0.927884), U30/U69 (0.917706)", status: "retained_unmerged_function_notes_in_map", proposal: "differentiate / merge / cross-reference — academic comparison then owner decision" },
    { item_en: "PU-26-1..6 ratification", status: "drafts_developed_not_published", proposal: "ratify one-by-one, then merge each into units.json" },
    { item_en: "57 remaining generic-depth units", status: "tranche_1_of_12_done", proposal: "authorize future authoring tranches" },
    { item_en: "Misaligned generic boilerplate blocks", status: "kept_append_only_no_deletion", proposal: "owner decision on removal/replacement after depth tranches complete" },
    { item_en: "10 unmapped units (U1,2,3,6,18,35,36,44,58,72)", status: "documented_with_bilingual_reasons", proposal: "scope a future Public-Health/research-methods track" },
    { item_en: "Course-unit map surfacing in learner UI", status: "data_layer_only_this_batch", proposal: "owner decision on surfacing after specialist review" }
  ],
  human_gated_unchanged: [
    "Calculator stages 4-6", "PC-7 ratification", "AP banks review", "M4 specialist review", "P9c package execution"
  ],
  prev_links: {
    batch: "BATCH26",
    release: "V2.6.2-BATCH26",
    academic_review_p26_sha256: PINS.academic_review_p26,
    new_units_proposal_p26_sha256: PINS.new_units_proposal_p26,
    units_json_prestate_sha256: PINS.units_pre
  },
  sha_records: {
    units_json_prestate_sha256: PINS.units_pre,
    units_json_poststate_sha256: unitsSha,
    course_unit_map_p27_sha256: PINS.course_unit_map_p27,
    depth_audit_p27_sha256: PINS.depth_audit_p27,
    units_depth_content_p27_sha256: PINS.units_depth_content_p27,
    new_units_development_p27_sha256: PINS.new_units_development_p27,
    new_units_proposal_p26_untouched_sha256: PINS.new_units_proposal_p26,
    academic_review_p26_untouched_sha256: PINS.academic_review_p26
  }
};
const OUT = path.join(DATA, "academic-integration-p27.json");
const out = JSON.stringify(doc, null, 1) + "\n";
fs.writeFileSync(OUT, out);
console.log("wrote data/academic-integration-p27.json");
console.log("sha256: " + sha256(out));
console.log("summary: " + JSON.stringify(doc.summary));
