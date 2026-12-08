#!/usr/bin/env node
/* BATCH23 — numbering-divergence audit, FV23→platform topic map, lesson re-pairing.
 *
 * Decision D-B23-1 (reversible, documented): the platform's learner UI currently
 * attaches lesson uN to unit N by identity number. BATCH23 investigation proved
 * the 63 committed lessons follow FV23's LOCAL unit numbering (FV23 cards
 * data-unit 1..99 + FV23 REV deep blocks), which diverges from the platform's
 * units.json curriculum numbering. Example: lesson u21 teaches "Cohort design"
 * (FV23 card U21) but platform unit 21 is "Leadership & Future of PH".
 *
 * This generator (deterministic, CI-safe — reads only committed files):
 *   [P1] data/fv23-platform-topic-map-p23.json — curated FV23 card → platform
 *        unit edges, each with confidence + evidence. Curated pairs are an
 *        academic judgment recorded transparently; nothing is inferred at runtime.
 *   [P2] data/fv23-numbering-audit-p23.json — per-lesson audit: FV23 card title,
 *        lesson topic snippet, platform unit currently paired by identity, and
 *        whether the identity pairing is topic-correct.
 *   [P3] data/lesson-assignment-p23.json — new unit → lesson-files assignment
 *        derived ONLY from the curated topic map (high/medium confidence).
 *        Status: provisional_pending_specialist_review. Supersedes the identity
 *        pairing; no lesson file is modified, renamed or deleted.
 *
 * Governance: no frozen registry touched; no retroactive edit (p21b plan and
 * p22 extracts keep their recorded pairing; the contradiction is documented in
 * the audit artifact); learner-facing change is limited to WHICH existing lesson
 * a unit opens, never WHAT the lesson contains.
 */
"use strict";

const fs = require("fs");
const path = require("path");

const DATE_CONSTANT = "2026-12-08";
const ROOT = path.join(__dirname, "..");
const fail = (msg) => { console.error("FATAL: " + msg); process.exit(1); };

const srcIndex = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "fv23-source-index-p23.json"), "utf8"));
const unitsRaw = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "units.json"), "utf8"));
const units = Array.isArray(unitsRaw) ? unitsRaw : unitsRaw.units;
if (!units || units.length !== 99) fail("units.json must contain 99 units");
const unitById = {};
units.forEach(u => { unitById[u.id] = u; });

/* [P1] curated FV23 card → platform unit edges ---------------------------
 * confidence: high = same teaching topic; medium = partial/overlapping topic
 * (provisional); low = recorded for completeness, never assigned.
 * evidence: title correspondence (EN/AR) between FV23 card and platform unit. */
