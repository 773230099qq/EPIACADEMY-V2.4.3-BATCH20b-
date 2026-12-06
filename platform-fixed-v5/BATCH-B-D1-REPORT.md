# Batch B + D1 Report — v5 (2026-12-06)

Delegated-authority batch executed under: "القرار لك بما لديك من صلاحية — أكمل، أحسن، وطور المنصة كاملة شاملة".
Predecessor: `platform-fixed-v4/` (v4 remains the approved-review candidate; v4 was NOT modified).

## Scope of this batch

- **(B) Rubric harmonization + Decision Engine page** — resolves the two-rubric conflict, under delegated authority, by *role separation* (not by changing any weight, threshold, or certification rule).
- **(D1) OUTB-102 complete lesson module** — second full teaching unit, same 12-part model as OUTB-101, built on verified platform numbers.

## 1. Rubric harmonization (governance decision, documented in-product)

| Instrument | Role | Produces |
|---|---|---|
| 7-criteria checklist (21-pt, `Mun`) | **Screening gate** on the dossier before scoring (Core ≥ 2, Supporting ≥ 1) | pass/fail only |
| C1–C6 weighted rubric (weights 100, `K9`) | **Scoring rubric** after the gate; two independent raters, 1–5 per criterion | weighted composite Σ(score×weight)/100 |

- Explicit gate→scoring mapping table shipped on the new **"Rubric & Decision Engine"** page (Case Definition→C1, Data Cleaning→C2, Interpretation→C3, Decision→C4, Calculations→C5, Documentation & Provenance→C6, Defense→C3+C4 shared).
- **C6 non-compensatory rule now enforced structurally**: C6 ≤ 2 by *either* rater raises a fail flag that blocks a Competent outcome regardless of composites.
- **Cut score remains `null`**: the engine never issues "Competent"; it renders "no approved cut score in this build — Competent cannot be issued." No number was invented.
- Rater-independence disclaimer: this single-user build is a training/transparency tool; real assessment requires two independent raters + third-rater adjudication when any per-criterion |diff| > 1.
- Weights, competency records, and certification rules are **unchanged**.

## 2. OUTB-102 "Attack Rates, Risk Ratios, and Measures of Association"

Same 12-part unit structure as OUTB-101: measurable outcomes (Bloom-labelled), prerequisites, scientific explanation (4), operational definitions (8), methods/equations with numerator–denominator–unit–period, worked examples (2), SOP (7), field scenario, 5 knowledge checks with explained feedback, references with claim→source mapping, assessment criteria linking COMP-02.

All numbers verified before writing and re-verified by tests:
- AR exposed 45/150 = 30.0%; unexposed 10/100 = 10.0%; overall known-status 55/250 = 22.0%
- RR = 3.0; RD = 20.0 pp; AR% = (3−1)/3 = 66.7% (causality-conditional)
- CFR both denominators: 2/61 = 3.3% and 2/50 = 4.0%
- Unknown-exposure rule (6 of 61): reported separately, never imputed; direction of bias (RR toward null) taught
- New transfer scenario (different setting + denominator trap): plant shifts 15/75 = 20.0% vs 9/45 = 20.0% → RR 1.0 despite raw counts 15 vs 9; agency staff AR *not computable* (no roster); CFR 3/24 = 12.5% with denominator stated; plant-wide CFR explicitly not computable.

References: CDC Principles of Epidemiology 3rd ed. Lesson 3 Sections 2 & 5 (archived URLs); STAT 507 (confounding) — all with access dates; 4 claim→source mappings resolve.

## 3. Fingerprints and files

| File | SHA-256 | Bytes |
|---|---|---|
| `EPIACADEMY-Platform-Fixed-v5.html` (**new cumulative**) | `d41ce46d1271e242d02cfe3fd1c61a32737abc0c3cae522d712680e7ebf96c40` | 744,648 |
| `recovery/recovery-copy-v4.html` (pre-batch state, verified identical to v4) | `4deb51bd2a884d3068467af94a9cbfccdaf06e3e0924651c993e289e7eddd1a1` | 706,804 |
| v4 (untouched by this batch) | `4deb51bd2a884d3068467af94a9cbfccdaf06e3e0924651c993e289e7eddd1a1` | 706,804 |

Build: `build_v5.mjs` (workspace) — every injection anchored with an exactly-one-occurrence assertion; delta +37,844 B; v5 strictly additive (no deletion of any lesson, question, reference, or function).

## 4. Verification (Node v22.23.5, VM simulation — NOT a real browser)

```
node test_learner_v5.mjs   → 26 of 26 learner tests passed
  L1–L11  OUTB-101 regression (model unchanged)
  L14–L20 OUTB-102 data integrity, arithmetic, interactions, mark wiring
  R1–R6   rubric data, engine math (3.00/5.00 composites, 4.10 vs 4.00),
          adjudication (diff 2 → flagged), C6 non-compensatory blocking,
          clamping 1..5, cut-score-null governance line
  L12, L21 offline save → simulated reload → restore (both lesson IDs coexist)
node test_shim_v4.mjs      → ALL 12 TESTS PASSED (shim unchanged in v5)
node audit_transfer_scenario.mjs (v4) → AUDIT PASSED (regression)
node --check extracted module + shim → both OK
```

Still NOT covered (requires a real browser; see `platform-fixed-v4/tests/MANUAL-BROWSER-CHECKLIST.md`): visual layout at phone/desktop widths, `<details>` toggles, RTL rendering, genuine-reload persistence. The rubric page adds one manual item: exercise the engine with two raters' scores and confirm the verdict box states (ok / accent / danger) on a real device.

## 5. Governance status after this batch

- PR remains **Draft**; nothing merged; OUTB-101 approval decision still pending with the owner.
- Decisions taken under delegated authority (documented in-product on the Rubric page): rubric role harmonization; structural C6 enforcement without an invented cut score; Platform-Fixed continues as the mother lineage (V2.4.3 files untouched, no merge).
- OUTB-102 follows the OUTB-101 model but is **not approved**; both await independent review.
