#!/usr/bin/env node
/* P9b — focused remediation & audit tests. Expected statuses hand-derived from
 * accreditation-standards-p9b.json (v2): automated battery E1a-E1d + risk flags
 * R1-R3, mandatory-with-remediation exits before flag checks, domain ceilings,
 * unchanged re-evaluation transitions valid, four separated quality dimensions. */
const fs = require("fs");
const path = require("path");
const eng = require("../lib/accreditation-item-engine.js");

let failures = 0;
function check(name, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
  if (!cond) failures++;
}

const DATA = path.join(__dirname, "..", "data");
const reg = JSON.parse(fs.readFileSync(path.join(DATA, "accreditation-items-p9b.json"), "utf8"));
const cards = reg.cards;
const byId = {};
for (const c of cards) byId[c.component_id] = c;
const p9bCaps = JSON.parse(fs.readFileSync(path.join(DATA, "corrective-actions-p9b.json"), "utf8"));
const apBanks = JSON.parse(fs.readFileSync(path.join(DATA, "quiz-banks-ap-p9b.json"), "utf8"));

/* 1) clean unflagged unit passing battery + quality -> automatic IA */
const u009 = byId["unit:U009"];
check("clean unit U009 -> Internally Accredited (auto)",
  u009 && u009.decision.status === "Internally Accredited" && u009.decision.auto === true,
  u009 && u009.decision.status);

/* 2) R1-flagged unit -> Under Review (specialist judgment) */
const r1 = cards.find(c => c.item_type === "unit" && c.decision.status === "Under Review" &&
  (c.gaps.find(g => g.criterion_id === "U-E1") || {}).reason_ar?.includes("R1"));
check("R1 computational-content unit -> Under Review", !!r1, r1 && r1.item_id);

/* 3) dictionary-anchor gap without flags -> Conditional via mandatory U-M5 */
const anchor = cards.find(c => c.item_type === "unit" && c.decision.status === "Conditional" &&
  (c.gaps.find(g => g.criterion_id === "U-M5") || {}).reason_ar?.includes("E1c"));
check("anchor-gap unit -> Conditional via U-M5 remediation path", !!anchor, anchor && anchor.item_id);

/* 4) causal-language unit -> Under Review */
const r3 = cards.find(c => c.item_type === "unit" && c.decision.status === "Under Review" &&
  (c.gaps.find(g => g.criterion_id === "U-E1") || {}).reason_ar?.includes("R3"));
check("causal-language unit -> Under Review (R3)", !!r3, r3 && r3.item_id);

/* 5) approved lab -> Validated (documented review as verification evidence) */
const lab = byId["lab:lab_a"];
check("approved lab -> Validated", lab && lab.decision.status === "Validated" &&
  lab.quality_dimensions.scientific_verification === "verified_documented_review");

/* 6) blocked lab -> Conditional */
const blocked = cards.find(c => c.item_type === "lab" && c.decision.status === "Conditional");
check("blocked lab -> Conditional", !!blocked, blocked && blocked.item_id);

/* 7) executed calculator (P7d hand-derived reference) -> Validated */
const rr = byId["calculator:risk_ratio"];
check("executed calculator -> Validated with independent-reference verification",
  rr && rr.decision.status === "Validated" &&
  rr.quality_dimensions.scientific_verification === "verified_independent_reference");

/* 8) planned calculator -> Under Review, JS tests never prove statistical validity */
const planned = cards.find(c => c.item_type === "calculator" && c.decision.status === "Under Review");
check("planned calculator -> Under Review (K-E1 gap, not executed)", !!planned &&
  planned.gaps.some(g => g.criterion_id === "K-E1"), planned && planned.item_id);

/* 9) authored AP bank -> Under Review with critical-error rule on bank level */
const apAdv = byId["assessment:quiz-bank-AP-Advanced"];
check("authored AP bank -> Under Review pending specialist review",
  apAdv && apAdv.decision.status === "Under Review" && apAdv.decision.auto === false);
check("AP banks carry non-compensatory critical-error rule",
  !!apBanks.meta.critical_error_rule &&
  (apBanks.banks || []).every(b => b.items.every(i => i.critical_error_ar)));