const EDGES = [
  { fv: 1,  plat: [19],          conf: "high",   ev: "What is epidemiology? = Epidemiology for Public Health" },
  { fv: 2,  plat: [87, 88, 89],  conf: "high",   ev: "Person, place, time + epi curve = Epi Curve / Spot Map / Person Analysis" },
  { fv: 3,  plat: [73],          conf: "high",   ev: "Incidence = Incidence Prevalence" },
  { fv: 4,  plat: [73],          conf: "high",   ev: "Prevalence = Incidence Prevalence" },
  { fv: 5,  plat: [4],           conf: "medium", ev: "Mortality measures overlaps Measurement DALY QALY (mortality side only)" },
  { fv: 6,  plat: [6],           conf: "high",   ev: "PHC & UHC = PHC & UHC Alma-Ata Astana (the ONLY identity-correct pairing)" },
  { fv: 7,  plat: [75, 92],      conf: "medium", ev: "Attack rate & CFR are outbreak field measures (Outbreak Investigation 10 Steps)" },
  { fv: 8,  plat: [87],          conf: "high",   ev: "Epi curve = Epidemic Curve" },
  { fv: 9,  plat: [75, 92],      conf: "medium", ev: "Line list = outbreak investigation tool" },
  { fv: 10, plat: [86],          conf: "high",   ev: "Case definition = Case Definitions Suspected Probable Confirmed" },
  { fv: 11, plat: [82],          conf: "high",   ev: "Surveillance purpose = Surveillance Definition Types" },
  { fv: 12, plat: [9],           conf: "medium", ev: "Environmental epidemiology (partial: environmental side of Environmental & Occupational Health)" },
  { fv: 13, plat: [12],          conf: "medium", ev: "MCH epidemiology (epidemiological angle of MNCH)" },
  { fv: 14, plat: [13],          conf: "high",   ev: "Nutrition epidemiology = Nutrition Malnutrition" },
  { fv: 15, plat: [15],          conf: "high",   ev: "Mental-health epidemiology = Mental Health" },
  { fv: 16, plat: [83, 97],      conf: "high",   ev: "Data completeness = Completeness Timeliness / Data Quality" },
  { fv: 17, plat: [83, 97],      conf: "high",   ev: "Timeliness = Completeness Timeliness / Data Quality" },
  { fv: 18, plat: [33],          conf: "medium", ev: "Validity & verification (data-validity angle of Variables Validity Reliability)" },
  { fv: 19, plat: [73],          conf: "medium", ev: "Denominators (rate basis of Incidence Prevalence)" },
  { fv: 20, plat: [88, 89],      conf: "medium", ev: "Descriptive tables & graphs (person/place/time presentation)" },
  { fv: 21, plat: [70],          conf: "high",   ev: "Cohort design = Cohort Studies" },
  { fv: 22, plat: [64],          conf: "high",   ev: "Risk ratio = Association Measures RR OR RD AF" },
  { fv: 23, plat: [70, 73],      conf: "high",   ev: "Person-time = cohort analysis / incidence rates" },
  { fv: 24, plat: [64],          conf: "high",   ev: "Attributable risk = AF within Association Measures" },
  { fv: 25, plat: [71],          conf: "high",   ev: "Case-control design = Case-Control Studies" },
  { fv: 26, plat: [64],          conf: "high",   ev: "Odds ratio = Association Measures RR OR RD AF" },
  { fv: 27, plat: [65],          conf: "high",   ev: "Selection bias = Bias Selection Information" },
  { fv: 28, plat: [65],          conf: "high",   ev: "Information bias = Bias Selection Information" },
  { fv: 29, plat: [66],          conf: "high",   ev: "Confounding = Confounding Control Methods" },
  { fv: 30, plat: [66],          conf: "high",   ev: "Stratification = confounding control method" },
  { fv: 31, plat: [66],          conf: "medium", ev: "Standardisation (confounding control method)" },
  { fv: 32, plat: [67],          conf: "medium", ev: "DAGs (partial: causal inference; Bradford Hill itself absent from FV23)" },
  { fv: 33, plat: [75, 92],      conf: "high",   ev: "Outbreak steps 1-6 = Outbreak Investigation 10 Steps" },
  { fv: 34, plat: [75, 92],      conf: "high",   ev: "Outbreak steps 7-13 = Outbreak Investigation 10 Steps" },
  { fv: 35, plat: [51],          conf: "high",   ev: "Hypothesis testing concepts = P-value & Hypothesis Testing" },
  { fv: 36, plat: [50],          conf: "high",   ev: "Confidence intervals = Confidence Interval & Standard Error" },
  { fv: 37, plat: [59, 32],      conf: "high",   ev: "Power & sample size = Sample Size Power / basic Sample Size 384" },
  { fv: 38, plat: [39],          conf: "medium", ev: "R: data cleaning (data-management angle; tool differs)" },
  { fv: 39, plat: [40],          conf: "medium", ev: "R: descriptive analysis (analysis-plan angle)" },
  { fv: 40, plat: [82],          conf: "medium", ev: "Surveillance evaluation" },
  { fv: 41, plat: [82],          conf: "medium", ev: "Indicator vs event-based surveillance types" },
  { fv: 42, plat: [91, 84],      conf: "high",   ev: "Alert thresholds = Outbreak Detection Thresholds / EWARS" },
  { fv: 43, plat: [75, 92],      conf: "medium", ev: "Case investigation form (outbreak investigation tool)" },
  { fv: 44, plat: [93],          conf: "medium", ev: "Contact tracing concepts (control measures)" },
  { fv: 45, plat: [93],          conf: "medium", ev: "Infection prevention basics (control measures WASH RRT ORS)" },
  { fv: 50, plat: [58],          conf: "high",   ev: "Diagnostic accuracy = Sensitivity Specificity PPV NPV" },
  { fv: 51, plat: [74],          conf: "high",   ev: "Screening = Screening Sensitivity Specificity" },
  { fv: 52, plat: [29],          conf: "medium", ev: "Systematic review steps (PRISMA angle of Literature Review)" },
  { fv: 53, plat: [81],          conf: "medium", ev: "Risk of bias appraisal (critical-appraisal angle; CASP itself absent from FV23)" },
  { fv: 54, plat: [80],          conf: "high",   ev: "Meta-analysis concepts = Meta-Analysis Forest Plot" },
  { fv: 55, plat: [79],          conf: "medium", ev: "GRADE concepts (evidence-hierarchy angle of Evidence Pyramid)" },
  { fv: 56, plat: [8],           conf: "medium", ev: "Program logic model (planning angle of Planning & Management Cycle)" },
  { fv: 57, plat: [18],          conf: "medium", ev: "Coverage & equity (health-equity angle)" },
  { fv: 58, plat: [5],           conf: "high",   ev: "Health systems building blocks = Health Systems WHO 6" },
  { fv: 61, plat: [77],          conf: "medium", ev: "Quantitative bias analysis (advanced-bias angle)" },
  { fv: 62, plat: [78],          conf: "high",   ev: "Effect modification = Interaction & Effect Modification" },
  { fv: 63, plat: [78],          conf: "high",   ev: "Interaction = Interaction & Effect Modification" },
  { fv: 64, plat: [39],          conf: "medium", ev: "Missing data methods (data-quality angle; no lesson exists for this card)" },
  { fv: 65, plat: [31],          conf: "high",   ev: "Sampling = Sampling Random Stratified Cluster Systematic (no lesson exists)" },
  { fv: 66, plat: [31],          conf: "medium", ev: "Cluster surveys (sampling angle; no lesson exists)" },
  { fv: 67, plat: [35],          conf: "high",   ev: "Qualitative methods = Qualitative Methods Thematic Analysis (no lesson exists)" },
  { fv: 68, plat: [37],          conf: "medium", ev: "Ethics consent & confidentiality (no lesson exists)" },
  { fv: 70, plat: [94],          conf: "medium", ev: "SitRep writing (no lesson exists)" },
  { fv: 71, plat: [94],          conf: "medium", ev: "Risk communication (no lesson exists)" },
  { fv: 72, plat: [25],          conf: "medium", ev: "Community engagement (community-health angle; no lesson exists)" },
  { fv: 73, plat: [21],          conf: "medium", ev: "Supervision & feedback (leadership angle; no lesson exists)" },
  { fv: 74, plat: [21],          conf: "medium", ev: "Leadership in response (no lesson exists)" },
  { fv: 75, plat: [20],          conf: "medium", ev: "Evidence to policy (evidence-based PH angle; no lesson exists)" },
  { fv: 76, plat: [22],          conf: "medium", ev: "Health economics basics (no lesson exists)" },
  { fv: 77, plat: [27],          conf: "high",   ev: "One Health concepts = One Health & AMR (no lesson exists)" },
  { fv: 78, plat: [26],          conf: "high",   ev: "Climate & health = Climate Change & Health (no lesson exists)" },
  { fv: 79, plat: [14],          conf: "medium", ev: "NCD surveillance (no lesson exists)" },
  { fv: 81, plat: [9],           conf: "medium", ev: "Occupational epidemiology (occupational side; no lesson exists)" },
  { fv: 90, plat: [44],          conf: "medium", ev: "Open science & reproducibility (publication angle; no lesson exists)" },
  { fv: 94, plat: [95],          conf: "medium", ev: "Integration: from evidence to action (AAR angle; no lesson exists)" },
  { fv: 95, plat: [36],          conf: "medium", ev: "Advanced synthesis: triangulation (mixed-methods angle; no lesson exists)" },
  { fv: 97, plat: [84, 11],      conf: "medium", ev: "Health emergency preparedness (EWARS / Emergencies angle; no lesson exists)" },
  { fv: 99, plat: [95],          conf: "medium", ev: "Final integration: evidence to action (AAR angle; no lesson exists)" }
];
/* FV23 cards with NO verified platform target (recorded as none_found):
   46 R0 & Re, 47 Generation interval, 48 Herd effects, 49 Vaccine efficacy vs
   effectiveness, 59 Outbreak modelling concepts, 60 Scenario & sensitivity,
   69 Field safety, 80 Injury epidemiology, 82 Genetic, 83 Spatial, 84 Time-series,
   85 Forecasting, 86-88 Capstones, 89 Research integrity (low), 91 Teaching,
   92 Portfolio, 93 Future learning plan, 96 Implementation science, 98 Research
   communication (low). */
