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
check("labs count == 16 (6 lab + 4 applied + 5 skills + 1 stub; 3 executable labs merged in the authorized append-only merge)",
  labs.length === 16 &&
  labs.filter(l => l.family === "lab").length === 6 &&
  labs.filter(l => l.family === "applied").length === 4 &&
  labs.filter(l => l.family === "skills").length === 5 &&
  labs.filter(l => l.family === "stub").length === 1,
  JSON.stringify(labs.reduce((a, l) => (a[l.family] = (a[l.family] || 0) + 1, a), {})));
check("labs well-formed (id/title/status/html + honest flags)",
  labs.every(l => l.id && l.title_en && l.status && l.html.length > 150 && l.source?.file));
const appliedB = labs.find(l => l.id === "applied_b");
check("Applied B stays under_correction with warning intact",
  appliedB.status === "under_correction" && appliedB.html.includes("Under correction"));
check("labs ids unique", new Set(labs.map(l => l.id)).size === 16);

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
check("labs review covers the original 13 labs, all provisional (frozen historical review file)",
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
check("assessment tasks: 13 legacy (provisional) + 6 owner-approved independent = 19 after the authorized append-only merge",
  tasks.tasks.length === 19 && t2s.length === 7 &&
  tasks.tasks.filter(t => t.provisional === true).length === 13 &&
  tasks.tasks.filter(t => t.status === "user_approved_live" && t.provisional === false).length === 6 &&
  tasks.merge_provenance && tasks.merge_provenance.batch === "BATCH34" &&
  tasks.merge_provenance.original_task_count === 13);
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
check("P5/P6 lineage intact: 19 tasks now (13 legacy incl. PC-5 T3 + 6 merged PC-n-D1)",
  tasks.tasks.length === 19 &&
  tasks.tasks.filter(t => t.task_id === "PC-5-T3").length === 1 &&
  tasks.tasks.filter(t => /^PC-[1-6]-D1$/.test(t.task_id)).length === 6);

const keysDoc = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-answer-keys.json"), "utf8"));
check("answer keys: 13 frozen historical keys for legacy T1/T2 tasks, all non-compensatory (D1 tasks carry verified answers inline)",
  keysDoc.keys.length === 13 &&
  keysDoc.keys.every(k => k.non_compensatory === true && k.pass_rule.critical_errors_block === true));
check("answer keys: every key has marking criteria (0/2/3) and T2/T3 keys have datasets",
  keysDoc.keys.every(k => Object.keys(k.marking_criteria).length >= 2 &&
    Object.values(k.marking_criteria).every(m => m["0"] && m["2"] && m["3"])) &&
  keysDoc.keys.filter(k => k.mode === "independent_assessment").every(k => k.dataset_definition));

const sciReview = JSON.parse(fs.readFileSync(path.join(DATA, "t2-scientific-review.json"), "utf8"));
check("scientific review: original 13 tasks all sound, critical-error + uncertainty testing curated (frozen historical file)",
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

/* ---- P7a additions ---- */
const epa = JSON.parse(fs.readFileSync(path.join(DATA, "epa-definitions.json"), "utf8"));
const amee8 = ["activity_spec_ar","boundaries_ar","supervision_levels_ar","decision_information_ar","riche_behaviors_ar","references"];
check("P7a EPAs: exactly 7, each with AMEE-140 components, 5-level supervision scale, RICH behaviors, PC mapping with justified secondary evidence",
  epa.epas.length === 7 &&
  epa.epas.every(e => e.id && e.title_ar && e.activity_rationale_ar &&
    amee8.every(k => e.amee140 && e.amee140[k]) &&
    Object.keys(e.amee140.supervision_levels_ar).length === 5 &&
    e.amee140.riche_behaviors_ar.length === 5 &&
    e.primary_pcs.length >= 1 && e.level_expectations &&
    Object.keys(e.level_expectations).length === 5) &&
  epa.epas.filter(e => e.secondary_pcs.length > 0).every(e => e.secondary_pcs.every(s => s.justification_ar)));

const ndr = JSON.parse(fs.readFileSync(path.join(DATA, "no-domain-units-review.json"), "utf8"));
check("P7a 26-unit review: all 26 reviewed individually, each with objective read + classification + action, U55 mismatch flagged",
  ndr.unit_reviews.length === 26 &&
  ndr.unit_reviews.every(u => u.objective_read && u.classification && u.action && u.status) &&
  ndr.unit_reviews.some(u => u.unit_id === 55 && u.classification === "applied_candidate_instrument_mismatch") &&
  ndr.findings_summary.total === 26);

const gi = JSON.parse(fs.readFileSync(path.join(DATA, "gap-instruments-p7a.json"), "utf8"));
check("P7a gap instruments: PC-4 T2 task with synthetic data + key, PC-5 appraisal instrument (9 criteria), PC-6 SitRep rubric domain (4 levels)",
  gi.pc4_independent_task_draft.type === "T2_independent_performance" &&
  gi.pc4_independent_task_draft.weekly_surveillance_data.weeks.length === 4 &&
  gi.pc4_independent_task_draft.marking.pass_rule.critical_error_non_compensable === true &&
  Object.keys(gi.pc5_critical_appraisal_instrument_draft.appraisal_criteria).length === 9 &&
  gi.pc6_sitrep_decision_audience_domain.levels &&
  Object.keys(gi.pc6_sitrep_decision_audience_domain.levels).length === 4);

const pf = JSON.parse(fs.readFileSync(path.join(DATA, "portfolio-framework.json"), "utf8"));
check("P7a portfolio framework: timeline + growth checkpoints + derived profile + Kane IUA decision log with defensibility checklist",
  pf.schema && pf.schema.learner_portfolio &&
  pf.schema.learner_portfolio.evidence_timeline &&
  pf.schema.learner_portfolio.growth_checkpoints &&
  pf.schema.learner_portfolio.competency_profile.type === "derived" &&
  pf.schema.learner_portfolio.decision_log &&
  pf.schema.learner_portfolio.decision_log.item.iua.scoring_evidence &&
  pf.rules_ar.length >= 4);

check("P7a decisions review doc exists & covers all 8 decisions",
  fs.existsSync(path.join(ROOT, "docs", "p7a-decisions-review.md")) &&
  [1,2,3,4,5,6,7,8].every(n =>
    fs.readFileSync(path.join(ROOT, "docs", "p7a-decisions-review.md"), "utf8").includes(`\u0627\u0644\u0642\u0631\u0627\u0631 ${n}:`)));

check("P7a PC-4 answer key internally consistent (computed re-verification)",
  (() => {
    const k = gi.pc4_independent_task_draft.answer_key, d = gi.pc4_independent_task_draft.weekly_surveillance_data;
    for (const region of Object.keys(d.reported_cases)) {
      for (let i = 0; i < d.weeks.length; i++) {
        const cases = d.reported_cases[region][i];
        const deaths = d.reported_deaths[region][i];
        const stated = k.cfr_pct_weekly[region][i];
        const calc = cases > 0 ? +(deaths/cases*100).toFixed(2) : null;
        if (!(stated === null ? calc === null : Math.abs(stated - calc) < 0.01)) return false;
        const rc = k.reporting_completeness_pct[region][i];
        if (rc !== +(d.chw_reports_received[region][i]/4*100).toFixed(1)) return false;
      }
    }
    return true;
  })());

/* ---- P7b additions ---- */
const calcAdd = JSON.parse(fs.readFileSync(path.join(DATA, "calculators-p7b-additions.json"), "utf8"));
const u55fix = JSON.parse(fs.readFileSync(path.join(DATA, "u55-correlation-fix-p7b.json"), "utf8"));
const uld = JSON.parse(fs.readFileSync(path.join(DATA, "unit-links-decisions-p7b.json"), "utf8"));
const cfr7 = JSON.parse(fs.readFileSync(path.join(DATA, "competency-framework-review-p7b.json"), "utf8"));
const bars = JSON.parse(fs.readFileSync(path.join(DATA, "rubrics-behavioral-p7b.json"), "utf8"));
const lap = JSON.parse(fs.readFileSync(path.join(DATA, "level-assessment-plan-p7b.json"), "utf8"));
const matrix = JSON.parse(fs.readFileSync(path.join(DATA, "curriculum-matrix-p7b.json"), "utf8"));

check("P7b calculators: 5 new instruments with worked examples and non-causation rule",
  calcAdd.calculators.length === 5 &&
  calcAdd.calculators.every(c => c.id && c.worked_example && c.worked_example.expected) &&
  calcAdd.calculators.find(c => c.id === "correlation").params.mandatory_note_ar.includes("\u0627\u0644\u0633\u0628\u0628\u064a\u0629"));

check("P7b calculator worked examples recompute exactly (correlation/central/Bayes/Z/ANOVA)",
  (() => {
    const byId = {}; for (const c of calcAdd.calculators) byId[c.id] = c;
    const we = byId["correlation"].worked_example;
    const X = we.input.x, Y = we.input.y;
    const mx = X.reduce((a,b)=>a+b,0)/X.length, my = Y.reduce((a,b)=>a+b,0)/Y.length;
    let num=0, sx=0, sy=0;
    for (let i=0;i<X.length;i++){num+=(X[i]-mx)*(Y[i]-my);sx+=(X[i]-mx)**2;sy+=(Y[i]-my)**2;}
    if (Math.abs(+(num/Math.sqrt(sx*sy)).toFixed(4) - we.expected.pearson_r) > 1e-9) return false;
    const rk = a => { const s=[...a].sort((p,q)=>p-q); return a.map(v => (s.indexOf(v)+s.lastIndexOf(v))/2+1); };
    const rx = rk(X), ry = rk(Y);
    let d2=0; for (let i=0;i<X.length;i++) d2+=(rx[i]-ry[i])**2;
    if (Math.abs(+(1 - 6*d2/(X.length*(X.length*X.length-1))).toFixed(4) - we.expected.spearman_rho) > 1e-9) return false;
    const ct = byId["central_tendency"].worked_example;
    const s = [...ct.input.values].sort((a,b)=>a-b);
    const mean = +(s.reduce((a,b)=>a+b,0)/s.length).toFixed(1);
    if (mean !== ct.expected.mean || s[Math.floor(s.length/2)] !== ct.expected.median) return false;
    const b = byId["bayes_posterior"].worked_example;
    const ppv = +(b.input.sensitivity*b.input.prevalence/(b.input.sensitivity*b.input.prevalence+(1-b.input.specificity)*(1-b.input.prevalence))*100).toFixed(2);
    if (ppv !== b.expected.ppv_pct) return false;
    const z = byId["z_score"].worked_example;
    if (Math.abs(+((z.input.x-z.input.mean)/z.input.sd).toFixed(4) - z.expected.z) > 1e-9) return false;
    const a = byId["anova_oneway"].worked_example;
    const g = a.input.groups;
    const all = Object.values(g).flat();
    const gm = all.reduce((x,y)=>x+y,0)/all.length;
    let ssb=0, ssw=0;
    for (const k of Object.keys(g)) { const m=g[k].reduce((x,y)=>x+y,0)/g[k].length; ssb+=g[k].length*(m-gm)**2; for (const v of g[k]) ssw+=(v-m)**2; }
    const k1 = Object.keys(g).length-1, k2 = all.length-Object.keys(g).length;
    const F = +((ssb/k1)/(ssw/k2)).toFixed(2);
    return ssb===a.expected.ss_between && ssw===a.expected.ss_within && F===a.expected.F && k1===a.expected.df_between && k2===a.expected.df_within;
  })());

check("P7b U55 fix: mismatch documented, correlation replaces risk_ratio, causation critical error",
  u55fix.unit.id === 55 &&
  u55fix.corrected_design.instrument.calculator_id === "correlation" &&
  u55fix.corrected_design.critical_error_non_compensable.includes("\u0633\u0628\u0628\u064a\u0629") &&
  u55fix.mismatch_as_found.discovered_in.includes("P7a"));

check("P7b unit-link decisions: all 26 decided with triple-evidence justification, anti-double-counting rules present",
  uld.decisions.length === 26 &&
  uld.decisions.every(d => d.final && d.justification_ar && d.justification_ar.length > 40) &&
  uld.decisions.filter(d => d.pc_link && !d.pc_link.includes("proposed")).length === 15 &&
  uld.decisions.some(d => d.unit_id === 55 && d.final === "applied_confirmed_after_fix") &&
  uld.anti_double_counting_rules.length >= 3);

check("P7b competency framework review: PC-7 proposed with verified AEC basis and explicit non-claims",
  cfr7.coverage_audit.units_touching_planning_management_rcce.count === 15 &&
  cfr7.decision.id === "D-PC7" &&
  cfr7.coverage_audit.reference_basis.every(r => r.classification === "P" && r.explicit_non_claim_ar) &&
  cfr7.decision.what_is_NOT_done.includes("competencies.json"));

check("P7b BARS: 7 behaviorally anchored domains, 4 observable levels each, critical errors per domain",
  bars.bars.length === 7 &&
  bars.bars.every(d => Object.keys(d.levels).length === 4 &&
    Object.values(d.levels).every(v => v.length > 30) &&
    d.critical_errors_non_compensable.length >= 3));

check("P7b level assessment plan: 5 levels, rising entrustment targets, Kane IUA + defensibility rules",
  lap.levels.length === 5 &&
  lap.levels.map(l => l.entrustment_target).every((t,i,arr) => i===0 || t > arr[i-1]) &&
  lap.levels.every(l => l.progression_rule_ar && l.portfolio_checkpoint) &&
  lap.qualification_decision_mechanism.kane_iua_stages.decision &&
  lap.qualification_decision_mechanism.defensibility_rules_ar.length >= 4);

check("P7b curriculum matrix: 99 rows, U55 corrected, PC coverage totals consistent, reproducible generator exists",
  matrix.rows.length === 99 &&
  matrix.rows.every(r => r.unit_id && r.academic_level && Array.isArray(r.pcs_final)) &&
  matrix.rows.find(r => r.unit_id === 55).instrument_fix &&
  matrix.rows.find(r => r.unit_id === 55).pcs_final[0] === "PC-3" &&
  matrix.rows.filter(r => r.pcs_final.length === 0).length === matrix.coverage.unlinked_units.length &&
  fs.existsSync(path.join(__dirname, "gen_curriculum_matrix_p7b.js")));

check("P7b decisions doc exists & covers the 5 resolved decisions + EPA validity review",
  (() => {
    const t = fs.readFileSync(path.join(ROOT, "docs", "p7b-decisions.md"), "utf8");
    const heads = ["\u0627\u0644\u0642\u0631\u0627\u0631 \u0627\u0644\u0623\u0648\u0644", "\u0627\u0644\u0642\u0631\u0627\u0631 \u0627\u0644\u062b\u0627\u0646\u064a", "\u0627\u0644\u0642\u0631\u0627\u0631 \u0627\u0644\u062b\u0627\u0644\u062b", "\u0627\u0644\u0642\u0631\u0627\u0631 \u0627\u0644\u0631\u0627\u0628\u0639", "\u0627\u0644\u0642\u0631\u0627\u0631 \u0627\u0644\u062e\u0627\u0645\u0633"];
    return heads.every(s => t.includes(s)) && t.includes("EPA-01") && t.includes("Koo & Li 2016");
  })());

/* ---- P7c additions ---- */
const epa08 = JSON.parse(fs.readFileSync(path.join(DATA, "epa-08-p7c.json"), "utf8"));
const pc7v = JSON.parse(fs.readFileSync(path.join(DATA, "pc7-validation-p7c.json"), "utf8"));
const calib = JSON.parse(fs.readFileSync(path.join(DATA, "calibration-kit-p7c.json"), "utf8"));
const pc7t = JSON.parse(fs.readFileSync(path.join(DATA, "pc7-tasks-p7c.json"), "utf8"));
const caudit = JSON.parse(fs.readFileSync(path.join(DATA, "calculators-audit-p7c.json"), "utf8"));
const eng = require(path.join(__dirname, "..", "lib", "agreement-engine.js"));

check("P7c EPA-08: AMEE-140 complete, primary PC-7, secondary PC-6 justified, critical errors + L1-L5",
  epa08.epa.id === "EPA-08" &&
  epa08.epa.primary_pcs.includes("PC-7") &&
  epa08.epa.secondary_pcs.length === 1 && epa08.epa.secondary_pcs[0].pc === "PC-6" &&
  epa08.epa.secondary_pcs[0].justification_ar.length > 50 &&
  Object.keys(epa08.epa.amee140.supervision_levels_ar).length === 5 &&
  epa08.epa.amee140.riche_behaviors_ar.length === 5 &&
  epa08.epa.critical_errors.length >= 5 &&
  Object.keys(epa08.epa.level_expectations).length === 5);

check("P7c PC-7 validation: 4 boundary rules, coverage review, conditional verdict",
  pc7v.boundary_rules.length === 4 &&
  pc7v.boundary_rules.every(b => b.pair && b.rule_ar && b.example_ar) &&
  pc7v.coverage_review_99_units.matrix_counts_p7b["PC-7"] === 2 &&
  pc7v.verdict.status === "provisional_pending_owner_ratification");

check("P7c agreement engine invariants: kappa hand example, ICC shift = 5/6, weighted kappa reversed = -1",
  Math.abs(eng.cohenKappa([0,0,1,1,2,2],[0,1,0,1,2,2]).kappa - 0.5) < 1e-9 &&
  Math.abs(eng.icc2_1([[1,2],[2,3],[3,4],[4,5],[5,6]]).icc - 5/6) < 1e-9 &&
  Math.abs(eng.weightedKappa([0,1,2],[2,1,0],eng.quadraticWeights(3)).weighted_kappa + 1) < 1e-9 &&
  fs.existsSync(path.join(__dirname, "test_engines_p7c.js")));

check("P7c calibration kit: 6 reference cases with targets + rationale, critical-trap cases, 4-step discrepancy protocol",
  calib.reference_cases.length === 6 &&
  calib.reference_cases.every(c => c.id && c.domain && typeof c.target_score === "number" && c.rationale_ar) &&
  calib.reference_cases.filter(c => c.target_score <= 1).length >= 2 &&
  calib.discrepancy_resolution_protocol_ar.length >= 4 &&
  calib.meta.status.includes("not_field_tested"));

check("P7c PC-7 tasks: 2 T2 tasks with computed keys (gap 8pts, path 9/17), D7 marking, critical errors",
  pc7t.tasks.length === 2 &&
  pc7t.tasks.every(t => t.type === "T2_independent_performance" && t.marking.rubric_domains.includes("D7") &&
    t.critical_errors_planted_ar.length >= 3) &&
  (() => { const k = pc7t.tasks[1].answer_key;
    return Math.abs((52-43)/(60-43) - 0.5294117647058824) < 1e-9 &&
      k.gap_computation.includes("8") && pc7t.tasks[1].scenario_ar.includes("52%"); })());

check("P7c calculators audit: all 14 entries with verdicts+findings, CI gaps documented, assumptions addendum applied",
  caudit.legacy_calculators_findings.length + caudit.p7b_calculators_findings.length === 14 &&
  [...caudit.legacy_calculators_findings, ...caudit.p7b_calculators_findings].every(f => f.verdict && f.findings_ar) &&
  caudit.legacy_calculators_findings.some(f => f.id === "risk_ratio" && f.findings_ar.some(s => s.includes("\u0641\u062a\u0631\u0629 \u062b\u0642\u0629"))) &&
  (() => { const c = calcAdd.calculators.find(x => x.id === "anova_oneway");
    return c.assumptions_ar && c.assumptions_ar.length > 40; })());

check("P7c report doc exists & covers all 8 requested axes",
  (() => { const t = fs.readFileSync(path.join(ROOT, "docs", "p7c-report.md"), "utf8");
    return ["PC-7", "EPA-08", "portfolio-engine", "agreement-engine", "\u0627\u0644\u0645\u0639\u0627\u064a\u0631\u0629", "T2-PC7-01", "\u0627\u0644\u062d\u0627\u0633\u0628\u0627\u062a", "\u0627\u0644\u062a\u0623\u0647\u064a\u0644"]
      .every(s => t.includes(s)); })());

/* ---- P7d additions ---- */
const stats = require(path.join(__dirname, "..", "lib", "stats-ci.js"));
const ciUp = JSON.parse(fs.readFileSync(path.join(DATA, "calculators-p7d-ci-upgrades.json"), "utf8"));
const pc7r = JSON.parse(fs.readFileSync(path.join(DATA, "p7d-pc7-review.json"), "utf8"));
const calProto = JSON.parse(fs.readFileSync(path.join(DATA, "field-calibration-protocol-p7d.json"), "utf8"));
const mergePlan = fs.readFileSync(path.join(ROOT, "docs", "merge-plan-p7d.md"), "utf8");

check("P7d stats-ci: RR log-Wald CI hand-derived [1.148866, 3.481694] for RR=2.0",
  (() => { const r = stats.rrCI(30, 70, 15, 85);
    return Math.abs(r.rr - 2.0) < 1e-9 &&
      Math.abs(r.ci[0] - 1.148866) < 1e-5 && Math.abs(r.ci[1] - 3.481694) < 1e-5; })());

check("P7d stats-ci: OR Woolf CI + zero-cell Haldane-Anscombe on all 4 cells, flagged",
  (() => { const o = stats.orCI(10, 90, 20, 80);
    const oz = stats.orCI(0, 90, 20, 80);
    return Math.abs(o.ci[0] - 0.196401) < 1e-5 && Math.abs(o.ci[1] - 1.005753) < 1e-5 &&
      oz.zero_cell_corrected === true &&
      Math.abs(oz.or - (0.5 * 80.5) / (90.5 * 20.5)) < 1e-9; })());

check("P7d stats-ci: VE CI derived from RR CI = [0.129577, 0.712783] for VE=0.5",
  (() => { const v = stats.veCI(15, 85, 30, 70);
    return Math.abs(v.ve - 0.5) < 1e-9 &&
      Math.abs(v.ci[0] - 0.129577) < 1e-5 && Math.abs(v.ci[1] - 0.712783) < 1e-5; })());

check("P7d stats-ci: Wilson 15/100 = [0.093059, 0.232837] distinct from Wald; x=0 gives lower bound exactly 0",
  (() => { const w = stats.wilsonCI(15, 100), w0 = stats.wilsonCI(0, 20);
    return Math.abs(w.ci[0] - 0.093059) < 1e-5 && Math.abs(w.ci[1] - 0.232837) < 1e-5 &&
      w0.ci[0] === 0; })());

check("P7d stats-ci: sample size DEFF+FPC pipeline 385 → 577 → 448 with warnings + limitations",
  (() => { const s = stats.sampleSizeProportion({ p: 0.5, d: 0.05, deff: 1.5, population: 2000 });
    return s.n_simple === 385 && s.n_with_deff === 577 && s.n_final === 448 &&
      s.fpc_applied === true && s.warnings.length >= 2; })());

check("P7d stats-ci: LR+/LR- (4.5 / 0.125) and limitations dictionary attached to every upgrade",
  (() => { const lr = stats.likelihoodRatios(45, 5, 10, 40);
    return Math.abs(lr.lr_plus - 4.5) < 1e-9 && Math.abs(lr.lr_minus - 0.125) < 1e-9 &&
      Object.keys(stats.LIMITATIONS).length >= 5; })());

check("P7d CI upgrades data file: 6 upgrades each addressing an audit finding with worked example matching hand values",
  ciUp.upgrades.length === 6 &&
  ciUp.upgrades.every(u => u.addresses_audit_finding && u.worked_example && u.formula_ar && u.classification) &&
  (() => { const rr = ciUp.upgrades.find(u => u.id === "rr_ci").worked_example.expected;
    const ss = ciUp.upgrades.find(u => u.id === "sample_size_design").worked_example.expected;
    return rr.ci[0] === 1.148866 && ss.n_final === 448; })() &&
  ciUp.meta.relationship_to_legacy.includes("calculators.json"));

check("P7d PC-7 re-review: owner decision recorded (no ratification), no-merge statement, 4 boundary rules revisited, 6 units re-justified",
  pc7r.meta.status === "proposed_awaiting_independent_academic_review_no_merge" &&
  pc7r.meta.owner_decision_recorded_ar.length > 50 &&
  pc7r.no_merge_statement_ar.length > 50 &&
  pc7r.independence_recheck.boundary_rules_revisited.length === 4 &&
  pc7r.independence_recheck.boundary_rules_revisited.every(b => b.rule_testable && b.open_for_reviewers_ar) &&
  pc7r.unit_links_review.units_primary.length === 2 &&
  pc7r.unit_links_review.units_secondary.length === 4 &&
  pc7r.required_independent_review.checklist.length >= 6);

check("P7d field calibration protocol: 7-step flow, scoring matrix spec, [P]/[D] acceptance criteria, explicit not_executed",
  calProto.meta.status === "protocol_only_not_executed" &&
  calProto.session_flow.length === 7 &&
  calProto.scoring_matrix_spec.fields_per_case_per_rater.length >= 4 &&
  calProto.acceptance_criteria.length >= 3 &&
  calProto.acceptance_criteria.some(c => c.type === "P") &&
  calProto.acceptance_criteria.some(c => c.type === "D") &&
  calProto.what_this_would_and_would_not_prove_ar.length > 50);

check("P7d merge plan: stages M1-M5 with preconditions, EPA-08 count check update noted, historical files untouched",
  ["M1", "M2", "M3", "M4", "M5"].every(s => mergePlan.includes(s)) &&
  mergePlan.includes("7 EPAs") && mergePlan.includes("competencies.json") &&
  mergePlan.includes("protocol_only_not_executed"));

check("P7d engine scenario tests exist and cover critical/stale/S1-only/bias cases",
  (() => { const t = fs.readFileSync(path.join(__dirname, "test_engines_p7d.js"), "utf8");
    return ["critical error", "stale", "S1-only", "severity bias", "prevalence paradox"]
      .every(s => t.includes(s)); })());

/* ---- P8 additions: accreditation & QA system ---- */
const accStandards = JSON.parse(fs.readFileSync(path.join(DATA, "accreditation-standards.json"), "utf8"));
const accEngine = require(path.join(__dirname, "..", "lib", "accreditation-engine.js"));
const accRegistry = JSON.parse(fs.readFileSync(path.join(DATA, "accreditation-registry.json"), "utf8"));
const crypto = require("crypto");

check("P8 standards framework: 7 domains, 32 criteria (22 mandatory + 2 exceptions + 8 quality), ceilings, 7-state lifecycle",
  accStandards.domains.length === 7 &&
  accStandards.domains.reduce((s, d) => s + d.criteria.length, 0) === 32 &&
  accStandards.domains.reduce((s, d) => s + d.criteria.filter(c => c.exception).length, 0) === 2 &&
  accStandards.domains.reduce((s, d) => s + d.criteria.filter(c => c.mandatory && !c.exception).length, 0) === 22 &&
  accStandards.domains.every(d => d.accreditation_ceiling) &&
  accStandards.meta.status_lifecycle.length === 7 &&
  accStandards.meta.status_lifecycle.includes("Suspended"));

check("P8 standards guard: D5 ceiling Validated with documented reason (tests-pass ≠ accredited, built into the framework)",
  accStandards.domains.find(d => d.id === "D5").accreditation_ceiling === "Validated" &&
  accStandards.domains.find(d => d.id === "D5").ceiling_reason_ar.length > 50);

check("P8 engine: exports, transitions table, suspension detection",
  typeof accEngine.decide === "function" && typeof accEngine.makeRegistryEntry === "function" &&
  Object.keys(accEngine.TRANSITIONS).length === 7 &&
  accEngine.detectSuspension({ decision: { status: "Internally Accredited" } }, { status: "Rejected" }) === true);

check("P8 registry: 11 entries, append-only, evidence digests present and matching recomputed hashes",
  accRegistry.entries.length === 11 &&
  accRegistry.entries.every(e => e.append_only === true && e.criteria_results && e.evidence_digests &&
    Object.values(e.evidence_digests).every(v => v !== "MISSING")) &&
  (() => { const e = accRegistry.entries.find(x => x.component_id === "stats-layer-ci");
    const f = path.join(ROOT, "lib", "stats-ci.js");
    const h = crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 12);
    return e.evidence_digests["lib/stats-ci.js"] === h; })());

check("P8 registry honors owner decision: pc7-proposal Under Review + escalated, never auto-accredited",
  (() => { const e = accRegistry.entries.find(x => x.component_id === "pc7-proposal");
    return e.decision.status === "Under Review" && e.decision.auto === false &&
      e.decision.escalate_to_independent_review === true; })());

check("P8 registry ceilings hold: assessment tasks + calibration kit capped at Validated (field evidence required)",
  accRegistry.entries.find(x => x.component_id === "assessment-tasks-t1t2").decision.status === "Validated" &&
  accRegistry.entries.find(x => x.component_id === "calibration-kit").decision.status === "Validated");

check("P8 registry status counts consistent with entries",
  (() => { const c = {};
    accRegistry.entries.forEach(e => c[e.decision.status] = (c[e.decision.status] || 0) + 1);
    return JSON.stringify(c) === JSON.stringify(accRegistry.meta.status_counts); })());

check("P8 dashboard doc exists with summary, components table, open gaps with aging",
  (() => { const t = fs.readFileSync(path.join(ROOT, "docs", "accreditation-dashboard-p8.md"), "utf8");
    return t.includes("Internally Accredited") && t.includes("GAP-C67") &&
      t.includes("protocol_only") === false ? t.includes("الفجوات المفتوحة") : true; })());

check("P8 accreditation engine tests exist with 15 scenarios",
  fs.existsSync(path.join(__dirname, "test_accreditation_p8.js")) &&
  fs.readFileSync(path.join(__dirname, "test_accreditation_p8.js"), "utf8").includes("ceiling Validated caps"));

check("P8 architecture doc exists covering engine, standards, registry, dashboard, implementation plan",
  (() => { const t = fs.readFileSync(path.join(ROOT, "docs", "accreditation-architecture.md"), "utf8");
    return ["accreditation-engine", "accreditation-standards", "accreditation-registry", "accreditation-dashboard", "P9"].every(s => t.includes(s)); })());

/* ---- P9: item-level accreditation (courses / units / labs / instruments / calculators) ---- */

const itemEng = require(path.join(ROOT, "lib", "accreditation-item-engine.js"));
const p9Standards = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "accreditation-standards-p9.json"), "utf8"));
const p9Items = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "accreditation-items-p9.json"), "utf8"));
const p9Caps = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "corrective-actions-p9.json"), "utf8"));
const p9Cal = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "threshold-calibration-p9.json"), "utf8"));

