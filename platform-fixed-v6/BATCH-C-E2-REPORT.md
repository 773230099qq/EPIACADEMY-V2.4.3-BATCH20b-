# Batch C + E2 — v6 report (2026-12-06, delegated authority, one governed batch)

Cumulative file: `EPIACADEMY-Platform-Fixed-v6.html`
SHA-256 `71228a9995c0f9044c1830b816d80b04ff9d70c6fe28b25975b14fff36405183` · **744,918 bytes** (v5: 744,648 B; delta +270 B).
Pre-batch recovery copy: `recovery/recovery-copy-v5.html` — SHA-256 `d41ce46d1271e242d02cfe3fd1c61a32737abc0c3cae522d712680e7ebf96c40` (744,648 B), verified byte-identical to shipped v5 before editing.

## Why one batch

The remaining executable items were (a) Batch C content leftovers, (b) the last D-8 deliverable — the in-product adoption note on the Rubric page. D-8c required the note to ship "in the next governed batch that already touches that page (economical-batch rule)". This batch is that batch: it touches the Rubric page once, for the note, and carries the pending content fixes with it. No standalone rebuild was performed.

## Changes (five one-occurrence-verified replacements; nothing deleted without a documented pointer)

| # | Change | Type | Justification |
|---|---|---|---|
| 1 | Home resources: "Sensitivity Analyses \| Fiveable" replaced with "Sensitivity analyses \| Cochrane Handbook (Ch. 10, §10.14)", href `https://www.cochrane.org/handbook/current/chapter-10` | Source replacement | Fiveable is a study-notes site, not an authoritative source. Cochrane Handbook v6.5.1 Ch. 10 (§10.14 Sensitivity analyses) verified live by direct fetch on 2026-12-04/06. The learner-facing description text is unchanged (no content loss). |
| 2 | CONTROL CRITERIA: the summary card repeated the dedicated card's five criteria verbatim; the summary now points to the dedicated card and keeps the "never declare control from a decline alone" rule | De-duplication (pre-approved Batch C item) | Unjustified verbatim duplication; all five criteria remain in the dedicated card (verified: the card's list items are untouched). |
| 3 | EXPOSURE PERIOD: same duplication pattern in a second summary block; now points to the dedicated card | De-duplication (pre-approved Batch C item) | Same rationale; the full input list remains in the dedicated EXPOSURE PERIOD card. |
| 4 | OUTB-101 transfer scenario: "and among the remaining verified records, 3 with no onset date recorded" → "and 3 of these verified records carry no onset date" | Wording fix (documented deferred nit) | "Remaining" implied the 3 no-onset rows were additional to the 34 unique cases; they are part of them. Arithmetic unchanged: 40 − 3 − 2 − 1 = 34; curve 34 − 3 − 1 = 30 = 4+19+5+2. |
| 5 | Rubric page governance: 5th note added — ECF 1.0 adopted as the page's governing standard (2026-12-06; design-adopted, empirically unvalidated; D-1–D-8 frozen; cut score remains null until §6 standard setting) | D-8c adoption note | Documentation only; no engine logic touched. |

**Explicitly unchanged:** engine logic, weights (20/20/20/15/15/10), C6 rule, cut score (`null`), lessons OUTB-101/102 structure and content (except the #4 wording), E03 map, competency records, shim (byte-identical to v5/v4: 12,445 B, `cmp` verified), all other nav entries, and every other resource in the Home list.

## Verification (executed, with artifacts)

- `node --check` on the extracted module (`edited_module_v6.mjs`, 707,025 B) and shim (`edited_shim_v6.js`) — syntax OK.
- `tests/extract_v6.mjs` regenerates module+shim from the shipped HTML inside this repo; extraction succeeded.
- `tests/test_learner_v6.mjs` — **26/26 PASS** (run in the build workspace and again from this repo). Includes all 11 OUTB-101 regression tests, all 7 OUTB-102 tests with arithmetic recomputation (45÷150=30.0%, 10÷100=10.0%, 55÷250=22.0%, RR 3.0, RD 20pp, CFR 2/61=3.3% & 2/50=4.0%; transfer 34/30, 4+19+5+2=30), all 6 rubric-engine tests (now asserting 5 governance notes incl. the ECF adoption note), and both persistence tests. R1 was updated deliberately: governance notes 4→5 with two new assertions on note 5.
- Shim byte-identity: `cmp edited_shim_v6.js edited_shim_v5.js` → identical (and v5's shim was verified byte-identical to v4's in the previous batch), so the 12/12 shim suite result carries over by identity.
- Uniqueness discipline: every replacement anchor was asserted to occur exactly once before substitution (`build_v6.mjs` `replaceOnce`).

## Context of execution (honest limits)

- Node v22.23.5 VM simulation of the shipped code — **not** a real browser; the manual browser checklist (`platform-fixed-v4/tests/MANUAL-BROWSER-CHECKLIST.md`, plus the rubric-engine item) remains open for the owner's device.
- The Cochrane URL was verified live by fetch during this batch; re-verification by a human reviewer is still welcome.
- Calibration dossiers (CD-1…CD-3) construction and any rater activity remain P3 human-panel work per `competency-framework/CALIBRATION-DOSSIER-SPEC-1.0.md` — not executable in this environment.

## Status

- v6 is the current cumulative candidate; v5 and v4 remain untouched on disk with their verified fingerprints.
- PR #1 stays **Draft**; OUTB-101, OUTB-102, the Rubric page, and v6 itself are candidates, not approved.
- With this batch, all executable D-8 items are done; the remaining blockers are scientific (cut score, certification) or environmental (real-browser check, external expert review, human raters).

---

## Final QA pass (2026-12-06, after batch completion) — ALL PASS

30-point inspection of the shipped v6 file: HTML structure (title/`</html>`/balanced real script tags), all v2–v5 regression anchors (shim key, Wilson CI helper, `pushAudit` audit trail on all four mutation routes, no `--muted-soft` bug, input clamps), nav entries + section branches for lesson101/lesson102/rubric, progress IDs (each exactly 2 occurrences), v6 changes present exactly once each (ECF note, Cochrane source, transfer wording; fiveable absent), all platform scientific numbers intact (45÷150=30.0%, 10÷100=10.0%, 55÷250=22.0%, CFR 3.3%/4.0%), CONTROL CRITERIA card's five criteria intact after de-duplication, and byte delta vs v5 = exactly 270 B (the five intended edits, nothing else).

Two initial check "failures" were investigated and are **checker artifacts, not platform defects**:
1. `<script` count 6 vs `</script>` 5 — the 6th is a literal string inside the bundled React DOM sanitization code (`"<script><\/script>"`); real tags are 5 open / 5 close.
2. `epiacademy.v1` occurs once — by design: it is a single storage-key constant used throughout the shim (shim verified 12/12 and byte-identical to v5/v4).

**Designation: `EPIACADEMY-Platform-Fixed-v6.html` (SHA-256 `71228a9995c0f9044c1830b816d80b04ff9d70c6fe28b25975b14fff36405183`, 744,918 B) is the final cumulative candidate for use** — pending the owner's real-browser checklist run and the open scientific items (cut-score panel, external review, calibration dossiers), which no code change can substitute for. Certification remains disabled by design.
