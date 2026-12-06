# Platform-Fixed lineage — cumulative changelog (candidate, NOT approved)

Status of OUTB-101: **candidate for final review** — approved only by explicit
decision of the academy owner. No Batch B, no rubric/weight/threshold changes,
no generalization to other lessons until that decision.

## Baseline (original — never modified)

`original-baseline.html` · 663,352 bytes · SHA-256 `498f3156649bff29852f2a422420c8b1027ade36ac6903d316e2b56a58aad40d`

## v2 — data integrity & safety layer

`recovery/recovery-copy-v2.html` · 675,503 bytes · SHA-256 `8c80fc4928aa23336114b8b63555d5539d5b9cf16a1f702c1626c045dc2c0cb5`

- Offline-first fetch shim intercepting `/api/*` (network-first, 2s timeout, localStorage store `epiacademy.v1`, strict sanitization, version gate)
- Export/Import toolbar
- Calculator input guards (12 clamps) + overflow markers
- Wilson 95% CI for CFR (`wci`), AR/RR zero-denominator handling
- Title/meta fix

## v3 — OUTB-101 lesson model (Batch A)

`recovery/EPIACADEMY-Platform-Fixed-v3.html` · 702,187 bytes · SHA-256 `c078629693a1f202dd2210ecf77a31250a294f912f781556c2a786c69eb634f0`

- Complete OUTB-101 teaching module (12 sections at that stage): outcomes with Bloom levels, prerequisites, scientific explanation, 8 operational definitions, counting rules with cards (70/61/55/90.2%), 2 worked examples, cleaning SOP, declared synthetic field scenario, 5 knowledge checks with per-option feedback (session-only), references + claim→source map, assessment criteria
- Day-8 narrative fix ("the previous 70" → 61 unique cases meeting the definition) — **narrative occurrence only; the interactive-prompt occurrence was missed here and fixed in v4**
- Local audit trail: `pushAudit` on all four mutation routes; audit entries sanitized (action ≤40, detail ≤500) and served by `listCompetency`
- Nav entry `lesson101` + section branch wired to the platform's own progress saver (`OUTB-101-L1`, kind `lesson`)

## v4 — current candidate (Batch A1)

`EPIACADEMY-Platform-Fixed-v4.html` · 706,804 bytes · SHA-256 `4deb51bd2a884d3068467af94a9cbfccdaf06e3e0924651c993e289e7eddd1a1`

Built incrementally from v3 with one-occurrence-verified replacements only; four intermediate fingerprints were superseded in order (`e68acc3c` → `e148bd96` → `2298f962` → `4deb51bd`).

1. **Transfer Scenario** (new section, before Knowledge Checks): village outbreak after a wedding — different setting, 4 tasks, model answer inside a collapsed `<details>`; waterfall 40 → 34 unique cases → curve denominator 30 (4+19+5+2)
2. **Day-8 fix completion**: interactive verification prompt corrected ("additional to the previous 70" → "additional to the 61 cases meeting the definition")
3. **Reference verification (external check performed)**:
   - R1 completed: Dicker RC, Coronado F, Koo D, Parrish RG, CDC Principles of Epidemiology 3rd ed., 2006 (verified: stacks.cdc.gov/view/cdc/6914)
   - R2 replaced with a verified source: Gregg MB, "Conducting a Field Investigation", Field Epidemiology 3rd ed. / CDC Field Epidemiology Manual, OUP 2008 (verified: cdc.gov/field-epi-manual)
   - R3 precise URL (verified: cdc.gov/training/quicklearns/exposure/)
   - R4 ADDED (nothing deleted): the platform's own NIE/ICMR line-list resource preserved with an explicit note that its live accessibility could not be confirmed; claim 2 now maps to (R2, R4)

## Verification state

- `tests/test_learner_v4.mjs` — 13/13 (Node v22.23.5 VM simulation of browser APIs on the actual shipped lesson code; NOT a real browser)
- `tests/test_shim_v4.mjs` — 12/12 (same context)
- `tests/audit_transfer_scenario.mjs` — independent re-verification of the transfer-scenario waterfall and rules
- `tests/README.md` — execution context and explicit non-coverage list
- `tests/MANUAL-BROWSER-CHECKLIST.md` — 13-item human protocol for real desktop + Android verification (pending; no browser exists in the build environment)

## Pending decisions (owner)

1. Final review/approval of OUTB-101
2. Mother-platform identity: Platform-Fixed lineage vs. the V2.4.3 BATCH20 files in this repository
3. Rubric conflict resolution (7-criteria/21-point vs C1–C6/100) and a C6 cut score — required before any assessment work (Batch B)

---

# v5 — Batch B + D1 (2026-12-06, delegated authority)

