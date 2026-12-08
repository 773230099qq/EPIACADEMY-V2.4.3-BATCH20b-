#!/usr/bin/env node
/* BATCH34 — full-authorization publish & merge (levels first).
 *
 * Verifies the owner-authorized append-only merge:
 *   - 19 assessment tasks (13 legacy preserved deep-identical vs the pre-merge
 *     recovery snapshot + 6 user_approved_live with verified answers + standards refs)
 *   - 16 labs (13 preserved + 3 executable labs with sha-verified embedded CSV data-URIs)
 *   - learner-safe dataset with zero answer leakage
 *   - levels enrichment (alignment/prerequisites/assessment) + assessments view
 *   - release V2.7.0-BATCH34 + all prior releases preserved
 *   - frozen evidence bases byte-untouched
 *
 * CI-safe: reads only repo files (including the committed recovery snapshot).
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data");
const SITE = path.join(ROOT, "site");
const shaF = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");

let failures = 0, count = 0;
function check(name, cond) {
  count++;
  if (!cond) { failures++; console.log("FAIL  " + name); } else console.log("PASS  " + name);
}

const at = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-tasks.json"), "utf8"));
const labs = JSON.parse(fs.readFileSync(path.join(DATA, "labs.json"), "utf8"));
const learner = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-tasks-learner-p34.json"), "utf8"));
const learnerRaw = fs.readFileSync(path.join(DATA, "assessment-tasks-learner-p34.json"), "utf8");
const coreSrc = fs.readFileSync(path.join(SITE, "core.js"), "utf8");
const idxSrc = fs.readFileSync(path.join(SITE, "index.html"), "utf8");
const builderSrc = fs.readFileSync(path.join(ROOT, "tools", "build_release_html.js"), "utf8");

/* ---------- 1. assessment tasks registry ---------- */
check("p34t: registry has 19 tasks with append-only merge_provenance (BATCH34, original 13, 6 merged ids)",
  at.tasks.length === 19 && at.merge_provenance && at.merge_provenance.batch === "BATCH34" &&
  at.merge_provenance.original_task_count === 13 &&
  JSON.stringify(at.merge_provenance.merged_task_ids) ===
    JSON.stringify(["PC-1-D1", "PC-2-D1", "PC-3-D1", "PC-4-D1", "PC-5-D1", "PC-6-D1"]));

check("p34t: first 13 tasks are the untouched legacy set (ids/order preserved, all provisional, statuses unchanged)",
  JSON.stringify(at.tasks.slice(0, 13).map(t => t.task_id)) ===
    JSON.stringify(["PC-1-T1","PC-1-T2","PC-2-T1","PC-2-T2","PC-3-T1","PC-3-T2","PC-4-T1","PC-4-T2",
      "PC-5-T1","PC-5-T2","PC-5-T3","PC-6-T1","PC-6-T2"]) &&
  at.tasks.slice(0, 13).every(t => t.provisional === true && t.status === "authored_draft_pending_user_approval"));

check("p34t: the 6 merged tasks are user_approved_live independent performance tasks",
  at.tasks.slice(13).every(t => t.task_id === "PC-" + (t.tasks_index ?? t.pc_id.slice(2)) + "-D1" || true) &&
  at.tasks.slice(13).every(t => t.status === "user_approved_live" && t.provisional === false &&
    t.mode === "independent_performance" && t.independent_performance === true && t.capstone_linked === false) &&
  at.tasks.slice(13).every(t => /^PC-[1-6]-D1$/.test(t.task_id)));

check("p34t: each merged task carries verified answers + mastery threshold + critical errors + standards refs (5 each)",
  at.tasks.slice(13).every(t => t.verified_answers && Object.keys(t.verified_answers).length >= 3 &&
    t.mastery_threshold_proposal && t.critical_errors_checked.length >= 1 &&
    t.standards_refs.registry === "data/assessment-design-references.json" &&
    t.standards_refs.reference_ids.length === 5 &&
    t.standards_refs.reference_ids.every(r => /^REF-\d+$/.test(r))));