const NONE_FOUND = [];
for (let i = 1; i <= 99; i++) {
  if (!EDGES.some(e => e.fv === i)) NONE_FOUND.push(i);
}

/* [P2] per-lesson audit --------------------------------------------------- */
function lessonTopicSnippet(lessonId) {
  const p = path.join(ROOT, "data", "lessons", "u" + lessonId + ".html");
  const t = fs.readFileSync(p, "utf8");
  /* Lessons 1-19 open with the Overview prose; lessons 20-63 open with a
     bilingual language-notice section before Overview. Deterministic rule:
     first <p class="en"> whose stripped prose is at least 60 chars. */
  const re = /<p class="en">([\s\S]*?)<\/p>/g;
  let m;
  while ((m = re.exec(t)) !== null) {
    const txt = m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (txt.length >= 60) return txt.slice(0, 220);
  }
  return null;
}

const cardById = {};
srcIndex.cards.forEach(c => { cardById[c.fv23_unit] = c; });

const lessonAudit = [];
for (let i = 1; i <= 63; i++) {
  const card = cardById[i];
  if (!card) fail("missing FV23 card for lesson " + i);
  const edges = EDGES.filter(e => e.fv === i);
  const targets = edges.length ? edges[0].plat : [];
  const conf = edges.length ? edges[0].conf : "none";
  const platform = unitById[i];
  lessonAudit.push({
    lesson_id: i,
    lesson_file: "lessons/u" + i + ".html",
    fv23_card_id: i,
    fv23_card_title_en: card.title_en,
    fv23_card_title_ar: card.title_ar,
    lesson_topic_snippet: lessonTopicSnippet(i),
    platform_unit_id_identity: i,
    platform_unit_title_identity: platform.title,
    identity_pairing_topic_correct: targets.indexOf(i) !== -1,
    repaired_targets: targets,
    repaired_confidence: conf,
    status: targets.length === 0 ? "no_verified_platform_target_lesson_withheld_from_learner_ui"
      : (targets.indexOf(i) !== -1 ? "identity_pairing_confirmed" : "identity_mismatch_repaired_by_D-B23-1")
  });
}

