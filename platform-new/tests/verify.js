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

const siteDir = path.join(ROOT, "site");
["index.html", "core.css", "core.js", "sw.js"].forEach(f => {
  const p = path.join(siteDir, f);
  check(`site/${f} exists & non-empty`, fs.existsSync(p) && fs.statSync(p).size > 100);
});
const core = fs.readFileSync(path.join(siteDir, "core.js"), "utf8");
check("core.js loads data/units.json & data/dictionary.json",
  core.includes("data/units.json") && core.includes("data/dictionary.json"));
check("core.js registers service worker", core.includes("serviceWorker"));

console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