/* 10) courses 32/32 Conditional = 31 defined + I-205 conflict card */
const courseCards = cards.filter(c => c.item_type === "course");
check("course cards = 32 (31 + I-205), all Conditional",
  courseCards.length === 32 && courseCards.every(c => c.decision.status === "Conditional") &&
  !!byId["course:I-205-CONFLICT"],
  String(courseCards.length));

/* 11) CAP-V2 required fields + engine throws without them */
const capFieldsOk = p9bCaps.actions.every(a =>
  a.action_id && a.gap_ar && a.evidence_ref && a.required_deliverable &&
  a.acceptance_criteria && a.owner && a.status && a.reeval_evidence_required);
check("all CAPs V2 closable (gap/evidence/deliverable/acceptance/owner/status/reeval)", capFieldsOk,
  `${p9bCaps.actions.length} actions`);
let threw = false;
try { eng.makeCorrectiveActionV2({ action_id: "X", gap_ar: "g" }); } catch (e) { threw = true; }
check("makeCorrectiveActionV2 throws on missing acceptance_criteria/owner/status", threw);

/* 12) proven effectiveness never assessed on any card */
check("proven_effectiveness not_assessed on all 165 cards",
  cards.every(c => String(c.quality_dimensions.proven_effectiveness).startsWith("not_assessed")));

/* 13) transitions: 163 prev-linked valid + 2 first evaluation, 0 invalid */
check("P9->P9b transitions valid 163/163 + 2 first evaluation",
  reg.meta.transitions.valid === 163 && reg.meta.transitions.first_evaluation === 2 &&
  reg.meta.transitions.invalid === 0);

/* 14) registry counts internally consistent */
const sc = {};
for (const c of cards) sc[c.decision.status] = (sc[c.decision.status] || 0) + 1;
const metaMatch = Object.entries(reg.meta.status_counts).every(([k, v]) => sc[k] === v);
const byTypeTotal = Object.values(reg.meta.by_type).reduce((s, b) => s + b.total, 0);
check("status_counts and by_type totals consistent (165)",
  metaMatch && byTypeTotal === cards.length && cards.length === 165);

/* 15) scientific verification distribution from the engine battery */
const va = cards.filter(c => c.quality_dimensions.scientific_verification === "verified_automated");
check("verified_automated only on unflagged units",
  va.length === reg.meta.by_type.unit.scientific_verification.verified_automated &&
  va.every(c => c.item_type === "unit"));

/* 16) unchanged re-evaluation is a valid transition */
const unchanged = cards.filter(c => c.prev_entry && c.prev_entry.status === c.decision.status);
check("unchanged re-evaluations marked transition-valid with note",
  unchanged.length > 0 && unchanged.every(c => c.transition_valid === true),
  `${unchanged.length} unchanged`);

/* 17) engine battery: flags escalate, failed checks insufficient, clean verifies */
const vFlags = eng.assessScientificVerification({}, ["R1_computational_content"]);
const vFail = eng.assessScientificVerification({ E1a: { met: false } }, []);
const vOk = eng.assessScientificVerification({ E1a: { met: true }, E1b: { met: true }, E1c: { met: true } }, []);
check("assessScientificVerification three outcomes",
  vFlags.outcome === "escalate_specialist" && vFail.outcome === "insufficient_evidence" &&
  vOk.outcome === "verified_automated");

/* 18) I-205 stays Conditional reserved to owner — no silent merge */
const i205 = byId["course:I-205-CONFLICT"];
check("I-205 conflict card Conditional, reserved to owner",
  i205 && i205.decision.status === "Conditional" &&
  JSON.stringify(i205.gaps).includes("I-205"));

/* 19) CAP owners/status routing per remediation design */
const ownerBlocked = p9bCaps.actions.filter(a => a.status === "blocked_pending_owner");
const plannedCaps = p9bCaps.actions.filter(a => a.status === "planned");
check("CAP routing: owner-blocked + planned present, none closed",
  ownerBlocked.length > 0 && plannedCaps.length > 0 &&
  p9bCaps.actions.every(a => a.status !== "closed"));

/* 20) PC-7 tasks stay Under Review pending ratification */
const pc7 = byId["assessment:pc7-tasks"];
check("PC-7 tasks Under Review (owner decision P7d preserved)",
  pc7 && pc7.decision.status === "Under Review");

console.log(failures === 0 ? "\nALL P9B TESTS PASSED" : `\n${failures} P9B TEST(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