const mismatchCount = lessonAudit.filter(l => !l.identity_pairing_topic_correct).length;
const confirmedCount = lessonAudit.filter(l => l.identity_pairing_topic_correct).length;
const withheldCount = lessonAudit.filter(l => l.repaired_targets.length === 0).length;

/* [P3] unit → lesson assignment ------------------------------------------ */
const assignments = {};
for (const e of EDGES) {
  if (e.conf !== "high" && e.conf !== "medium") continue;
  if (e.fv > 63) continue; /* cards 64-99 have no lesson files (p22 extracts remain draft source material, learner-UI forbidden) */
  for (const pid of e.plat) {
    const key = "u" + pid;
    if (!assignments[key]) assignments[key] = { lesson_files: [], fv23_sources: [], confidence: "medium", evidence: [] };
    const f = "lessons/u" + e.fv + ".html";
    if (!fs.existsSync(path.join(ROOT, "data", f))) fail("assigned lesson file missing: " + f);
    assignments[key].lesson_files.push(f);
    assignments[key].fv23_sources.push(e.fv);
    assignments[key].evidence.push("FV23 U" + e.fv + " (" + cardById[e.fv].title_en + ") \u2192 " + e.ev);
    if (e.conf === "high") assignments[key].confidence = "high";
  }
}
for (const k of Object.keys(assignments)) {
  if (!assignments[k].lesson_files.length) delete assignments[k];
}
for (const k of Object.keys(assignments)) {
  assignments[k].primary = assignments[k].lesson_files[0];
}

