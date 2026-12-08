#!/usr/bin/env node
/* P9 — item-level accreditation engine scenario tests (15). */
const path = require("path");
const fs = require("fs");
const eng = require("../lib/accreditation-item-engine.js");

const ROOT = path.join(__dirname, "..");
let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log("PASS ", name); }
  else { fail++; console.log("FAIL ", name); }
}
const TS = "2026-01-05T00:00:00Z";
const standards = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "accreditation-standards-p9.json"), "utf8"));
const domBy = {};
for (const d of standards.domains) domBy[d.id] = d;
const TH = Object.assign({ default: 0.75 }, standards.quality_thresholds_current);

function unitDomainResults(overrides, evOverrides) {
  const d = domBy["IT-UNIT"];
  const ev = Object.assign({
    "U-M1": { met: true, reason_ar: "objectives" },
    "U-M2": { met: true, reason_ar: "content" },
    "U-M3": { met: true, reason_ar: "plan" },
    "U-M4": { met: true, reason_ar: "decided" },
    "U-E1": { met: false, route: "independent_review", reason_ar: "no human review" },
    "U-Q1": { met: true, reason_ar: "refs" },
    "U-Q2": { met: true, reason_ar: "bloom" },
    "U-Q3": { met: true, reason_ar: "expansion" },
    exception_flags: []
  }, evOverrides || {});
  const results = {};
  for (const c of d.criteria) results[c.id] = { id: c.id, met: ev[c.id] ? !!ev[c.id].met : false, reason_ar: (ev[c.id] || {}).reason_ar || "" };
  return { d, ev, results };
}
function makeUnitCard(overrides, evOverrides, decisionOverrides) {
  const { d, ev, results } = unitDomainResults(overrides, evOverrides);
  const decision = Object.assign(eng.decide(d, results, ev, TH), decisionOverrides || {});
  return eng.buildItemCard({
    item_type: "unit", item_id: "TEST", title_ar: "وحدة اختبار", domain_id: "IT-UNIT",
    decision, criteria_results: results, evidence_map: ev, prev_entry: null,
    timestamp: TS, engine_version: "p9-engine-1.0", standards_version: "p9-standards-1.0"
  });
}

/* 1 — clean unit-like item: all mandatory evidence met except the accuracy
 * exception → escalated to independent review, never auto-accredited */
const clean = makeUnitCard();
check("clean item with unmet accuracy exception → Under Review, auto=false, escalated",
  clean.decision.status === "Under Review" && clean.decision.auto === false &&
  clean.decision.escalate_to_independent_review === true);

/* 2 — card completeness */
check("item card is complete: append_only, card_kind, review_due +6 months, gaps list",
  clean.append_only === true && clean.card_kind === "p9_item_card" &&
  clean.review_due === "2026-07-05" && Array.isArray(clean.gaps) &&
  clean.gaps.length === 1 && clean.gaps[0].criterion_id === "U-E1");

/* 3 — buildItemCard argument validation */
let threw = false;
try { eng.buildItemCard({ item_type: "unit" }); } catch (e) { threw = true; }
check("buildItemCard throws without item_id/decision/criteria_results/timestamp", threw);

/* 4 — collectGaps: failed only, remediation passthrough */
const gaps = eng.collectGaps(
  { A: { id: "A", met: true }, B: { id: "B", met: false, reason_ar: "x" }, C: { id: "C", met: false, reason_ar: "y" } },
  { B: { remediation_ar: "fix-B" } });
check("collectGaps returns failed criteria only with remediation passthrough",
  gaps.length === 2 && gaps[0].criterion_id === "B" && gaps[0].remediation_ar === "fix-B" &&
  gaps[1].criterion_id === "C" && gaps[1].remediation_ar === null);

/* 5 — mandatory unmet WITH fix path precedes escalation → Conditional */
const cond = makeUnitCard(null, { "U-M4": { met: false, reason_ar: "undecided", remediation_ar: "fix linkage" } });
check("mandatory unmet with remediation → Conditional even with unmet exception",
  cond.decision.status === "Conditional" && cond.decision.auto === true &&
  cond.gaps.some(g => g.criterion_id === "U-M4"));

/* 6 — reviewDue 6-month policy */
check("reviewDue adds exactly 6 months (2026-01-05 → 2026-07-05)",
  eng.reviewDue("2026-01-05T00:00:00Z") === "2026-07-05" &&
  eng.reviewDue("2026-11-30T00:00:00Z") === "2027-05-30");

