# Calibration Dossier Specifications — 1.0

**Status:** Documentation deliverable of the adopted ECF 1.0 (Decision Record D-8b), preparing phase P3 of the validation plan (§10). Companion to `RATER-MANUAL-0.9.md`.
**Date:** 2026-12-06 · **Lineage:** Platform-Fixed (v5 cumulative)
**What this document is:** the specification the three calibration dossiers must satisfy before rater-pool entry. **What it is not:** the dossiers themselves, any scored key, or any cut score. Dossier construction and consensus scoring happen at P3 execution with two qualified human raters and a moderator; nothing here pre-empts that.

---

## 1. Purpose and success criterion

Calibration exists because rater agreement cannot be assumed — it must be built and measured (S9, rater calibration). The exit criterion is fixed by the framework: **each rater reaches within-1 agreement with the expert-moderated consensus on all 12 scores (2 raters × 6 criteria) of the full calibration set** before joining the active pool.

Calibration data are **not** used for psychometric claims. Reliability statistics (ICC/κ, flag rates) come exclusively from real, dually-rated learner dossiers at P4–P5.

## 2. Set composition — three dossiers, three regions of the scale

| Dossier | Target region | Purpose | Source task |
|---|---|---|---|
| CD-1 | Near-floor (expected composites low; at least one anchor-defensible C6 ≤ 2) | Exercises the C6 gate and the fail-flag logic without ambiguity drift | OUTB-102 task family (measures of association; denominator-trap scenario) |
| CD-2 | Borderline / mid-range | The region that decides real adjudication behavior; must contain at least one criterion where raters plausibly differ by 2 | OUTB-101 task family (outbreak investigation dossier) |
| CD-3 | Near-ceiling (anchor-5 on most criteria, with one deliberate minor lapse) | Anchors the top of the scale so "5" is not inflated by generosity | OUTB-101 task family, alternate dataset |

Rules:

1. All dossier data must use **platform-verified numbers only** (the audited OUTB-101/102 datasets and rules); no newly invented epidemiology.
2. Each dossier is a **synthetic learner product**, clearly labeled as such, with source dataset attached.
3. CD-2 must be genuinely borderline — if consensus lands it comfortably above or below mid-range, it is rebuilt before use.

## 3. Dossier structure (what the simulated "learner" submits)

Each dossier contains the seven evidence surfaces the rubric scores:

1. Case-definition application record (who is in/out, by group, against the written definition);
2. Data-cleaning log (originals, corrections, unresolved items and the path taken);
3. Calculations sheet (numerators, denominators, units, time period — every measure reproducible);
4. Interpretation statement (association vs causation; bias/confounding; Known/Likely/Unknown partition);
5. Decision record (tiered immediate/investigate/escalate, each citing its evidence);
6. Documentation & provenance chain (claim → source → method);
7. Defense notes (brief answers to two standard challenges, e.g. "why this denominator?" / "what does the curve not show?").

## 4. Consensus scoring keys

1. The moderator + two raters produce, per dossier and per criterion, a **consensus score with anchor citations and a written rationale** (the "key").
2. Keys are produced **before** any candidate rater sees the dossiers.
3. Key schema (one row per dossier × criterion): `dossier_id | criterion | consensus_score (1–5) | anchor level cited | rationale (≤500 chars) | C6-gate consequence (if criterion = C6)`.
4. Keys are versioned and hashed (SHA-256) before use; keys are never edited after raters begin scoring — a defect forces dossier rebuild and recalibration restart.

## 5. Calibration protocol

1. Rater scores the full set blind, in one sitting, using the manual (§3–§6): integers only, anchor citations mandatory.
2. Compare to keys per criterion: within-1 → pass; difference ≥ 2 → the rater reviews the key rationale with the moderator.
3. A rater passes by reaching within-1 on **all 12 scores** (not on average). One missed criterion = recalibration on a fresh dossier variant, not partial credit.
4. Disagreement patterns are logged by criterion: they feed anchor-ratification evidence for the P1/P2 external panel (systematic 2-point gaps on one criterion indicate anchor weakness, not rater failure).

## 6. Integrity and records

- Dossiers, keys, and rater sheets are append-only records; nothing is overwritten.
- Every calibration artifact ships with its SHA-256 and byte size in the batch report (same discipline as platform batches).
- Calibration records are retained as evidence that the rater pool existed and was qualified **before** P4 pilot data are collected — a precondition for any future reliability claim.

## 7. Explicit non-goals

- No cut score, no pass/fail decision, no certification event (cut score remains null, D-3).
- No changes to the shipped engine, weights, or lessons (D-4; decision-stability rule §0.1).
- No psychometric reporting from calibration data.
