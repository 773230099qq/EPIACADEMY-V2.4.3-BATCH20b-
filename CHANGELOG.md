# EPIACADEMY — Cumulative Changelog

## BATCH20d — Learner-UI polish (2026-12-06)
File: `EPIACADEMY-V2.4.3-BATCH20c-OPTIMIZED.html` (same filename, updated content; 4,654,750 bytes · 4.44 MB)
Recovery baseline: `recovery/EPIACADEMY-V2.4.3-BATCH20c-RECOVERY.html` (SHA-256 13da6774db7c3da158c0e613915af9d63a9e06336339ed2314682a083ed3f73d, identical to the delivered BATCH20c)

### Scope
Additive UI/UX polish only — zero text, zero JavaScript, zero data changes. Applied as one appended stylesheet (`<style id="uiux-polish-d">`, last in cascade) + one self-contained favicon. No CSS rule was edited or deleted.

### Changes (T9)
1. **Favicon (identity)**: inline SVG data-URI echoing the existing "E+" brand mark (teal rounded square) — the browser tab now carries the academy identity; fully offline, no external resource.
2. **Header identity accent**: 4px teal→green→gold gradient bar across the top of the header card (via `header::before`, clipped by `overflow:hidden` so corners stay rounded).
3. **Section transitions**: gentle 0.28s fade/rise when a learner section is shown (`main>section.card:not(.hidden)`), fully disabled under `prefers-reduced-motion:reduce`.
4. **Accessibility**: visible keyboard focus ring (3px teal) for links, buttons, selects, inputs, textareas, summaries and `[tabindex]` elements.
5. **Touch feel**: `-webkit-tap-highlight-color:transparent` on buttons/summaries (no grey flash boxes on Android taps).
6. **Text selection**: teal-soft selection background matching the palette.
7. **Media safety**: `img,svg,video{max-width:100%;height:auto}` guard.
8. **`summary{cursor:pointer}`**: all collapsible records now clearly afford clicking.
9. **Mobile (≤768px)**: wide tables inside cards become horizontally scrollable (`display:block;overflow-x:auto;-webkit-overflow-scrolling:touch`) instead of overflowing the screen; slightly tighter header bottom padding.

### Content safety
- Data hashes unchanged: units `354c8d962d715c25`, dictionary `d50e16fb221a974d`, renderDeep `5cd34047587a7275`. Scripts: 81 (unchanged). All content, calculators, quizzes, lessons, labs untouched.
- Structure intact: 736 section tags, 90 main sections (68 learner + 22 admin), no duplicate ids, div balance 996/996.

### Verification performed (Node 22 smoke harness + BeautifulSoup; no browser in this environment)
- `node tools/smoke.js`: ERRORS: NONE ✓ — 29 interactive calls, 15 calculator assertions, data hashes identical, 81 scripts parse & execute.
- Favicon is a valid self-contained data URI (no external fetch).
- Learner/admin environment split untouched (22 admin-tagged sections; gate script unchanged).

### Not claimed / not measured
- No Chrome/Android browser testing was possible (no browser in this environment). Recommend one manual open-in-Chrome pass (desktop + Android), including a check of the tab icon and wide tables on a phone.

### SHA-256
- Before (BATCH20c): 13da6774db7c3da158c0e613915af9d63a9e06336339ed2314682a083ed3f73d
- After  (BATCH20d): 678e6ee5aebfd060016b6c0605d3705f9faae91de90bb2b3f5af3af7c5e708fa

## BATCH20c — Learner Interface separation / UI-UX (2026-12-06)
File: `EPIACADEMY-V2.4.3-BATCH20c-OPTIMIZED.html` (4,653,437 bytes · 4.44 MB)
Recovery baseline: `recovery/EPIACADEMY-V2.4.3-BATCH20b-RECOVERY.html` (SHA-256 b74ab54aebc24ecc6bd8c1f0ca2f9279c1a508747d6c9df6f15e93e166644c89, identical to BATCH20b)

