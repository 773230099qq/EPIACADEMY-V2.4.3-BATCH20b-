# EPIACADEMY Rater Manual — 0.9

**Status:** Documentation deliverable of the adopted ECF 1.0 (Decision Record D-8a). Governing standard: `EPIACADEMY-Competency-Assessment-Framework-Draft-1.0.md` (ECF 1.0, §0). Uses the **provisional working anchors** adopted under D-5; external panel ratification of those anchors remains an open P1/P2 item.
**Date:** 2026-12-06 · **Lineage:** Platform-Fixed (v5 cumulative)
**Scope of this version:** dossier tasks OUTB-101 and OUTB-102 as implemented in the platform. Extension to further task types requires an ECF revision, not silent practice.
**Hard limits:** this manual creates no cut score, issues no Competent verdict, and changes no engine behavior. Weights, the C6 rule, and all engine logic are frozen under the ECF decision-stability rule (§0.1 of the framework).

---

## 1. Rater roles and independence

1. Every dossier is scored by **two raters, independently and blind to each other's scores**, before any comparison.
2. Raters must not discuss a dossier before both score sheets are committed.
3. A rater who produced or coached the learner's dossier must declare the conflict and not score it.
4. **Training-tool disclaimer (binding):** in the current single-user platform build there is no true second rater; any self-scoring is a training exercise only and never produces a competency decision. Rater-independence statements apply only when the P4 dual-rating pilot runs with two human raters.

## 2. Screening gate (before scoring)

Before C1–C6 scoring, apply the 7-criteria dossier gate (Mun instrument; Core criteria: Case Definition, Data Cleaning, Interpretation, Decision — minimum 2 each; Supporting: Calculations, Documentation & Provenance, Defense — minimum 1 each; 21-point screen).

- Gate pass → proceed to §3 scoring.
- Gate fail → the dossier is returned as **incomplete for scoring**; no C1–C6 scores are entered, and the failure point is recorded.
- Gate thresholds are themselves unvalidated (framework §9.4) and are included in the future standard-setting exercise; they are never used to infer a pass/fail competency verdict.

## 3. Scoring procedure

Score each of the six criteria on the integer scale 1–5, strictly from dossier evidence:

| Criterion | Weight | What it measures |
|---|---|---|
| C1 Case definition | 20 | Correct, uniform application of the operational case definition to all groups |
| C2 Data cleaning | 20 | Cleaning against source, logging, unresolved-item handling |
| C3 Interpretation | 20 | Association vs causation, bias/confounding, uncertainty partitioning |
| C4 Decision | 15 | Evidence-linked, tiered decisions with stated limits |
| C5 Calculations | 15 | Correct numerators/denominators, units, time period |
| C6 Documentation & Provenance | 10 | Traceability of every claim to source; record integrity |

Rules:

1. **Anchors are mandatory reading.** A score is an anchor-referenced judgment (Annex A, §4 below), not an impression. 4 = strong 3 with minor lapses; use 2 only with an explicit anchor-cited reason.
2. Scores are integers; the shipped engine clamps anything else to 1–5.
3. Composite = Σ(score × weight) ÷ 100, reported per rater (maximum 5.00).
4. **Cite evidence for every score**: quote or point to the dossier element that justifies it. Uncited scores are invalid.

## 4. Provisional behavioral anchors (D-5 — working draft, panel ratification open)

Condensed from Annex A of ECF 1.0 (read the Annex for full wording):

- **C1** — 1: definition misquoted/applied unevenly. 3: correctly quoted and applied to all groups. 5: uniform application with edge cases explicitly ruled in/out.
- **C2** — 1: duplicates/out-of-definition records remain or corrections overwrite originals. 3: correct cleaning with log; standard path for one unresolved item. 5: all cleaning verified against source; every change logged.
- **C3** — 1: description/causation conflated; no uncertainty language. 3: association/causation distinguished; bias/confounding named. 5: bias direction stated; confounding structure explained; Known/Likely/Unknown partition.
- **C4** — 1: decisions asserted without evidence. 3: decisions linked to evidence. 5: tiered decisions (immediate/investigate/escalate), each citing evidence, with limits and audience-appropriate communication.
- **C5** — 1: denominators missing or unverifiable; arithmetic errors. 3: correct computations with stated denominators; minor labeling lapses. 5: all measures carry numerator/denominator/unit/period; uncertainty attached; unknown-status records excluded from denominators and reported separately.
- **C6** — 1: original overwritten or provenance chain broken, or confidentiality breached (automatic non-compensatory fail). 3: originals preserved; changes logged; confidentiality maintained. 5: audit trail complete enough for an independent reviewer to retrace every number, with confidentiality maintained throughout.
- **Mun gate (Annex A)** — Core ≥ 2: substantially demonstrated with correctable lapses; Core = 1: a Core behavior failed or undemonstrable; Supporting ≥ 1: behavior present even if not polished.

**C6 anchors are especially load-bearing** because of §5: without them, "≤ 2" would be an impression, not an observable state.

## 5. C6 non-compensatory gate

1. If **either rater scores C6 ≤ 2**, the dossier carries a **non-compensatory fail flag** regardless of both composites. No composite average, adjudication outcome, or gate result can remove this flag in the current engine.
2. This operational rule ("either rater ≤ 2") is the conservative form adopted under D-2; pilot data (P4–P5) may justify the post-adjudication form later, through P7 only.
3. The Annex A C6 anchor additionally states that a confidentiality breach is an **automatic non-compensatory fail** — score it 1 and let §5.1 do its work.
4. Raters must not "soften" a C6 1–2 to a 3 to avoid the flag. If the evidence genuinely sits between anchors, score it and record why.

## 6. Adjudication

1. After both score sheets are committed, compare per criterion. If **|difference| > 1 on any criterion**, the dossier enters **adjudication**.
2. Adjudication procedure: both raters independently re-read the dossier against the anchors → structured discussion of the specific criterion → each may revise only the disputed criterion, citing anchors → if still > 1 apart, the lower score stands and the disagreement is documented.
3. Composites are **never averaged before adjudication**; differences are resolved, not blended.
4. All original scores and revisions are retained; nothing is overwritten.

## 7. What raters must never do

1. Infer, imply, or announce a pass threshold — **the cut score is null**; only a qualified expert panel (§6 of the framework) can set one.
2. Change weights, criteria, or the C6 rule during scoring.
3. Score from memory of coaching interactions rather than dossier evidence.
4. Convert a gate result or a composite into a competency/certification statement.
5. Alter or delete an original score sheet.

## 8. Records

- Every scoring event keeps: dossier identifier, rater identity, 12 raw scores, composites, adjudication record if triggered, and the C6 gate state.
- Records are append-only (mirroring the platform's audit-trail principle: entries are sanitized, retained, and served with the competency record, never silently rewritten).

## 9. Calibration requirement

A rater joins the active pool only after reaching **within-1 agreement with the expert-moderated consensus on all 12 scores of the calibration set** (`CALIBRATION-DOSSIER-SPEC-1.0.md`). Calibration uses provisional anchors; recalibration is triggered if the pilot C6 flag rate drifts far from ~10% (D-2 mitigation 3).

## 10. Version governance

This manual is versioned with the ECF. Changes to anchors (post-ratification), procedures, or the C6 operational rule require a governed batch and P7 approval; routine development may not edit this manual.
