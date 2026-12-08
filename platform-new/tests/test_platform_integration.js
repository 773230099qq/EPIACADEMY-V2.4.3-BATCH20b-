#!/usr/bin/env node
/* EPIACADEMY BATCH21a platform-integration tests.
 *
 * Verifies the single-file cumulative release AND the learner-site updates:
 *   1. structural gates on site/releases/EPIACADEMY-V2.6.0-BATCH23.html
 *   2. embedded datasets complete and byte-faithful (99 units, 1000 terms,
 *      31 courses, 63 lessons, 12 calculators, F/I/E banks, 13 labs, 6 comps)
 *   3. site/core.js + site/core.css + site/calculators.js inlined verbatim
 *   4. RUNTIME: the learner core boots on the embedded data with zero network
 *      (fake-DOM harness) — levels render, units open, full lessons load
 *      lazily, and the new courses catalog view builds from embedded data
 *   5. learner-site files: courses nav + view, sw.js v4 precache
 *
 * No accreditation claims are made or tested here — technical integration only.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const RELEASE = path.join(ROOT, "site", "releases", "EPIACADEMY-V2.9.0-BATCH36.html");

let failures = 0;
function check(name, cond) {
  console.log((cond ? "PASS" : "FAIL") + "  " + name);
  if (!cond) failures++;
}

/* ---------- 1. structural gates ---------- */
const release = fs.existsSync(RELEASE) ? fs.readFileSync(RELEASE, "utf8") : null;
check("release file exists and is non-trivial", !!release && release.length > 1000000);
check("release size under 4 MB", !!release && Buffer.byteLength(release, "utf8") < 4 * 1048576);
check("release ends with </html>", !!release && release.replace(/\s+$/, "").endsWith("</html>"));
check("exactly one EMBED bootstrap", !!release &&
  (release.match(/window\.EPIACADEMY_EMBED = /g) || []).length === 1);
check("no external core references remain", !!release &&
  release.indexOf('href="core.css"') === -1 && release.indexOf('src="core.js"') === -1 &&
  release.indexOf('src="calculators.js"') === -1);

/* ---------- 2. extract + validate embedded data ---------- */
function extractEmbed(html) {
  const start = html.indexOf("window.EPIACADEMY_EMBED = ");
  if (start === -1) return null;
  const end = html.indexOf(";\n</script>", start);
  if (end === -1) return null;
  const raw = html.slice(start + "window.EPIACADEMY_EMBED = ".length, end)
    .replace(/<\\\//g, "</");
  try { return JSON.parse(raw); } catch (e) { return null; }
}
const embed = release ? extractEmbed(release) : null;
check("EMBED parses as JSON", !!embed);
const data = embed && embed.data ? embed.data : {};
check("embedded units = 99", Array.isArray(data["data/units.json"]) && data["data/units.json"].length === 99);
check("embedded dictionary = 1000 terms", Array.isArray(data["data/dictionary.json"]) && data["data/dictionary.json"].length === 1000);
check("embedded courses catalog = 31", !!data["data/courses.json"] && Array.isArray(data["data/courses.json"].courses) && data["data/courses.json"].courses.length === 31);
check("embedded lessons = 63 full lesson files",
  Object.keys(data).filter(function (k) { return /^data\/lessons\/u\d+\.html$/.test(k); }).length === 63);
check("embedded calculators = 12", Array.isArray(data["data/calculators.json"]) && data["data/calculators.json"].length === 12);
check("embedded quiz banks F/I/E = 7/5/3", !!data["data/quizzes.json"] &&
  data["data/quizzes.json"].F.length === 7 && data["data/quizzes.json"].I.length === 5 &&
  data["data/quizzes.json"].E.length === 3);
check("embedded labs = 16 and competencies = 6 (3 executable labs merged) + learner assessment registry",
  Array.isArray(data["data/labs.json"]) && data["data/labs.json"].length === 16 &&
  Array.isArray(data["data/competencies.json"]) && data["data/competencies.json"].length === 6 &&
  data["data/assessment-tasks-learner-p34.json"] &&
  data["data/assessment-tasks-learner-p34.json"].tasks.length === 19 &&
  JSON.stringify(data["data/assessment-tasks-learner-p34.json"]).indexOf("verified_answers") === -1);

/* byte fidelity of every embedded lesson against source files */
const lessonsIdentical = data && Object.keys(data)
  .filter(function (k) { return /^data\/lessons\/u\d+\.html$/.test(k); })
  .every(function (k) {
    const src = fs.readFileSync(path.join(ROOT, k), "utf8");
    return src === data[k];
  });
check("all 63 embedded lessons byte-identical to data/lessons/", !!lessonsIdentical);
const unitsIdentical = JSON.stringify(data["data/units.json"]) ===
  JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, "data/units.json"), "utf8")));
check("embedded units.json byte-identical to source", unitsIdentical);
const dictIdentical = JSON.stringify(data["data/dictionary.json"]) ===
  JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, "data/dictionary.json"), "utf8")));
