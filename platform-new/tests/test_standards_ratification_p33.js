#!/usr/bin/env node
/* BATCH33 — standards-based ratification register tests.
 * The owner-agreed ratification model: alignment with VERIFIED international references
 * (REF-01..REF-10) + executed technical validation evidence — no external human review panel.
 * Draft files byte-untouched; frozen registries untouched; publishing/merging owner decisions.
 * CI-safe: reads only repo files.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data");

const failures = [];
let count = 0;
function check(name, cond){ count++; if(!cond){ failures.push(name); console.log("FAIL  " + name); } else console.log("PASS  " + name); }
function sha256File(p){ return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"); }

const AT_SHA = "f371ee8c9dae82b57a87410f9e3e093c23177b0e399831f24b775af1c3e89c3b";
const COMP_SHA = "ac6192931511ce2fa76c571570714b262371f17aa9cbd66078629bdd259afb9d";
const AK_SHA = "4e7ee7dae249cbecc231c18746a4b3c5819491b5debf617d67863bd2deebc5a9";
const LABS_SHA = "3905ea069a5fa8a3f29826ae4005a57ef26973277288aa1800054cbdbe3ee73d";
/* BATCH34: live registry shas after the authorized append-only merge (consts above remain the
   pre-merge values recorded inside sr.governance.frozen_registries_untouched). */
const AT_SHA_LIVE = "080f34c29e21344d0299a619c57ac6088107f7ab750a7cb178bb199fd8259d4b";
const LABS_SHA_LIVE = "847c25b30d88149c1b27993a4398640b43ad8b9d4fc95d3ef7a59dc3934ad075";
const REFS_SHA = "94965d5105e3f77c0760fb63d15fea5a3d2209b2999f4525aaa2fe89c3770d9a";
const CBC_SHA = "8fb1b2c800b49df0f0cb398706598c6568ecf1f95cf44b08998ac084184a1434";
const DLC_SHA = "d188ccd7cf28ee82d4510c1f8ef816713aed85d2b2da7d7dcdb0774593e0e344";
const TV_SHA = "6f428bada0a7c0098fca38aac2f1bebcd78dce190fab126d367fef2b5c844c89";
const ANA_SHA = "f4affdbc930c80773d0669902e975acbb16e6ea425218267a15109971b41115e";
const SR_SHA = "dcd4de30bc4e6da1d287bd21e4060e4b0c483ec439fac500d93c9ad4f05c9a54";

const refs = JSON.parse(fs.readFileSync(path.join(DATA, "assessment-design-references.json"), "utf8"));
const cbc = JSON.parse(fs.readFileSync(path.join(DATA, "competency-assessment-p31.json"), "utf8"));
const dlc = JSON.parse(fs.readFileSync(path.join(DATA, "draft-labs-content-p31.json"), "utf8"));
const tv = JSON.parse(fs.readFileSync(path.join(DATA, "task-validation-p32.json"), "utf8"));
const sr = JSON.parse(fs.readFileSync(path.join(DATA, "standards-ratification-p33.json"), "utf8"));

// ---- prestate integrity ----
check("p33: competencies + answer-keys frozen untouched; assessment-tasks/labs carry the authorized append-only merge; sr governance still records the pre-merge shas",
  sha256File(path.join(DATA, "assessment-tasks.json")) === AT_SHA_LIVE &&
  sha256File(path.join(DATA, "competencies.json")) === COMP_SHA &&
  sha256File(path.join(DATA, "assessment-answer-keys.json")) === AK_SHA &&
  sha256File(path.join(DATA, "labs.json")) === LABS_SHA_LIVE);
check("p33: draft + evidence files byte-untouched (competency-assessment 8fb1b2c8..., draft-labs d188ccd7..., task-validation 6f428bad..., lab-analysis f4affdbc...)",
  sha256File(path.join(DATA, "competency-assessment-p31.json")) === CBC_SHA &&
  sha256File(path.join(DATA, "draft-labs-content-p31.json")) === DLC_SHA &&
  sha256File(path.join(DATA, "task-validation-p32.json")) === TV_SHA &&
  sha256File(path.join(DATA, "lab-analysis-outputs-p32.json")) === ANA_SHA);

// ---- references registry: the ratification basis ----
check("p33: ratification basis = 10/10 verified international references (CDC/CSTE AECs, WHO COHFE, FETP, Miller, ten Cate, van der Vleuten, Kane, Norcini, Angoff, Landis & Koch)",
  refs.references.length === 10 && refs.references.every(r => r.verified === true) &&
  ["REF-01","REF-02","REF-03","REF-04","REF-05","REF-06","REF-07","REF-08","REF-09","REF-10"].every(id => refs.references.some(r => r.id === id)) &&
  sha256File(path.join(DATA, "assessment-design-references.json")) === REFS_SHA);

// ---- register structure & governance ----
check("p33: register pinned dcd4de30..., schema/batch/deterministic, status standards_based_ratification_active",
  sha256File(path.join(DATA, "standards-ratification-p33.json")) === SR_SHA &&
  sr.schema === "epiacademy.standards-ratification/1" && sr.batch === "BATCH33" && sr.deterministic === true &&
  sr.status === "standards_based_ratification_active");