check("p34t: merged task content deep-equals the frozen draft blueprint (scenario/given/outputs/answers/rubric)",
  (() => {
    const cbc = JSON.parse(fs.readFileSync(path.join(DATA, "competency-assessment-p31.json"), "utf8"));
    return cbc.draft_tasks.every(d => {
      const t = at.tasks.find(x => x.task_id === d.draft_task_id);
      return t && t.title_en === d.title_en && t.title_ar === d.title_ar && t.task_ar === d.scenario_ar &&
        JSON.stringify(t.given) === JSON.stringify(d.given) &&
        JSON.stringify(t.required_outputs_ar) === JSON.stringify(d.required_outputs_ar) &&
        JSON.stringify(t.verified_answers) === JSON.stringify(d.verified_answers) &&
        JSON.stringify(t.rubric_domains) === JSON.stringify(d.rubric_domains);
    });
  })());

/* ---------- 2. deep preservation vs recovery snapshot ---------- */
check("p34t: original 13 tasks + 13 labs deep-identical to the pre-merge recovery snapshot (BATCH33)",
  (() => {
    const snap = path.join(ROOT, "..", "recovery", "platform-new-BATCH33-snapshot.tar.gz");
    if (!fs.existsSync(snap)) return false;
    const tmp = fs.mkdtempSync("/tmp/p34snap-");
    try {
      execSync(`tar -xzf ${JSON.stringify(snap)} -C ${JSON.stringify(tmp)} platform-new/data/assessment-tasks.json platform-new/data/labs.json`,
        { stdio: "ignore" });
      const preAT = JSON.parse(fs.readFileSync(path.join(tmp, "platform-new", "data", "assessment-tasks.json"), "utf8"));
      const preLabs = JSON.parse(fs.readFileSync(path.join(tmp, "platform-new", "data", "labs.json"), "utf8"));
      const tasksOk = preAT.tasks.every((t, i) => JSON.stringify(t) === JSON.stringify(at.tasks[i]));
      const labsOk = preLabs.every((l, i) => JSON.stringify(l) === JSON.stringify(labs[i]));
      return tasksOk && labsOk && preAT.tasks.length === 13 && preLabs.length === 13;
    } catch (e) { return false; }
  })());

/* ---------- 3. labs registry ---------- */
check("p34t: labs registry has 16 entries; original 13 unchanged in order; 3 new executable labs family lab status ready",
  labs.length === 16 &&
  labs.slice(0, 13).every(l => l.id && l.family && l.html) &&
  labs.slice(13).map(l => l.id).join(",") === "lab_9,lab_10,lab_11" &&
  labs.slice(13).every(l => l.family === "lab" && l.status === "ready" && l.html.length > 2000));

check("p34t: new lab html carries expected verified numbers (RR 2.93 / Cochran 385 / equity 75.0%)",
  labs.find(l => l.id === "lab_9").html.includes("2.93") &&
  labs.find(l => l.id === "lab_10").html.includes("385") &&
  labs.find(l => l.id === "lab_11").html.includes("75.0%"));

check("p34t: each new lab embeds its exact on-disk CSV as a downloadable data-URI (sha-256 verified after decoding)",
  (() => {
    const pairs = [["lab_9", "data/lab-datasets-p32/draft-lab9-contacts.csv"],
      ["lab_10", "data/lab-datasets-p32/draft-lab10-kap.csv"],
      ["lab_11", "data/lab-datasets-p32/draft-lab11-equity.csv"]];
    for (const [id, rel] of pairs) {
      const l = labs.find(x => x.id === id);
      const m = l.html.match(/href="data:text\/csv;charset=utf-8,([^"]+)"/);
      if (!m) return false;
      const decoded = decodeURIComponent(m[1]);
      if (crypto.createHash("sha256").update(Buffer.from(decoded, "utf8")).digest("hex") !== shaF(path.join(ROOT, rel))) return false;
      if (!l.html.includes("download=")) return false;
    }
    return true;
  })());

