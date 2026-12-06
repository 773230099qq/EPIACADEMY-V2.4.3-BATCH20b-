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
