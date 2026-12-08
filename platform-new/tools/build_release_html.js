#!/usr/bin/env node
/* EPIACADEMY single-file cumulative release builder (BATCH21a integration).
 *
 * Produces ONE self-contained HTML file from the current live platform:
 *   - site/index.html structure (byte-faithful structure, link/script inlined)
 *   - site/core.css, site/core.js, site/calculators.js inlined verbatim
 *   - all core datasets (incl. the BATCH23 lesson assignment manifest) +
 *     all 63 full lessons embedded under
 *     window.EPIACADEMY_EMBED, keyed by the same candidate paths core.js uses
 *     ("data/units.json", "data/lessons/u1.html", ...), so the learner shell
 *     runs from file:// with zero network access and zero content loss.
 *
 * Deterministic by default (fixed BUILD_STAMP) so re-running regenerates a
 * byte-identical artifact; SHA-256 of every source is embedded in meta.
 *
 * Usage: node tools/build_release_html.js [--out site/releases/<name>.html]
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const VERSION = "V2.9.1-BATCH37";
const BUILD_STAMP = process.env.EPI_BUILD_STAMP || "platform-integration-1.0";
const OUT = path.join(ROOT, "site", "releases", "EPIACADEMY-" + VERSION + ".html");

const DATASETS = [
  "units.json",
  "dictionary.json",
  "courses.json",
  "calculators.json",
  "quizzes.json",
  "labs.json",
  "competencies.json",
  "lesson-assignment-p23.json",
  "assessment-tasks-learner-p34.json",
  "units-expert-track-p35.json",
  "units-professional-track-p36-v2.json"
];
const LESSON_COUNT = 63;

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel));
}
function sha256(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}
function fail(msg) {
  console.error("FATAL: " + msg);
  process.exit(1);
}

/* ---------- gather sources ---------- */
const html = read("site/index.html").toString("utf8");
const css = read("site/core.css").toString("utf8");
const coreJs = read("site/core.js").toString("utf8");
const calcJs = read("site/calculators.js").toString("utf8");

const data = {};
const sources = {};
DATASETS.forEach(function (name) {
  const buf = read(path.join("data", name));
  sources["data/" + name] = { bytes: buf.length, sha256: sha256(buf) };
  data["data/" + name] = JSON.parse(buf.toString("utf8"));
});

let lessonFiles = 0;
for (let i = 1; i <= LESSON_COUNT; i++) {
  const key = "data/lessons/u" + i + ".html";
  let buf;
  try {
    buf = read(path.join("data", "lessons", "u" + i + ".html"));
  } catch (e) {
    fail("missing lesson " + key);
  }
  sources[key] = { bytes: buf.length, sha256: sha256(buf) };
  data[key] = buf.toString("utf8");
  lessonFiles++;
}

/* sanity gates: refuse to ship an incomplete release */
const units = data["data/units.json"];
const dict = data["data/dictionary.json"];
const courses = data["data/courses.json"];
if (!Array.isArray(units) || units.length !== 99) fail("units.json must hold exactly 99 units, got " + (units && units.length));
if (!Array.isArray(dict) || dict.length !== 1000) fail("dictionary.json must hold exactly 1000 terms, got " + (dict && dict.length));
if (!courses || !Array.isArray(courses.courses) || courses.courses.length !== 31) fail("courses.json must hold exactly 31 courses, got " + (courses && courses.courses && courses.courses.length));
if (lessonFiles !== LESSON_COUNT) fail("expected " + LESSON_COUNT + " lessons, got " + lessonFiles);

/* ---------- embed (script-safe JSON: </ -> <\/) ---------- */
const embed = {
  version: VERSION,
  build_stamp: BUILD_STAMP,
  single_file: true,
  sources: sources,
  data: data
};
const embedJSON = JSON.stringify(embed).replace(/<\//g, "<\\/");

/* ---------- inline into index.html ---------- */
let out = html;
const linkTag = '<link rel="stylesheet" href="core.css">';
if (out.indexOf(linkTag) === -1) fail("core.css link tag not found in index.html");
out = out.replace(linkTag, "<style>\n" + css + "\n</style>");

function inlineScript(srcName, before) {
  const tag = '<script src="' + srcName + '"></script>';
  const at = out.indexOf(tag);
  if (at === -1) fail("script tag not found: " + srcName);
  const replacement = before
    ? "<script>\nwindow.EPIACADEMY_EMBED = " + embedJSON + ";\n</script>\n" +
      "<script>\n" + before + "\n</script>"
    : "<script>\n" + arguments[2] + "\n</script>";
  out = out.replace(tag, replacement);
}
/* order matters: EMBED first, then calculators.js, then core.js */
(function () {
  const embedTag = "<script>\nwindow.EPIACADEMY_EMBED = " + embedJSON + ";\n</script>";
  const calcTag = '<script src="calculators.js"></script>';
  const coreTag = '<script src="core.js"></script>';
  if (out.indexOf(calcTag) === -1) fail("calculators.js tag not found");
  if (out.indexOf(coreTag) === -1) fail("core.js tag not found");
  out = out.replace(calcTag, embedTag + "\n<script>\n" + calcJs + "\n</script>");
  out = out.replace(coreTag, "<script>\n" + coreJs + "\n</script>");
})();

/* structural gates */
const trimmed = out.replace(/\s+$/, "");
if (!trimmed.endsWith("</html>")) fail("output must end with </html>");
if ((out.match(/<body[ >]/g) || []).length !== 1 || (out.match(/<\/body>/g) || []).length !== 1) {
  fail("exactly one <body> element expected");
}
if (out.indexOf("core.css\">") !== -1 || out.indexOf('src="core.js"') !== -1) fail("external references remain in output");

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, out, "utf8");

const size = Buffer.byteLength(out, "utf8");
console.log("OK " + path.relative(ROOT, OUT));
console.log("size_bytes=" + size + " (" + (size / 1048576).toFixed(2) + " MB)");
console.log("sha256=" + sha256(Buffer.from(out, "utf8")));
console.log("embedded: units=99 dictionary=1000 courses=31 lessons=" + lessonFiles +
  " calculators=" + data["data/calculators.json"].length +
  " quiz_banks=" + Object.keys(data["data/quizzes.json"]).join("/") +
  " labs=" + data["data/labs.json"].length +
  " competencies=" + data["data/competencies.json"].length);
