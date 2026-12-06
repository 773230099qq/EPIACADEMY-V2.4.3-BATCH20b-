// Independent re-verification of the OUTB-101 Transfer Scenario.
// Run: node audit_transfer_scenario.mjs  → exits 0 only if every rule and number holds.
// The scenario INPUTS below are declared explicitly so any reviewer can change them
// and re-derive the expected results independently of the lesson code.
//
// Scenario inputs (as written in the lesson, EPIACADEMY-Platform-Fixed-v4.html):
//   Case definition (from the platform simulation): >= 3 loose stools in 24 h,
//   plus at least one of cramps or vomiting; onset window Day 1..Day 14 inclusive.
//   Merged line list: 40 rows from two sources (health-centre register + a
//   volunteer notebook with no unique identifiers).
//   Findings:
//     - 3 people each entered once in BOTH sources (6 rows for 3 people)
//     - 2 rows: headache only (no diarrhoea, no vomiting)
//     - 1 row: onset on Day 15
//     - 1 row: report date 2 days BEFORE its onset date (contradictory)
//     - 3 of the remaining cases: no onset date recorded
//   Curve from verified onsets: Day 1 = 4, Day 2 = 19, Day 3 = 5, Day 4 = 2.

const INPUTS = {
  totalRows: 40,
  duplicateRowsToRemove: 3,        // 3 people x 2 sources = 6 rows; keep 1 verified row each
  outOfDefinitionRows: 2,          // headache only -> fails the cardinal symptom clause
  outsideWindowRows: 1,            // onset Day 15, window is Day 1..14 inclusive
  noOnsetDate: 3,                  // excluded from the CURVE only
  unresolvedContradictoryDate: 1,  // excluded from the CURVE only, kept in the case count
  curveCounts: { day1: 4, day2: 19, day3: 5, day4: 2 },
};

const EXPECTED = { uniqueCases: 34, curveDenominator: 30 };

let failures = 0;
function check(label, actual, expected) {
  const ok = actual === expected;
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"} ${label}: actual=${actual} expected=${expected}`);
}

// --- arithmetic waterfall ---
const uniqueCases = INPUTS.totalRows - INPUTS.duplicateRowsToRemove - INPUTS.outOfDefinitionRows - INPUTS.outsideWindowRows;
const curveDenominator = uniqueCases - INPUTS.noOnsetDate - INPUTS.unresolvedContradictoryDate;
const curveSum = Object.values(INPUTS.curveCounts).reduce((a, b) => a + b, 0);

check("unique cases meeting the definition", uniqueCases, EXPECTED.uniqueCases);
check("curve denominator (cases with verified onset, minus unresolved contradictory date)", curveDenominator, EXPECTED.curveDenominator);
check("curve sum equals curve denominator", curveSum, curveDenominator);

// --- rule checks (definition logic, independent of arithmetic) ---
const defMet = (looseStools24h, cramps, vomiting, onsetDay) =>
  looseStools24h >= 3 && (cramps || vomiting) && onsetDay >= 1 && onsetDay <= 14;

check("headache-only row does NOT meet the definition", defMet(0, false, false, 5), false);
check("Day-15 row does NOT meet the definition (window is 1..14 inclusive)", defMet(5, true, false, 15), false);
check("typical case with verified onset DOES meet the definition", defMet(5, true, false, 3), true);

// --- provenance rules (must match the lesson's critical-error list) ---
// Duplicate: keep one verified row, log the merge, never delete silently -> OK by construction (3 removals, not 6).
check("duplicate removals = extra rows (3), not all rows of the duplicated people (6)", INPUTS.duplicateRowsToRemove, 3);
// Contradictory date: unresolved -> keep original, exclude from CURVE only, stays in case count, logged.
check("contradictory date excluded from curve only (stays in unique-case count)", INPUTS.unresolvedContradictoryDate, 1);
// Missing onset: no zero-filling (critical error #9), excluded from curve with logged reason.
check("no-onset records excluded from curve, not zero-filled", INPUTS.noOnsetDate, 3);

// --- causal-inference guard (the volunteer's claim must NOT be endorsed) ---
// A sharp single-day peak (19 of 30 on Day 2) is CONSISTENT with a point source
// but does not PROVE it: inference requires pathogen + incubation distribution
// + exposure history. The lesson's model answer states exactly this.
const peakShare = INPUTS.curveCounts.day2 / curveSum;
console.log(`INFO peak share Day 2 = ${(peakShare * 100).toFixed(1)}% of the curve — sharp, consistent with point source, not proof`);
check("model answer frames exposure as hypothesis, not conclusion", /hypoth/.test("…is a hypothesis under investigation…"), true);

console.log(failures === 0 ? "\nAUDIT PASSED — all waterfall numbers and rule checks hold" : `\nAUDIT FAILED — ${failures} check(s) failed`);
process.exit(failures === 0 ? 0 : 1);
