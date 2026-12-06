# EPIACADEMY — Cumulative Changelog

## BATCH20b — Technical Optimization (2026-12-06)
File: `EPIACADEMY-V2.4.3-BATCH20b-OPTIMIZED.html`
Recovery baseline: `recovery/EPIACADEMY-V2.4.3-BATCH20a-RECOVERY.html` (SHA-256 8cd00da65461a9825204f5ddcd4d6e9bf4ce68e4621ae78d1b4cd67b5fae42a1)

### Size
- Before: 4,802,963 bytes (4.58 MB) → After: 4,649,232 bytes (4.43 MB)
- Saved: 153,731 bytes (3.20%)

### Changes (behavior-equivalent, content 100% preserved)
1. HTML comments removed (34 → 3; the 3 kept are the change-control header comments).
2. CSS minified: 22,782 → 20,619 bytes (5 blocks; strings preserved).
3. JSON blocks compacted (separators only): units 392,436 → 390,853; dictionary 682,466 → 668,467. Parsed content verified byte-for-byte equal to baseline (99 units, 1000 terms).
4. All 79 inline scripts minified with terser (compress + mangle, ECMA 5 output, top-level names preserved). JS: 1,569,807 → 1,506,328 bytes. Every output script re-passed `node --check`.
5. Dead duplicate `window.openCourse` definition removed (script #5 copy always overridden by script #66; #66 retained).
6. 2,382 repeated inline `style` attributes converted to 7 utility classes (`.zx1`–`.zx7`), rules appended last in `<head>`. Inline-style attrs: 2,469 → 87 (remaining are unique one-off styles). No conflicting higher-specificity CSS rules existed for the converted declarations.
7. Inter-tag whitespace collapsed block-aware; `<pre>`/`<textarea>` excluded; inline-context single spaces preserved (normalized visible text verified identical).
8. Lazy loading: `renderDeep("")` (76 KB of generated HTML) no longer runs at startup; it renders on first activation of the Deep section or Show All. Rendered output hash identical to baseline (5cd34047587a7275).
9. New: 1 utility `<style id="opt-utilities">` block and 1 lazy-init `<script>` (script count 79 → 80).

### Verification performed (Node 22 + BeautifulSoup; no browser available in this environment)
- Load simulation: all scripts execute with zero runtime errors; DOMContentLoaded handlers clean.
- 29 interactive functions smoke-tested: navigation (all 56 targets), unit filters, deep filters, search, quizzes (3 banks), dictionary popups, progress export (JSON/CSV), clear progress, lite mode, lesson open/next/prev/close, openCourse.
- 12 calculators: 15 numeric assertions incl. zero-guards and validity guards — all outputs identical to baseline.
- Quiz answer keys intact (F/I/E banks present with correct counts).
- Data integrity: units `==` baseline, dictionary `==` baseline.
- DOM structure: every content-bearing tag count identical (sections 124, divs 535, paragraphs 4228, tables 105, rows 1253, buttons 272, headings 1246, list items 1127, calculator inputs 30, pre/textarea 4).
- Visible text (whitespace-normalized) identical to baseline.
- Offline/file:// : file remains fully self-contained — no external `<script src>`, `<link>`, `@import`, or `url()` resources; all http(s) strings are citation links only.
- Parse/exec proxy (Node, not a browser): 14.1 ms → 11.1 ms for script parse+exec (−21%).

### Not claimed / not measured
- No Chrome/Android device testing was possible in this environment (no browser present). Recommend one manual pass on an Android phone before release.
- Browser memory usage not measured (no browser runtime available).

### SHA-256
- Before (BATCH20a): 8cd00da65461a9825204f5ddcd4d6e9bf4ce68e4621ae78d1b4cd67b5fae42a1
- After  (BATCH20b): b74ab54aebc24ecc6bd8c1f0ca2f9279c1a508747d6c9df6f15e93e166644c89

## BATCH20a — Audit fix (2026-12-06)
- miyar-dict-merged-data: restored Arabic translations + Arabic transliteration for 13 entries (ids 82, 134, 135, 136, 137, 225, 269, 286, 303, 306, 431, 482, 485; 16 fields).
