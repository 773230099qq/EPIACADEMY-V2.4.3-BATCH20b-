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
check("core.js wires calculators + quiz + dictionary + progress views",
  core.includes("renderCalculators") && core.includes("buildQuiz") &&
  core.includes("renderDictionary") && core.includes("renderProgress"));
check("core.js registers service worker", core.includes("serviceWorker"));
const indexHtml = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
check("index.html has calculators/quiz nav + loads calculators.js before core.js",
  indexHtml.includes("data-view=\"calculators\"") && indexHtml.includes("data-view=\"quiz\"") &&
  indexHtml.indexOf("calculators.js") < indexHtml.indexOf("core.js"));

console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
