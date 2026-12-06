# v6 test suite

- `extract_v6.mjs` — regenerates `edited_module_v6.mjs` + `edited_shim_v6.js` from the shipped `../EPIACADEMY-Platform-Fixed-v6.html`. Run first: `node extract_v6.mjs`.
- `test_learner_v6.mjs` — 26 learner-perspective tests (Node v22 VM simulation of the ACTUAL shipped code; **not** a browser). Run: `node test_learner_v6.mjs`.
- Execution context, limitations, and the manual browser checklist: see `../../platform-fixed-v4/tests/README.md` and `../../platform-fixed-v4/tests/MANUAL-BROWSER-CHECKLIST.md`.
- v6 deltas vs v5 covered by the suite: 5 governance notes (incl. the ECF adoption note, R1); Fiveable→Cochrane, the two de-duplications, and the transfer wording are verified by direct substring checks in the build workspace (`build_v6.mjs` + extraction sanity checks) and do not alter any behavior the 26 tests exercise.