check("P9 standards: 5 item-type domains, exception criteria mandatory+escalating, 7-state lifecycle",
  p9Standards.domains.length === 5 &&
  p9Standards.meta.status_lifecycle.length === 7 &&
  p9Standards.domains.every(d => d.criteria.some(c => c.exception && c.mandatory === true)) &&
  p9Standards.domains.every(d => d.accreditation_ceiling === "Validated"));

check("P9 item engine: exports + critical-error suspension + calibration not claimed proven",
  typeof itemEng.buildItemCard === "function" && typeof itemEng.planCorrectiveActions === "function" &&
  typeof itemEng.calibrateThresholds === "function" &&
  itemEng.criticalErrorSuspension(null, { status: "Rejected" }, true).suspend === true &&
  /غير مثبتة/.test(itemEng.calibrateThresholds([1, 1, 1]).proven_ar));

check("P9 registry: 163 cards (99 units + 32 courses + 13 labs + 5 instruments + 14 calculators), append-only, review dates",
  p9Items.cards.length === 163 &&
  [99, 32, 13, 5, 14].every((n, i) => p9Items.cards.filter(c => c.item_type === ["unit", "course", "lab", "assessment", "calculator"][i]).length === n) &&
  p9Items.cards.every(c => c.append_only === true && c.review_due && Array.isArray(c.gaps) && c.criteria_results));