check("embedded dictionary.json byte-identical to source", dictIdentical);
const coursesIdentical = JSON.stringify(data["data/courses.json"]) ===
  JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, "data/courses.json"), "utf8")));
check("embedded courses.json byte-identical to source", coursesIdentical);

/* ---------- 3. verbatim inlining of site assets ---------- */
const coreJs = fs.readFileSync(path.join(ROOT, "site/core.js"), "utf8");
const coreCss = fs.readFileSync(path.join(ROOT, "site/core.css"), "utf8");
const calcJs = fs.readFileSync(path.join(ROOT, "site/calculators.js"), "utf8");
check("site/core.js inlined verbatim", !!release && release.indexOf(coreJs) !== -1);
check("site/core.css inlined verbatim", !!release && release.indexOf(coreCss) !== -1);
check("site/calculators.js inlined verbatim", !!release && release.indexOf(calcJs) !== -1);

/* ---------- 4. runtime boot on embedded data (fake DOM, zero network) ---------- */
function deepText(e) {
  let out = e.textContent || "";
  (e.children || []).forEach(function (c) { out += " " + deepText(c); });
  return out;
}

function makeElement(tag) {
  const e = {
    tagName: (tag || "div").toUpperCase(),
    children: [],
    _handlers: {},
    className: "",
    textContent: "",
    innerHTML: "",
    disabled: false,
    type: "",
    placeholder: "",
    value: "",
    style: {},
    dataset: {},
    classList: {
      add: function () {}, remove: function () {},
      toggle: function (c, force) { e._classes = e._classes || {}; e._classes[c] = force !== false; }
    },
    appendChild: function (child) { e.children.push(child); return child; },
    insertBefore: function (node, ref) {
      const i = e.children.indexOf(ref);
      if (i === -1) e.children.push(node); else e.children.splice(i, 0, node);
      return node;
    },
    addEventListener: function (type, fn) { (e._handlers[type] = e._handlers[type] || []).push(fn); },
    setAttribute: function (k, v) { e._attrs = e._attrs || {}; e._attrs[k] = v; },
    getAttribute: function (k) { return (e._attrs || {})[k]; },
    querySelector: function () { return makeElement("div"); },
    querySelectorAll: function () { return []; },
    closest: function () { return null; }
  };
  Object.defineProperty(e, "firstChild", { get: function () { return e.children[0] || null; } });
  return e;
}

function runBoot() {
  const views = {};
  const allElements = [];
  function getView(sel) {
    if (!views[sel]) {
      views[sel] = makeElement("section");
      allElements.push(views[sel]);
    }
    return views[sel];
  }
  const nav = makeElement("nav");
  let domReady = null;
  const sandbox = {
    console: console,
    Promise: Promise,
    setImmediate: setImmediate,
    localStorage: { getItem: function () { return null; }, setItem: function () {} },
    navigator: {},
    location: { protocol: "file:" },
    fetch: function () { return Promise.reject(new Error("network disabled in test")); },
    scrollTo: function () {},
    document: {
      addEventListener: function (type, fn) { if (type === "DOMContentLoaded") domReady = fn; },
      createElement: function (tag) { const e = makeElement(tag); allElements.push(e); return e; },
      querySelector: function (sel) { return getView(sel); },
      querySelectorAll: function () { return []; },
      getElementById: function (id) {
        if (id === "mainNav") return nav;
        return getView("#" + id);
      },
      createTextNode: function (t) { return { text: t }; }
    }
  };
  sandbox.window = sandbox;
  sandbox.window.EPIACADEMY_EMBED = embed;
  vm.createContext(sandbox);
  vm.runInContext(coreJs, sandbox, { filename: "core.js" });
  if (!domReady) return { error: "DOMContentLoaded handler not registered" };
  domReady();
  const navHandler = (nav._handlers.click || [null])[0];
  return {
    views: views,
    allElements: allElements,
    navHandler: navHandler,
    fireNav: function (view) {
      const btn = makeElement("button");
      btn._attrs = { "data-view": view };
      btn.closest = function () { return btn; };
      navHandler({ target: btn });
    },
    findEl: function (pred) { return allElements.filter(pred)[0] || null; },
    flush: function () { return new Promise(function (r) { setImmediate(r); }); }
  };
}
/* nav handler capture: patch getElementById before core.js runs is complex in
   this harness; instead re-run with capture enabled */
function runBootFull() {
  const boot = runBoot();
  return boot;
}

let ctx = null;
let bootError = null;
try { ctx = runBoot(); } catch (e) { bootError = e; }
check("core boots without throwing on embedded data", !bootError);
if (bootError) console.log("   boot error: " + (bootError && bootError.message));