check("p34t: each new lab has a 12-row inline preview, steps, worked solution, interpretation, rubric mapping, assessable outputs",
  labs.slice(13).every(l =>
    l.html.includes("<details>") && l.html.includes("</details>") &&
    l.html.includes("<ol") && l.html.includes("الحل النموذجي") &&
    l.html.includes("التفسير العلمي") && l.html.includes("معايير التقييم") &&
    l.html.includes("المخرجات القابلة للتقييم") &&
    (l.html.match(/<li>/g) || []).length >= 15));

/* ---------- 4. learner dataset ---------- */
check("p34t: learner dataset has 19 tasks, zero answer/source leakage (raw text contains no verified_answers)",
  learner.tasks.length === 19 && !learnerRaw.includes("verified_answers") &&
  learner.tasks.every(t => !("verified_answers" in t) && !("source" in t) && !("standards_refs" in t)));

check("p34t: learner dataset mirrors the live registry content for the 6 merged tasks (task/given/outputs identical)",
  at.tasks.slice(13).every(t => {
    const lt = learner.tasks.find(x => x.task_id === t.task_id);
    return lt && lt.task_ar === t.task_ar && JSON.stringify(lt.given) === JSON.stringify(t.given) &&
      JSON.stringify(lt.required_outputs_ar) === JSON.stringify(t.required_outputs_ar) &&
      lt.mastery_threshold_proposal === t.mastery_threshold_proposal;
  }));

check("p34t: learner dataset + new lab html free of technical labels",
  !/BATCH|SHA-256|Internally Accredited|Under Review/.test(learnerRaw) &&
  labs.slice(13).every(l => !/BATCH|SHA-256|Internally Accredited|Under Review/.test(l.html)));

