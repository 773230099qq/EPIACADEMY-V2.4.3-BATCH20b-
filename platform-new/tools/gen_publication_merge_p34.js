#!/usr/bin/env node
/* BATCH34 — full-authorization publish & merge (owner-authorized).
 *
 * Owner authorization (verbatim, quoted in docs/publication-merge-report-p34.md):
 *   «افوضك واعطيك الصلاحيه كامل والاهم للمستويات وتعليمهم ضروي تهتم وضمهم»
 *
 * Deterministic, idempotent. FATAL on any wrong prestate.
 *
 * Actions (append-only; originals preserved in place):
 *   1. data/assessment-tasks.json : 13 -> 19 tasks. The 6 BATCH31 approved draft
 *      tasks (PC-1-D1..PC-6-D1) are appended with status user_approved_live,
 *      provisional false, verified answers + standards refs attached. A
 *      merge_provenance block is appended at top level.
 *   2. data/labs.json : 13 -> 16 labs. DRAFT-lab-9/10/11 become lab_9/lab_10/lab_11
 *      (family "lab", status "ready") with composed bilingual HTML, downloadable
 *      CSV data-URI, 12-row preview, steps, worked solution, interpretation,
 *      rubric mapping and assessable outputs.
 *   3. Emits data/assessment-tasks-learner-p34.json : sanitized learner dataset
 *      (NO verified_answers, NO source internals) for embedding in the release.
 *
 * NOT touched: competencies.json, assessment-answer-keys.json, units.json,
 * draft files (cbc/dlc/tv/ana/sr), P9 registry, all prior releases.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data");
const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const shaFile = (p) => sha256(fs.readFileSync(p));
/* formatting conventions verified against prestates:
   assessment-tasks.json = indent 2, NO trailing newline; labs.json = indent 1, NO trailing newline.
   Writing with the exact prestate convention byte-preserves the original entries. */
const J_AT = (x) => JSON.stringify(x, null, 2);
const J_LABS = (x) => JSON.stringify(x, null, 1);
const J_NEW = (x) => JSON.stringify(x, null, 2) + "\n";
function fail(msg) { console.error("FATAL: " + msg); process.exit(1); }

const DATE = "2026-12-08";

const atPath = path.join(DATA, "assessment-tasks.json");
const labsPath = path.join(DATA, "labs.json");

/* ---------- idempotency (checked BEFORE prestate guards: post-merge state is the expected re-run state) ---------- */
(function () {
  if (!fs.existsSync(atPath) || !fs.existsSync(labsPath)) return;
  const at0 = JSON.parse(fs.readFileSync(atPath, "utf8"));
  const labs0 = JSON.parse(fs.readFileSync(labsPath, "utf8"));
  if (at0.merge_provenance && at0.merge_provenance.batch === "BATCH34" && labs0.length === 16) {
    console.log("already merged (BATCH34) — nothing to do (idempotent)");
    console.log("AT_SHA=" + shaFile(atPath));
    console.log("LABS_SHA=" + shaFile(labsPath));
    console.log("LEARNER_SHA=" + shaFile(path.join(DATA, "assessment-tasks-learner-p34.json")));
    process.exit(0);
  }
})();

/* ---------- prestate guards ---------- */
const PRE = {
  "data/assessment-tasks.json": "f371ee8c9dae82b57a87410f9e3e093c23177b0e399831f24b775af1c3e89c3b",
  "data/labs.json": "3905ea069a5fa8a3f29826ae4005a57ef26973277288aa1800054cbdbe3ee73d",
  "data/competency-assessment-p31.json": "8fb1b2c800b49df0f0cb398706598c6568ecf1f95cf44b08998ac084184a1434",
  "data/draft-labs-content-p31.json": "d188ccd7cf28ee82d4510c1f8ef816713aed85d2b2da7d7dcdb0774593e0e344",
  "data/standards-ratification-p33.json": "dcd4de30bc4e6da1d287bd21e4060e4b0c483ec439fac500d93c9ad4f05c9a54",
  "data/units.json": "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e",
  "data/task-validation-p32.json": "6f428bada0a7c0098fca38aac2f1bebcd78dce190fab126d367fef2b5c844c89",
  "data/assessment-design-references.json": "94965d5105e3f77c0760fb63d15fea5a3d2209b2999f4525aaa2fe89c3770d9a"
};
for (const [f, want] of Object.entries(PRE)) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) fail("missing prestate file " + f);
  const got = shaFile(p);
  if (got !== want) fail("prestate sha mismatch for " + f + " (got " + got.slice(0, 8) + "...) — refusing to run");
}

const at = JSON.parse(fs.readFileSync(atPath, "utf8"));
const labs = JSON.parse(fs.readFileSync(labsPath, "utf8"));
if (at.tasks.length !== 13) fail("expected 13 pre-merge tasks, got " + at.tasks.length);
if (labs.length !== 13) fail("expected 13 pre-merge labs, got " + labs.length);
if (at.tasks.some(t => at.merge_provenance)) fail("unexpected merge_provenance prestate");