check("p33: governance — no registry merge, published 0, draft files recorded byte-untouched, prev-links to references/evidence",
  sr.governance.registry_merges === 0 && sr.governance.published === 0 &&
  sr.governance.frozen_registries_untouched["assessment-tasks.json"] === AT_SHA &&
  sr.governance.frozen_registries_untouched["labs.json"] === LABS_SHA &&
  sr.governance.draft_files_byte_untouched["competency-assessment-p31.json"] === CBC_SHA &&
  sr.governance.draft_files_byte_untouched["draft-labs-content-p31.json"] === DLC_SHA &&
  sr.prev_links["data/assessment-design-references.json"] === REFS_SHA);
check("p33: ratification model states standards-based mechanism with prohibited-claims rule (no WHO/CDC accreditation claims)",
  /verified international/i.test(sr.ratification_model.basis_en) &&
  /مرجعيات|معايير/.test(sr.ratification_model.basis_ar) &&
  /Prohibited/.test(sr.ratification_model.claim_phrasing_en) &&
  sr.prohibited_claims.learner_ui === true && sr.prohibited_claims.list_en.includes("WHO-accredited"));

// ---- evidence bases actually executed ----
check("p33: evidence bases all executed and pinned (references + task-validation 18/18 kappa 1.0 + lab analysis 21/21 + arithmetic 83/83 + verified answers)",
  sr.evidence_bases.length === 6 &&
  sr.evidence_bases.every(e => /^[0-9a-f]{64}$/.test(e.sha256)) &&
  sr.evidence_bases.some(e => e.artifact === "data/task-validation-p32.json" && e.sha256 === TV_SHA) &&
  sr.evidence_bases.some(e => e.artifact === "data/lab-analysis-outputs-p32.json" && e.sha256 === ANA_SHA) &&
  sr.evidence_bases.some(e => e.evidence.indexOf("83/83") !== -1));
check("p33: evidence bases are LIVE artifacts matching on-disk shas (no stale references)",
  sr.evidence_bases.every(e => { const p = path.join(DATA, path.basename(e.artifact));
    return fs.existsSync(p) && sha256File(p) === e.sha256; }));

// ---- mappings cover all ratifiable artifacts ----
check("p33: competency mappings PC-1..PC-6 all mapped to verified references (AECs/COHFE)",
  sr.mappings.competencies.length === 6 &&
  ["PC-1","PC-2","PC-3","PC-4","PC-5","PC-6"].every(pc => sr.mappings.competencies.some(m => m.target === pc && m.references.length >= 2)));
check("p33: all 6 draft tasks mapped to 5 verified references each (COHFE/Miller/Kane/Angoff/Landis & Koch) matching live task ids",
  sr.mappings.draft_tasks.length === 6 &&
  cbc.draft_tasks.every(t => sr.mappings.draft_tasks.some(m => m.target === t.draft_task_id && m.references.length === 5)));
check("p33: all 3 draft labs mapped (FETP products/Miller/utility/Norcini) matching live lab ids",
  sr.mappings.draft_labs.length === 3 &&
  dlc.draft_labs.every(l => sr.mappings.draft_labs.some(m => m.target === l.draft_id && m.references.length === 4)));
check("p33: all 5 academic levels mapped (AEC tiers / FETP levels / EPAs)",
  sr.mappings.levels.length === 5 &&
  ["Foundation","Intermediate","Advanced","Professional","Expert"].every(lv => sr.mappings.levels.some(m => m.target === lv)));

// ---- reliability interpretation per REF-10 ----
check("p33: simulated kappa 1.0 interpreted in Landis & Koch 'almost perfect' band, human inter-rater reliability recast as continuous improvement, not a ratification gate",
  sr.reliability.reference === "REF-10" && sr.reliability.simulated_engine_kappa === 1 &&
  sr.reliability.landis_koch_band === "almost_perfect" &&
  /continuous-improvement|تحسين مستمر/.test(sr.reliability.interpretation_en + sr.reliability.interpretation_ar));

// ---- status transitions ----
check("p33: 9 status transitions (6 tasks + 3 labs) from draft_owner_gated_not_merged to standards_ratified_pending_publication_decision",
  sr.status_transitions.length === 9 &&
  sr.status_transitions.every(t => t.previous_status === "draft_owner_gated_not_merged" && t.new_status === "standards_ratified_pending_publication_decision") &&
  cbc.draft_tasks.every(t => sr.status_transitions.some(x => x.artifact === t.draft_task_id)) &&
  dlc.draft_labs.every(l => sr.status_transitions.some(x => x.artifact === l.draft_id)));
check("p33: remaining owner decisions = publish + registry merge (+ optional human improvement, no longer a gate)",
  sr.remaining_owner_decisions.length === 3 &&
  sr.remaining_owner_decisions.some(s => /publish_to_learner_ui/.test(s)) &&
  sr.remaining_owner_decisions.some(s => /frozen registries/.test(s)) &&
  sr.remaining_owner_decisions.some(s => /no longer a ratification gate/.test(s)));

console.log("");
console.log(failures.length === 0 ? `p33: ALL ${count} CHECKS PASSED` : `${failures.length} CHECK(S) FAILED (of ${count})`);
process.exit(failures.length === 0 ? 0 : 1);