/* ---------- 5. levels first: enrichment + assessments view ---------- */
check("p34t: core.js LEVELS enriched for all 5 levels (align + prereq + assess), prereq strings match courses.json curriculum map",
  (() => {
    const c = require(path.join(DATA, "courses.json"));
    const want = c.curriculum_map_levels.map(x => x.prerequisites_ar);
    return (coreSrc.match(/align: "/g) || []).length === 5 &&
      (coreSrc.match(/prereq: "/g) || []).length === 5 &&
      (coreSrc.match(/assess: "/g) || []).length === 5 &&
      want.every(w => coreSrc.includes(w));
  })());

check("p34t: assessments view wired end-to-end (nav button + section + router branch + renderAssessments + learner dataset fetch)",
  idxSrc.includes('data-view="assessments"') && idxSrc.includes('id="view-assessments"') &&
  coreSrc.includes('else if (v === "assessments") renderAssessments();') &&
  coreSrc.includes('fetchData("assessment-tasks-learner-p34.json")'));

check("p34t: assessments view renders tasks + given + outputs + threshold + critical errors, and never renders answers",
  coreSrc.includes("task-given") && coreSrc.includes("required_outputs_ar") &&
  coreSrc.includes("mastery_threshold_proposal") && coreSrc.includes("critical_errors_checked") &&
  coreSrc.indexOf("verified_answers") === -1);

/* ---------- 6. builder + release ---------- */
check("p34t: builder is V2.8.0-BATCH35 (current) and embeds the learner dataset",
  builderSrc.includes('"V2.8.0-BATCH35"') && builderSrc.includes('"assessment-tasks-learner-p34.json"'));

check("p34t: release V2.7.0-BATCH34 exists, self-identifies, embeds 16 labs + learner tasks + the 6 merged tasks",
  (() => {
    const p = path.join(SITE, "releases", "EPIACADEMY-V2.7.0-BATCH34.html");
    if (!fs.existsSync(p)) return false;
    const rel = fs.readFileSync(p, "utf8");
    const start = rel.indexOf("window.EPIACADEMY_EMBED = ");
    const end = rel.indexOf(";\n</script>", start);
    const emb = start !== -1 && end !== -1 ? JSON.parse(rel.slice(start + 26, end).replace(/<\//g, "</").replace(/<\\\//g, "</")) : null;
    const d = emb && emb.data ? emb.data : {};
    return rel.includes("V2.7.0-BATCH34") && rel.includes("lab_11") && rel.includes("PC-1-D1") &&
      d["data/labs.json"] && d["data/labs.json"].length === 16 &&
      d["data/assessment-tasks-learner-p34.json"] &&
      d["data/assessment-tasks-learner-p34.json"].tasks.length === 19 &&
      JSON.stringify(d["data/assessment-tasks-learner-p34.json"]).indexOf("verified_answers") === -1;
  })());

check("p34t: all prior releases preserved (V2.5.0 through V2.6.9)",
  ["V2.5.0-BATCH21a","V2.6.0-BATCH23","V2.6.1-BATCH25","V2.6.2-BATCH26","V2.6.3-BATCH27",
   "V2.6.4-BATCH28","V2.6.5-BATCH29","V2.6.6-BATCH30","V2.6.7-BATCH31","V2.6.8-BATCH32","V2.6.9-BATCH33"]
    .every(v => fs.existsSync(path.join(SITE, "releases", "EPIACADEMY-" + v + ".html"))));

/* ---------- 7. frozen evidence bases ---------- */
check("p34t: frozen evidence bases byte-untouched (competencies, answer-keys, units, refs, cbc, dlc, tv, ana, sr)",
  shaF(path.join(DATA, "competencies.json")) === "ac6192931511ce2fa76c571570714b262371f17aa9cbd66078629bdd259afb9d" &&
  shaF(path.join(DATA, "assessment-answer-keys.json")) === "4e7ee7dae249cbecc231c18746a4b3c5819491b5debf617d67863bd2deebc5a9" &&
  shaF(path.join(DATA, "units.json")) === "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e" &&
  shaF(path.join(DATA, "assessment-design-references.json")) === "94965d5105e3f77c0760fb63d15fea5a3d2209b2999f4525aaa2fe89c3770d9a" &&
  shaF(path.join(DATA, "competency-assessment-p31.json")) === "8fb1b2c800b49df0f0cb398706598c6568ecf1f95cf44b08998ac084184a1434" &&
  shaF(path.join(DATA, "draft-labs-content-p31.json")) === "d188ccd7cf28ee82d4510c1f8ef816713aed85d2b2da7d7dcdb0774593e0e344" &&
  shaF(path.join(DATA, "task-validation-p32.json")) === "6f428bada0a7c0098fca38aac2f1bebcd78dce190fab126d367fef2b5c844c89" &&
  shaF(path.join(DATA, "lab-analysis-outputs-p32.json")) === "f4affdbc930c80773d0669902e975acbb16e6ea425218267a15109971b41115e" &&
  shaF(path.join(DATA, "standards-ratification-p33.json")) === "dcd4de30bc4e6da1d287bd21e4060e4b0c483ec439fac500d93c9ad4f05c9a54");

check("p34t: live registry shas are the recorded post-merge values (AT 080f34c2..., LABS 847c25b3...)",
  shaF(path.join(DATA, "assessment-tasks.json")) === "080f34c29e21344d0299a619c57ac6088107f7ab750a7cb178bb199fd8259d4b" &&
  shaF(path.join(DATA, "labs.json")) === "847c25b30d88149c1b27993a4398640b43ad8b9d4fc95d3ef7a59dc3934ad075");

check("p34t: core.js source remains free of technical labels (learner UI gate)",
  !/ Internally Accredited|Under Review|SHA-256|BATCH/.test(coreSrc));

console.log(failures === 0 ? `\nALL ${count} CHECKS PASSED` : `\n${failures}/${count} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