/* ---------- inputs ---------- */
const cbc = JSON.parse(fs.readFileSync(path.join(DATA, "competency-assessment-p31.json"), "utf8"));
const dlc = JSON.parse(fs.readFileSync(path.join(DATA, "draft-labs-content-p31.json"), "utf8"));
const sr = JSON.parse(fs.readFileSync(path.join(DATA, "standards-ratification-p33.json"), "utf8"));
if (cbc.draft_tasks.length !== 6) fail("expected 6 draft tasks");
if (dlc.draft_labs.length !== 3) fail("expected 3 draft labs");
if (sr.status !== "standards_based_ratification_active") fail("sr status unexpected");

const srTaskRefs = {};
sr.mappings.draft_tasks.forEach(m => { srTaskRefs[m.target] = m.references; });
const srLabRefs = {};
sr.mappings.draft_labs.forEach(m => { srLabRefs[m.target] = m.references; });

/* ---------- 1. merge the 6 approved tasks ---------- */
const newTasks = cbc.draft_tasks.map(d => ({
  task_id: d.draft_task_id,
  pc_id: d.pc_id,
  pc_name_ar: d.pc_name_ar,
  provisional: false,
  status: "user_approved_live",
  mode: "independent_performance",
  independent_performance: true,
  capstone_linked: false,
  pass_rule_ref: "data/assessment-framework.json pass_rule",
  title_en: d.title_en,
  title_ar: d.title_ar,
  task_ar: d.scenario_ar,
  given: d.given,
  required_outputs_ar: d.required_outputs_ar,
  verified_answers: d.verified_answers,
  rubric_domains: d.rubric_domains,
  mastery_threshold_proposal: d.mastery_threshold_proposal,
  critical_errors_checked: d.critical_errors_checked,
  standards_refs: {
    registry: "data/assessment-design-references.json",
    reference_ids: srTaskRefs[d.draft_task_id] || []
  },
  source: {
    file: "data/competency-assessment-p31.json",
    validated_by: ["data/task-validation-p32.json", "data/standards-ratification-p33.json"]
  }
}));
if (newTasks.some(t => !t.standards_refs.reference_ids.length)) fail("a draft task has no standards refs");
if (newTasks.some(t => !t.verified_answers || Object.keys(t.verified_answers).length === 0)) {
  fail("a draft task has no verified answers");
}
const mergedIds = newTasks.map(t => t.task_id);
at.tasks = at.tasks.concat(newTasks);
at.note = "13 legacy tasks (T1 guided verbatim + T2/T3 independent authoring, provisional) + 6 owner-approved " +
  "independent tasks (PC-1-D1..PC-6-D1, user_approved_live) merged append-only under full owner authorization; " +
  "originals preserved in place; learner-safe sanitized copy in data/assessment-tasks-learner-p34.json";
at.merge_provenance = {
  batch: "BATCH34",
  date: DATE,
  authorization: "full owner authorization granted (quoted verbatim in docs/publication-merge-report-p34.md)",
  action: "append_only_merge_of_6_owner_approved_draft_tasks",
  original_task_count: 13,
  merged_task_ids: mergedIds,
  drafts_preserved_at: ["data/competency-assessment-p31.json", "data/task-validation-p32.json",
    "data/standards-ratification-p33.json"],
  learner_dataset: "data/assessment-tasks-learner-p34.json",
  published_count: at.tasks.length
};

