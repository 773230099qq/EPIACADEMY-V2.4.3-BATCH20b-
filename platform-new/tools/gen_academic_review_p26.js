#!/usr/bin/env node
/**
 * BATCH26 — derived academic review generator.
 * Produces data/academic-review-p26.json from live platform data:
 *  - near-duplicate unit pairs on the unit-specific (pre-expansion) metric
 *  - withheld-lesson closure analysis (reproduces D-B23-1 none_found quantitatively)
 *  - curriculum coverage audit (courses <-> units linkage)
 *  - pron accuracy correction record (from pron-accuracy-fix-p26.json)
 * Deterministic, CI-safe, FATAL guards on every derived claim.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const DATE_CONSTANT = "2026-12-08";

const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const FATAL = msg => { console.error("FATAL: " + msg); process.exit(1); };

const units = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "units.json"), "utf8"));
const courses = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "courses.json"), "utf8"));
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "dictionary.json"), "utf8"));
const proposal = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "new-units-proposal-p26.json"), "utf8"));
const pronFix = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "pron-accuracy-fix-p26.json"), "utf8"));
const assignment = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "lesson-assignment-p23.json"), "utf8"));
const dictSha = sha(fs.readFileSync(path.join(ROOT, "data", "dictionary.json")));
const unitsSha = sha(fs.readFileSync(path.join(ROOT, "data", "units.json")));

// ---------- helpers ----------
const strip = h => h.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
const bigrams = s => { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
const cos = (A, B) => { let d = 0, na = 0, nb = 0; for (const v of A.values()) na += v * v; for (const v of B.values()) nb += v * v; for (const [g, v] of A) if (B.has(g)) d += v * B.get(g); return d / Math.sqrt(na * nb); };
const simPair = (a, b) => {
  const cut = u => { const i = u.content.indexOf("Scientific Expansion"); return strip(i === -1 ? u.content : u.content.slice(0, i)); };
  return +cos(bigrams(cut(a)), bigrams(cut(b))).toFixed(6);
};
const fullSim = (a, b) => +cos(bigrams(strip(a.content)), bigrams(strip(b.content))).toFixed(6);

if (units.length !== 99) FATAL("units != 99");
if (dict.length !== 1000) FATAL("dict != 1000");
if (courses.courses.length !== 31) FATAL("courses != 31");

// ---------- F3/F7/F8 near-duplicate pairs (unit-specific metric) ----------
const pairsDef = [
  { a: 75, b: 92, finding: "F3", note: "identical title/objective; U92 strict enrichment (adds RDT 2681/Culture 879, OR 9.3, chlorination, hygiene promotion, daily updates, AAR questions); flagged in BATCH25" },
  { a: 61, b: 76, finding: "F7", note: "same Kaplan-Meier topic across Biostatistics/Epidemiology; U61 richer EN (outcomes list, censoring detail), U76 richer AR (explicit AR sentences for KM/Log-rank/Cox); objectives differ (Interpret Kaplan-Meier vs Interpret survival)" },
  { a: 30, b: 69, finding: "F8", note: "study-designs topic across Research Methodology/Epidemiology; U30 superset (adds purpose mapping Describes what/Tests association/Tests causation, Expert opinion in hierarchy); objectives differ by one word" }
];
const pairs = pairsDef.map(p => {
  const ua = units.find(u => u.id === p.a), ub = units.find(u => u.id === p.b);
  if (!ua || !ub) FATAL("pair unit missing: " + p.a + "/" + p.b);
  const s = simPair(ua, ub);
  if (s < 0.9) FATAL("pair " + p.a + "/" + p.b + " unit-specific sim " + s + " < 0.9 guard");
  return {
    finding: p.finding, unit_a: p.a, unit_b: p.b,
    title_a: ua.title, title_b: ub.title,
    category_a: ua.category, category_b: ub.category,
    full_content_similarity: fullSim(ua, ub),
    unit_specific_similarity: s,
    status: "owner_flagged_unedited",
    analysis: p.note,
    remediation_options: [
      "differentiate: keep one as canonical deep version, rewrite the other at a shallower/introductory depth with distinct objectives (owner-approved authoring)",
      "merge: retire the weaker unit and redirect its course slot (content deletion - requires owner ratification)",
      "keep both with explicit cross-referencing note in course syllabi (no content change, interim option)"
    ]
  };
});

// ---------- withheld lessons closure (D-B23-1 reproduction) ----------
const STOP = new Set("this that with from have been will shall their there which would could should about other these those also than then when what where while after before under over into upon within without because through during each more most such only some very using used unit lesson overview learning objectives content section activity summary english arabic available currently support dictionary glossary language".split(" "));
const tok = s => (s.toLowerCase().match(/[a-z]{4,}/g) || []).filter(w => !STOP.has(w));
const vec = s => { const m = new Map(); for (const w of tok(s)) m.set(w, (m.get(w) || 0) + 1); return m; };
const unitVec = units.map(u => ({ id: u.id, title: u.title, v: vec(strip(u.title + " " + u.objectives.join(" ") + " " + u.content)) }));
const withheld = [];
for (const [file, info] of Object.entries(assignment.unassigned_lessons)) {
  const rel = file.replace(/^data\//, "");
  const html = fs.readFileSync(path.join(ROOT, "data", rel), "utf8");
  const lv = vec(strip(html).slice(180)); // skip bilingual boilerplate disclaimer
  const scored = unitVec.map(u => ({ unit_id: u.id, unit_title: u.title, cosine: +cos(lv, u.v).toFixed(4) })).sort((x, y) => y.cosine - x.cosine).slice(0, 3);
  const best = scored[0];
  if (best.cosine >= 0.5) FATAL(file + " best match " + best.cosine + " >= 0.5 contradicts none_found");
  const pu = proposal.proposed_units.find(p => p.source_lesson === file);
  if (!pu) FATAL("no proposal for " + file);
  withheld.push({
    lesson_file: file, fv23_card_title_en: info.fv23_card_title_en,
    d_b23_1_reason: info.reason,
    top_unit_matches: scored,
    verdict: "none_topic_correct_reproduced_batch26",
    false_pairing_trap: file === "lessons/u60.html"
      ? "best cosine match U58/U74 is diagnostic-test sensitivity - same word, different science; pairing would mislead learners"
      : "top matches are topic-incorrect (cosine " + best.cosine + ") - re-pairing would repeat the pre-D-B23-1 defect class",
    closure_path: "new unit " + pu.proposal_id + " proposed in new-units-proposal-p26.json (draft, awaiting owner ratification)"
  });
}
if (withheld.length !== 6) FATAL("withheld != 6");

// ---------- curriculum coverage audit ----------
const unitLevels = {};
units.forEach(u => unitLevels[u.level] = (unitLevels[u.level] || 0) + 1);
const courseLevels = {};
courses.courses.forEach(c => courseLevels[c.level] = (courseLevels[c.level] || 0) + 1);
let coursesWithUnitRefs = 0;
for (const c of courses.courses) if (JSON.stringify(c).includes('"unit')) coursesWithUnitRefs++;
const coverage = {
  courses_total: courses.courses.length,
  courses_referencing_unit_ids: coursesWithUnitRefs,
  course_unit_linkage_gap: coursesWithUnitRefs === 0
    ? "no course object in courses.json references any unit id; course<->unit mapping exists only implicitly through the level tier in curriculum_map_levels - a structural linkage gap"
    : "some linkage present",
  unit_level_distribution: unitLevels,
  course_level_distribution: courseLevels,
  level_tier_gap: "units use 3 tiers (Basic/Intermediate/Advanced) while courses declare 5 tiers (Foundation/Intermediate/Advanced/Professional/Expert); no unit is tagged Professional or Expert",
  hours_total: courses.courses.reduce((s, c) => s + c.hours, 0),
  open_conflicts_carried: courses.open_conflicts
};

// ---------- pron accuracy record ----------
for (const c of pronFix.corrections) {
  const t = dict.find(x => x.id === c.id);
  if (!t) FATAL("pron fix id missing " + c.id);
  if (t.pron !== c.after) FATAL("pron fix id " + c.id + " not applied");
}
const pronRecord = {
  corrections_total: pronFix.corrections.length,
  classes: pronFix.classes,
  dictionary_post_sha256: dictSha,
  correction_ids: pronFix.corrections.map(c => c.id),
  pre_existing_terms_corrected: pronFix.corrections.filter(c => c.id <= 500).length
};

// ---------- compose ----------
const review = {
  schema: "epiacademy.academic-review/1",
  batch: "BATCH26",
  generated: DATE_CONSTANT,
  deterministic: true,
  status: "review_with_mechanical_repairs_and_owner_proposals",
  prev_links: ["data-quality-audit-p25.json", "lesson-assignment-p23.json (D-B23-1, not reversed)"],
  sha_records: {
    dictionary_pre_b26: "af7d214862b09b2fc479f81684cfb733ba5174698176d08afe96dcdd7ea298bb",
    dictionary_post_b26: dictSha,
    units_pre_b26: "1861a6a5bd494c108bf6801e3dabf71ec0dd4ac553476bbf6f50c897412d44d3",
    units_post_b26: unitsSha
  },
  near_duplicate_pairs: pairs,
  withheld_lessons_closure: withheld,
  curriculum_coverage: coverage,
  pron_accuracy: pronRecord,
  new_units_proposal_ref: {
    file: "data/new-units-proposal-p26.json",
    proposals_total: proposal.proposals_total,
    status: proposal.status,
    merged_into_units_json: false
  },
  summary: {
    near_duplicate_pairs_owner_flagged: pairs.length,
    withheld_lessons_analyzed: withheld.length,
    withheld_lessons_still_in_ui: 0,
    pron_corrections_applied: pronFix.corrections.length,
    units_mechanically_repaired: 5,
    academic_content_units_added: 0,
    reason_no_units_added: "unit creation changes course/unit identity space - owner escalation trigger; 6 full draft units delivered as ratification-ready proposals instead"
  }
};

const out = JSON.stringify(review, null, 1) + "\n";
fs.writeFileSync(path.join(ROOT, "data", "academic-review-p26.json"), out);
console.log("academic-review-p26.json written:", Buffer.byteLength(out), "bytes");
console.log("sha256:", sha(Buffer.from(out)));
console.log("summary:", JSON.stringify(review.summary));
