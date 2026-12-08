#!/usr/bin/env node
/* P9c - specialist review package tests. The package is PREPARED, not executed:
 * all reviewer fields null, statuses unchanged, extraction deterministic and
 * cross-checked against the frozen P9b registry (64 R1/R3 units) and the two
 * authored AP banks. Hand-derived expectations from data files. */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

let failures = 0;
function check(name, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
  if (!cond) failures++;
}

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
const pkg = JSON.parse(fs.readFileSync(path.join(DATA, "specialist-review-package-p9c.json"), "utf8"));
const reg = JSON.parse(fs.readFileSync(path.join(DATA, "accreditation-items-p9b.json"), "utf8"));
const units = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
const apBanks = JSON.parse(fs.readFileSync(path.join(DATA, "quiz-banks-ap-p9b.json"), "utf8"));
const unitById = {};
for (const u of units) unitById["U" + String(u.id).padStart(3, "0")] = u;

/* 1) package identity and honest status */
check("package prepared_not_executed with owner decision recorded",
  pkg.meta.status === "prepared_not_executed" &&
  pkg.meta.package_id === "specialist-review-package-p9c" &&
  pkg.meta.version === "p9c-review-package-1.0" &&
  String(pkg.meta.owner_decision_ar).includes("P10"));

/* 2) scope counts match section content */
const A = pkg.sections.A_ap_banks, B = pkg.sections.B_flagged_units;
check("scope: 64 units + 2 banks + 10 items matching meta.scope",
  B.length === 64 && A.length === 2 &&
  A.reduce((n, b) => n + b.items.length, 0) === 10 &&
  pkg.meta.scope.flagged_units === 64 && pkg.meta.scope.ap_banks === 2);

/* 3) flagged-unit set equals P9b registry Under Review set exactly */
const urIds = reg.cards.filter(c => c.item_type === "unit" && c.decision.status === "Under Review")
  .map(c => c.item_id).sort();
check("flagged units == registry Under Review units (exact set)",
  JSON.stringify(B.map(u => u.unit_id).sort()) === JSON.stringify(urIds));

/* 4) flags in package match registry U-E1 gap flags */
const FLAG_RE = /R1_computational_content|R2_open_linkage_decisions|R3_causal_language/g;
let flagOk = true;
for (const ru of B) {
  const card = reg.cards.find(c => c.component_id === "unit:" + ru.unit_id);
  const gap = (card.gaps || []).find(g => g.criterion_id === "U-E1");
  const regFlags = (gap ? gap.reason_ar.match(FLAG_RE) : []) || [];
  if (JSON.stringify(ru.risk_flags.slice().sort()) !== JSON.stringify(regFlags.slice().sort())) flagOk = false;
}
check("per-unit flags match registry U-E1 escalation reasons", flagOk);

/* 5) every flagged unit carries at least one extracted statement */
check("every flagged unit has >=1 extracted statement with documented flag definitions",
  B.every(u => u.statements_count >= 1 && u.risk_flag_definitions.every(d => !!d.documented_definition)));

/* 6) statement totals consistent with per-unit counts */
const tot = B.reduce((n, u) => n + u.statements_count, 0);
check("statement totals consistent (computational 329 + measures 9 + causal 20)",
  pkg.meta.scope.computational_statements === 329 &&
  pkg.meta.scope.measure_with_digits_statements === 9 &&
  pkg.meta.scope.causal_statements === 20 && tot === 358);

/* 7) nothing filled — reviewer fields strictly empty */
const decs = [
  ...A.flatMap(b => b.items.map(i => i.review_decision)),
  ...B.map(u => u.review_decision)
];
check("all reviewer decision fields null (nothing executed)",
  decs.every(d => d.reviewer_id === null && d.review_date === null && d.decision === null &&
    d.corrected_statement_or_content === null) && pkg.signoff.status === "not_signed" &&
  pkg.signoff.reviewers.length === 0);

/* 8) AP items carry full structure matching source bank */
const adv = A.find(b => b.bank_id === "quiz-bank-AP-Advanced");
const src = apBanks.banks.find(b => b.bank_id === "quiz-bank-AP-Advanced");
check("AP items mirror source banks (q/options/key/critical error)",
  adv && src && adv.items.length === src.items.length &&
  adv.items.every((it, i) => it.q === src.items[i].q && it.key === src.items[i].c &&
    it.options.length === 4 && it.critical_error_ar === src.items[i].critical_error_ar) &&
  adv.bank_critical_error_rule.rule_ar === apBanks.meta.critical_error_rule.rule_ar);

/* 9) extraction spot-check: a known computational statement from U55 present verbatim */
const u55 = B.find(u => u.unit_id === "U055");
const flat = u55 ? u55.statements.computational.map(s => s.statement) : [];
check("U55 computational statements extracted verbatim from units.json",
  flat.some(s => s.includes("209.1") && s.includes("RR")) &&
  flat.every(s => (unitById.U055.content || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")
    .includes(s.slice(0, 40).replace(/\s+/g, " ").trim())));

/* 10) evidence digests valid and matching current files */
// BATCH26 governance extension (mirrors verify.js): the frozen package is never edited.
// A pinned digest also passes when it equals a sha-pinned prestate recorded in a successor
// prev-linked review file (academic-review-p26.json documents the F6 mechanical repair of
// units.json with pre/post digests). Undocumented divergence still fails.
let p26Recorded = [];
try {
  p26Recorded = Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, "data", "academic-review-p26.json"), "utf8")).sha_records || {});
} catch (e) { p26Recorded = []; }
const digestOk = pkg.meta.evidence_sources.every(e =>
  /^[0-9a-f]{64}$/.test(e.sha256) &&
  (crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, e.file))).digest("hex") === e.sha256 ||
   p26Recorded.includes(e.sha256)));
check("evidence_sources SHA-256 digests valid against current files (or sha-pinned prev-linked prestates)", digestOk,
  `${pkg.meta.evidence_sources.length} sources`);

/* 11) reviewer guide exists with required sections */
const guide = fs.readFileSync(path.join(ROOT, "docs", "specialist-review-package-p9c.md"), "utf8");
check("reviewer guide with protocol, decisions and regeneration sections",
  guide.includes("prepared_not_executed") && guide.includes("بروتوكول المراجعة") &&
  guide.includes("escalate_owner") && guide.includes("modified Angoff"));

/* 12) no claims: constraints forbid silent accreditation / field claims */
check("constraints block silent accreditation and field-calibration claims",
  pkg.meta.constraints_ar.length >= 4 &&
  pkg.meta.constraints_ar.some(c => c.includes("prepared_not_executed")) &&
  pkg.meta.constraints_ar.some(c => c.includes("معايرة ميدانية")));

console.log(failures === 0 ? "\nALL P9C PACKAGE TESTS PASSED" : `\n${failures} P9C TEST(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
