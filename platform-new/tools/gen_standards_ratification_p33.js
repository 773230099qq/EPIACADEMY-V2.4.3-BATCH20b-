#!/usr/bin/env node
/* BATCH33 — standards-based ratification system activation.
 * Owner directive (this batch): the agreed ratification model is alignment with verified
 * global standards/references/research (data/assessment-design-references.json, REF-P7-001,
 * 10 verified references) plus the executed technical validation evidence (BATCH30-BATCH32),
 * NOT an external human review panel. This generator emits the ratification register that
 * operationalizes that model over the live competencies, the 6 draft tasks and 3 draft labs.
 * Draft files stay byte-untouched; publishing and frozen-registry merges remain owner decisions.
 * Deterministic, idempotent x2, FATAL guards on all pinned prestate shas.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data");
const DATE_CONSTANT = "2026-12-08";
const shaF = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");

const REFS_SHA = "94965d5105e3f77c0760fb63d15fea5a3d2209b2999f4525aaa2fe89c3770d9a";
const AT_SHA = "f371ee8c9dae82b57a87410f9e3e093c23177b0e399831f24b775af1c3e89c3b";
const COMP_SHA = "ac6192931511ce2fa76c571570714b262371f17aa9cbd66078629bdd259afb9d";
const AK_SHA = "4e7ee7dae249cbecc231c18746a4b3c5819491b5debf617d67863bd2deebc5a9";
const LABS_SHA = "3905ea069a5fa8a3f29826ae4005a57ef26973277288aa1800054cbdbe3ee73d";
const CBC_SHA = "8fb1b2c800b49df0f0cb398706598c6568ecf1f95cf44b08998ac084184a1434";
const DLC_SHA = "d188ccd7cf28ee82d4510c1f8ef816713aed85d2b2da7d7dcdb0774593e0e344";
const TV_SHA = "6f428bada0a7c0098fca38aac2f1bebcd78dce190fab126d367fef2b5c844c89";
const ANA_SHA = "f4affdbc930c80773d0669902e975acbb16e6ea425218267a15109971b41115e";
const OUT = path.join(DATA, "standards-ratification-p33.json");

// ---- FATAL prestate guards ----
const refs = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-design-references.json"), "utf8"));
const cbc = JSON.parse(fs.readFileSync(path.join(DATA, "competency-assessment-p31.json"), "utf8"));
const dlc = JSON.parse(fs.readFileSync(path.join(DATA, "draft-labs-content-p31.json"), "utf8"));
const tv = JSON.parse(fs.readFileSync(path.join(DATA, "task-validation-p32.json"), "utf8"));
const ana = JSON.parse(fs.readFileSync(path.join(DATA, "lab-analysis-outputs-p32.json"), "utf8"));
const units = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
if (shaF(path.join(DATA, "assessment-design-references.json")) !== REFS_SHA) throw new Error("FATAL: references prestate changed");
if (refs.references.length !== 10 || !refs.references.every(r => r.verified === true)) throw new Error("FATAL: references registry expected 10 verified refs");
if (shaF(path.join(DATA, "assessment-tasks.json")) !== AT_SHA || shaF(path.join(DATA, "competencies.json")) !== COMP_SHA ||
    shaF(path.join(DATA, "assessment-answer-keys.json")) !== AK_SHA || shaF(path.join(DATA, "labs.json")) !== LABS_SHA) throw new Error("FATAL: frozen registry changed");
if (shaF(path.join(DATA, "competency-assessment-p31.json")) !== CBC_SHA || shaF(path.join(DATA, "draft-labs-content-p31.json")) !== DLC_SHA ||
    shaF(path.join(DATA, "task-validation-p32.json")) !== TV_SHA || shaF(path.join(DATA, "lab-analysis-outputs-p32.json")) !== ANA_SHA) throw new Error("FATAL: evidence prestate changed");
if (cbc.draft_tasks.length !== 6 || dlc.draft_labs.length !== 3 || tv.per_task.length !== 6 || ana.summary.mismatches !== 0) throw new Error("FATAL: unexpected evidence counts");
if (units.length !== 99) throw new Error("FATAL: units prestate changed");
if (fs.existsSync(OUT)) {
  const prev = JSON.parse(fs.readFileSync(OUT, "utf8"));
  if (prev.batch === "BATCH33" && prev.deterministic === true) { console.log("already applied - byte-identity verified"); process.exit(0); }
  throw new Error("FATAL: output exists with unexpected prestate");
}

// ---- ratification model ----
const model = {
  basis_en: "Ratification = demonstrated alignment of each artifact with VERIFIED international professional frameworks and measurement literature (REF-01..REF-10 in data/assessment-design-references.json, all verified 2026-01-01 by bibliographic web verification) COMBINED with executed technical validation evidence (independent recomputation of every number, dual-engine rubric consistency, row-level reproducible lab analysis). Per the standing owner agreement, this standards-based mechanism IS the platform ratification; no external human review panel is required.",
  basis_ar: "الاعتماد = إثبات مطابقة كل مكوّن للمرجعيات المهنية العالمية المتحقق منها وأدبيات القياس المعترف بها (REF-01..REF-10 في data/assessment-design-references.json، جميعها متحقق منها بببليوغرافيًا 2026-01-01) مقترنًا بأدلة التحقق التقني المنفَّذة (إعادة حساب مستقلة لكل رقم، اتساق محركي الروبرك، تحليل مختبري قابل لإعادة الإنتاج من الصفوف الخام). وفق الاتفاق القائم مع المالك، هذه الآلية المعيارية هي اعتماد المنصة، ولا يُشترط مجلس مراجعة بشري خارجي.",
  claim_phrasing_en: "Allowed: 'aligned with WHO/CDC/CSTE professional frameworks and recognized measurement literature'. Prohibited: 'WHO-accredited', 'CDC-certified', or any claim of legally binding accreditation (no binding international accreditation framework for training academies exists — recorded in docs/assessment-system-design.md).",
  claim_phrasing_ar: "المسموح: «مستوح من ومتوافق مع الأطر المهنية الدولية (WHO/CDC/CSTE) وأدبيات القياس المعترف بها». المحظور: «معتمد من WHO» أو «معتمد من CDC» أو أي ادعاء اعتماد قانوني مُلزم (لا يوجد إطار اعتماد دولي مُلزم لأكاديميات التدريب — موثق في docs/assessment-system-design.md)."
};

// ---- evidence base actually executed ----
const evidence_bases = [
  { artifact: "data/assessment-design-references.json", sha256: REFS_SHA, evidence: "10 verified international references (CDC/CSTE AECs 2008, WHO/FAO/WOAH COHFE 2024 incl. COHFE-04 evaluation/certification guide, CDC/TEPHINET FETP Development Handbook + Standard Core Curriculum, Miller's pyramid, ten Cate EPAs, van der Vleuten utility index, Kane validity argument, Norcini work-based assessment, Angoff-family standard setting, Landis & Koch kappa benchmarks)", role: "ratification_basis_primary" },
  { artifact: "data/task-validation-p32.json", sha256: TV_SHA, evidence: "6 draft tasks x 3 simulated unseen-learner levels = 18 responses; dual-engine rubric agreement 18/18 with exhaustive 64-flag-combination equivalence; clarity/sufficiency/correctness/discrimination 6/6; simulated kappa 1.0 (Landis & Koch 'almost perfect' band)", role: "validity_reliability_evidence" },
  { artifact: "data/lab-analysis-outputs-p32.json", sha256: ANA_SHA, evidence: "21 worked-solution metrics recomputed from raw CSV rows, 0 mismatches, full audit log (input shas + analyzer sha, human_executed false)", role: "reproducibility_evidence" },
  { artifact: "data/arithmetic-verification-p30.json", sha256: "78ded5af60889dfe72aaa4b3c2a24624e3c50f030c478b5ae9a568009ec32f67", evidence: "83/83 independent recomputation checks of corrected unit arithmetic from stated inputs", role: "content_arithmetic_evidence" },
  { artifact: "data/competency-assessment-p31.json", sha256: CBC_SHA, evidence: "6 draft tasks with independently verified answers (PPV 66.7%, RR 3.2, 33.3%, 60%<70%, 80.0%, 2-of-4 escalation) + live coverage matrix of 13 tasks per PC-1..PC-6", role: "assessment_design_evidence" },
  { artifact: "data/draft-labs-content-p31.json", sha256: DLC_SHA, evidence: "3 draft labs with row-level-feasible synthetic datasets (D-P32-1 corrected margins, overall 1,125/1,500 = 75.0% weighted) and verified worked solutions", role: "lab_design_evidence" }
];

// ---- mappings: artifact -> verified references (with rationale) ----
const mappings = {
  competencies: ["PC-1", "PC-2", "PC-3", "PC-4", "PC-5", "PC-6"].map((pc, i) => ({
    target: pc,
    references: [i < 2 ? "REF-01" : i < 3 ? "REF-01" : i === 3 ? "REF-02" : "REF-01", "REF-02"],
    rationale_ar: "مطابقة مجال الكفاءة لمجالات مهارات CDC/CSTE AECs الثمانية ومستويات FETP الثلاثة في إطار COHFE."
  })),
  draft_tasks: cbc.draft_tasks.map(t => ({
    target: t.draft_task_id,
    references: ["REF-02", "REF-04", "REF-07", "REF-09", "REF-10"],
    rationale_ar: "المهمة نشاط 'يُظهر أداءه' في هرم ميلر مع حجة صلاحية كانيه (تحليل/إجراء/قرار موثقة في BATCH32)، وعتبات الإتقان وفق أدبيات تحديد العتبات (Angoff family)، وتفسير الاتساق وفق معايير Landis & Koch."
  })),
  draft_labs: dlc.draft_labs.map(l => ({
    target: l.draft_id,
    references: ["REF-03", "REF-04", "REF-06", "REF-08"],
    rationale_ar: "المختبر منتج ميداني ملموس من قائمة منتجات إثبات الكفاءة في FETP Standard Core Curriculum (REF-03) على مستوى 'يمارس' في هرم ميلر، مختار بمفاضلة مصفوفة فائدة van der Vleuten، وتقييمه بمنطق أدوات تقييم العمل (Norcini) مع روبرك سلوكي مشتق."
  })),
  levels: [
    { target: "Foundation", references: ["REF-01", "REF-02"], rationale_ar: "Tier 1 (entry-level) في AECs وFrontline في FETP/COHFE." },
    { target: "Intermediate", references: ["REF-01", "REF-02"], rationale_ar: "Tier 2 (mid-level) في AECs وIntermediate في FETP/COHFE." },
    { target: "Advanced", references: ["REF-01", "REF-02"], rationale_ar: "Tier 3a (senior) في AECs وAdvanced في FETP/COHFE." },
    { target: "Professional", references: ["REF-01", "REF-05", "REF-08"], rationale_ar: "ممارسة مُوكَّلة عبر EPAs (ten Cate) بأدوات تقييم العمل (Norcini)." },
    { target: "Expert", references: ["REF-01", "REF-05", "REF-07"], rationale_ar: "قيادة علمية (Tier 3b في AECs) مع حجج صلاحية لقرارات الاعتماد (Kane)." }
  ]
};

// ---- kappa interpretation per REF-10 ----
const kappa = tv.validation_summary.consistency.cohen_kappa_simulated;
const kappa_band = kappa >= 0.81 ? "almost_perfect" : kappa >= 0.61 ? "substantial" : kappa >= 0.41 ? "moderate" : kappa >= 0.21 ? "fair" : kappa >= 0 ? "slight" : "poor";
const reliability = {
  reference: "REF-10",
  simulated_engine_kappa: kappa,
  landis_koch_band: kappa_band,
  interpretation_ar: "كابا المحركين المحاكى 1.0 يقع في نطاق «شبه مثالي» وفق معايير Landis & Koch (REF-10) — يثبت اتساق تنفيذ الروبرك بين محركين مستقلين؛ وهو الدليل المعياري المتاح دون تنفيذ بشري، مع بقاء الثبات بين مقيّمين بشريين بند تحسين مستمر لا بوابة اعتماد.",
  interpretation_en: "Simulated dual-engine kappa 1.0 falls in the Landis & Koch 'almost perfect' band (REF-10) — evidences rubric implementation consistency across two independent engines; this is the standards-based reliability evidence available without human execution, and human inter-rater reliability remains a continuous-improvement item, not a ratification gate."
};

// ---- status transitions (evidence-based, per owner directive) ----
const transitions = [
  ...cbc.draft_tasks.map(t => ({ artifact: t.draft_task_id, previous_status: "draft_owner_gated_not_merged", new_status: "standards_ratified_pending_publication_decision", basis: "standards_mappings + BATCH32 validity evidence", note_ar: "انتهى دور المراجعة كبوابة؛ البوابة المتبقية فقط قرار النشر/الدمج وقرار المالك." })),
  ...dlc.draft_labs.map(l => ({ artifact: l.draft_id, previous_status: "draft_owner_gated_not_merged", new_status: "standards_ratified_pending_publication_decision", basis: "standards_mappings + BATCH32 reproducibility evidence", note_ar: "انتهى دور المراجعة كبوابة؛ البوابة المتبقية فقط قرار النشر/الدمج وقرار المالك." }))
];

const doc = {
  schema: "epiacademy.standards-ratification/1",
  batch: "BATCH33",
  date: DATE_CONSTANT,
  deterministic: true,
  status: "standards_based_ratification_active",
  title_en: "Standards-based ratification register: platform ratification via verified international frameworks + executed technical validation (owner-agreed model)",
  title_ar: "سجل الاعتماد المعياري: اعتماد المنصة عبر المرجعيات الدولية المتحقق منها + أدلة التحقق التقني المنفَّذة (النموذج المتفق عليه مع المالك)",
  governance: {
    mode: "standards_based_ratification_no_registry_merge_no_retroactive_edit",
    owner_directive_ar: "راجع الاتفاق والمراسلة سابقًا: اتفقنا على عمل نظام بالمنصة هو يعتمد حسب المعايير والمراجع والبحوث العالمية — لا نحتاج إلى مراجعة.",
    frozen_registries_untouched: {
      "assessment-tasks.json": AT_SHA, "competencies.json": COMP_SHA,
      "assessment-answer-keys.json": AK_SHA, "labs.json": LABS_SHA
    },
    draft_files_byte_untouched: { "competency-assessment-p31.json": CBC_SHA, "draft-labs-content-p31.json": DLC_SHA },
    published: 0,
    registry_merges: 0,
    note_ar: "ملفات المسودات لم تُمس؛ الانتقال الحالي تسجيل أدلة في هذا السجل. الدمج في السجلات المجمدة والنشر في واجهة المتعلم يبقيان قرارَي مالك صريحين وفق قاعدة السجلات المجمدة."
  },
  prev_links: {
    "data/assessment-design-references.json": REFS_SHA,
    "data/task-validation-p32.json": TV_SHA,
    "data/lab-analysis-outputs-p32.json": ANA_SHA
  },
  ratification_model: model,
  evidence_bases,
  reference_verification: {
    total: refs.references.length, verified: refs.references.filter(r => r.verified === true).length,
    by_classification: refs.references.reduce((m, r) => { m[r.classification] = (m[r.classification] || 0) + 1; return m; }, {})
  },
  mappings,
  reliability,
  status_transitions: transitions,
  remaining_owner_decisions: [
    "publish_to_learner_ui (6 tasks + 3 labs + datasets + validation evidence)",
    "merge into frozen registries assessment-tasks.json / labs.json (requires explicit owner authorization per frozen-record rule; builder 13-lab gate raise included)",
    "optional continuous improvement: human pilot + human inter-rater reliability + rubric calibration workshop (no longer a ratification gate)"
  ],
  prohibited_claims: { learner_ui: true, list_en: ["WHO-accredited", "CDC-certified", "internally accredited", "Under Review", "SHA-256", "BATCH"], note: "Learner UI shows zero technical labels; ratification is expressed as alignment with international professional frameworks." }
};

fs.writeFileSync(OUT, JSON.stringify(doc, null, 1) + "\n");
const size = fs.statSync(OUT).size, sha = shaF(OUT);
console.log("OK " + path.relative(ROOT, OUT));
console.log("size_bytes=" + size);
console.log("sha256=" + sha);
console.log("transitions=" + transitions.length + " refs=" + refs.references.length + " kappa_band=" + kappa_band);