/* ---------- 2. merge the 3 executable labs ---------- */
const labFiles = {
  "DRAFT-lab-9": { id: "lab_9", csv: "data/lab-datasets-p32/draft-lab9-contacts.csv", dl: "lab9-contacts.csv" },
  "DRAFT-lab-10": { id: "lab_10", csv: "data/lab-datasets-p32/draft-lab10-kap.csv", dl: "lab10-kap.csv" },
  "DRAFT-lab-11": { id: "lab_11", csv: "data/lab-datasets-p32/draft-lab11-equity.csv", dl: "lab11-equity.csv" }
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function labHtml(d, csvText, dlName) {
  const lines = csvText.replace(/\r\n/g, "\n").split("\n").filter(x => x.length);
  const header = lines[0];
  const preview = [header].concat(lines.slice(1, 13)).join("\n");
  const dataUri = "data:text/csv;charset=utf-8," + encodeURIComponent(csvText.replace(/\r\n/g, "\n"));
  let h = "";
  h += "<h3>" + esc(d.title_en) + " / " + esc(d.title_ar) + "</h3>";
  h += " <p class=\"en\"><b>Dataset (synthetic, downloadable):</b> " + esc(d.synthetic_dataset.description_en) + "</p>";
  h += " <p class=\"ar\" dir=\"rtl\" lang=\"ar\"><b>مجموعة البيانات (تركيبية، قابلة للتنزيل):</b> " +
    esc(d.synthetic_dataset.description_ar) + "</p>";
  h += " <p><a class=\"lab-dataset-link\" download=\"" + dlName + "\" href=\"" + dataUri + "\">" +
    "⬇ تنزيل بيانات المختبر (CSV) — Download lab dataset (CSV)</a></p>";
  h += " <details><summary>معاينة أول 12 صفاً — First 12 rows preview</summary><pre>" +
    esc(preview) + "</pre></details>";
  h += " <p class=\"ar\" dir=\"rtl\" lang=\"ar\"><b>خطوات التحليل:</b></p> <ol class=\"ar\" dir=\"rtl\" lang=\"ar\">" +
    d.steps_ar.map(s => "<li>" + esc(s) + "</li>").join(" ") + "</ol>";
  h += " <p class=\"ar\" dir=\"rtl\" lang=\"ar\"><b>الحل النموذجي (للمقارنة بعد المحاولة):</b></p> <ul class=\"ar\" dir=\"rtl\" lang=\"ar\">" +
    Object.entries(d.worked_solution).map(([k, v]) => {
      const val = (v !== null && typeof v === "object") ? JSON.stringify(v) : String(v);
      return "<li><b>" + esc(k) + ":</b> " + esc(val) + "</li>";
    }).join(" ") + "</ul>";
  h += " <p class=\"ar\" dir=\"rtl\" lang=\"ar\"><b>التفسير العلمي:</b> " + esc(d.interpretation_ar) + "</p>";
  h += " <p class=\"ar\" dir=\"rtl\" lang=\"ar\"><b>معايير التقييم (الروبرك):</b></p> <ul class=\"ar\" dir=\"rtl\" lang=\"ar\">" +
    Object.entries(d.rubric_mapping).map(([k, v]) => "<li><b>" + esc(k) + ":</b> " + esc(v) + "</li>").join(" ") + "</ul>";
  h += " <p class=\"ar\" dir=\"rtl\" lang=\"ar\"><b>المخرجات القابلة للتقييم:</b></p> <ul class=\"ar\" dir=\"rtl\" lang=\"ar\">" +
    d.assessable_outputs.ar.map(o => "<li>" + esc(o) + "</li>").join(" ") + "</ul>";
  return h;
}

const newLabs = dlc.draft_labs.map(d => {
  const spec = labFiles[d.draft_id];
  if (!spec) fail("no lab spec for " + d.draft_id);
  const csvPath = path.join(ROOT, spec.csv);
  if (!fs.existsSync(csvPath)) fail("missing CSV " + spec.csv);
  const csvText = fs.readFileSync(csvPath, "utf8");
  return {
    id: spec.id,
    family: "lab",
    status: "ready",
    title_en: d.title_en + " (executable dataset)",
    title_ar: d.title_ar + " — بيانات قابلة للتنزيل والتحليل",
    html: labHtml(d, csvText, spec.dl),
    source: {
      file: "data/draft-labs-content-p31.json",
      datasets: [spec.csv],
      validated_by: "data/lab-analysis-outputs-p32.json"
    }
  };
});
labs.push(newLabs[0], newLabs[1], newLabs[2]);

/* spot integrity: worked-solution key numbers must appear in composed html */
const want = [
  ["lab_9", "2.93"], ["lab_10", "385"], ["lab_11", "75.0%"]
];
for (const [id, needle] of want) {
  const l = labs.find(x => x.id === id);
  if (!l.html.includes(needle)) fail("composed html for " + id + " missing expected value " + needle);
}

/* ---------- write AT + LABS ---------- */
fs.writeFileSync(atPath, J_AT(at));
fs.writeFileSync(labsPath, J_LABS(labs));

/* ---------- 3. learner-safe dataset (no answers, no source internals) ---------- */
const learnerTasks = at.tasks.map(t => {
  const c = JSON.parse(JSON.stringify(t));
  delete c.verified_answers;
  delete c.source;
  delete c.standards_refs;
  return c;
});
const learner = {
  schema: "epiacademy.assessment-tasks-learner/1",
  date: DATE,
  title_en: "Independent performance assessments",
  title_ar: "مهام الأداء المستقل — التقييم القائم على الكفاءة",
  note: "مهام تقييم مستقلة قائمة على الكفاءات الست. لكل مهمة: السيناريو، المعطيات، المخرجات المطلوبة، " +
    "حد الإتقان، والأخطاء المنهجية التي تُبطل الاجتياز. أجب من عملك الخاص قبل مقارنة أي حل نموذجي.",
  pass_rule: at.pass_rule,
  rubric_domains: at.rubric_domains,
  tasks: learnerTasks
};
const learnerPath = path.join(DATA, "assessment-tasks-learner-p34.json");
fs.writeFileSync(learnerPath, J_NEW(learner));
const learnerStr = fs.readFileSync(learnerPath, "utf8");
if (learnerStr.includes("verified_answers")) fail("answer leak into learner dataset");

/* ---------- report ---------- */
console.log("merged tasks: 13 -> " + at.tasks.length);
console.log("merged labs:  13 -> " + labs.length);
console.log("AT_SHA=" + shaFile(atPath));
console.log("LABS_SHA=" + shaFile(labsPath));
console.log("LEARNER_SHA=" + shaFile(learnerPath) + " (" + fs.statSync(learnerPath).size + " B)");
console.log("deterministic: fixed DATE=" + DATE + ", no timestamps, no randomness");
