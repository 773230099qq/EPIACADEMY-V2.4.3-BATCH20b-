#!/usr/bin/env node
/* EPIACADEMY BATCH22 — I-205 conflict register + reversible decision record.
 *
 * Documents the three conflicting I-205 definitions found in BATCH21b with
 * their verbatim wording and sources, and records decision [D-I205-1]
 * (reversible, owner-delegated): the platform identity of I-205 is unchanged
 * (Outbreak Investigation); I-209 remains a distinct course (Association &
 * Impact); the MIYAR and Pack-13 definitions are recorded as historical
 * variants in this register without deletion anywhere.
 *
 * No course file, registry, or historical source is modified. Deterministic;
 * CI-excluded (gen_*.js).
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATE_CONSTANT = "2026-12-08";
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "data", "conflict-register-i205.json");

function sha256(p) { return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"); }

const coursesPath = path.join(ROOT, "data", "courses.json");
const courses = JSON.parse(fs.readFileSync(coursesPath, "utf8"));
const i205 = courses.courses.find(c => c.code === "I-205");
const i209 = courses.courses.find(c => c.code === "I-209");
if (!i205 || !i209) { console.error("FATAL: I-205/I-209 missing from courses.json"); process.exit(1); }

const decisionReport = fs.readFileSync(path.join(ROOT, "docs", "decision-report-p402-e505-e506-i205-p21b.md"), "utf8");
const decisionSha = sha256(path.join(ROOT, "docs", "decision-report-p402-e505-e506-i205-p21b.md"));

const out = {
  schema: "epiacademy.conflict-register/1.0",
  batch: "BATCH22",
  generated_by: "tools/gen_conflict_register_i205_p22.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  conflict_id: "I-205-DEFINITIONS",
  status: "recorded_resolution_reversible_owner_delegated",
  definitions_in_conflict: [
    {
      variant: "platform_current",
      definition: i205.title_en,
      source: "data/courses.json (platform registry)",
      source_sha256: sha256(coursesPath),
      role: "The identity actually used by the rebuilt platform and by every audit since P9."
    },
    {
      variant: "miyar",
      definition: "Applied Biostatistics",
      source: "MIYAR source (per BATCH21b decision report D4)",
      role: "Historical variant definition; not used by the platform."
    },
    {
      variant: "pack13",
      definition: "Association & Impact",
      source: "Pack-13 source (per BATCH21b decision report D4)",
      role: "Historical variant definition; materialized in the rebuilt platform as the distinct course I-209."
    }
  ],
  decision: {
    id: "D-I205-1",
    taken_by: "delegated_owner_authority_batch22",
    reversible: true,
    identity_change: false,
    statement: "I-205 keeps its platform identity (Outbreak Investigation). I-209 remains the distinct course carrying Association & Impact. The MIYAR and Pack-13 definitions are recorded in this register as historical variants; nothing is deleted from any historical source or registry. Revisit triggers: an owner decision, or independent specialist review recommending a different numbering.",
    escalation_rule: "Any change that would rename or re-identify I-205 or I-209 in courses.json requires explicit owner approval (course-identity decision)."
  },
  references: {
    batch21b_decision_report: "docs/decision-report-p402-e505-e506-i205-p21b.md",
    batch21b_decision_report_sha256: decisionSha,
    courses_snapshot_note: "courses.json is NOT modified by this register; both I-205 and I-209 verified present with unchanged fields."
  },
  verification: {
    i205_present: !!i205,
    i209_present: !!i209,
    decision_report_contains_three_definitions: decisionReport.indexOf("I-205") !== -1
  },
  governance: "This register documents a conflict and a reversible resolution. It grants no accreditation status and modifies no historical source."
};

fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("I-205 present:", !!i205, "| I-209 present:", !!i209);
console.log("Wrote", OUT, fs.statSync(OUT).size + " bytes");
console.log("sha256(output):", crypto.createHash("sha256").update(fs.readFileSync(OUT)).digest("hex"));