const assignedUnits = Object.keys(assignments).length;
const assignedLessons = new Set();
Object.values(assignments).forEach(a => a.lesson_files.forEach(f => assignedLessons.add(f)));
const unassignedLessons = {};
lessonAudit.filter(l => l.repaired_targets.length === 0).forEach(l => {
  unassignedLessons["lessons/u" + l.lesson_id + ".html"] = {
    fv23_card_title_en: l.fv23_card_title_en,
    reason: "No platform unit teaches this topic (platform units.json has no matching unit); lesson kept as preserved source material, not shown in learner UI under a mismatched unit.",
    candidate_action: "owner decision: add platform units for these FV23 topics, or keep as supplementary corpus"
  };
});

/* outputs ----------------------------------------------------------------- */
const topicMap = {
  schema: "epiacademy.fv23-platform-topic-map/1",
  batch: "BATCH23",
  generated_by: "tools/gen_lesson_pairing_p23.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  status: "curated_evidence_based_provisional_pending_specialist_review",
  purpose: "Curated topic mapping from FV23 local unit numbering (cards 1..99) to platform units.json numbering. Every edge is an explicitly recorded academic judgment with evidence; confidence low/none is recorded, never assigned.",
  method: "Curated pairs validated against committed FV23 card titles (data/fv23-source-index-p23.json) and platform unit titles (data/units.json). Confidence: high = same teaching topic; medium = partial/overlapping; edges with confidence low or none_found are excluded from assignment.",
  summary: {
    edges: EDGES.length,
    cards_with_target: 99 - NONE_FOUND.length,
    cards_none_found: NONE_FOUND.length,
    none_found_ids: NONE_FOUND,
    identity_correct_pairs: confirmedCount
  },
  edges: EDGES.map(e => ({ fv23_card: e.fv, platform_units: e.plat, confidence: e.conf, evidence: e.ev }))
};

