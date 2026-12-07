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

console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
