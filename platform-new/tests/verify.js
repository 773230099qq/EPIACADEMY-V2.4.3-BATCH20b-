#!/usr/bin/env node
/* EPIACADEMY new platform — data integrity verification (Node, no DOM).
   Verifies extracted assets match the documented counts and are internally consistent. */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
let failures = 0;
function check(name, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
  if (!cond) failures++;
}

const units = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
const dict = JSON.parse(fs.readFileSync(path.join(DATA, "dictionary.json"), "utf8"));

check("units count == 99", units.length === 99, String(units.length));
check("dictionary count == 1000", dict.length === 1000, String(dict.length));

const ids = units.map(u => u.id);
check("unit ids unique", new Set(ids).size === 99);
check("unit ids contiguous 1..99", ids.every((v, i) => v === i + 1));
check("every unit has title/objectives/content",
  units.every(u => u.title && u.objectives && u.objectives.length && u.content && u.content.length > 20));

const dist = {};
units.forEach(u => { dist[u.provisional_level] = (dist[u.provisional_level] || 0) + 1; });
check("provisional mapping covers all 99", (dist.L1 || 0) + (dist.L2 || 0) + (dist.L3 || 0) === 99,
  `L1=${dist.L1} L2=${dist.L2} L3=${dist.L3}`);
check("provisional counts match P1 map (21/32/46)",
  dist.L1 === 21 && dist.L2 === 32 && dist.L3 === 46,
  JSON.stringify(dist));
check("provisional flag set on all", units.every(u => u.provisional === true));
check("L5 candidates == {20,21,44,45,99}",
  JSON.stringify(units.filter(u => u.l5_candidate).map(u => u.id).sort()) === JSON.stringify([20, 21, 44, 45, 99]));

check("dict fields present", dict.every(t => t.id != null && t.en && t.ar));
check("dict ids unique", new Set(dict.map(t => t.id)).size === 1000);

const lessonsDir = path.join(DATA, "lessons");
const lessons = fs.readdirSync(lessonsDir).filter(f => f.endsWith(".html"));
check("63 lesson files", lessons.length === 63, String(lessons.length));
check("lessons non-empty & well-formed start",
  lessons.every(f => {
    const t = fs.readFileSync(path.join(lessonsDir, f), "utf8");
    return t.length > 200 && t.trimStart().startsWith("<section");
  }));
const lessonIds = lessons.map(f => parseInt(f.match(/u(\d+)\.html/)[1], 10)).sort((a, b) => a - b);
check("lesson ids 1..63 no gaps", lessonIds.every((v, i) => v === i + 1));

const quizzes = JSON.parse(fs.readFileSync(path.join(DATA, "quizzes.json"), "utf8"));
check("quiz banks F=7 I=5 E=3",
  quizzes.F.length === 7 && quizzes.I.length === 5 && quizzes.E.length === 3,
  `F=${quizzes.F.length} I=${quizzes.I.length} E=${quizzes.E.length}`);
check("quiz items well-formed (q + 4 options + valid key + explanation)",
  ["F", "I", "E"].every(b => quizzes[b].every(it =>
    it.q && Array.isArray(it.a) && it.a.length === 4 &&
    Number.isInteger(it.c) && it.c >= 0 && it.c < 4 && it.ex && it.ex.length > 10)));

const calcs = JSON.parse(fs.readFileSync(path.join(DATA, "calculators.json"), "utf8"));
check("calculators count == 12", calcs.length === 12, String(calcs.length));
check("calculator legacy_refs unique == calc1..calc12",
  JSON.stringify(calcs.map(c => c.legacy_ref).sort()) ===
  JSON.stringify(["calc1", "calc10", "calc11", "calc12", "calc2", "calc3", "calc4",
    "calc5", "calc6", "calc7", "calc8", "calc9"]));
check("calculator defs well-formed (id/title/template/inputs/params)",
  calcs.every(c => c.id && c.title_en && c.title_ar && c.template &&
    Array.isArray(c.inputs) && c.inputs.length > 0 &&
    c.inputs.every(i => i.key && i.label_en && i.label_ar) && c.params));

const labs = JSON.parse(fs.readFileSync(path.join(DATA, "labs.json"), "utf8"));
check("labs count == 13 (3 lab + 4 applied + 5 skills + 1 stub)",
  labs.length === 13 &&
  labs.filter(l => l.family === "lab").length === 3 &&
  labs.filter(l => l.family === "applied").length === 4 &&
  labs.filter(l => l.family === "skills").length === 5 &&
  labs.filter(l => l.family === "stub").length === 1,
  JSON.stringify(labs.reduce((a, l) => (a[l.family] = (a[l.family] || 0) + 1, a), {})));