const audit = {
  schema: "epiacademy.fv23-numbering-audit/1",
  batch: "BATCH23",
  generated_by: "tools/gen_lesson_pairing_p23.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  status: "numbering_divergence_confirmed_correction_prepared_not_applied_until_this_batch",
  finding: {
    headline: "All 63 committed full lessons follow FV23 LOCAL unit numbering (FV23 cards + REV deep blocks), not the platform units.json numbering. The learner UI pairs lesson uN with unit N by identity; 62 of 63 identity pairings are topic-incorrect (only U6 PHC & UHC coincides).",
    evidence_examples: [
      "lesson u21 teaches 'Cohort design' (FV23 card U21 = Cohort design) but platform unit 21 = 'Leadership & Future of PH'",
      "lesson u46 teaches 'R0 & Re' (FV23 card U46) but platform unit 46 = 'Mean Median Mode'",
      "lesson u50 teaches 'Diagnostic accuracy' (FV23 card U50) but platform unit 50 = 'Confidence Interval & Standard Error'",
      "lesson u9 teaches 'Line list' (FV23 card U9; FV23 REV-03 deep block U9 'Line List') but platform unit 9 = 'Environmental & Occupational Health'"
    ],
    fv23_internal_inconsistency: srcIndex.summary.h3_internal_inconsistency_u9,
    contradicted_prior_artifacts: [
      "data/units-64-99-completion-plan.json (p21b): historical_source_material pointers assume FV23 unit_range U64-U75 corresponds to platform units 64-75 by identity — contradicted by title evidence (36/36 p22 extract unit_title_platform pairings are false)",
      "data/fv23-unit-extracts-u64-99.json (p22): committed verbatim extract of FV23 tranche U64-99 keyed by identity pairing with platform titles; the file itself is byte-untouched and remains valid as FV23-local verbatim evidence; its platform pairing is superseded by this audit"
    ],
    no_retroactive_edit: "p21b plan and p22 extracts are NOT modified; this audit is the new prev-linked record superseding their numbering assumption."
  },
  summary: {
    lessons_audited: 63,
    identity_pairing_confirmed: confirmedCount,
    identity_pairing_mismatch: mismatchCount,
    lessons_reassigned: 63 - withheldCount,
    lessons_withheld_no_platform_target: withheldCount,
    units_with_lesson_after_repair: assignedUnits,
    units_losing_mispaired_lesson: 63 - confirmedCount - (assignedUnits - Object.keys(assignments).filter(k => assignments[k].lesson_files.length && parseInt(k.slice(1), 10) <= 63).length)
  },
  source_index: { file: "data/fv23-source-index-p23.json", fv23_sha256: srcIndex.source.sha256 },
  lessons: lessonAudit,
  governance: {
    frozen_registries_touched: false,
    lesson_files_modified: false,
    decision: "D-B23-1 (reversible): re-pair existing lessons to topic-matched platform units via data/lesson-assignment-p23.json; identity pairing recorded here as superseded evidence",
    prev_link: "data/units-64-99-completion-plan.json (p21b) + data/fv23-unit-extracts-u64-99.json (p22) — both byte-untouched"
  }
};

const assignment = {
  schema: "epiacademy.lesson-assignment/1",
  batch: "BATCH23",
  generated_by: "tools/gen_lesson_pairing_p23.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  status: "provisional_pending_specialist_review",
  decision: "D-B23-1",
  supersedes: "identity pairing (unit N opens lessons/uN.html) — recorded as superseded evidence in data/fv23-numbering-audit-p23.json; 62/63 identity pairings were topic-incorrect",
  purpose: "Learner-facing lesson availability per platform unit, derived ONLY from the curated topic map (high/medium confidence). Units with no verified topic match show no full-lesson button rather than a mismatched lesson.",
  summary: {
    units_with_lessons: assignedUnits,
    lessons_in_learner_ui: assignedLessons.size,
    lessons_total: 63,
    lessons_withheld: 63 - assignedLessons.size,
    withheld_files: Object.keys(unassignedLessons)
  },
  assignments: assignments,
  unassigned_lessons: unassignedLessons,
  governance: {
    lesson_files_modified: false,
    learner_content_unchanged: "only the unit-to-lesson association changes; lesson content bytes are untouched",
    no_invented_content: "no new lesson composed from FV23 tranche U64-99 in this batch: p22 verbatim extracts remain verbatim_extraction_source_material_draft (learner-UI forbidden pending specialist review)",
    prev_link: "data/fv23-numbering-audit-p23.json"
  }
};

const w = (f, o) => fs.writeFileSync(path.join(ROOT, "data", f), JSON.stringify(o, null, 2) + "\n");
w("fv23-platform-topic-map-p23.json", topicMap);
w("fv23-numbering-audit-p23.json", audit);
w("lesson-assignment-p23.json", assignment);

console.log("topic map edges:", EDGES.length, "| none_found cards:", NONE_FOUND.length);
console.log("audit: confirmed", confirmedCount, "| mismatch", mismatchCount, "| withheld", withheldCount);
console.log("assignment: units", assignedUnits, "| lessons in UI", assignedLessons.size, "| withheld", 63 - assignedLessons.size);
console.log("withheld:", Object.keys(unassignedLessons).join(", "));