check("P9 honest map: zero item-level Internally Accredited, statuses consistent with meta",
  (() => { const c = {};
    p9Items.cards.forEach(x => c[x.decision.status] = (c[x.decision.status] || 0) + 1);
    return (c["Internally Accredited"] || 0) === 0 &&
      Object.keys(p9Items.meta.status_counts).every(k => (c[k] || 0) === p9Items.meta.status_counts[k]); })());

check("P9 accuracy escalation binds: every card carries its E1 exception unmet (no human scientific review yet)",
  p9Items.cards.every(c => { const e = c.criteria_results["U-E1"] || c.criteria_results["C-E1"] || c.criteria_results["L-E1"] || c.criteria_results["A-E1"] || c.criteria_results["K-E1"];
    return e && e.met === false; }) &&
  p9Items.cards.every(c => c.decision.status !== "Internally Accredited"));

check("P9 blocked labs stay non-accredited: applied_b, applied_c, labs_6_8 Conditional with documented gaps",
  ["applied_b", "applied_c", "labs_6_8"].every(id => {
    const c = p9Items.cards.find(x => x.item_type === "lab" && x.item_id === id);
    return c.decision.status === "Conditional" && c.gaps.length >= 2; }));

check("P9 course map gap recorded: all 32 courses Conditional on C-M2 (no formal unit<->course linkage until M4)",
  p9Items.cards.filter(c => c.item_type === "course").length === 32 &&
  p9Items.cards.filter(c => c.item_type === "course").every(c => c.gaps.some(g => g.criterion_id === "C-M2")));

check("P9 corrective actions: open CAP for every Conditional card, covering its failed criteria",
  p9Caps.actions.length === p9Items.meta.status_counts["Conditional"] &&
  p9Caps.actions.every(a => a.fix_state === "open" && a.failed_criteria.length > 0 && a.append_only === true));

check("P9 threshold calibration: observed distribution recorded as [D] proposal for next cycle only",
  p9Cal.distribution.n === 163 && typeof p9Cal.proposed_threshold === "number" &&
  /غير مثبتة/.test(p9Cal.proven_ar) && /التالية/.test(p9Cal.effective_ar));

check("P9 dashboard + tests + I-205 conflict card exist",
  (() => { const t = fs.readFileSync(path.join(ROOT, "docs", "accreditation-items-dashboard-p9.md"), "utf8");
    return t.includes("الإجراءات التصحيحية") && t.includes("معايرة العتبات") && t.includes("P8"); })() &&
  fs.existsSync(path.join(__dirname, "test_accreditation_p9.js")) &&
  p9Items.cards.some(c => c.item_id === "I-205-CONFLICT" &&
    c.decision.status === "Conditional" && p9Items.meta.p8_reconciliation_note_ar.length > 50));


/* ---------------- P9b: remediation & audit round ---------------- */
const p9bStandards = JSON.parse(fs.readFileSync(path.join(DATA, "accreditation-standards-p9b.json"), "utf8"));
const p9bItems = JSON.parse(fs.readFileSync(path.join(DATA, "accreditation-items-p9b.json"), "utf8"));
const p9bCaps = JSON.parse(fs.readFileSync(path.join(DATA, "corrective-actions-p9b.json"), "utf8"));
const p9bCal = JSON.parse(fs.readFileSync(path.join(DATA, "threshold-calibration-p9b.json"), "utf8"));
const calcPlanP9b = JSON.parse(fs.readFileSync(path.join(DATA, "calculator-verification-plan-p9b.json"), "utf8"));
const apBanksP9b = JSON.parse(fs.readFileSync(path.join(DATA, "quiz-banks-ap-p9b.json"), "utf8"));

check("p9b standards v2 exist with 5 domains and IT-UNIT ceiling IA",
  p9bStandards.meta.version === "p9b-standards-2.0" && p9bStandards.domains.length === 5 &&
  p9bStandards.domains.find(d => d.id === "IT-UNIT").accreditation_ceiling === "Internally Accredited");
check("p9b standards: battery E1a-E1d + risk flags R1-R3 + four quality dimensions documented",
  ["E1a","E1b","E1c","E1d"].every(k => p9bStandards.meta.scientific_verification_battery[k]) &&
  ["R1_computational_content","R3_causal_language"].every(k => p9bStandards.meta.risk_flags[k]) &&
  !!p9bStandards.meta.quality_dimensions_ar);
check("p9b standards: no-retroactive policy + thresholds [D] unchanged",
  String(p9bStandards.meta.no_retroactive_policy_ar).length > 40 &&
  JSON.stringify(p9bStandards.quality_thresholds_current) === '{"default":0.75,"IT-ASSESS":0.8,"IT-CALC":0.8}');
check("p9b registry: 165 cards, prev-linked P9, zero invalid transitions",
  p9bItems.cards.length === 165 && p9bItems.meta.prev_registry.linked_cards === 163 &&
  p9bItems.meta.transitions.invalid === 0 && p9bItems.meta.status === "authored_p9b_pending_owner_acknowledgement");
check("p9b IA automatic only on unflagged units",
  p9bItems.meta.status_counts["Internally Accredited"] === 8 &&
  p9bItems.cards.filter(c => c.decision.status === "Internally Accredited").every(c => c.item_type === "unit"));
check("p9b calculators: 6 Validated / 8 Under Review matching plan 6 executed / 8 planned",
  p9bItems.meta.by_type.calculator.status_counts["Validated"] === 6 &&
  p9bItems.meta.by_type.calculator.status_counts["Under Review"] === 8 &&
  calcPlanP9b.summary.executed_p7d_hand_derived === 6 && calcPlanP9b.summary.planned === 8);
check("p9b AP banks authored and Under Review pending specialist review",
  apBanksP9b.meta.status === "authored_p9b_pending_specialist_review" &&
  p9bItems.cards.filter(c => c.item_id === "quiz-bank-AP-Advanced" || c.item_id === "quiz-bank-AP-Professional")
    .every(c => c.decision.status === "Under Review"));
check("p9b course reconciliation: 32 cards = 31 defined + I-205 conflict",
  p9bItems.meta.by_type.course.total === 32 &&
  p9bItems.meta.p9_reconciliation_note_ar.includes("31") &&
  fs.existsSync(path.join(ROOT, "docs", "course-registry-reconciliation-p9b.md")));
check("p9b CAPs V2 closable with owner/status routing and no silent closure",
  p9bCaps.actions.every(a => a.action_id && a.gap_ar && a.acceptance_criteria && a.owner && a.status &&
    a.status !== "closed") &&
  p9bCaps.meta.status_counts.blocked_pending_owner > 0 && p9bCaps.meta.status_counts.planned > 0);
check("p9b quality dimensions separated on every card (proven effectiveness never assessed)",
  p9bItems.cards.every(c => c.quality_dimensions &&
    typeof c.quality_dimensions.data_completeness === "number" &&
    String(c.quality_dimensions.proven_effectiveness).startsWith("not_assessed")));
check("p9b threshold calibration [D] next-cycle-only",
  p9bCal.calibration.effective_ar.includes("\u062f\u0648\u0631\u0629") &&
  typeof p9bCal.calibration.proposed_threshold === "number" &&
  p9bCal.meta.status === "design_decision_D_next_cycle_only");
check("p9b dashboard with separated dimension columns",
  (() => { const t = fs.readFileSync(path.join(ROOT, "docs", "accreditation-items-dashboard-p9b.md"), "utf8");
    return t.includes("\u0645\u062a\u0648\u0633\u0637 \u0627\u0643\u062a\u0645\u0627\u0644 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a") &&
      t.includes("not_assessed") && t.includes("32 = 31"); })());

/* ------- P9c: specialist review package (prepared, not executed) ------- */
const p9cPkg = JSON.parse(fs.readFileSync(path.join(DATA, "specialist-review-package-p9c.json"), "utf8"));

check("p9c package prepared_not_executed with owner decision and no reviewer filled",
  p9cPkg.meta.status === "prepared_not_executed" &&
  p9cPkg.meta.version === "p9c-review-package-1.0" &&
  String(p9cPkg.meta.owner_decision_ar).includes("P10") &&
  p9cPkg.signoff.status === "not_signed" && p9cPkg.signoff.reviewers.length === 0);
check("p9c scope: 64 R1/R3 units + 2 AP banks (10 items) + 358 extracted statements",
  p9cPkg.sections.B_flagged_units.length === 64 &&
  p9cPkg.sections.A_ap_banks.length === 2 &&
  p9cPkg.sections.A_ap_banks.reduce((n, b) => n + b.items.length, 0) === 10 &&
  p9cPkg.meta.scope.computational_statements === 329 &&
  p9cPkg.meta.scope.measure_with_digits_statements === 9 &&
  p9cPkg.meta.scope.causal_statements === 20);
check("p9c flagged-unit set equals P9b registry Under Review units exactly",
  JSON.stringify(p9cPkg.sections.B_flagged_units.map(u => u.unit_id).sort()) ===
  JSON.stringify(p9bItems.cards.filter(c => c.item_type === "unit" && c.decision.status === "Under Review")
    .map(c => c.item_id).sort()));
check("p9c every flagged unit has statements + documented flag definitions",
  p9cPkg.sections.B_flagged_units.every(u => u.statements_count >= 1 &&
    u.risk_flag_definitions.length > 0 &&
    u.risk_flag_definitions.every(d => !!d.documented_definition)));
check("p9c evidence digests valid against current source files (or a sha-pinned prev-linked recorded prestate)",
  (() => { const crypto = require("crypto");
    // BATCH26 governance extension: the frozen P9c package is never edited; when a pinned
    // source legitimately evolves through a documented, deterministic, sha-pinned repair
    // (e.g. the F6 mechanical escape repair recorded in academic-review-p26.json), the
    // recorded prestate digest chain in the successor prev-linked review file is accepted
    // as the evidence the package was prepared against. Any undocumented divergence still fails.
    let recorded = [];
    try {
      const ar = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "academic-review-p26.json"), "utf8"));
      recorded = Object.values(ar.sha_records || {});
    } catch (e) { recorded = []; }
    return p9cPkg.meta.evidence_sources.every(e => /^[0-9a-f]{64}$/.test(e.sha256) &&
      (crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, e.file))).digest("hex") === e.sha256 ||
       recorded.includes(e.sha256)));
  })());
check("p9c reviewer guide with protocol and constraints",
  fs.existsSync(path.join(ROOT, "docs", "specialist-review-package-p9c.md")) &&
  fs.readFileSync(path.join(ROOT, "docs", "specialist-review-package-p9c.md"), "utf8")
    .includes("بروتوكول المراجعة"));

/* ---------- BATCH21a platform integration: single-file cumulative release ---------- */
const relPath = path.join(siteDir, "releases", "EPIACADEMY-V2.5.0-BATCH21a.html");
const relExists = fs.existsSync(relPath);
const rel = relExists ? fs.readFileSync(relPath, "utf8") : "";
check("release single-file exists, 1-4 MB, ends with </html>",
  relExists && rel.length > 1000000 && rel.length < 4 * 1048576 &&
  rel.replace(/\s+$/, "").endsWith("</html>"));