### Goal
The learner now opens a complete academy, not a build log. Technical/development information was NOT deleted — it was moved into the Administration & Diagnostics environment.

### Environment separation
1. **Learner Interface**: 4 nav buttons only (Home, Academic Path, Tools & Services, About); Academy Edition badge; all academic content (tracks, courses, units, lessons, labs, quizzes, references, dictionary, profile, achievements).
2. **Administration Interface**: new `<section id="sec-admin" data-env="admin">` with 3 admin blocks relocated from Tools + all preserved development & review records (7 `<details>` records incl. 5 repair-archive blocks, audit-note paragraph pairs, REV-07-FINAL review pairs, and the 99-unit audit table). Footer ⚙ Maintenance button opens it.
3. **Development & Diagnostics**: `revealAllSections()` button inside sec-admin shows everything (previous behavior preserved).

### Changes
- T6: title/topbar retitled to Academy Edition; Archive nav button removed; sec-admin created; footer maintenance button; noscript CSS hides admin sections; 56 sections tagged `data-env="admin"`; archive-gate script extended (admin targets redirect to the admin panel, `showAll` re-hides admin sections); retargeted redirects tools→admin; internal labels retitled (FV-0X prefixes stripped from learner titles, dictionary Tranche→Set, Batch→Set); init script rebuilds prev/next nav over learner sections only.
- T7: 13 development-record blocks (21,718 bytes) cut from learner sections and re-inserted into sec-admin; 25 learner-facing string rewrites (removed Batch/audit/review-log references from learner prose, kept scientific meaning); 16 `[REV-01 …]` bracket labels removed from sec-deep learner text (AR+EN).
- T8: final learner-visible dev-label cleanups — `تصحيح DICT-G1:` → `تصحيح ترجمة:` (dictionary cells), I-209 status badge reworded to a learner-appropriate honest status, course-panel prefix `Needs authoring:` → `Status:` / `الحالة:` (JS), sec-about "single working version" → "current edition", sec-quality "If any button fails" → "If any button does not work" (EN+AR).

### Content safety
- Zero scientific content deleted: 99 units, 1000 dictionary terms, 12 calculators, 3 quiz banks, all lessons/labs/references untouched. Data hashes unchanged: units `354c8d962d715c25`, dictionary `d50e16fb221a974d`, renderDeep `5cd34047587a7275`.
- Kept intentionally (honest course governance): "يحتاج تأليفاً — غير مكتمل • Needs authoring — Incomplete" badges and "مقفل • LOCKED" (P-402).
- Kept intentionally (scientific text, not dev labels): Governance caveat, "تدقيق علمي مستقل", "مجرد وجود", "Cold chain failure", "working case definition", etc.

### Verification performed (Node 22 smoke harness + BeautifulSoup; no browser in this environment)
- `node tools/smoke.js`: ERRORS: NONE ✓ — 29 interactive calls, 15 calculator assertions, data hashes identical, renderDeep hash identical, 81 scripts parse & execute.
- Structure: 90 main sections (68 learner + 22 admin), no duplicate ids, div balance 996/996, section count unchanged vs BATCH20b.
- Dev-term audit over all 68 learner sections: zero English dev-term hits remaining (WORKING/RECOVERY/AUDIT/BATCH/DEV/DEBUG/FIX/PATCH/SHA-256/HASH/PRE-APPROVAL/TEST STATUS/PASS/FAIL/REV-/DICT-). Remaining keyword matches are documented Arabic scientific false positives only.

### Not claimed / not measured
- No Chrome/Android browser testing was possible (no browser in this environment). Recommend one manual open-in-Chrome pass (desktop + Android) before release.

### SHA-256
- Before (BATCH20b): b74ab54aebc24ecc6bd8c1f0ca2f9279c1a508747d6c9df6f15e93e166644c89
- After  (BATCH20c): 13da6774db7c3da158c0e613915af9d63a9e06336339ed2314682a083ed3f73d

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