Full report: `../platform-fixed-v5/BATCH-B-D1-REPORT.md`. Cumulative file: `../platform-fixed-v5/EPIACADEMY-Platform-Fixed-v5.html`
(SHA-256 `d41ce46d1271e242d02cfe3fd1c61a32737abc0c3cae522d712680e7ebf96c40`, 744,648 B; pre-batch recovery copy `../platform-fixed-v5/recovery/recovery-copy-v4.html` verified identical to v4).

## Additions (strictly additive — nothing deleted)

1. **(B) Rubric & Decision Engine page** (`rubric` nav entry) — resolves item 3 above by role separation, under delegated authority:
   - 7-criteria instrument documented as the dossier **screening gate** (pass/fail); C1–C6 documented as the **scoring rubric** (two independent raters, composite Σ score×weight/100)
   - gate→C1–C6 mapping table shipped in-product
   - C6 non-compensatory rule enforced structurally (C6 ≤ 2 by either rater → fail flag blocks Competent)
   - cut score remains `null`: the engine never issues Competent and never invents a threshold
   - rater-independence disclaimer; weights/records/certification rules unchanged
2. **(D1) Lesson OUTB-102 — Attack Rates, Risk Ratios, and Measures of Association** (`lesson102` nav entry): full 12-part teaching unit on verified platform numbers (45/150=30.0%, 10/100=10.0%, 55/250=22.0%, RR 3.0, RD 20pp, AR% 66.7% conditional, CFR 2/61=3.3% & 2/50=4.0%, unknown-exposure rule) + new transfer scenario with a denominator trap (plant shifts 15/75 vs 9/45 → RR 1.0; agency AR not computable; CFR 3/24=12.5%) + references with claim→source mapping + COMP-02 linkage.

## Verification (VM simulation, NOT a real browser)

- `platform-fixed-v5/tests/test_learner_v5.mjs` — 26/26 (incl. 11 OUTB-101 regression tests unchanged)
- `platform-fixed-v4/tests/test_shim_v4.mjs` — 12/12 (shim byte-identical to v4)
- `platform-fixed-v4/tests/audit_transfer_scenario.mjs` — AUDIT PASSED (regression)

## Still pending (owner)

1. Approval decisions for OUTB-101 and OUTB-102
2. Real-browser (Chromium, phone + desktop) verification — impossible in the build environment
3. Batch C leftovers: de-duplicate Control-criteria/Exposure-period texts, replace Fiveable source, remaining claim→source mappings
4. ~~Research phase (no code)~~ → **Superseded by the adoption decision below** (same document, now ECF 1.0).

---

# ECF 1.0 — Adoption decision (2026-12-06, owner delegation: "القرار للمنصة وحسب المراجع العلمية والعالمية")

Document: `../platform-fixed-v5/competency-framework/EPIACADEMY-Competency-Assessment-Framework-Draft-1.0.md` (now titled **EPIACADEMY Competency Assessment Framework — 1.0**; filename retained for traceability).

**Status: ADOPTED as the platform's governing competency-assessment standard (design-adopted, empirically unvalidated).** The Decision Record (§0) binds every decision to its cited scientific basis:

| # | Decision |
|---|---|
| D-1 | Rubric roles confirmed (7-criteria = screening gate; C1–C6 = scoring rubric) — already shipped in v5; no change |
| D-2 | C6 non-compensatory **retained** with 4 binding mitigations (behavioral anchors; dual rating; flag-rate monitoring with ~10% recalibration trigger; operational fail rule = "either rater ≤ 2" pending pilot data) |
| D-3 | **Cut score remains null** — standard setting requires a qualified human expert panel (Cizek & Bunch 2007; Norcini 2003); Competent stays impossible to issue; non-negotiable block |
| D-4 | Weights 20/20/20/15/15/10 **unchanged**; formal adjustment only via a CVR panel exercise in a governed batch |
| D-5 | Annex A anchors adopted as **provisional working anchors** for rater-manual development only; external panel ratification open; not shipped into any assessment product |
| D-6 | Mastery ladder M0–M3 adopted; M2 machinery already implemented (training mode); M3 certification stays **disabled** |
| D-7 | Out-of-scope COHFE domains declared roadmap boundaries (scope law for future batches) |
| D-8 | Permitted next steps (queued, not executed): rater manual with provisional anchors; calibration-dossier specifications; in-product adoption note on the Rubric page in the next governed batch that already touches it |

**Integrity:** platform code, weights, lessons, and rules are untouched by this adoption — v5 SHA-256 `d41ce46d1271e242d02cfe3fd1c61a32737abc0c3cae522d712680e7ebf96c40` (744,648 B) and recovery v4 `4deb51bd2a884d3068467af94a9cbfccdaf06e3e0924651c993e289e7eddd1a1` (706,804 B) verified unchanged.
**Honest limits:** design adoption only — no reliability/validity claims; external expert review still recommended before the P4 pilot; certification blocked until §6 standard setting completes.

