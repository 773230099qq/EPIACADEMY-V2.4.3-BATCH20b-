# Test execution context — read before interpreting results

**These are NOT real-browser tests.** No browser exists in the build environment
(verified 2026-12-06: no chromium/chrome/firefox/playwright/puppeteer installed;
npm registry network-restricted). All automated tests are Node.js VM simulations
of browser APIs. Real-browser verification is a separate, pending step.

## Files

| File | What it runs | Simulates |
|---|---|---|
| `test_learner_v4.mjs` | 13 tests on the ACTUAL lesson code extracted from the shipped `EPIACADEMY-Platform-Fixed-v4.html` (not a source copy) | React hook lifecycle (change → commit render → click → commit render), DOM tree via stubs for the platform helpers (`D`, `B`, `vn`, `nn`, `f0`), and the actual persistence shim for save/restore tests |
| `test_shim_v4.mjs` | 12 regression tests on the actual offline shim extracted from the shipped file | `window`, `localStorage`, `fetch` (native + interception), `Response`, `AbortController`, `document` |

## Exact execution (2026-12-06, Node v22.23.5)

```
node test_learner_v4.mjs   → 13 of 13 learner tests passed
node test_shim_v4.mjs      → ALL 12 TESTS PASSED
node --check <extracted scripts> → both OK
```

## What is covered / not covered

Covered by simulation: lesson data integrity, arithmetic (70−5−4=61; 61−6=55;
55/61=90.2%; curve 55; transfer waterfall 34/30), question feedback logic,
disabled-button logic, mark/unmark wiring to the platform progress API
(`OUTB-101-L1`, kind `lesson`), offline save → simulated reload → restore,
store sanitization, audit-trail generation, version gate, Wilson CI edge cases.

NOT covered here (requires a real browser): visual rendering and layout,
390×844 (phone) and desktop widths, `<details>` toggle interaction,
scroll/RTL rendering, service-worker-free offline UX feel, real
`localStorage` persistence across a genuine page reload.
See `MANUAL-BROWSER-CHECKLIST.md` for the human verification protocol.