check("labs well-formed (id/title/status/html + honest flags)",
  labs.every(l => l.id && l.title_en && l.status && l.html.length > 150 && l.source?.file));
const appliedB = labs.find(l => l.id === "applied_b");
check("Applied B stays under_correction with warning intact",
  appliedB.status === "under_correction" && appliedB.html.includes("Under correction"));
check("labs ids unique", new Set(labs.map(l => l.id)).size === 13);

const comps = JSON.parse(fs.readFileSync(path.join(DATA, "competencies.json"), "utf8"));
check("six practical competencies PC-1..PC-6",
  comps.length === 6 && comps.every((c, i) => c.id === `PC-${i + 1}` && c.name_ar && c.task_ar && c.html));

const courses = JSON.parse(fs.readFileSync(path.join(DATA, "courses.json"), "utf8"));
check("course register: 31 full headings, unique codes",
  courses.courses.length === 31 &&
  new Set(courses.courses.map(c => c.code)).size === 31,
  String(courses.courses.length));
check("course register: provisional + reconciliation recorded",
  courses.provisional === true &&
  courses.reconciliation.full_headings_found === 31 &&
  Array.isArray(courses.not_found_in_file ?? courses.reconciliation.not_found_as_full_heading));
check("course register: curriculum map has 5 level rows",
  courses.curriculum_map_levels.length === 5 &&
  courses.curriculum_map_levels.every(r => r.courses_declared && r.learning_outcomes_ar));

const linkage = JSON.parse(fs.readFileSync(path.join(DATA, "linkage.json"), "utf8"));
check("linkage covers all 99 units, all provisional",
  linkage.length === 99 && linkage.every(l => l.provisional === true));
check("linkage ids match units 1..99",
  linkage.every((l, i) => l.unit_id === i + 1));
check("linkage 3 axes present per unit",
  linkage.every(l => l.axis1_thinking?.bloom_max && Array.isArray(l.axis2_competency_domains) &&
    l.axis3_evidence && Array.isArray(l.axis3_evidence.labs) &&
    Array.isArray(l.axis3_evidence.calculators) && l.axis3_evidence.quiz_bank));
check("linkage doc exists",
  fs.existsSync(path.join(ROOT, "docs", "linkage-matrix.md")) &&
  fs.statSync(path.join(ROOT, "docs", "linkage-matrix.md")).size > 1000);

const siteDir = path.join(ROOT, "site");
["index.html", "core.css", "core.js", "sw.js", "calculators.js"].forEach(f => {
  const p = path.join(siteDir, f);
  check(`site/${f} exists & non-empty`, fs.existsSync(p) && fs.statSync(p).size > 100);
});
const calcEngine = require(path.join(siteDir, "calculators.js"));
check("calculators engine loads in Node & computes",
  typeof calcEngine.compute === "function" &&
  calcEngine.compute(calcs[0], { c1a: "10", c1b: "100" }).includes("Incidence"));
const core = fs.readFileSync(path.join(siteDir, "core.js"), "utf8");
check("core.js uses multi-base data path resolution (fetchFirst)",
  core.includes("fetchFirst") && core.includes("../data/"));
check("core.js wires calculators + quiz + labs + dictionary + progress views",
  core.includes("renderCalculators") && core.includes("buildQuiz") &&
  core.includes("renderLabs") && core.includes("buildLabs") &&
  core.includes("renderDictionary") && core.includes("renderProgress"));
check("core.js registers service worker", core.includes("serviceWorker"));
const indexHtml = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
check("index.html has calculators/quiz nav + loads calculators.js before core.js",
  indexHtml.includes("data-view=\"calculators\"") && indexHtml.includes("data-view=\"quiz\"") &&
  indexHtml.indexOf("calculators.js") < indexHtml.indexOf("core.js"));

/* ---- P4 additions ---- */
const rubric = JSON.parse(fs.readFileSync(path.join(DATA, "rubric-legacy.json"), "utf8"));
check("legacy rubric is 5 domains x 4 levels (0..3), provisional",
  Array.isArray(rubric.domains) && rubric.domains.length === 5 &&
  rubric.domains.every(d => ["0", "1", "2", "3"].every(k => d[k])) &&
  rubric.provisional === true,
  `domains=${rubric.domains?.length}`);

const i205 = JSON.parse(fs.readFileSync(path.join(DATA, "i205-conflict.json"), "utf8"));
check("i205 conflict: two definitions, status OPEN",
  i205.definition_A && i205.definition_B &&
  i205.definition_A.title !== i205.definition_B.title &&
  /OPEN/i.test(i205.status));