/* 7 — calibration distribution exact */
const cal = eng.calibrateThresholds([0.0, 0.5, 1.0], { floor: 0.75 });
check("calibrateThresholds distribution exact (n=3, median=0.5, proposed floored at 0.75)",
  cal.distribution.n === 3 && cal.distribution.median === 0.5 &&
  cal.distribution.min === 0 && cal.distribution.max === 1 && cal.proposed_threshold === 0.75);

/* 8 — calibration rises above floor when median is higher */
const cal2 = eng.calibrateThresholds([1, 1, 0.9, 0.85, 1], { floor: 0.75 });
check("calibrateThresholds proposed = median rounded to 0.05 when above floor",
  cal2.proposed_threshold === 1);

/* 9 — calibration is explicitly [D], not proven */
check("calibrateThresholds marks proposal as design decision, not scientifically proven",
  /غير مثبتة/.test(cal.proven_ar) && /design|\[D\]|تصميمية/.test(cal.method_ar + cal.proven_ar));

/* 10 — calibration throws on empty input */
threw = false;
try { eng.calibrateThresholds([]); } catch (e) { threw = true; }
check("calibrateThresholds throws on empty scores", threw);

/* 11 — corrective actions: one open CAP per Conditional/Rejected/Suspended card only */
const cards = [clean, cond, makeUnitCard(null, null, { status: "Rejected", auto: true }),
  makeUnitCard(null, null, { status: "Internally Accredited", auto: true })];
const caps = eng.planCorrectiveActions(cards);
check("planCorrectiveActions creates open CAPs only for Conditional/Rejected/Suspended",
  caps.length === 2 && caps.every(c => c.fix_state === "open") &&
  caps[0].action_id === "CAP-P9-001" && caps[1].action_id === "CAP-P9-002" &&
  caps[0].failed_criteria.includes("U-M4") && caps[1].failed_criteria.includes("U-E1") &&
  caps[1].append_only === true);

/* 12 — critical scientific error → suspension recommended from any prior status */
const fromUR = eng.criticalErrorSuspension(clean, { status: "Internally Accredited" }, true);
const fromIA = eng.criticalErrorSuspension(
  Object.assign({}, clean, { decision: { status: "Internally Accredited" } }), { status: "Conditional" }, true);
check("criticalErrorSuspension: documented critical scientific error suspends regardless of path",
  fromUR.suspend === true && fromIA.suspend === true && /تعليق/.test(fromUR.reason_ar));

/* 13 — without a critical error, falls back to P8 transition semantics */
const noErr = eng.criticalErrorSuspension(
  Object.assign({}, clean, { decision: { status: "Internally Accredited" } }), { status: "Conditional" }, false);
const stable = eng.criticalErrorSuspension(
  Object.assign({}, clean, { decision: { status: "Under Review" } }), { status: "Internally Accredited" }, false);
check("criticalErrorSuspension without error follows detectSuspension semantics (IA→Conditional true; UR→IA false)",
  noErr.suspend === true && stable.suspend === false);

/* 14 — suspension transitions legal in the 7-state table */
check("transition table allows IA→Suspended and Suspended→Under Review",
  eng.transition("Internally Accredited", "Suspended").valid === true &&
  eng.transition("Suspended", "Under Review").valid === true &&
  eng.transition("Internally Accredited", "Internally Accredited").valid === false);

/* 15 — real P9 registry: 163 cards, 0 item-level IA, counts consistent, pc7 escalated */
const reg = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "accreditation-items-p9.json"), "utf8"));
const st = {};
for (const c of reg.cards) st[c.decision.status] = (st[c.decision.status] || 0) + 1;
const pc7 = reg.cards.find(c => c.item_id === "pc7-tasks");
check("real P9 registry: 163 cards, 0 Internally Accredited at item level, counts match meta, pc7-tasks escalated",
  reg.cards.length === 163 &&
  (st["Internally Accredited"] || 0) === 0 &&
  st["Conditional"] === reg.meta.status_counts["Conditional"] &&
  st["Under Review"] === reg.meta.status_counts["Under Review"] &&
  pc7.decision.status === "Under Review" && pc7.decision.auto === false &&
  pc7.decision.escalate_to_independent_review === true);

console.log(fail === 0 ? `\nALL ${pass} P9 ITEM ENGINE TESTS PASSED` : `\n${fail} P9 TEST(S) FAILED`);
process.exit(fail === 0 ? 0 : 1);
