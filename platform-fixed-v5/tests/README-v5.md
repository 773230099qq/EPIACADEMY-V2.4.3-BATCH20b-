# Test execution context for v5 — read before interpreting results

**These are NOT real-browser tests.** No browser exists in the build environment
(verified 2026-12-06). All automated tests are Node.js VM simulations of browser
APIs. Real-browser verification remains a separate, pending step (see
`../platform-fixed-v4/tests/MANUAL-BROWSER-CHECKLIST.md`).

## Files

| File | What it runs |
|---|---|
| `test_learner_v5.mjs` | 26 tests on the ACTUAL lesson/rubric code extracted from the shipped `EPIACADEMY-Platform-Fixed-v5.html`: OUTB-101 regression (L1–L11), OUTB-102 unit (L14–L20), Rubric & Decision Engine (R1–R6), offline persistence for both lessons (L12, L21) |
| `extract_v5.mjs` | Regenerates `edited_module_v5.mjs` + `edited_shim_v5.js` from the shipped HTML — run it first; the tests read those extracted files |

## Exact execution (2026-12-06, Node v22.23.5)

```
node extract_v5.mjs                                      → extracts edited_module_v5.mjs + edited_shim_v5.js
node --check edited_module_v5.mjs && node --check edited_shim_v5.js   → both OK
node test_learner_v5.mjs   → 26 of 26 learner tests passed
```

Shim regression (12/12) was executed in the build workspace, where the v4 extraction
artifacts exist. The v5 shim is **byte-identical to the v4 shim** (verified with
`cmp` on the extracted files), so the v4 shim suite applies unchanged to v5.

## Key engine assertions covered by R1–R6

- Composite = Σ(score × weight) ÷ 100, weights 20/20/20/15/15/10 (sum 100)
- All 3s → 3.00 / 5.00; (4,4,4,4,4,5) → 4.10 vs all 4s → 4.00, max diff 1 → no adjudication
- Any per-criterion |diff| > 1 → adjudication flag (accent state)
- C6 ≤ 2 by either rater → NON-COMPENSATORY FAIL FLAG; "Competent is blocked regardless of composites"
- Cut score = null → governance line always rendered; the engine never issues Competent
- Inputs clamp to integers 1–5 (9→5, 0→1); incomplete state instructs all 12 scores