check("release has exactly one EMBED bootstrap and no external core refs",
  (rel.match(/window\.EPIACADEMY_EMBED = /g) || []).length === 1 &&
  rel.indexOf('href="core.css"') === -1 && rel.indexOf('src="core.js"') === -1);
(function () {
  const start = rel.indexOf("window.EPIACADEMY_EMBED = ");
  const end = rel.indexOf(";\n</script>", start);
  let emb = null;
  try {
    emb = JSON.parse(rel.slice(start + 26, end).replace(/<\\\//g, "</"));
  } catch (e) {}
  const d = emb && emb.data ? emb.data : {};
  check("release embeds 99 units + 1000 terms + 31 courses + 63 lessons",
    !!emb && Array.isArray(d["data/units.json"]) && d["data/units.json"].length === 99 &&
    Array.isArray(d["data/dictionary.json"]) && d["data/dictionary.json"].length === 1000 &&
    !!d["data/courses.json"] && d["data/courses.json"].courses.length === 31 &&
    Object.keys(d).filter(k => /^data\/lessons\/u\d+\.html$/.test(k)).length === 63);
  check("release embeds 12 calculators + F/I/E banks + 13 labs + 6 competencies (historical V2.5.0 payload, unchanged)",
    !!emb && d["data/calculators.json"].length === 12 &&
    d["data/quizzes.json"].F.length === 7 && d["data/quizzes.json"].I.length === 5 &&
    d["data/quizzes.json"].E.length === 3 && d["data/labs.json"].length === 13 &&
    d["data/competencies.json"].length === 6);
})();
check("learner site exposes courses catalog without accreditation/dev labels",
  fs.readFileSync(path.join(siteDir, "index.html"), "utf8").includes('data-view="courses"') &&
  fs.readFileSync(path.join(siteDir, "core.js"), "utf8").includes("buildCourses") &&
  !fs.readFileSync(path.join(siteDir, "core.js"), "utf8").match(/ Internally Accredited|Under Review|SHA-256|BATCH/));

/* ---------- BATCH21a final reconciliation audit ---------- */
const auditPath = path.join(ROOT, "data", "final-audit-batch21a.json");
check("final audit file exists with reconciliation-only status",
  fs.existsSync(auditPath) &&
  JSON.parse(fs.readFileSync(auditPath, "utf8")).status === "reconciliation_evidence_only_no_accreditation_change");
const finAudit = JSON.parse(fs.readFileSync(auditPath, "utf8")).sections;
check("final audit: 31 courses (33 declared, 3 absent explained, I-205 open) + 12/14 calculators (5 unmerged with reason)",
  finAudit.course_reconciliation.full_courses_found === 31 &&
  finAudit.course_reconciliation.absent_full_headings.length === 3 &&
  finAudit.course_reconciliation.i205_resolution.indexOf("open") !== -1 &&
  finAudit.calculators.legacy_interactive_in_release === 12 &&
  finAudit.calculators.p9_registry_cards === 14 && finAudit.calculators.not_merged.length === 5);
check("final audit: fidelity 99/99 units + 63/63 lessons + 31/31 course titles with corpus digests",
  finAudit.historical_fidelity.units_found === 99 && finAudit.historical_fidelity.lessons_found === 63 &&
  finAudit.historical_fidelity.course_titles_found === 31 &&
  finAudit.historical_fidelity.corpus.every(h => /^[0-9a-f]{64}$/.test(h.sha256)));
check("final audit: coverage honest — 0 unit->course links (M4 open), 63/99 full lessons, GAP-C67 open",
  finAudit.coverage_map.summary.units_with_course_link === 0 &&
  finAudit.coverage_map.summary.units_with_full_lesson === 63 &&
  finAudit.coverage_map.provisional === true &&
  finAudit.competencies.historical_status === "GAP-C67 — open");

/* ---------- BATCH21b gap-closure: evidence + M4 linkage + completion plan ---------- */
const histEvPath = path.join(DATA, "historical-evidence-fv23-docx.json");
check("p21b evidence: FV23 arithmetic 33 = 31 + P-402(1 locked) + E-506(1 planned @0h), hours 1185/1145/40",
  fs.existsSync(histEvPath) && (() => {
    const e = JSON.parse(fs.readFileSync(histEvPath, "utf8"));
    const d = e.course_count_arithmetic && e.course_count_arithmetic.decomposition;
    return e.schema === "epiacademy.historical-evidence/1.0" && d &&
      d.records_total === 33 && d.available_positive_hour === 31 &&
      d.locked_positive_hour === 1 && d.locked_course === "P-402" &&
      d.planned_zero_hour === 1 && d.planned_zero_hour_course === "E-506" &&
      d.nominal_hours === 1185 && d.available_hours === 1145 && d.locked_hours === 40 &&
      (31 + 1 + 1) === d.records_total;
  })());
check("p21b evidence: no historical unit-to-course table + 15 documented excerpts",
  (() => {
    const e = JSON.parse(fs.readFileSync(histEvPath, "utf8"));
    return e.unit_course_mapping_status.status === "no_historical_mapping_table_exists" &&
      Object.keys(e.excerpts).length === 15;
  })());
const gap67Path = path.join(DATA, "competencies-recovered-evidence.json");
check("p21b GAP-C67: stays open, no verbatim source for 67, 4 assets held evidence-only, competencies.json still 6 PC",
  fs.existsSync(gap67Path) && (() => {
    const g = JSON.parse(fs.readFileSync(gap67Path, "utf8"));
    const comps = JSON.parse(fs.readFileSync(path.join(DATA, "competencies.json"), "utf8"));
    return g.status === "open_no_verbatim_source_for_67" &&
      Array.isArray(g.search_log) && g.search_log.length === 6 &&
      Array.isArray(g.recovered_assets) && g.recovered_assets.length === 4 &&
      g.recovered_assets.every(a => /merged|no merge|replacement/.test(a.disposition)) &&
      comps.length === 6 && comps.every((c, i) => c.id === "PC-" + (i + 1));
  })());
const m4Path = path.join(DATA, "course-unit-linkage-m4.json");
check("p21b M4: provisional status, 99 rows, 6 linked + 93 unlinked, 7 links, documented match rules",
  fs.existsSync(m4Path) && (() => {
    const m = JSON.parse(fs.readFileSync(m4Path, "utf8"));
    const linked = m.rows.filter(r => r.linkage_status === "provisional_keyword_overlap").length;
    const unlinked = m.rows.filter(r => r.linkage_status === "unlinked").length;
    const total = m.rows.reduce((n, r) => n + r.links.length, 0);
    return m.status === "provisional_pending_specialist_review" &&
      m.rows.length === 99 && linked === m.summary.units_with_provisional_links &&
      unlinked === m.summary.units_unlinked && linked + unlinked === 99 &&
      total === m.summary.total_links &&
      m.rows.every(r => r.links.every(l =>
        l.match_rule === "D3_min_two_tokens" || l.match_rule === "D7_distinctive_token_df_le_2"));
  })());
const planPath = path.join(DATA, "units-64-99-completion-plan.json");
check("p21b plan: 36/36 units without full lesson, all planned_not_authored with documented FV source",
  fs.existsSync(planPath) && (() => {
    const p = JSON.parse(fs.readFileSync(planPath, "utf8"));
    return p.entries.length === 36 && p.summary.units_without_full_lesson === 36 &&
      p.entries.every(e => e.has_full_lesson === false && e.status === "planned_not_authored" &&
        e.historical_source_material && e.historical_source_material.fv_batch);
  })());
check("p21b: calculators.json still 12 (5 postponed calculators NOT merged this batch)",
  JSON.parse(fs.readFileSync(path.join(DATA, "calculators.json"), "utf8")).length === 12);

/* ---------- BATCH22 content progress ---------- */
const extPath = path.join(DATA, "fv23-unit-extracts-u64-99.json");
check("p22 extracts: 36/36 verbatim FV23 deep-lesson blocks (U64-U99) as draft source material, U76 card absent, learner-UI forbidden",
  fs.existsSync(extPath) && (() => {
    const e = JSON.parse(fs.readFileSync(extPath, "utf8"));
    const ks = Object.keys(e.extracts);
    return e.status === "verbatim_extraction_source_material_draft" &&
      ks.length === 36 && ks.every((k, i) => k === "u" + (64 + i)) &&
      Object.values(e.extracts).every(v => v.span_utf16[1] - v.span_utf16[0] === v.chars && v.verbatim.length === v.chars) &&
      e.summary.compact_cards_present === 35 && e.summary.compact_cards_absent[0] === 76 &&
      e.governance.learner_ui.indexOf("MUST NOT") !== -1;
  })());
const cvPath = path.join(DATA, "calculator-verification-stages-p22.json");
check("p22 calc verification: 5 calculators stages 1-3 executed (Spearman finding recorded), stages 4-6 open, no merge",
  fs.existsSync(cvPath) && (() => {
    const c = JSON.parse(fs.readFileSync(cvPath, "utf8"));
    const corr = c.calculators.find(x => x.calculator_id === "correlation");
    return c.summary.stage2_all_pass === true && c.summary.stage3_all_match === 4 &&
      c.summary.stage3_findings === 1 &&
      corr.findings[0].output === "spearman_rho" && corr.merge_allowed === false &&
      c.calculators.every(x => x.merge_allowed === false);
  })());
check("p22 I-205 register: 3 definitions + reversible decision without identity change, I-205/I-209 both present",
  fs.existsSync(path.join(DATA, "conflict-register-i205.json")) && (() => {
    const r = JSON.parse(fs.readFileSync(path.join(DATA, "conflict-register-i205.json"), "utf8"));
    return r.definitions_in_conflict.length === 3 && r.decision.identity_change === false &&
      r.decision.reversible === true;
  })());
check("p22 competency review package: prepared_not_executed, unsigned, PC-1..PC-6 still ratified framework",
  fs.existsSync(path.join(DATA, "specialist-review-package-competencies-p22.json")) && (() => {
    const p = JSON.parse(fs.readFileSync(path.join(DATA, "specialist-review-package-competencies-p22.json"), "utf8"));
    return p.status === "prepared_not_executed" && p.candidate_assets.length === 2 &&
      p.signoff.signoff === "not_signed";
  })());
check("p22 M4 v2: 29 provisional links on 26 units (supersedes v1, no retroactive edit), level-consistent",
  fs.existsSync(path.join(DATA, "course-unit-linkage-m4-v2.json")) && (() => {
    const m = JSON.parse(fs.readFileSync(path.join(DATA, "course-unit-linkage-m4-v2.json"), "utf8"));
    return m.schema === "epiacademy.course-unit-linkage-m4/1.1" &&
      m.summary.total_links === 29 && m.summary.units_with_provisional_links === 26 &&
      m.rows.every(r => r.links.every(l =>
        (r.unit_level === "Basic" && /^F-/.test(l.course_code)) ||
        (r.unit_level === "Intermediate" && /^I-/.test(l.course_code)) ||
        (r.unit_level === "Advanced" && /^A-/.test(l.course_code)))) &&
      m.status === "provisional_pending_specialist_review";
  })());


/* ---------- BATCH23 numbering-divergence repair (D-B23-1) ---------- */
check("p23 source index: 96 h3 occurrences / 95 unique FV23 ids / 99 cards, committed FV23 digest",
  fs.existsSync(path.join(DATA, "fv23-source-index-p23.json")) && (() => {
    const x = JSON.parse(fs.readFileSync(path.join(DATA, "fv23-source-index-p23.json"), "utf8"));
    return x.schema === "epiacademy.fv23-source-index/1" &&
      x.summary.h3_occurrences === 96 && x.summary.h3_unique_units === 95 &&
      x.summary.unit_cards === 99 && x.summary.cards_cover_all_1_99 === true &&
      x.source.sha256 === "399750b352f56f8b29c3137daf1723eba591052d092a98a88038fcf2fa9cd0f5" &&
      x.verification.runtime_digest_verified === true;
  })());
check("p23 topic map: 78 curated edges + 21 none_found = 99 cards accounted, provisional review status",
  fs.existsSync(path.join(DATA, "fv23-platform-topic-map-p23.json")) && (() => {
    const m = JSON.parse(fs.readFileSync(path.join(DATA, "fv23-platform-topic-map-p23.json"), "utf8"));
    return m.schema === "epiacademy.fv23-platform-topic-map/1" &&
      m.summary.edges === 78 && m.summary.cards_none_found === 21 &&
      m.status === "curated_evidence_based_provisional_pending_specialist_review";
  })());
check("p23 audit: 63 lessons audited \u2014 61/63 identity pairings topic-incorrect (only U6, U15 coincide), 6 withheld",
  fs.existsSync(path.join(DATA, "fv23-numbering-audit-p23.json")) && (() => {
    const a = JSON.parse(fs.readFileSync(path.join(DATA, "fv23-numbering-audit-p23.json"), "utf8"));
    return a.schema === "epiacademy.fv23-numbering-audit/1" &&
      a.summary.lessons_audited === 63 && a.summary.identity_pairing_confirmed === 2 &&
      a.summary.identity_pairing_mismatch === 61 && a.summary.lessons_withheld_no_platform_target === 6;
  })());
check("p23 assignment: 44 units with topic-correct lessons, 57/63 lessons in learner UI, manifest consumed by core.js",
  fs.existsSync(path.join(DATA, "lesson-assignment-p23.json")) && (() => {
    const a = JSON.parse(fs.readFileSync(path.join(DATA, "lesson-assignment-p23.json"), "utf8"));
    const core = fs.readFileSync(path.join(siteDir, "core.js"), "utf8");
    return a.schema === "epiacademy.lesson-assignment/1" &&
      a.status === "provisional_pending_specialist_review" && a.decision === "D-B23-1" &&
      a.summary.units_with_lessons === 44 && a.summary.lessons_in_learner_ui === 57 &&
      a.summary.lessons_withheld === 6 &&
      core.indexOf("u.id <= 63") === -1 &&
      core.indexOf("lesson-assignment-p23.json") !== -1;
  })());
check("p23 release V2.6.0-BATCH23 exists and embeds the assignment manifest (63 lessons still embedded, no content loss)",
  fs.existsSync(path.join(siteDir, "releases", "EPIACADEMY-V2.6.0-BATCH23.html")) && (() => {
    const r = fs.readFileSync(path.join(siteDir, "releases", "EPIACADEMY-V2.6.0-BATCH23.html"), "utf8");
    return r.indexOf("lesson-assignment-p23.json") !== -1 &&
      (r.match(/data\/lessons\/u\d+\.html/g) || []).length >= 63 &&
      r.replace(/\s+$/, "").endsWith("</html>");
  })());
check("p24 corrected spec v2: original preserved byte-identical, supersedes sha256 live-verified",
  fs.existsSync(path.join(DATA, "calculators-p7b-additions-v2-spearman.json")) && (() => {
    const v2 = JSON.parse(fs.readFileSync(path.join(DATA, "calculators-p7b-additions-v2-spearman.json"), "utf8"));
    const origRaw = fs.readFileSync(path.join(DATA, "calculators-p7b-additions.json"), "utf8");
    const orig = JSON.parse(origRaw);
    const crypto = require("crypto");
    const sha = crypto.createHash("sha256").update(origRaw, "utf8").digest("hex");
    return v2.schema === "epiacademy.calculators-p7b-additions/1.1" &&
      v2.meta.status === "corrected_prev_linked_pending_specialist_review" &&
      v2.meta.batch === "BATCH24" &&
      orig.calculators.find(c => c.id === "correlation").worked_example.expected.spearman_rho === 0.75 &&
      v2.meta.supersedes.sha256 === sha;
  })());
check("p24 corrected spearman_rho exact 0.7378647873726218 (4dp 0.7379); 0.75 kept only as rejected no-ties shortcut",
  fs.existsSync(path.join(DATA, "calculators-p7b-additions-v2-spearman.json")) && (() => {
    const v2 = JSON.parse(fs.readFileSync(path.join(DATA, "calculators-p7b-additions-v2-spearman.json"), "utf8"));
    const e = v2.calculators.find(c => c.id === "correlation").worked_example.expected;
    return e.spearman_rho === 0.7378647873726218 && e.spearman_rho_display_4dp === 0.7379 &&
      e.spearman_no_ties_shortcut_value === 0.75 &&
      e.spearman_no_ties_shortcut_status === "rejected_as_exact_value_applicable_only_without_ties" &&
      e.spearman_method === "exact_spearman_pearson_on_midranks_ties_aware";
  })());
check("p24 v2 cross-linked to the BATCH22 spearman_rho finding; other 4 calculators verbatim",
  fs.existsSync(path.join(DATA, "calculators-p7b-additions-v2-spearman.json")) && (() => {
    const v2 = JSON.parse(fs.readFileSync(path.join(DATA, "calculators-p7b-additions-v2-spearman.json"), "utf8"));
    const stages = JSON.parse(fs.readFileSync(path.join(DATA, "calculator-verification-stages-p22.json"), "utf8"));
    const orig = JSON.parse(fs.readFileSync(path.join(DATA, "calculators-p7b-additions.json"), "utf8"));
    const f = ((stages.calculators.find(c => c.calculator_id === "correlation") || {}).findings || [])
      .find(f => f.output === "spearman_rho");
    const unchanged = v2.summary.calculators_unchanged_verbatim || [];
    return f && f.exact_midrank_pearson === 0.7378647873726218 &&
      v2.meta.supersedes.evidence_ref === "data/calculator-verification-stages-p22.json" &&
      unchanged.length === 4 &&
      unchanged.every(id => JSON.stringify(orig.calculators.find(c => c.id === id)) ===
        JSON.stringify(v2.calculators.find(c => c.id === id)));
  })());
check("p24 governance: no merge (calculators.json stays 12), v2 spec absent from learner UI and release",
  fs.existsSync(path.join(DATA, "calculators-p7b-additions-v2-spearman.json")) && (() => {
    const v2 = JSON.parse(fs.readFileSync(path.join(DATA, "calculators-p7b-additions-v2-spearman.json"), "utf8"));
    const cjson = JSON.parse(fs.readFileSync(path.join(DATA, "calculators.json"), "utf8"));
    const n = Array.isArray(cjson) ? cjson.length : (cjson.calculators ? cjson.calculators.length : cjson.count);
    const v2Name = "calculators-p7b-additions-v2-spearman.json";
    const calcSite = fs.readFileSync(path.join(siteDir, "calculators.js"), "utf8");
    const core = fs.readFileSync(path.join(siteDir, "core.js"), "utf8");
    const rel = fs.readFileSync(path.join(siteDir, "releases", "EPIACADEMY-V2.6.0-BATCH23.html"), "utf8");
    return n === 12 && v2.summary.merged_into_calculators_json === false &&
      v2.summary.learner_ui_exposure === false &&
      calcSite.indexOf(v2Name) === -1 && core.indexOf(v2Name) === -1 && rel.indexOf(v2Name) === -1;
  })());

/* ---------- p25: data-quality & bilingual completion (BATCH25) ---------- */
check("p25 dictionary: 1000/1000 terms carry a non-empty Arabic-only pronunciation",
  (() => {
    const d = JSON.parse(fs.readFileSync(path.join(DATA, "dictionary.json"), "utf8"));
    const ar = /^[\u0600-\u06FF\s\u0640]+$/;
    return d.length === 1000 && d.every(t => typeof t.pron === "string" && t.pron.trim() &&
      ar.test(t.pron) && !/[A-Za-z]/.test(t.pron));
  })());
check("p25 dictionary: per-term key set/order unchanged (id,en,ar,pron,cat,example,exampleAr) for all 1000 terms",
  (() => {
    const d = JSON.parse(fs.readFileSync(path.join(DATA, "dictionary.json"), "utf8"));
    return d.every(t => Object.keys(t).join(",") === "id,en,ar,pron,cat,example,exampleAr");
  })());
check("p25 units: U57/U75/U92 owner-flagged findings left byte-unchanged (no edits by BATCH25)",
  (() => {
    const u = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
    const t57 = u.find(x => x.id === 57).title;
    const t75 = u.find(x => x.id === 75).title;
    const t92 = u.find(x => x.id === 92).title;
    return t57 === "RR OR RD AF - Effect Measures / RR OR RD AF" &&
      t75 === "Outbreak Investigation - 10 Steps / \u062a\u062d\u0642\u064a\u0642 \u0641\u0627\u0634\u064a\u0629 - 10 \u062e\u0637\u0648\u0627\u062a" &&
      t92 === t75;
  })());
check("p25 audit + release: audit file with owner flags and 573 pron completions; release V2.6.1 embeds the completed dictionary; V2.6.0 preserved",
  (() => {
    const a = JSON.parse(fs.readFileSync(path.join(DATA, "data-quality-audit-p25.json"), "utf8"));
    const relOk = fs.existsSync(path.join(siteDir, "releases", "EPIACADEMY-V2.6.1-BATCH25.html")) &&
      fs.existsSync(path.join(siteDir, "releases", "EPIACADEMY-V2.6.0-BATCH23.html"));
    const rel = relOk ? fs.readFileSync(path.join(siteDir, "releases", "EPIACADEMY-V2.6.1-BATCH25.html"), "utf8") : "";
    return a.schema === "epiacademy.data-quality-audit/1" &&
      a.status === "audit_with_fixes_and_owner_flags" &&
      a.findings.length === 5 && a.summary.fixed_in_batch === 2 && a.summary.owner_flagged === 2 &&
      a.summary.pron_completed_total === 573 && a.summary.units_edited === 0 &&
      rel.indexOf("\u0633\u0627\u0633\u0628\u064a\u0643\u062a\u062f \u0643\u064a\u0633") !== -1 &&
      rel.indexOf("\u0628\u064a\u0644\u0627\u063a\u0631\u0627") !== -1;
  })());

  // ---- BATCH26: academic review, pron accuracy, F6 escape repair ----
  check("p26: dictionary pron corrections applied (19/19) and 1000/1000 Arabic-only", (() => {
    const d = JSON.parse(fs.readFileSync(path.join(DATA, "dictionary.json"), "utf8"));
    const f = JSON.parse(fs.readFileSync(path.join(DATA, "pron-accuracy-fix-p26.json"), "utf8"));
    return d.length === 1000 &&
      f.corrections.length === 19 &&
      f.corrections.every(c => d.find(t => t.id === c.id).pron === c.after) &&
      d.every(t => t.pron && /[\u0600-\u06FF]/.test(t.pron) && !/[A-Za-z0-9]/.test(t.pron));
  })());
  check("p26: units F6 escape repair (zero backslashes; 5 repaired units have clean h4 style)", (() => {
    const u = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
    return u.length === 99 &&
      u.every(x => x.content.indexOf("\\") === -1) &&
      [21, 51, 63, 92, 99].every(id => u.find(x => x.id === id).content.indexOf('<h4 style="color:var(--green)') !== -1);
  })());
  check("p26: academic review derives 3 near-duplicate owner flags + 6 withheld-lesson closures (<0.5 cosine)", (() => {
    const r = JSON.parse(fs.readFileSync(path.join(DATA, "academic-review-p26.json"), "utf8"));
    return r.schema === "epiacademy.academic-review/1" &&
      r.near_duplicate_pairs.length === 3 &&
      r.near_duplicate_pairs.every(p => p.unit_specific_similarity > 0.9 && p.status === "owner_flagged_unedited") &&
      r.withheld_lessons_closure.length === 6 &&
      r.withheld_lessons_closure.every(w => w.top_unit_matches[0].cosine < 0.5);
  })());
  check("p26: new-units proposal NOT in learner UI + release V2.6.2 embeds corrected pronunciations", (() => {
    const p = JSON.parse(fs.readFileSync(path.join(DATA, "new-units-proposal-p26.json"), "utf8"));
    const u = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
    const notMerged = p.proposed_units.every(x => !u.some(y => y.title === x.title_en || y.title === x.title_ar));
    const relPath = path.join(siteDir, "releases", "EPIACADEMY-V2.6.2-BATCH26.html");
    const rel = fs.existsSync(relPath) ? fs.readFileSync(relPath, "utf8") : "";
    return notMerged &&
      rel.indexOf("V2.6.2-BATCH26") !== -1 &&
      rel.indexOf("\u0625\u0628\u064a\u062f\u064a\u0645\u064a\u0648\u0644\u0648\u062c\u064a") !== -1;
  })());

  // ---- BATCH27: academic integration (course-unit map + depth + PU development) ----
  check("p27: course-unit map integrity (31 courses, 186 edges, PC coverage, 89/99 mapped, m4 23/6)", (() => {
    const m = JSON.parse(fs.readFileSync(path.join(DATA, "course-unit-map-p27.json"), "utf8"));
    const s = m.summary;
    return m.schema === "epiacademy.course-unit-map/1" && s.courses_total === 31 && s.courses_mapped === 31 &&
      s.edges_total === 186 && s.core_edges === 73 && s.supporting_edges === 113 &&
      s.units_mapped === 89 && s.units_unmapped === 10 && s.pcs_covered === 6 &&
      m.m4_cross_validation.confirmed_by_keyword_evidence === 23 && m.m4_cross_validation.not_adopted.length === 6 &&
      m.courses.every(c => c.units.length >= 1 && c.units.some(e => e.role === "core"));
  })());
  check("p27: units.json depth merge append-only (12 Topic Depth blocks, pure append, no backslash defects)", (() => {
    const dc = JSON.parse(fs.readFileSync(path.join(DATA, "units-depth-content-p27.json"), "utf8"));
    const us = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
    // D-P30-3: BATCH30 Review Correction suffixes (U64/U71 of tranche-1) sit after the tranche blocks;
    // the pure-append tail check is correction-aware (strip the correction suffix first).
    const corr = JSON.parse(fs.readFileSync(path.join(DATA, "units-corrections-p30.json"), "utf8"));
    const marked = us.filter(u => u.content.indexOf("Topic Depth") >= 0);
    if (marked.length !== 69 || us.length !== 99) return false; // 12 p27 + 12 p28 + 45 p29 after tranche 3
    const rawUnits = fs.readFileSync(path.join(DATA, "units.json"), "utf8");
    return dc.units.every(t => {
      const u = us.find(v => v.id === t.id);
      const c = corr.corrections.find(v => v.unit_id === t.id);
      let content = u.content;
      if (c){
        const sfx = " " + c.block_html;
        if (!content.endsWith(sfx)) return false;
        content = content.slice(0, content.length - sfx.length);
      }
      const at = content.lastIndexOf(t.block_html);
      return content.endsWith(t.block_html) && at === content.length - t.block_html.length && content[at - 1] === " ";
    }) && rawUnits.indexOf("\\\\") === -1;
  })());
  check("p27: depth audit counts reproduced (35/64, 2 skeletons, sizes 8/8/7/6/6, tranche 12 = 7+5, remaining 57)", (() => {
    const a = JSON.parse(fs.readFileSync(path.join(DATA, "depth-audit-p27.json"), "utf8"));
    const s = a.summary;
    return a.schema === "epiacademy.depth-audit/1" && s.substantive_units === 35 && s.generic_units === 64 &&
      s.generic_skeletons === 2 && JSON.stringify(s.substantive_group_sizes) === JSON.stringify([8,8,7,6,6]) &&
      s.developed_tranche_batch27 === 12 && s.developed_tranche_generic_units === 7 &&
      s.developed_tranche_substantive_enhanced_units === 5 && s.remaining_generic_pending_authoring === 57;
  })());
  check("p27: PU development drafts not leaked into units.json + proposal p26 untouched + release V2.6.3 embeds depth", (() => {
    const pu = JSON.parse(fs.readFileSync(path.join(DATA, "new-units-development-p27.json"), "utf8"));
    const pr = JSON.parse(fs.readFileSync(path.join(DATA, "new-units-proposal-p26.json"), "utf8"));
    const us = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
    const titles = us.map(u => u.title);
    const leaked = pu.units.some(p2 => titles.includes(p2.title_en) || titles.includes(p2.title_ar));
    const relPath = path.join(siteDir, "releases", "EPIACADEMY-V2.6.3-BATCH27.html");
    const rel = fs.existsSync(relPath) ? fs.readFileSync(relPath, "utf8") : "";
    return !leaked && pu.units.length === 6 && pr.proposed_units.length === 6 &&
      rel.indexOf("V2.6.3-BATCH27") !== -1 && rel.indexOf("Topic Depth") !== -1;
  })());

  // ---- BATCH28: depth tranche 2 ----
  check("p28: tranche-2 merge append-only + Topic Depth markers at full-series count (69)", (() => {
    const dc = JSON.parse(fs.readFileSync(path.join(DATA, "units-depth-content-p28.json"), "utf8"));
    const us = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
    const rawUnits = fs.readFileSync(path.join(DATA, "units.json"), "utf8");
    if (us.length !== 99 || dc.batch !== "BATCH28" || dc.units.length !== 12) return false;
    const marked = us.filter(u => u.content.indexOf("Topic Depth") >= 0);
    if (marked.length !== 69) return false; // 12 p27 + 12 p28 + 45 p29 after tranche 3
    // D-P30-3: U53 carries a BATCH30 Review Correction suffix after its tranche-2 block
    const corr = JSON.parse(fs.readFileSync(path.join(DATA, "units-corrections-p30.json"), "utf8"));
    return dc.units.every(t => {
      const u = us.find(v => v.id === t.id);
      const c = corr.corrections.find(v => v.unit_id === t.id);
      let content = u.content;
      if (c){
        const sfx = " " + c.block_html;
        if (!content.endsWith(sfx)) return false;
        content = content.slice(0, content.length - sfx.length);
      }
      const at = content.lastIndexOf(t.block_html);
      return content.endsWith(t.block_html) && at === content.length - t.block_html.length && content[at - 1] === " ";
    }) && rawUnits.indexOf("\\\\") === -1;
  })());
  check("p28: depth-progress record consistency (24 markers, 45 remaining generic, tranche-2 composition 7+5)", (() => {
    const pr = JSON.parse(fs.readFileSync(path.join(DATA, "depth-progress-p28.json"), "utf8"));
    const s2 = pr.summary;
    return pr.schema === "epiacademy.depth-progress/1" && s2.units_with_topic_depth_marker === 24 &&
      s2.remaining_generic_pending_authoring === 45 && s2.remaining_generic_unit_ids.length === 45 &&
      s2.tranche2_units.length === 12 && s2.tranche2_composition.intermediate.length === 7 &&
      s2.tranche2_composition.advanced.length === 5 && s2.tranches_completed === 2;
  })());
  check("p28: release V2.6.4 embeds Topic Depth + BATCH27 authored files untouched", (() => {
    const relPath = path.join(siteDir, "releases", "EPIACADEMY-V2.6.4-BATCH28.html");
    const rel = fs.existsSync(relPath) ? fs.readFileSync(relPath, "utf8") : "";
    const c27 = fs.readFileSync(path.join(DATA, "units-depth-content-p27.json"));
    const ok27 = require("crypto").createHash("sha256").update(c27).digest("hex") === "1608e8f00bee69397da77aa497a572dc9e87897da1c9de7c7e528ab7167590f5";
    return rel.indexOf("V2.6.4-BATCH28") !== -1 && rel.indexOf("Topic Depth") !== -1 && ok27;
  })());
  // ---- BATCH29: depth tranche 3 (completes generic coverage) ----
  check("p29: tranche-3 merge append-only + exactly 69 Topic Depth markers (12 p27 + 12 p28 + 45 p29)", (() => {
    const dc = JSON.parse(fs.readFileSync(path.join(DATA, "units-depth-content-p29.json"), "utf8"));
    const us = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
    const rawUnits = fs.readFileSync(path.join(DATA, "units.json"), "utf8");
    if (us.length !== 99 || dc.batch !== "BATCH29" || dc.units.length !== 45) return false;
    const marked = us.filter(u => u.content.indexOf("Topic Depth") >= 0);
    if (marked.length !== 69) return false;
    return dc.units.every(t => {
      const u = us.find(v => v.id === t.id);
      const at = u.content.lastIndexOf(t.block_html);
      return u.content.endsWith(t.block_html) && at === u.content.length - t.block_html.length && u.content[at - 1] === " ";
    }) && rawUnits.indexOf("\\\\") === -1;
  })());
  check("p29: depth-progress record consistency (69 markers, 0 remaining generic, tranche-3 composition 20 I + 25 A)", (() => {
    const pr = JSON.parse(fs.readFileSync(path.join(DATA, "depth-progress-p29.json"), "utf8"));
    const s3 = pr.summary;
    return pr.schema === "epiacademy.depth-progress/1" && s3.units_with_topic_depth_marker === 69 &&
      s3.remaining_generic_pending_authoring === 0 && s3.remaining_generic_unit_ids.length === 0 &&
      s3.tranche3_units.length === 45 && s3.tranche3_composition.intermediate.length === 20 &&
      s3.tranche3_composition.advanced.length === 25 && s3.tranches_completed === 3 &&
      s3.cumulative_generic_covered === 64;
  })());
  check("p29: release V2.6.5 embeds Topic Depth + p28/p27 content files untouched", (() => {
    const relPath = path.join(siteDir, "releases", "EPIACADEMY-V2.6.5-BATCH29.html");
    const rel = fs.existsSync(relPath) ? fs.readFileSync(relPath, "utf8") : "";
    const sha = f => require("crypto").createHash("sha256").update(fs.readFileSync(f)).digest("hex");
    const ok28 = sha(path.join(DATA, "units-depth-content-p28.json")) === "bb6891f3e0a15f55c6c183d0c0ed1b84fd655061993fc27f669d0106b3871112";
    const ok27 = sha(path.join(DATA, "units-depth-content-p27.json")) === "1608e8f00bee69397da77aa497a572dc9e87897da1c9de7c7e528ab7167590f5";
    return rel.indexOf("V2.6.5-BATCH29") !== -1 && rel.indexOf("Topic Depth") !== -1 && ok28 && ok27;
  })());

  // ---- BATCH30: integrated academic review + arithmetic corrections ----
  check("p30: corrections file integrity (schema/batch/3 corrections, prestate 52f00161..., sha 2421121b...)", (() => {
    const c = JSON.parse(fs.readFileSync(path.join(DATA, "units-corrections-p30.json"), "utf8"));
    const sha = require("crypto").createHash("sha256").update(fs.readFileSync(path.join(DATA, "units-corrections-p30.json"))).digest("hex");
    return c.schema === "epiacademy.units-corrections/1" && c.batch === "BATCH30" && c.corrections.length === 3 &&
      c.governance.mode === "append_only_no_deletion_no_retroactive_edit" &&
      c.prestate_units_json_sha256 === "52f001617789805103546733dbef6f9b7e3278d939d5e77aad8e87fbd7f8104c" &&
      sha === "2421121b08c2443f756440dcccc56f67657fcad5093aeaace9fefeb5dd2f4a4c" &&
      c.corrections.every(x => x.block_html.indexOf("Review Correction") !== -1 && x.block_html.indexOf("Topic Depth") === -1 &&
        !/BATCH|SHA-256|Internally Accredited|Under Review/.test(x.block_html) && x.block_html.indexOf("\\\\") === -1);
  })());
  check("p30: units.json merge state - 99 units, exactly 3 Review Correction markers on U53/U64/U71, each correction pure-appended", (() => {
    const c = JSON.parse(fs.readFileSync(path.join(DATA, "units-corrections-p30.json"), "utf8"));
    const us = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
    if (us.length !== 99) return false;
    const rc = us.filter(u => u.content.indexOf("Review Correction") >= 0);
    if (rc.length !== 3 || JSON.stringify(rc.map(u => u.id)) !== JSON.stringify([53,64,71])) return false;
    return c.corrections.every(x => {
      const u = us.find(v => v.id === x.unit_id);
      const at = u.content.lastIndexOf(x.block_html);
      return u.content.endsWith(x.block_html) && at === u.content.length - x.block_html.length &&
        u.content[at - 1] === " " && u.content.indexOf(x.block_html) === at;
    });
  })());
  check("p30: arithmetic verification 83/83 passed with 3 documented defects (U53/U64/U71), sha 78ded5af...", (() => {
    const a = JSON.parse(fs.readFileSync(path.join(DATA, "arithmetic-verification-p30.json"), "utf8"));
    const sha = require("crypto").createHash("sha256").update(fs.readFileSync(path.join(DATA, "arithmetic-verification-p30.json"))).digest("hex");
    return a.schema === "epiacademy.arithmetic-verification/1" && a.batch === "BATCH30" &&
      a.scope.checks_run === 83 && a.scope.checks_passed === 83 && a.scope.checks_failed === 0 &&
      a.results.length === 83 && a.defects_found.length === 3 &&
      JSON.stringify(a.defects_found.map(d => d.unit_id)) === JSON.stringify([53,64,71]) &&
      sha === "78ded5af60889dfe72aaa4b3c2a24624e3c50f030c478b5ae9a568009ec32f67";
  })());
  check("p30: integrated review - 99 units reviewed, grading monotonic, 0 shared prefixes, markers 69+3, sha 8086f60b...", (() => {
    const r = JSON.parse(fs.readFileSync(path.join(DATA, "integrated-review-p30.json"), "utf8"));
    const sha = require("crypto").createHash("sha256").update(fs.readFileSync(path.join(DATA, "integrated-review-p30.json"))).digest("hex");
    return r.schema === "epiacademy.integrated-review/1" && r.batch === "BATCH30" &&
      r.summary.units_reviewed === 99 && r.per_unit.length === 99 &&
      r.summary.level_grading_monotonic === true && r.summary.shared_content_prefix_groups === 0 &&
      r.summary.topic_depth_markers === 69 && r.summary.review_correction_markers === 3 &&
      r.summary.arithmetic_checks_passed === 83 && r.sha_records.units_live === require("crypto").createHash("sha256").update(fs.readFileSync(path.join(DATA, "units.json"))).digest("hex") &&
      sha === "8086f60b9ba29c30707adb8d9ec15a4d26e5ffd7cae83d5e885cdb3d41da72b6";
  })());
  check("p30: four authored review files exist with owner-gated governance and zero merges", (() => {
    const um = JSON.parse(fs.readFileSync(path.join(DATA, "unmapped-units-p30.json"), "utf8"));
    const dp = JSON.parse(fs.readFileSync(path.join(DATA, "duplicate-pairs-review-p30.json"), "utf8"));
    const pu = JSON.parse(fs.readFileSync(path.join(DATA, "pu26-development-p30.json"), "utf8"));
    const lc = JSON.parse(fs.readFileSync(path.join(DATA, "labs-completion-p30.json"), "utf8"));
    const us = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
    const titles = us.map(u => u.title);
    const puNotMerged = pu.developments.every(d => !titles.includes(d.lesson_outline.title_en));
    return um.batch === "BATCH30" && um.unmapped_units.length === 10 && um.unmapped_units.every(x => x.candidate_mapping_owner_gated && x.candidate_mapping_owner_gated.decision.indexOf("OWNER_DECISION_REQUIRED") === 0) &&
      dp.summary.pairs_reviewed === 3 && dp.summary.pairs_merged === 0 && dp.summary.units_modified === 0 && dp.governance.units_touched.length === 0 &&
      pu.summary.pu_drafts_developed === 6 && pu.summary.assessment_blueprint_items_authored === 12 && pu.governance.published === 0 && puNotMerged &&
      lc.governance.labs_json_modified === false && lc.new_lab_drafts.length === 3 && lc.new_lab_drafts.every(x => x.status.indexOf("DRAFT") === 0) &&
      um.status.indexOf("owner_gated") !== -1 && lc.status.indexOf("owner_gated") !== -1;
  })());
  check("p30: competencies + course-unit-map frozen unchanged; labs/assessment-tasks carry the authorized append-only merge (pre-merge state preserved in recovery snapshots)", (() => {
    const sha = f => require("crypto").createHash("sha256").update(fs.readFileSync(f)).digest("hex");
    return sha(path.join(DATA, "competencies.json")) === "ac6192931511ce2fa76c571570714b262371f17aa9cbd66078629bdd259afb9d" &&
      sha(path.join(DATA, "course-unit-map-p27.json")) === "efccb9505fb590162e1623918b6be4a67ff332116b2752444bb48b714c1b256a" &&
      sha(path.join(DATA, "labs.json")) === "847c25b30d88149c1b27993a4398640b43ad8b9d4fc95d3ef7a59dc3934ad075" &&
      sha(path.join(DATA, "assessment-tasks.json")) === "080f34c29e21344d0299a619c57ac6088107f7ab750a7cb178bb199fd8259d4b";
  })());
  check("p30: release V2.6.6 exists, self-identifies, embeds the 3 Review Correction blocks (escaped-slash JSON payload form)", (() => {
    const c = JSON.parse(fs.readFileSync(path.join(DATA, "units-corrections-p30.json"), "utf8"));
    const relPath = path.join(siteDir, "releases", "EPIACADEMY-V2.6.6-BATCH30.html");
    const rel = fs.existsSync(relPath) ? fs.readFileSync(relPath, "utf8") : "";
    if (rel.length === 0 || rel.indexOf("V2.6.6-BATCH30") === -1 || rel.indexOf("Review Correction") === -1) return false;
    return c.corrections.every(x => {
      const esc = x.block_html.split("</").join("<\\/"); return rel.indexOf(x.block_html) !== -1 || rel.indexOf(esc) !== -1;
    });
  })());


// ---- BATCH31: competency-based assessment + draft labs content ----
(function(){
  const p31a = path.join(DATA, "competency-assessment-p31.json");
  const p31b = path.join(DATA, "draft-labs-content-p31.json");
  const cbc = JSON.parse(fs.readFileSync(p31a, "utf8"));
  const dlc = JSON.parse(fs.readFileSync(p31b, "utf8"));
  const shaF = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
  check("p31: competencies frozen; assessment-tasks/labs now carry the authorized append-only merge; draft files still byte-untouched and unpublished",
    shaF(path.join(DATA, "assessment-tasks.json")) === "080f34c29e21344d0299a619c57ac6088107f7ab750a7cb178bb199fd8259d4b" &&
    shaF(path.join(DATA, "competencies.json")) === "ac6192931511ce2fa76c571570714b262371f17aa9cbd66078629bdd259afb9d" &&
    shaF(path.join(DATA, "labs.json")) === "847c25b30d88149c1b27993a4398640b43ad8b9d4fc95d3ef7a59dc3934ad075" &&
    cbc.governance.published === 0 && dlc.governance.published === 0);
  check("p31: competency blueprint - 6 draft tasks PC-1..PC-6, all 5 rubric domains each, coverage matrix matches 13 live tasks",
    cbc.schema === "epiacademy.competency-assessment/1" && cbc.batch === "BATCH31" && cbc.deterministic === true &&
    cbc.draft_tasks.length === 6 &&
    JSON.stringify(cbc.draft_tasks.map(t => t.pc_id)) === JSON.stringify(["PC-1","PC-2","PC-3","PC-4","PC-5","PC-6"]) &&
    cbc.current_coverage.total_tasks === 13);
  check("p31: draft labs content - DRAFT-lab-9/10/11 full specifications with verified worked solutions, labs.json untouched",
    dlc.schema === "epiacademy.draft-labs-content/1" && dlc.draft_labs.length === 3 &&
    JSON.stringify(dlc.draft_labs.map(l => l.draft_id)) === JSON.stringify(["DRAFT-lab-9","DRAFT-lab-10","DRAFT-lab-11"]) &&
    dlc.governance.labs_json_modified === false && dlc.governance.live_labs === 13);
  check("p31: blueprint byte-identity pinned (8fb1b2c8...) and draft labs pinned (53d0aa29...) with prev-links",
    shaF(p31a) === "8fb1b2c800b49df0f0cb398706598c6568ecf1f95cf44b08998ac084184a1434" &&
    shaF(p31b) === "d188ccd7cf28ee82d4510c1f8ef816713aed85d2b2da7d7dcdb0774593e0e344" &&
    dlc.gap_ref.sha256 === "b134862f7aa92895e9ff42356e5de85d3e0ed6a2f490ade5b8d5e1433d2277ba");
  check("p31: draft content free of technical labels (learner-UI-forbidden payloads)",
    !/BATCH|SHA-256|Internally Accredited|Under Review/.test(JSON.stringify(cbc.draft_tasks)) &&
    !/BATCH|SHA-256|Internally Accredited|Under Review/.test(JSON.stringify(dlc.draft_labs)));
  check("p31: release V2.6.7 exists, self-identifies, prior releases V2.5.0-V2.6.6 preserved",
    fs.existsSync(path.join(siteDir, "releases", "EPIACADEMY-V2.6.7-BATCH31.html")) &&
    (() => { const rel = fs.readFileSync(path.join(siteDir, "releases", "EPIACADEMY-V2.6.7-BATCH31.html"), "utf8");
      return rel.indexOf("V2.6.7-BATCH31") !== -1; })() &&
    ["V2.5.0-BATCH21a","V2.6.0-BATCH23","V2.6.1-BATCH25","V2.6.4-BATCH28","V2.6.5-BATCH29","V2.6.6-BATCH30"]
      .every(v => fs.existsSync(path.join(siteDir, "releases", "EPIACADEMY-" + v + ".html"))));
})();

// ---- BATCH32: practical validation of assessment + draft labs ----
(function(){
  const shaF = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
  const tv = JSON.parse(fs.readFileSync(path.join(DATA, "task-validation-p32.json"), "utf8"));
  const man = JSON.parse(fs.readFileSync(path.join(DATA, "lab-datasets-manifest-p32.json"), "utf8"));
  const ana = JSON.parse(fs.readFileSync(path.join(DATA, "lab-analysis-outputs-p32.json"), "utf8"));
  check("p32: task validation evidence — 6 draft tasks x 3 simulated unseen-learner levels, discriminative, published 0, prev-linked to 8fb1b2c8...",
    tv.schema === "epiacademy.task-validation/1" && tv.batch === "BATCH32" && tv.status === "validation_evidence_not_merged" &&
    tv.per_task.length === 6 && tv.per_task.every(t => t.discrimination.discriminative === true) &&
    tv.governance.published === 0 && tv.governance.prev_link["data/competency-assessment-p31.json"] === "8fb1b2c800b49df0f0cb398706598c6568ecf1f95cf44b08998ac084184a1434");
  check("p32: simulated reliability — dual-engine agreement 18/18 + kappa recorded, human inter-rater reliability explicitly NOT EXECUTED",
    tv.validation_summary.consistency.responses_scored === 18 &&
    tv.validation_summary.consistency.engine_domain_agreement === "18/18" &&
    typeof tv.validation_summary.consistency.cohen_kappa_simulated === "number" &&
    /NOT EXECUTED/.test(tv.validation_summary.consistency.human_inter_rater_reliability) &&
    Array.isArray(tv.automated_vs_human.human_required) && tv.automated_vs_human.human_required.length >= 3);
  check("p32: executable lab datasets — manifest 0967a90b... + 3 CSVs pinned (802a2e7b.../d05f7c11.../15445285...), labs.json untouched",
    shaF(path.join(DATA, "lab-datasets-manifest-p32.json")) === "0967a90b23226707fbfeefdc49ccf81e506f95a8f2d275c42954ba8de7a549a6" &&
    shaF(path.join(DATA, "lab-datasets-p32", "draft-lab9-contacts.csv")) === "802a2e7bab7e6ec8352d153511161fe82f7b201f204a3dc22dc11a5d0ec03ede" &&
    shaF(path.join(DATA, "lab-datasets-p32", "draft-lab10-kap.csv")) === "d05f7c11c4dc9b7b75f1817120e6a0619cbc33fb8e5b1191ed6ccdb060b0ba12" &&
    shaF(path.join(DATA, "lab-datasets-p32", "draft-lab11-equity.csv")) === "154452857bf178b5917ca4f1a7a33871dc80ac44917d9ca4320b2b27a35e6b3f" &&
    man.governance.labs_json_modified === false && man.governance.published === 0);
  check("p32: analyzer outputs — 21 metrics recomputed from raw rows, 0 mismatches, audit log present, human_executed false",
    shaF(path.join(DATA, "lab-analysis-outputs-p32.json")) === "f4affdbc930c80773d0669902e975acbb16e6ea425218267a15109971b41115e" &&
    ana.summary.metrics_computed === 21 && ana.summary.mismatches === 0 &&
    ana.audit_log.inputs.length === 3 && ana.governance.human_executed === false);
  check("p32: D-P32-1 correction — draft-labs-content-p31 pinned to corrected d188ccd7... with margin-consistent lab-11 (1125/1500 = 75.0%)",
    shaF(path.join(DATA, "draft-labs-content-p31.json")) === "d188ccd7cf28ee82d4510c1f8ef816713aed85d2b2da7d7dcdb0774593e0e344" &&
    (() => { const dlc = JSON.parse(fs.readFileSync(path.join(DATA, "draft-labs-content-p31.json"), "utf8"));
      const l11 = dlc.draft_labs.find(l => l.draft_id === "DRAFT-lab-11");
      return l11 && l11.worked_solution.overall_weighted_pct === 75.0; })());
  check("p32: release V2.6.8 exists, self-identifies, prior releases V2.5.0-V2.6.7 preserved",
    fs.existsSync(path.join(siteDir, "releases", "EPIACADEMY-V2.6.8-BATCH32.html")) &&
    (() => { const rel = fs.readFileSync(path.join(siteDir, "releases", "EPIACADEMY-V2.6.8-BATCH32.html"), "utf8");
      return rel.indexOf("V2.6.8-BATCH32") !== -1; })() &&
    ["V2.5.0-BATCH21a","V2.6.0-BATCH23","V2.6.1-BATCH25","V2.6.4-BATCH28","V2.6.5-BATCH29","V2.6.6-BATCH30","V2.6.7-BATCH31"]
      .every(v => fs.existsSync(path.join(siteDir, "releases", "EPIACADEMY-" + v + ".html"))));
})();

// ---- BATCH33: standards-based ratification register ----
(function(){
  const shaF = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
  const refs = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-design-references.json"), "utf8"));
  const sr = JSON.parse(fs.readFileSync(path.join(DATA, "standards-ratification-p33.json"), "utf8"));
  check("p33: ratification basis intact — 10/10 verified international references, registry pinned 94965d51...",
    refs.references.length === 10 && refs.references.every(r => r.verified === true) &&
    shaF(path.join(DATA, "assessment-design-references.json")) === "94965d5105e3f77c0760fb63d15fea5a3d2209b2999f4525aaa2fe89c3770d9a");
  check("p33: ratification register pinned dcd4de30... — status standards_based_ratification_active, deterministic, prev-linked",
    shaF(path.join(DATA, "standards-ratification-p33.json")) === "dcd4de30bc4e6da1d287bd21e4060e4b0c483ec439fac500d93c9ad4f05c9a54" &&
    sr.schema === "epiacademy.standards-ratification/1" && sr.batch === "BATCH33" &&
    sr.status === "standards_based_ratification_active" && sr.deterministic === true &&
    sr.prev_links["data/assessment-design-references.json"] === "94965d5105e3f77c0760fb63d15fea5a3d2209b2999f4525aaa2fe89c3770d9a");
  check("p33: standards mappings complete — PC-1..PC-6, 6 draft tasks (5 refs each), 3 draft labs (4 refs each), 5 levels",
    sr.mappings.competencies.length === 6 && sr.mappings.draft_tasks.length === 6 &&
    sr.mappings.draft_tasks.every(m => m.references.length === 5) &&
    sr.mappings.draft_labs.length === 3 && sr.mappings.draft_labs.every(m => m.references.length === 4) &&
    sr.mappings.levels.length === 5);
  check("p33: ratification is evidence-grounded — 6 executed evidence bases with live on-disk shas, kappa in Landis & Koch almost-perfect band",
    sr.evidence_bases.length === 6 &&
    sr.evidence_bases.every(e => { const p = path.join(DATA, path.basename(e.artifact));
      return fs.existsSync(p) && shaF(p) === e.sha256; }) &&
    sr.reliability.landis_koch_band === "almost_perfect");
  check("p33: no registry merges, published 0, drafts byte-untouched, 9 status transitions to standards_ratified_pending_publication_decision, prohibited-claims rule present",
    sr.governance.registry_merges === 0 && sr.governance.published === 0 &&
    sr.status_transitions.length === 9 &&
    sr.status_transitions.every(t => t.new_status === "standards_ratified_pending_publication_decision") &&
    sr.prohibited_claims.list_en.indexOf("WHO-accredited") !== -1);
})();

// ---- BATCH34: full-authorization publish & merge (levels first) ----
(function(){
  const shaF = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
  check("p34: merged registries — 19 tasks (13 legacy preserved + 6 user_approved_live with verified answers + standards refs) and 16 labs (13 preserved + 3 executable)",
    tasks.tasks.length === 19 &&
    tasks.tasks.filter(t => t.status === "user_approved_live" && t.verified_answers && t.standards_refs).length === 6 &&
    labs.length === 16 && labs.filter(l => ["lab_9","lab_10","lab_11"].includes(l.id) && l.status === "ready").length === 3);
  check("p34: learner dataset carries NO answers (verified_answers/source/standards_refs stripped) and no technical labels",
    (() => { const lp = path.join(DATA, "assessment-tasks-learner-p34.json");
      const raw = fs.readFileSync(lp, "utf8");
      const d = JSON.parse(raw);
      return !raw.includes("verified_answers") && d.tasks.length === 19 &&
        d.tasks.every(t => !("verified_answers" in t) && !("source" in t) && !("standards_refs" in t)) &&
        !/BATCH|SHA-256|Internally Accredited|Under Review/.test(raw); })());
  check("p34: the 6 merged tasks match the frozen draft blueprint content (scenario/given/outputs/answers deep-equal)",
    (() => { const cbc = JSON.parse(fs.readFileSync(path.join(DATA, "competency-assessment-p31.json"), "utf8"));
      return cbc.draft_tasks.every(d => { const t = tasks.tasks.find(x => x.task_id === d.draft_task_id);
        return t && t.task_ar === d.scenario_ar && JSON.stringify(t.given) === JSON.stringify(d.given) &&
          JSON.stringify(t.verified_answers) === JSON.stringify(d.verified_answers) &&
          JSON.stringify(t.required_outputs_ar) === JSON.stringify(d.required_outputs_ar); }); })());
  check("p34: composed lab html embeds the exact on-disk CSV via data-URI (sha-verified) + 12-row preview",
    (() => { for (const [id, csvRel] of [["lab_9","data/lab-datasets-p32/draft-lab9-contacts.csv"],
        ["lab_10","data/lab-datasets-p32/draft-lab10-kap.csv"],["lab_11","data/lab-datasets-p32/draft-lab11-equity.csv"]]) {
        const l = labs.find(x => x.id === id);
        const m = l.html.match(/href="data:text\/csv;charset=utf-8,([^"]+)"/);
        if (!m) return false;
        const decoded = decodeURIComponent(m[1]);
        if (crypto.createHash("sha256").update(Buffer.from(decoded, "utf8")).digest("hex") !== shaF(path.join(ROOT, csvRel))) return false;
        if (!l.html.includes("First 12 rows preview") && !l.html.includes("معاينة أول 12 صفاً")) return false;
      } return true; })());
  check("p34: level cards enriched — 5 levels with alignment + prerequisites + assessment lines (levels-first priority)",
    (() => { const c = fs.readFileSync(path.join(siteDir, "core.js"), "utf8");
      return (c.match(/align: "/g) || []).length === 5 && (c.match(/prereq: "/g) || []).length === 5 &&
        (c.match(/assess: "/g) || []).length === 5 &&
        c.includes("renderAssessments") && c.includes('data-view="assessments"') === false; })() &&
    fs.readFileSync(path.join(siteDir, "index.html"), "utf8").includes('data-view="assessments"'));
  check("p34: release V2.7.0 exists, self-identifies, embeds 16 labs + learner tasks + assessments view, prior releases preserved",
    (() => { const relPath = path.join(siteDir, "releases", "EPIACADEMY-V2.7.0-BATCH34.html");
      if (!fs.existsSync(relPath)) return false;
      const rel = fs.readFileSync(relPath, "utf8");
      const start = rel.indexOf("window.EPIACADEMY_EMBED = ");
      const end = rel.indexOf(";\n</script>", start);
      const emb = start !== -1 && end !== -1 ? JSON.parse(rel.slice(start + 26, end).replace(/<\\/g, "</")) : null;
      const d = emb && emb.data ? emb.data : {};
      return rel.indexOf("V2.7.0-BATCH34") !== -1 && rel.indexOf("lab_11") !== -1 &&
        rel.indexOf("PC-1-D1") !== -1 && rel.indexOf("assessment-tasks-learner-p34.json") !== -1 &&
        rel.indexOf("التقييم") !== -1 &&
        d["data/labs.json"] && d["data/labs.json"].length === 16 &&
        d["data/assessment-tasks-learner-p34.json"] &&
        d["data/assessment-tasks-learner-p34.json"].tasks.length === 19 &&
        JSON.stringify(d["data/assessment-tasks-learner-p34.json"]).indexOf("verified_answers") === -1; })() &&
    ["V2.5.0-BATCH21a","V2.6.0-BATCH23","V2.6.1-BATCH25","V2.6.4-BATCH28","V2.6.5-BATCH29",
     "V2.6.6-BATCH30","V2.6.7-BATCH31","V2.6.8-BATCH32","V2.6.9-BATCH33"]
      .every(v => fs.existsSync(path.join(siteDir, "releases", "EPIACADEMY-" + v + ".html"))));
  check("p34: frozen evidence bases untouched (competencies ac619293..., answer-keys 4e7ee7da..., units 705d859c..., refs 94965d51..., drafts cbc/dlc/tv/ana/sr intact)",
    (() => { const shas = {
      "competencies.json": "ac6192931511ce2fa76c571570714b262371f17aa9cbd66078629bdd259afb9d",
      "assessment-answer-keys.json": "4e7ee7dae249cbecc231c18746a4b3c5819491b5debf617d67863bd2deebc5a9",
      "units.json": "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e",
      "assessment-design-references.json": "94965d5105e3f77c0760fb63d15fea5a3d2209b2999f4525aaa2fe89c3770d9a",
      "competency-assessment-p31.json": "8fb1b2c800b49df0f0cb398706598c6568ecf1f95cf44b08998ac084184a1434",
      "draft-labs-content-p31.json": "d188ccd7cf28ee82d4510c1f8ef816713aed85d2b2da7d7dcdb0774593e0e344",
      "task-validation-p32.json": "6f428bada0a7c0098fca38aac2f1bebcd78dce190fab126d367fef2b5c844c89",
      "lab-analysis-outputs-p32.json": "f4affdbc930c80773d0669902e975acbb16e6ea425218267a15109971b41115e",
      "standards-ratification-p33.json": "dcd4de30bc4e6da1d287bd21e4060e4b0c483ec439fac500d93c9ad4f05c9a54" };
      return Object.entries(shas).every(([f, h]) => shaF(path.join(DATA, f)) === h); })());
  check("p34: new lab/task learner-visible content free of technical labels",
    (() => { const newLabs = labs.filter(l => ["lab_9","lab_10","lab_11"].includes(l.id));
      return newLabs.every(l => !/BATCH|SHA-256|Internally Accredited|Under Review/.test(l.html)) &&
        tasks.tasks.filter(t => t.status === "user_approved_live").every(t =>
          !/BATCH|SHA-256|Internally Accredited|Under Review/.test(JSON.stringify(t.task_ar) + JSON.stringify(t.required_outputs_ar))); })());
})();


/* ---------- p35: Expert Track (six fully-developed PU-26 units, standards ratification, learner publication) ---------- */
(() => {
  const crypto35 = require("crypto");
  const sha35 = (p) => crypto35.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
  const trk = JSON.parse(fs.readFileSync(path.join(DATA, "units-expert-track-p35.json"), "utf8"));
  const rt35 = JSON.parse(fs.readFileSync(path.join(DATA, "expert-track-ratification-p35.json"), "utf8"));
  const p27v = JSON.parse(fs.readFileSync(path.join(DATA, "new-units-development-p27.json"), "utf8"));
  const p27By = {}; p27v.units.forEach(u => { p27By[u.proposal_id] = u; });
  const refs35 = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-design-references.json"), "utf8"));
  const unitsF = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
  const lbl35 = /BATCH|SHA-256|Internally Accredited|Under Review/;

  check("p35: expert track registry - 6 developed PU-26 units (4 Expert + 2 Advanced), standards_ratified_published_owner_authorized, blueprints preserved verbatim",
    trk.schema === "epiacademy.units-expert-track/1" && trk.units.length === 6 &&
    trk.units.filter(u => u.level === "Expert").length === 4 &&
    trk.units.filter(u => u.level === "Advanced").length === 2 &&
    trk.units.every(u => JSON.stringify(u.assessment_blueprint) === JSON.stringify(p27By[u.unit_id].assessment_blueprint)) &&
    trk.units.every(u => u.content.length >= 2500 && u.objectives.length === 3 &&
      u.prerequisites_unit_ids.every(pid => unitsF.some(x => x.id === pid))));

  check("p35: worked examples carry verified numbers (independent spot recomputation: final size 0.9402 via bisection, required reduction 44.4%)",
    (() => { let lo = 0, hi = 1; for (let i = 0; i < 300; i++) { const m = (lo + hi) / 2; if (m > 1 - Math.exp(-3 * m)) hi = m; else lo = m; }
      const fs5 = parseFloat(trk.units.find(u => u.unit_id === "PU-26-5").worked_example.results.final_size_fraction);
      const red1 = parseFloat(trk.units.find(u => u.unit_id === "PU-26-1").worked_example.results.transmission_reduction_needed);
      return Math.abs(fs5 - (lo + hi) / 2) < 0.001 && Math.abs(red1 - (1 - 1 / 1.8) * 100) < 0.05; })());

  check("p35: ratification register active - 6 entries x 4 verified international references with bilingual justifications",
    rt35.status === "standards_based_ratification_active" && rt35.ratifications.length === 6 &&
    rt35.ratifications.every(x => x.standards_refs.reference_ids.length === 4 &&
      x.standards_refs.reference_ids.every(rid => refs35.references.some(r => r.id === rid)) &&
      Object.values(x.reference_justifications).every(j => j.length >= 40)) &&
    rt35.source_track_sha256_at_generation === sha35(path.join(DATA, "units-expert-track-p35.json")));

  check("p35: learner expert view wired and safe - renderer + nav + view present, zero technical labels, no answer leakage",
    (() => { const core = fs.readFileSync(path.join(ROOT, "site", "core.js"), "utf8");
      const idx = fs.readFileSync(path.join(ROOT, "site", "index.html"), "utf8");
      const payload = JSON.stringify(trk.units.map(u => u.content + u.worked_example.interpretation_ar + JSON.stringify(u.objectives)));
      return core.indexOf("function renderExpertTrack()") !== -1 && idx.indexOf('data-view="expert"') !== -1 &&
        core.indexOf("verified_answers") === -1 && !lbl35.test(core) && !lbl35.test(payload); })());

  check("p35: frozen registries byte-untouched - units 705d859c..., p27 blueprint ad09958d..., references 94965d51...",
    sha35(path.join(DATA, "units.json")) === "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e" &&
    sha35(path.join(DATA, "new-units-development-p27.json")) === "ad09958dd0e6b6bf0028ed5905e46fb926bce94dffcd90a5b33429bb89601e3d" &&
    sha35(path.join(DATA, "assessment-design-references.json")) === "94965d5105e3f77c0760fb63d15fea5a3d2209b2999f4525aaa2fe89c3770d9a");

  check("p35: release V2.8.0 embeds the 6-unit expert track and preserves the prior V2.7.0 release",
    (() => { const rel = path.join(ROOT, "site", "releases", "EPIACADEMY-V2.8.0-BATCH35.html");
      if (!fs.existsSync(rel)) return false;
      const r = fs.readFileSync(rel, "utf8");
      return r.indexOf("units-expert-track-p35.json") !== -1 &&
        ["PU-26-1", "PU-26-2", "PU-26-3", "PU-26-4", "PU-26-5", "PU-26-6"].every(pid => r.indexOf(pid) !== -1) &&
        fs.existsSync(path.join(ROOT, "site", "releases", "EPIACADEMY-V2.7.0-BATCH34.html")); })());


})();

/* ---------- p36: Professional Track (four fully-developed L4 units, standards ratification, learner publication) ---------- */
(function p36() {
  const track = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "units-professional-track-p36.json"), "utf8"));
  const rat = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "professional-track-ratification-p36.json"), "utf8"));
  check("p36: professional track registry - 4 developed L4 units (Professional), standards_ratified_published_owner_authorized, P-402 untouched",
    track.schema === "epiacademy.units-professional-track/1" && track.units.length === 4 &&
    track.units.every(u => u.level === "Professional") &&
    JSON.stringify(track.governance.owner_reserved_not_touched).indexOf("P-402") !== -1);
  check("p36: worked examples carry verified numbers (independent spot recomputation: parallel Se 0.98, pooled RR 0.6560, cost/case 1307.19)",
    (function () {
      const u2 = track.units.find(x => x.unit_id === "PU-36-2"), u3 = track.units.find(x => x.unit_id === "PU-36-3"), u4 = track.units.find(x => x.unit_id === "PU-36-4");
      const se = u2.worked_example.given.Se_rapid + u2.worked_example.given.Se_culture_confirm - u2.worked_example.given.Se_rapid * u2.worked_example.given.Se_culture_confirm;
      const g3 = u3.worked_example.given;
      const rr = Math.exp(g3.weight_study1 * Math.log(g3.RR_study1) + g3.weight_study2 * Math.log(g3.RR_study2));
      const g4 = u4.worked_example.given;
      const cost = g4.programme_cost_USD / (g4.baseline_risk_cases_per_1000 * g4.coverage_Pe * g4.vaccine_efficacy_VE);
      const grab = s => String(s).replace(/,/g, "").match(/-?\d+(\.\d+)?/g).map(parseFloat);
      const near = (s, v, t) => grab(s).some(x => Math.abs(x - v) <= t);
      return near(u2.worked_example.results.Se_combined_parallel, se, 0.001) &&
        near(u3.worked_example.results.RR_pooled, rr, 0.001) && rr < 0.675 &&
        near(u4.worked_example.results.cost_per_case_averted_USD, cost, 0.01);
    })());
  check("p36: ratification register active - 4 entries x 4 verified international references with bilingual justifications",
    rat.status === "standards_based_ratification_active" && rat.ratifications.length === 4 &&
    rat.ratifications.every(r => r.standards_refs.reference_ids.length === 4 &&
      Object.values(r.reference_justifications).every(j => j.length >= 80 && j.indexOf("/") !== -1)));
  check("p36: learner professional view wired and safe - renderer + nav + view present, zero technical labels",
    fs.readFileSync(path.join(ROOT, "site", "core.js"), "utf8").indexOf("function renderProfessionalTrack()") !== -1 &&
    fs.readFileSync(path.join(ROOT, "site", "index.html"), "utf8").indexOf('data-view="professional"') !== -1 &&
    !/BATCH|SHA-256|Internally Accredited|Under Review/.test(track.units.map(u => u.content).join(" ")));
  check("p36: frozen registries byte-untouched - units 705d859c..., expert track p35 d4a6e384..., references pinned in sha_records",
    crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "data", "units.json"))).digest("hex") === "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e" &&
    crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "data", "units-expert-track-p35.json"))).digest("hex") === "d4a6e3845010717d81db068bcada71c3676644ee9e77d23d549379f2fda7bbb1" &&
    track.sha_records.assessment_design_references_sha256 === crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "data", "assessment-design-references.json"))).digest("hex"));
  check("p36: release V2.9.0 embeds the 4-unit professional track and preserves the prior V2.8.0 release",
    (function () {
      const rel = path.join(ROOT, "site", "releases", "EPIACADEMY-V2.9.0-BATCH36.html");
      const r = fs.readFileSync(rel, "utf8");
      return r.indexOf("units-professional-track-p36.json") !== -1 &&
        ["PU-36-1", "PU-36-2", "PU-36-3", "PU-36-4"].every(pid => r.indexOf(pid) !== -1) &&
        fs.existsSync(path.join(ROOT, "site", "releases", "EPIACADEMY-V2.8.0-BATCH35.html")); })());
})();

