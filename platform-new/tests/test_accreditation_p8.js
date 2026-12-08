#!/usr/bin/env node
/* P8 — accreditation engine scenario tests. Expected statuses hand-derived from
 * the decision-rule in accreditation-standards.json (mandatory-fail > escalation
 * > conditional flags > quality gate, capped by domain ceiling). */
const eng = require("../lib/accreditation-engine.js");

let failures = 0;
function check(name, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
  if (!cond) failures++;
}

function mkDomain(ceiling) {
  return {
    id: "DX", name_ar: "test", accreditation_ceiling: ceiling,
    criteria: [
      { id: "X-M1", mandatory: true, text_ar: "a" },
      { id: "X-M2", mandatory: true, text_ar: "b" },
      { id: "X-E1", mandatory: true, exception: true, text_ar: "e" },
      { id: "X-Q1", mandatory: false, text_ar: "q1" },
      { id: "X-Q2", mandatory: false, text_ar: "q2" }
    ]
  };
}
const fullEv = {
  "X-M1": { met: true }, "X-M2": { met: true },
  "X-E1": { met: true }, "X-Q1": { met: true }, "X-Q2": { met: true },
  exception_flags: []
};
const TH = { default: 0.75 };

/* 1-2: clean full pass → auto Internally Accredited */
let r = eng.decide(mkDomain("Internally Accredited"), eng.evaluateCriterion ? {
  "X-M1": eng.evaluateCriterion(mkDomain("Internally Accredited").criteria[0], fullEv),
  "X-M2": eng.evaluateCriterion(mkDomain("Internally Accredited").criteria[1], fullEv),
  "X-E1": eng.evaluateCriterion(mkDomain("Internally Accredited").criteria[2], fullEv),
  "X-Q1": eng.evaluateCriterion(mkDomain("Internally Accredited").criteria[3], fullEv),
  "X-Q2": eng.evaluateCriterion(mkDomain("Internally Accredited").criteria[4], fullEv),
  exception_flags: []
} : fullEv, fullEv, TH);
r = eng.decide(mkDomain("Internally Accredited"),
  { "X-M1": { met: true }, "X-M2": { met: true }, "X-E1": { met: true }, "X-Q1": { met: true }, "X-Q2": { met: true }, exception_flags: [] },
  fullEv, TH);
check("all mandatory + quality 1.0 + no flags → auto Internally Accredited",
  r.status === "Internally Accredited" && r.auto === true && r.escalate_to_independent_review === false,
  r.status);

/* quality gate */
const q50 = { "X-M1": { met: true }, "X-M2": { met: true }, "X-E1": { met: true }, "X-Q1": { met: true }, "X-Q2": { met: false }, exception_flags: [] };
r = eng.decide(mkDomain("Internally Accredited"), q50, q50, TH);
check("quality 0.5 < 0.75 → Conditional with quality condition, not accredited",
  r.status === "Conditional" && r.conditions.some(c => c.includes("0.50")), r.status);

/* exception criterion routed to independent review */
const exEv = { "X-M1": { met: true }, "X-M2": { met: true }, "X-E1": { met: false, route: "independent_review", reason_ar: "مصادقة المالك معلقة بانتظار مراجعة مستقلة" }, "X-Q1": { met: true }, "X-Q2": { met: true }, exception_flags: [] };
r = eng.decide(mkDomain("Internally Accredited"), exEv, exEv, TH);
check("unmet exception criterion → Under Review escalated (never auto-accredited)",
  r.status === "Under Review" && r.auto === false && r.escalate_to_independent_review === true, r.status);

/* mandatory fail paths */
const remEv = { "X-M1": { met: false, remediation_ar: "استكمال الدليل الناقص" }, "X-M2": { met: true }, "X-E1": { met: true }, "X-Q1": { met: true }, "X-Q2": { met: true }, exception_flags: [] };
r = eng.decide(mkDomain("Internally Accredited"), remEv, remEv, TH);
check("mandatory fail WITH documented remediation → Conditional", r.status === "Conditional", r.status);
const hardEv = { "X-M1": { met: false, reason_ar: "معادلة غير متحققة" }, "X-M2": { met: true }, "X-E1": { met: true }, "X-Q1": { met: true }, "X-Q2": { met: true }, exception_flags: [] };
r = eng.decide(mkDomain("Internally Accredited"), hardEv, hardEv, TH);
check("mandatory fail WITHOUT remediation → Rejected", r.status === "Rejected", r.status);

