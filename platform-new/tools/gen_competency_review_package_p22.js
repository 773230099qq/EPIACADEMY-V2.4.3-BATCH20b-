#!/usr/bin/env node
/* EPIACADEMY BATCH22 — specialist review package: recovered competency assets.
 *
 * Packages the four assets recovered in BATCH21b (V5 COMP-01..04, V5 rubric
 * C1–C6, DOCX LO-1..10, FV23 U64–U75 formative 12) into a specialist review
 * package, per the owner-approved direction to send the recovered V5 assets
 * (COMP-01..04 + rubric C1–C6) to specialist review as candidate framework
 * additions. Status: prepared_not_executed (mirrors P9c conventions: reviewer
 * fields empty, signoff not_signed). Nothing is merged into competencies.json
 * (PC-1..PC-6 untouched) and no accreditation status changes.
 * Deterministic; CI-excluded (gen_*.js).
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATE_CONSTANT = "2026-12-08";
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "data", "specialist-review-package-competencies-p22.json");
const gap = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "competencies-recovered-evidence.json"), "utf8"));
const comps = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "competencies.json"), "utf8"));
const p9c = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "specialist-review-package-p9c.json"), "utf8"));

const sha256f = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");

const candidateAssets = gap.recovered_assets.filter(a =>
  a.asset_id === "REC-V5-COMPETENCIES-01-04" || a.asset_id === "REC-V5-RUBRIC-C1-C6");
if (candidateAssets.length !== 2) { console.error("FATAL: expected the two V5 recovered assets"); process.exit(1); }

const out = {
  schema: "epiacademy.specialist-review-package/1.0",
  batch: "BATCH22",
  generated_by: "tools/gen_competency_review_package_p22.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  status: "prepared_not_executed",
  scope: "Candidate framework additions for specialist review: the two V5-recovered assets (COMP-01..04 competency definitions and rubric criteria C1–C6 with weights) recovered verbatim from platform-fixed-v6 in BATCH21b. LO-1..10 and the FV23 formative items are included as context only per their BATCH21b dispositions.",
  protocol_ref: "Follows the P9c specialist-review protocol (independent reviewers >=2; reviewer fields remain empty until a real review is executed).",
  protocol_source: { file: "data/specialist-review-package-p9c.json", sha256: sha256f(path.join(ROOT, "data", "specialist-review-package-p9c.json")), sections: Object.keys(p9c).slice(0, 8) },
  current_ratiated_framework: {
    file: "data/competencies.json",
    sha256: sha256f(path.join(ROOT, "data", "competencies.json")),
    competencies: comps.map(c => c.id)
  },
  candidate_assets: candidateAssets.map(a => ({
    asset_id: a.asset_id,
    class: a.class,
    source: a.source,
    source_sha256: a.source_sha256,
    items_count: Array.isArray(a.items) ? a.items.length : a.items_count,
    items_verbatim: a.items,
    notes: a.notes || null,
    disposition_from_batch21b: a.disposition
  })),
  review_questions: [
    "Are COMP-01..04, recovered verbatim from the V5 platform, independent of PC-1..PC-6, and should any become candidate practical competencies or sub-competencies?",
    "Do rubric criteria C1–C6 (weights 20/20/20/15/15/10, C6 non-compensatory) fit the P5/P6/P7 task-evaluation instruments without double counting?",
    "Does adopting any candidate change the GAP-C67 audit status or require re-attribution of any asset?"
  ],
  explicit_non_goals: [
    "No merge into data/competencies.json (PC-1..PC-6 remain the six ratified practical competencies).",
    "No GAP-C67 closure claim: this package does not assert that COMP-01..04 represent the historical 67-competency register.",
    "No accreditation status change; signoff stays not_signed until real independent review."
  ],
  signoff: { reviewer_1: null, reviewer_2: null, review_date: null, decision: null, signoff: "not_signed" },
  governance: "Prepared package only. Executing the review is a separate, human, independent step."
};

fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("Wrote", OUT, fs.statSync(OUT).size + " bytes");
console.log("sha256(output):", crypto.createHash("sha256").update(fs.readFileSync(OUT)).digest("hex"));
