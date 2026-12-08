/* P7b generator: builds the integrated curriculum matrix from existing data sources.
 * Reproducible: run `node tests/gen_curriculum_matrix_p7b.js` from platform-new/.
 * Reads only; writes data/curriculum-matrix-p7b.json. */
const fs = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "..", "data");
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8"));

const units = read("units.json");
const linkage = read("linkage_review.json");
const ue = read("unit-evidence.json");
const epa = read("epa-definitions.json");
const links = read("unit-links-decisions-p7b.json");
const calcAdd = read("calculators-p7b-additions.json");
const gi = read("gap-instruments-p7a.json");

const PC2EPA = {};
for (const e of epa.epas) for (const pc of e.primary_pcs) PC2EPA[pc] = PC2EPA[pc] || [], PC2EPA[pc].push(e.id);

const linkById = {};
for (const d of links.decisions) linkById[d.unit_id] = d;

const evById = {};
for (const en of ue.entries) evById[en.unit_id] = en;

const rows = [];
for (const u of units) {
  const lr = linkage.find((x) => x.unit_id === u.id) || {};
  const domains = lr.axis2_competency_domains || [];
  const ld = linkById[u.id];
  const ev = evById[u.id];

  let pcs, pc_basis;
  if (ld && ld.pc_link && ld.pc_link.startsWith("PC-") && !ld.pc_link.includes("proposed")) {
    pcs = [ld.pc_link];
    pc_basis = "p7b_unit_link_decision";
  } else if (ld && ld.pc_link && ld.pc_link.includes("proposed")) {
    pcs = ["PC-7 (proposed)"];
    pc_basis = "p7b_pending_PC7_ratification";
  } else if (domains.length > 0) {
    pcs = domains.map((d) => (typeof d === "string" ? d : d.competency));
    pc_basis = "p4_axis2_domains";
  } else {
    pcs = [];
    pc_basis = ld ? ld.final : "none";
  }

  const epas = [...new Set(pcs.filter((p) => PC2EPA[p.replace(" (proposed)", "")]).flatMap((p) => PC2EPA[p.replace(" (proposed)", "")]))];

  const bloom = lr.axis1_thinking ? lr.axis1_thinking.bloom_max : null;
  const verbs = lr.axis1_thinking ? lr.axis1_thinking.verbs_detected : null;

  rows.push({
    unit_id: u.id,
    title: u.title,
    academic_level: u.level,
    category: u.category,
    provisional_level: lr.provisional_level || u.provisional_level || null,
    bloom_max: bloom,
    verbs_detected: verbs,
    evidence_plan_present: !!(lr.evidence_plan && lr.evidence_plan.length > 0),
    unit_evidence_status: ev ? ev.status || "present" : null,
    pcs_final: pcs,
    pc_basis,
    epas,
    instrument: ld ? ld.instrument : null,
    instrument_fix: u.id === 55 ? "correlation calculator (P7b) replaces mismatched risk_ratio plan" : null,
    setting: ld ? ld.setting : null,
    status: ld ? ld.final : (domains.length ? "covered_in_p4" : "unlinked")
  });
}

const coverage = {
  total_units: rows.length,
  by_pc: {},
  by_level: {},
  unlinked_units: rows.filter((r) => r.pcs_final.length === 0).map((r) => r.unit_id),
  multi_pc_units_flagged: rows.filter((r) => r.pcs_final.length >= 3).map((r) => r.unit_id),
  pc7_proposed_units: rows.filter((r) => r.pc_basis === "p7b_pending_PC7_ratification").map((r) => r.unit_id)
};
for (const r of rows) {
  for (const p of r.pcs_final) coverage.by_pc[p] = (coverage.by_pc[p] || 0) + 1;
  coverage.by_level[r.academic_level] = (coverage.by_level[r.academic_level] || 0) + 1;
}

const out = {
  meta: {
    phase: "P7b",
    created: "2026-01-02",
    purpose_ar: "مصفوفة المنهج المتكاملة: كل وحدة من الـ99 بمستواها وتفكيرها وكفاءاتها النهائية وEPAs وأداتها وإعدادها.",
    reproducibility: "مولّدة بـ node tests/gen_curriculum_matrix_p7b.js من المصادر القائمة (units, linkage_review, unit-evidence, epa-definitions, unit-links-decisions-p7b) — قابلة لإعادة التشغيل.",
    rule_ar: "روابط PC-1..6 النهائية من قرار P7b حيث وُجد؛ وإلا مجالات P4؛ وإلا فارغة بصدق. EPAs مشتقة من الكفاءات عبر الربط الأساسي في epa-definitions.json.",
    sources_do_not_modify: ["units.json", "linkage_review.json", "unit-evidence.json", "epa-definitions.json"],
    status: "authored_p7b_pending_approval"
  },
  pc_to_epa_primary_map: PC2EPA,
  rows,
  coverage
};

fs.writeFileSync(path.join(DATA, "curriculum-matrix-p7b.json"), JSON.stringify(out, null, 2));
console.log("written:", rows.length, "rows");
console.log("coverage by_pc:", JSON.stringify(coverage.by_pc));
console.log("coverage by_level:", JSON.stringify(coverage.by_level));
console.log("unlinked:", coverage.unlinked_units.length, "pc7-pending:", coverage.pc7_proposed_units.length);