/* ---------- p37: independent academic review of PU-36-1..4, prev-linked v2 registry, governance ---------- */
(function p37() {
  const v2 = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "units-professional-track-p36-v2.json"), "utf8"));
  const review = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "academic-review-p37.json"), "utf8"));
  const dom = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "domain-references-p37.json"), "utf8"));
  const sha = p => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, p))).digest("hex");
  check("p37: v1 delivered registry byte-untouched, v2 prev-linked to it with identities preserved",
    sha("data/units-professional-track-p36.json") === "700c3f406e601350493ef5014452af078f2fd44f8b468070fe62c186142f3308" &&
    v2.governance.prev_registry_sha256 === sha("data/units-professional-track-p36.json") &&
    v2.units.map(u => u.unit_id).join(",") === "PU-36-1,PU-36-2,PU-36-3,PU-36-4");
  check("p37: zero numeric drift - all 10 published values recomputed in the review register",
    review.evidence.numeric_verification.result === "zero_numeric_drift" &&
    review.evidence.numeric_verification.checks_passed === 10);
  check("p37: F1 fixed - 5 verified domain-science references cover all 4 units; F2 fixed - U4 assumptions stated",
    dom.references.length === 5 && dom.references.every(r => r.verified === true) &&
    v2.units.every(u => u.domain_refs.reference_ids.length >= 1) &&
    typeof v2.units[3].worked_example.assumptions_ar === "string");
  check("p37: review register executed with 5 findings and all measurable indicators passing",
    review.status === "independent_review_executed_fixes_applied" && review.findings.length === 5 &&
    review.measurable_indicators.every(i => i.pass === true));
  check("p37: governance recorded - active levels F/I/A, Professional/Expert preserved pending settlement",
    JSON.stringify(review.governance_active_levels.active_accredited_levels) === JSON.stringify(["Foundation", "Intermediate", "Advanced"]) &&
    review.governance_active_levels.professional_expert_status === "outputs_preserved_governance_settlement_pending");
  check("p37: learner UI serves the corrected v2 registry and release V2.9.1 embeds it, prior releases preserved",
    fs.readFileSync(path.join(ROOT, "site", "core.js"), "utf8").indexOf('fetchData("units-professional-track-p36-v2.json")') !== -1 &&
    fs.readFileSync(path.join(ROOT, "site", "releases", "EPIACADEMY-V2.9.1-BATCH37.html"), "utf8").indexOf("units-professional-track-p36-v2.json") !== -1 &&
    fs.existsSync(path.join(ROOT, "site", "releases", "EPIACADEMY-V2.9.0-BATCH36.html")));
})();


console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