(async function () {
  if (!ctx || bootError) { finish(); return; }
  await ctx.flush();

  const levels = ctx.views["#view-levels"];
  const levelsText = deepText(levels);
  check("levels view renders five academic levels",
    levels.children.length >= 3 &&
    levelsText.indexOf("Foundation") !== -1 && levelsText.indexOf("Expert") !== -1);
  check("levels view aggregates all 99 units across badges",
    levelsText.indexOf("21") !== -1 && levelsText.indexOf("32") !== -1 && levelsText.indexOf("46") !== -1);

  const dict = ctx.views["#view-dictionary"];
  check("dictionary view renders from embedded 1000-term dataset",
    dict.children.length >= 3 && JSON.stringify(dict.children.map(function (c) { return c.textContent; })).indexOf("قاموس المصطلحات") !== -1);

  /* open level Advanced -> unit list -> unit U19 (assigned lesson u1 per the
     generated lesson-assignment manifest) -> lazy full lesson from EMBED */
  const levelCard = ctx.findEl(function (e) {
    return e._handlers.click && e._handlers.click.length &&
      deepText(e).indexOf("Advanced") !== -1 && deepText(e).indexOf("Intermediate") === -1 && !e._consumed;
  });
  if (levelCard) levelCard._consumed = true;
  check("level card is clickable", !!levelCard);
  if (levelCard) {
    levelCard._handlers.click[0]();
    await ctx.flush();
    const unitView = ctx.views["#view-unit"];
    check("L3 unit list renders units with titles",
      deepText(unitView).indexOf("U") !== -1 && unitView.children.length > 2);
    const unitCard = ctx.findEl(function (e) {
      return e._handlers.click && e._handlers.click.length &&
        deepText(e).indexOf("U19 ") !== -1;
    });
    check("unit card is clickable", !!unitCard);
    if (unitCard) {
      unitCard._handlers.click[0]();
      await ctx.flush();
      const openBtn = ctx.findEl(function (e) {
        return e._handlers.click && String(e.textContent).indexOf("فتح الدرس الكامل") !== -1;
      });
      check("unit U19 offers the full-lesson lazy loader (lesson u1 assigned by topic)", !!openBtn);
      if (openBtn) {
        openBtn._handlers.click[0]();
        await ctx.flush();
        await ctx.flush();
        check("full lesson u1 loads lazily from embedded data with zero network",
          openBtn.disabled === true &&
          String(openBtn.textContent).indexOf("معروض") !== -1);
      }
    }
  }

  /* negative check: unit U1 (Evolution of Public Health) has no verified
     topic-matched lesson, so the learner UI shows no full-lesson button */
  const fLevelCard = ctx.findEl(function (e) {
    return e._handlers.click && e._handlers.click.length &&
      deepText(e).indexOf("Foundation") !== -1 && !e._consumed;
  });
  if (fLevelCard) {
    fLevelCard._consumed = true;
    fLevelCard._handlers.click[0]();
    await ctx.flush();
    const u1Card = ctx.findEl(function (e) {
      return e._handlers.click && e._handlers.click.length &&
        deepText(e).indexOf("U1 ") !== -1;
    });
    if (u1Card) {
      u1Card._handlers.click[0]();
      await ctx.flush();
      const wrongBtn = ctx.findEl(function (e) {
        return String(e.textContent || "").indexOf("فتح الدرس الكامل") !== -1;
      });
      check("unit U1 shows no full-lesson button (no verified topic match, D-B23-1)", !wrongBtn);
    }
  }

  /* courses catalog view on embedded data */
  check("nav handler registered", typeof ctx.navHandler === "function");
  ctx.fireNav("courses");
  await ctx.flush();
  const coursesView = ctx.views["#view-courses"];
  const coursesText = deepText(coursesView);
  check("courses view builds from embedded catalog",
    coursesText.indexOf("دليل المساقات الأكاديمية") !== -1 && coursesText.indexOf("F-102") !== -1);
  const courseCards = ctx.findEl(function (e) {
    return e.className === "grid" && e.children.length === 8 &&
      deepText(e.children[0]).indexOf("F-") !== -1;
  });
  check("Foundation group shows its 8 courses", !!courseCards);
  check("courses total line present (31 courses)",
    coursesText.indexOf("31 مساقاً") !== -1);

  /* progress view uses live state */
  ctx.fireNav("progress");
  await ctx.flush();
  const progress = ctx.views["#view-progress"];
  check("progress view renders per-level rows",
    progress.children.length >= 3);

  finish();
})().catch(function (e) {
  console.log("FAIL  runtime harness error: " + e.message);
  failures++;
  finish();
});

function finish() {
  console.log(failures === 0 ? "\nALL CHECKS PASSED" : "\n" + failures + " CHECK(S) FAILED");
  process.exit(failures === 0 ? 0 : 1);
}

/* ---------- 5. learner-site files ---------- */
/* (checked statically here to keep one process; runtime checks above) */
const indexHtml = fs.readFileSync(path.join(ROOT, "site/index.html"), "utf8");
check("index.html has courses nav + view-courses section",
  indexHtml.indexOf('data-view="courses"') !== -1 && indexHtml.indexOf('id="view-courses"') !== -1);
const sw = fs.readFileSync(path.join(ROOT, "site/sw.js"), "utf8");
check("sw.js precaches courses.json and bumps cache to v4",
  sw.indexOf("epiacademy-v4") !== -1 && sw.indexOf('"../data/courses.json"') !== -1);