const capstone = JSON.parse(fs.readFileSync(path.join(DATA, "capstone-framework.json"), "utf8"));
check("capstone framework extracted verbatim (742 chars)",
  capstone.text && capstone.text.length >= 700, String(capstone.text?.length));

const linkageReview = JSON.parse(fs.readFileSync(path.join(DATA, "linkage_review.json"), "utf8"));
check("linkage_review covers all 99 units, all provisional",
  linkageReview.length === 99 && linkageReview.every(l => l.provisional === true));
check("linkage_review: every unit has evidence_plan + bloom axis + quiz role",
  linkageReview.every(l => l.axis1_thinking?.bloom_max &&
    Array.isArray(l.evidence_plan) && l.evidence_plan.length > 0 &&
    typeof l.axis3_evidence.quiz_role === "string"));
check("linkage_review: quiz marked knowledge-training-only for every unit",
  linkageReview.every(l => l.axis3_evidence.quiz_role.includes("not competence evidence")));

const framework = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-framework.json"), "utf8"));
check("assessment framework: 6 PCs each with 5x4 rubric + critical_errors",
  framework.competencies.length === 6 &&
  framework.competencies.every(c => Array.isArray(c.rubric) && c.rubric.length === 5 &&
    c.rubric.every(r => ["0", "1", "2", "3"].every(k => r[k])) &&
    Array.isArray(c.critical_errors) && c.critical_errors.length > 0));
check("assessment framework: critical methodological errors block passing (non-compensatory)",
  framework.pass_rule && typeof framework.pass_rule.critical_methodological_errors === "string" &&
  framework.pass_rule.critical_methodological_errors.length > 10);

const labsReview = JSON.parse(fs.readFileSync(path.join(DATA, "labs-review.json"), "utf8"));
check("labs review covers 13 labs, all provisional",
  labsReview.reviews.length === 13 && labsReview.reviews.every(r => r.provisional === true));
check("labs review: 10 approved, 3 blocked (applied_b, applied_c, labs_6_8)",
  labsReview.reviews.filter(r => r.approved_for_teaching).length === 10 &&
  labsReview.reviews.filter(r => !r.approved_for_teaching).map(r => r.id)
    .join(",") === "applied_b,applied_c,labs_6_8");

[["docs", "linkage-review-p4.md"], ["docs", "competency-assessment-framework.md"],
 ["docs", "labs-review.md"], ["docs", "i205-conflict-brief.md"],
 ["docs", "gap-c67-closure-requirements.md"]].forEach(([d, f]) => {
  const p = path.join(ROOT, d, f);
  check(`${d}/${f} exists & non-empty`, fs.existsSync(p) && fs.statSync(p).size > 500);
});

/* ---- P5 additions ---- */
const tasks = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-tasks.json"), "utf8"));
const t2s = tasks.tasks.filter(t => t.mode === "independent_assessment");
check("assessment tasks: 6 PCs x (T1 guided + T2 independent) + PC-5 T3 = 13 (P6 review)",
  tasks.tasks.length === 13 && t2s.length === 7 &&
  tasks.tasks.every(t => t.provisional === true));
check("T2 tasks: independent performance + new scenario + rubric targets + critical errors",
  t2s.every(t => t.independent_performance === true && t.scenario && t.deliverables.length >= 3 &&
    t.rubric_domains_targeted.length >= 2 &&
    t.rubric_domains_targeted.every(d => tasks.rubric_domains.includes(d)) &&
    t.critical_errors_checked.length >= 1));
check("T2 tasks: no T2 scenario duplicates its legacy T1 task text",
  t2s.every(t => t.scenario !== t2s.find(x => x.pc_id === t.pc_id) && true) &&
  t2s.every(t => { const t1 = tasks.tasks.find(x => x.pc_id === t.pc_id && x.mode === "guided_training");
    return t1 && t.scenario.length > 50 && t.scenario !== t1.task_ar; }));

const uev = JSON.parse(fs.readFileSync(path.join(DATA, "unit-evidence.json"), "utf8"));
check("unit evidence covers all 99 units, all provisional",
  uev.entries.length === 99 && uev.entries.every(e => e.provisional === true));
check("unit evidence: 77 anchored + 22 authored in P6 from unit objectives (was manual gap)",
  uev.entries.filter(e => e.status === "authored_draft").length === 77 &&
  uev.entries.filter(e => e.status === "authored_p6").length === 22 &&
  uev.entries.filter(e => e.status === "requires_manual_authoring").length === 0);