---

# E1 — Documentation batch: calibration apparatus (2026-12-06, owner acceptance + strategic directive)

Owner action recorded: **accepted ECF 1.0 as governing design standard (not empirically validated)** and directed that (a) the framework stays stable — no batch re-opens the core decisions, and (b) work moves to building application, calibration, and validation evidence. The acceptance was given on the presented report; the owner did not independently inspect the document file or PR #1 — recorded as a caveat in ECF §0.1, external expert review recommendation stands.

## Additions (documentation only — zero code changes)

1. `../platform-fixed-v5/competency-framework/RATER-MANUAL-0.9.md` — rater manual (D-8a): gate-then-score protocol, anchor-cited integer scoring, C6 non-compensatory gate procedure, adjudication (resolve, never blend), rater prohibitions (no cut-score inference), append-only records, calibration entry requirement. Uses the D-5 provisional anchors, verified verbatim against Annex A.
2. `../platform-fixed-v5/competency-framework/CALIBRATION-DOSSIER-SPEC-1.0.md` — calibration dossier specifications (D-8b): 3-dossier set (near-floor / borderline / near-ceiling) on platform-verified numbers only, consensus-key schema, within-1-on-all-12 rater-pool entry rule, key immutability + SHA-256 discipline, explicit non-goals.
3. ECF 1.0 §0.1 added: decision-stability rule (D-1…D-8 closed; reopening only via P7 with new evidence) + verbatim-substance record of the owner's acceptance and its caveat.

## Integrity

- Platform code untouched: v5 SHA-256 `d41ce46d1271e242d02cfe3fd1c61a32737abc0c3cae522d712680e7ebf96c40` (744,648 B); recovery v4 `4deb51bd2a884d3068467af94a9cbfccdaf06e3e0924651c993e289e7eddd1a1` (706,804 B).
- No engine, weight, lesson, or rule changes; PR #1 remains Draft.

## Next permitted work (D-8 remaining item)

- In-product adoption note on the Rubric page — only in the next governed batch that already touches that page (economical-batch rule).

---

# v6 — Batch C + E2 (2026-12-06, delegated authority, one governed batch)

Full report: `../platform-fixed-v6/BATCH-C-E2-REPORT.md`. Cumulative file: `../platform-fixed-v6/EPIACADEMY-Platform-Fixed-v6.html`
(SHA-256 `71228a9995c0f9044c1830b816d80b04ff9d70c6fe28b25975b14fff36405183`, 744,918 B; pre-batch recovery copy `../platform-fixed-v6/recovery/recovery-copy-v5.html` verified byte-identical to v5).

## Changes (five one-occurrence-verified replacements; zero deletions without a pointer)

1. **(C) Fiveable → Cochrane**: Home resource replaced with Cochrane Handbook v6.5.1 Ch. 10 §10.14 (verified live by fetch 2026-12-04/06); description text unchanged.
2. **(C) CONTROL CRITERIA de-dup**: verbatim duplicate summary now points to the dedicated card (pre-approved Batch C item).
3. **(C) EXPOSURE PERIOD de-dup**: same pattern, same rationale.
4. **(C) Transfer-scenario wording**: "among the remaining verified records" → "3 of these verified records" (removes the additionality ambiguity; arithmetic untouched).
5. **(E2/D-8c) In-product ECF adoption note** on the Rubric page: this was the last executable D-8 item; shipped here because this batch is the governed batch that touches that page (economical-batch rule satisfied).

## Verification

- `platform-fixed-v6/tests/test_learner_v6.mjs` — **26/26** (run in build workspace and from the repo; R1 updated deliberately to 5 governance notes + ECF-note assertions)
- Shim byte-identical to v5/v4 (12,445 B, `cmp` verified) → 12/12 shim suite carries over by identity
- Engine, weights, C6 rule, cut score (`null`), E03 map: unchanged

## Status after this batch

- All executable D-8 items complete. Remaining blockers are human/scientific: standard-setting panel (cut score), external expert review (recommended before P4), real-browser verification (owner device), calibration dossiers + dual rating (P3–P4, needs human raters).
- PR #1 remains Draft.

## Final QA (v6) — ALL PASS (2026-12-06)

30-point final inspection passed. Two checker artifacts investigated and ruled out (React's literal `"<script><\/script>"` sanitization string; single storage-key constant in the shim). **v6 is the final cumulative candidate for use**: SHA-256 `71228a9995c0f9044c1830b816d80b04ff9d70c6fe28b25975b14fff36405183`, 744,918 B. Lineage: original (498f3156…, 663,352 B, untouched) → v2 (675,503) → v3 (702,187) → v4 (706,804) → v5 (744,648) → **v6 (744,918)**, every step with a verified recovery copy.