/* ceiling enforcement */
r = eng.decide(mkDomain("Validated"), { "X-M1": { met: true }, "X-M2": { met: true }, "X-E1": { met: true }, "X-Q1": { met: true }, "X-Q2": { met: true }, exception_flags: [] }, fullEv, TH);
check("domain ceiling Validated caps a fully-passing component at Validated (tests-pass ≠ accredited)",
  r.status === "Validated" && r.reasons.some(s => s.includes("سقف")), r.status);

/* exception flags */
const ftf = { exception_flags: ["field_testing_required"] };
r = eng.decide(mkDomain("Internally Accredited"), { ...fullEv, ...ftf }, { ...fullEv, ...ftf }, TH);
check("field_testing_required flag → Validated ceiling with documented reason",
  r.status === "Validated" && r.reasons.some(s => s.includes("ميدانية")), r.status);
const orp = { exception_flags: ["owner_ratification_pending"] };
r = eng.decide(mkDomain("Internally Accredited"), { ...fullEv, ...orp }, { ...fullEv, ...orp }, TH);
check("owner_ratification_pending → Conditional (auto-creditable after ratification recorded)",
  r.status === "Conditional" && r.conditions.some(c => c.includes("مصادقة")), r.status);
const irr = { exception_flags: ["independent_review_required"] };
r = eng.decide(mkDomain("Internally Accredited"), { ...fullEv, ...irr }, { ...fullEv, ...irr }, TH);
check("independent_review_required → Under Review, not auto", r.status === "Under Review" && r.auto === false, r.status);
const stl = { exception_flags: ["evidence_stale"] };
r = eng.decide(mkDomain("Internally Accredited"), { ...fullEv, ...stl }, { ...fullEv, ...stl }, TH);
check("evidence_stale → Under Review for re-evaluation", r.status === "Under Review", r.status);

/* transitions */
check("transition rules: Draft→Under Review valid; Accredited→Accredited invalid; Rejected→Accredited invalid; Suspended→Under Review valid",
  eng.transition("Draft", "Under Review").valid === true &&
  eng.transition("Internally Accredited", "Internally Accredited").valid === false &&
  eng.transition("Rejected", "Internally Accredited").valid === false &&
  eng.transition("Suspended", "Under Review").valid === true &&
  eng.transition("Conditional", "Internally Accredited").valid === true);

/* suspension detection */
check("detectSuspension: Accredited→Rejected = true; Draft→Rejected = false",
  eng.detectSuspension({ decision: { status: "Internally Accredited" } }, { status: "Rejected" }) === true &&
  eng.detectSuspension({ decision: { status: "Draft" } }, { status: "Rejected" }) === false);

/* registry entry completeness + immutability flag + invalid transition recorded */
const entry = eng.makeRegistryEntry({
  component_id: "comp-x", domains: ["DX"],
  prev_entry: { decision: { status: "Draft" } },
  decision: { status: "Under Review", auto: false, reasons: ["r"], conditions: [] },
  criteria_results: { "X-M1": { met: true } }, evidence_digests: { "X-M1": "sha:abc" },
  timestamp: "2026-01-05T00:00:00Z", engine_version: "p8-1.0", standards_version: "p8-1.0"
});
check("registry entry: complete fields, append_only, valid transition recorded, unique id",
  entry.component_id === "comp-x" && entry.append_only === true && entry.transition_valid === true &&
  entry.prev_status === "Draft" && entry.entry_id.startsWith("comp-x#") &&
  entry.decision.status === "Under Review");
check("makeRegistryEntry throws without required args",
  (() => { try { eng.makeRegistryEntry({ component_id: "x" }); return false; } catch (e) { return true; } })());

/* quality score semantics */
check("computeQualityScore: no quality criteria → 1.0; 1 of 2 → 0.5",
  eng.computeQualityScore({ criteria: [{ id: "a", mandatory: true }] }, {}) === 1.0 &&
  eng.computeQualityScore(mkDomain("Validated"), { "X-Q1": { met: true }, "X-Q2": { met: false } }) === 0.5);

console.log(failures === 0 ? "\nALL 15 ACCREDITATION ENGINE TESTS PASSED" : `\n${failures} TEST(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