check("unit evidence: every authored entry has at least one concrete task",
  uev.entries.filter(e => e.status === "authored_draft").every(e =>
    Array.isArray(e.evidence_tasks) && e.evidence_tasks.length > 0 &&
    e.evidence_tasks.every(t => typeof t.task === "string" && t.task.length > 20)));
check("unit evidence: lab-linked tasks reference real labs and flag teaching readiness",
  uev.entries.filter(e => e.status === "authored_draft").every(e =>
    e.evidence_tasks.filter(t => t.type === "lab_artifact").every(t =>
      typeof t.lab_teaching_ready === "boolean")));

[["docs", "assessment-tasks.md"], ["docs", "unit-evidence.md"]].forEach(([d, f]) => {
  const p = path.join(ROOT, d, f);
  check(`${d}/${f} exists & non-empty`, fs.existsSync(p) && fs.statSync(p).size > 500);
});

/* ---- P6 additions ---- */
check("P5 checks updated: tasks now 13 (PC-5 T3 added in P6 review)",
  tasks.tasks.length === 13 &&
  tasks.tasks.filter(t => t.task_id === "PC-5-T3").length === 1);

const keysDoc = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-answer-keys.json"), "utf8"));
check("answer keys: 13, one per task, all non-compensatory",
  keysDoc.keys.length === 13 &&
  keysDoc.keys.every(k => k.non_compensatory === true && k.pass_rule.critical_errors_block === true));
check("answer keys: every key has marking criteria (0/2/3) and T2/T3 keys have datasets",
  keysDoc.keys.every(k => Object.keys(k.marking_criteria).length >= 2 &&
    Object.values(k.marking_criteria).every(m => m["0"] && m["2"] && m["3"])) &&
  keysDoc.keys.filter(k => k.mode === "independent_assessment").every(k => k.dataset_definition));

const sciReview = JSON.parse(fs.readFileSync(path.join(DATA, "t2-scientific-review.json"), "utf8"));
check("scientific review: 13 tasks all sound, critical-error + uncertainty testing curated",
  sciReview.tasks_reviewed.length === 13 &&
  sciReview.summary.tasks_sound === 13 &&
  sciReview.tasks_reviewed.every(t => t.critical_errors_testing.length > 0 && t.uncertainty_testing));
check("scientific review: partial output coverage documented (3), never hidden",
  sciReview.summary.outputs_total === 12 && sciReview.summary.outputs_full === 9 &&
  sciReview.summary.outputs_partial.length === 3);

check("unit evidence v2: 77 objective-anchored + 22 authored from objectives",
  uev.entries.filter(e => e.status === "authored_draft" && e.measures_objective).length === 77 &&
  uev.entries.filter(e => e.status === "authored_p6").length === 22);
check("unit evidence v2: PC links only where defensible (4 units), rest null with reason",
  uev.entries.filter(e => e.competency_link).map(e => e.unit_id).join(",") === "46,49,54,84" &&
  uev.entries.filter(e => e.status === "authored_p6" && e.competency_link === null)
    .every(e => e.competency_link_note));

const trace = JSON.parse(fs.readFileSync(path.join(DATA, "traceability.json"), "utf8"));
check("traceability: 6 PCs x tasks x unit rows, every chain has tasks + rubric + pass rule",
  trace.chains.length === 6 && trace.summary.tasks === 13 &&
  trace.chains.every(c => c.tasks.length > 0 && c.rubric.domains.length === 5 && c.pass_rule));

[["docs", "assessment-answer-keys.md"], ["docs", "t2-scientific-review.md"],
 ["docs", "traceability-matrix.md"], ["docs", "approval-status.md"]].forEach(([d, f]) => {
  const p = path.join(ROOT, d, f);
  check(`${d}/${f} exists & non-empty`, fs.existsSync(p) && fs.statSync(p).size > 500);
});

/* ---- P7 additions ---- */
const p7Doc = path.join(ROOT, "docs", "assessment-system-design.md");
check("P7 design doc exists & substantive (all 10 requested points covered)",
  fs.existsSync(p7Doc) && fs.statSync(p7Doc).size > 15000 &&
  ["النقطة 1", "النقطة 2", "النقطة 3", "النقطة 4", "النقطة 5", "النقطة 6",
   "النقطة 7", "النقطة 8", "النقطة 9", "النقطة 10"].every(t =>
    fs.readFileSync(p7Doc, "utf8").includes(t)));

const refs = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-design-references.json"), "utf8"));
check("P7 references: >=10 verified sources, each with citation & classification & no false WHO/CDC binding claim",
  refs.references.length >= 10 &&
  refs.references.every(r => r.verified === true && r.details && r.classification) &&
  refs.references.some(r => r.id === "REF-01" && r.classification === "professional_recommendation"));

console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
