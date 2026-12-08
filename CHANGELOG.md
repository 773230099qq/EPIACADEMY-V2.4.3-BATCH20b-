# EPIACADEMY — Cumulative Changelog

## BATCH25 — Data-quality audit & bilingual pronunciation completion (2026-12-08)
Executed under the two-day delegated directive ("check, examine, fix and update weaknesses, complete remaining platform steps"). Scope: full data-quality audit of the three core learner datasets + in-authority remediation + owner-flagged documentation. Diagnostics (all derived programmatically): units.json clean except two owner-flagged findings — U57 defective Arabic title half (content itself has a proper Arabic block) and U75/U92 cross-category near-duplicate (identical bilingual title and objective; reproducible count-weighted character-bigram cosine similarity 0.984841, U92 the fuller version); courses.json clean (31 courses, hours>0); dictionary.json structurally clean but finding F1: terms 501-1000 (500) carried empty `pron` while site/core.js renders the pronunciation line conditionally (`if (t.pron)`), so 500 dictionary cards silently lacked their pronunciation line. Finding F5 (discovered during test authoring, not the initial scan): 73 terms in ids 425-500 carried a LATIN placeholder as `pron` (the English word itself) — same defect class. Remediation (strictly pron-field-only, deep-diff verified against git HEAD: only `pron` changed on exactly 573 terms): authored maps data/dictionary-pron-p25.json (500 Arabic transliterations, ids 501-1000) + data/dictionary-pron-latin-fix-p25.json (73 normalizations, ids 425-500), merged by the deterministic CI-safe generator tools/gen_dictionary_pron_p25.js (FATAL base-state guards, idempotent, per-term key order id,en,ar,pron,cat,example,exampleAr and 1-space no-trailing-newline serialization preserved; byte-identical across runs and across a mid-batch environment rebuild); dictionary.json now 1000/1000 Arabic-only pronunciations (pre sha e18d7947…, post sha af7d214862b09b2fc479f81684cfb733ba5174698176d08afe96dcdd7ea298bb, 714,091 bytes). Prev-linked audit data/data-quality-audit-p25.json (schema epiacademy.data-quality-audit/1, status audit_with_fixes_and_owner_flags, 6,003 bytes, SHA-256 6f2cbeb24a37ab55c7d9fbab2709a525143fa6a785c7d117a2527b991c366113, generator tools/gen_data_quality_audit_p25.js deterministic): F1/F5 fixed_in_batch, F2/F3 owner_flagged and provably unedited (U57 Arabic-title proposal recorded as proposal-only; U75/U92 differentiation-vs-merge options recorded; units.json byte-untouched), F4 clean negative findings. New cumulative release site/releases/EPIACADEMY-V2.6.1-BATCH25.html (2,494,827 bytes, SHA-256 d3ffc765037e70efa5ace927701d2d3ff52f7bf5bd37b147c4e8b17a95a06823, all FATAL build gates pass: 99 units/1000 terms/31 courses/63 lessons/12 calculators/F-I-E banks/13 labs/6 competencies; completed dictionary embedded; prior V2.5.0-BATCH21a and V2.6.0-BATCH23 kept as historical assets). Tests: tests/test_data_quality_p25.js 18/18 PASS (incl. U57/U75/U92 byte-unchanged guards and learner-UI discipline: conditional pron render kept, no technical labels in core.js); verify.js 179→183/183 PASS (4 new p25 checks; note: the true pre-batch baseline was 179, not the 180 recorded in the BATCH24 entry — a documentation count error, all checks passed then); integration test repinned to V2.6.1-BATCH25; full suite 16/16 PASS exit 0; SHA256SUMS regenerated 235 files, 0 mismatches. Governance: dictionary.json is not a frozen registry — additive pron-only completion is within delegated authority; units.json byte-untouched; no accreditation status changed; no frozen registry touched; owner-escalation items unchanged (U57, U75/U92, 6 withheld lessons, D-B23-1 reversal, GAP-C67, I-205/I-209, frozen records) plus human-gated items (calculator stages 4-6 with ≥2 independent reviewers, PC-7, AP banks, M4 review, P9c execution). Recovery snapshot before work: recovery/platform-new-BATCH24-snapshot.tar.gz (SHA-256 6d0bbd7497d62d2961f74ec717b9f8ef7ae5393d369f778364d7a46fbd813112; an earlier snapshot of the identical committed state, 366cd024…, was lost with the mid-batch environment reset before commit). Arabic report: platform-new/docs/data-quality-report-p25.md.


## BATCH24 — Spearman calculator-spec correction, prev-linked v2 (2026-12-08)
Executed under the two-day delegated directive; implements the required action recorded by the BATCH22 verification finding (data/calculator-verification-stages-p22.json → calculators[correlation].findings[spearman_rho], severity scientific_accuracy). Supersedes-not-edits: new deterministic prev-linked spec data/calculators-p7b-additions-v2-spearman.json (schema epiacademy.calculators-p7b-additions/1.1, status corrected_prev_linked_pending_specialist_review, 13,013 bytes, SHA-256 0b51e9fbebd8fd6ea5d27effcb1baf62a32afa262234e2b7763b1ed86ea0e3c7, byte-identical across consecutive generation runs, generator tools/gen_calculator_spec_v2_p24.js CI-safe with from-scratch midrank/Pearson/shortcut recomputation and FATAL guards) corrects the correlation worked-example expected spearman_rho from 0.75 (the no-ties shortcut, valid only without ties, while the spec's own note states y has ties → midranks 2.5/4.5) to the exact ties-aware value 0.7378647873726218 (4dp 0.7379); the 0.75 is retained only as a labeled rejected shortcut, pearson_r_exact 0.7745966692414834 added, interpretation line corrected to the strong band, and the midrank algorithm documented in Arabic. The four other P7b calculators are carried verbatim (deep-equal verified); the original spec file is preserved byte-identical (sha 1037824122610b5613ec76023242ce3cb6374932d20a1040b7729d5d23dcd81b live-verified). Tests: test_calculator_spec_v2_p24.js 16/16 PASS (incl. independent live recomputation); verify.js 176→180/180 PASS (4 new BATCH24 checks); full suite exit 0; SHA256SUMS regenerated 0 mismatches. Governance: no merge (calculators.json stays 12), the five P7b calculators remain unmerged gated on stages 4–6 with ≥2 independent specialist reviewers, v2 filename absent from calculators.js/core.js/the V2.6.0 release (no learner exposure), no accreditation status changed, no frozen registry touched. Recovery snapshot before work: recovery/platform-new-BATCH23-snapshot.tar.gz (SHA-256 5a9970e72007d5f0e2bcde91e3f5e8ce6c851f02a53cbe789d0b1c40dc1aa1ac). Arabic report: platform-new/docs/calculator-spec-v2-spearman-report-p24.md.

## BATCH23 — Numbering-divergence repair, decision D-B23-1 (2026-12-08)
Executed under the two-day delegated directive; lesson↔unit re-pairing only, no new lesson content, no unit identity/title changes, no retroactive edits, frozen registries byte-identical. Evidence-first: verbatim FV23 source index (data/fv23-source-index-p23.json, generator tools/gen_fv23_source_index_p23.js with runtime digest gate + UTF-16 spans + live exact-rebuild) proves the 63 committed lessons follow FV23's 99 `data-unit` card titles (not the h3 headings), so 61/63 identity-based lesson↔unit pairings in the learner UI were topic-incorrect (only U6, U15 coincide); FV23's own internal U9 double-title inconsistency and h3 absences (≤63: 8/34/35/36) recorded verbatim. Decision D-B23-1 (reversible, provisional_pending_specialist_review): manifest-driven re-pairing via curated evidence-based topic map (data/fv23-platform-topic-map-p23.json: 78 edges / 21 none_found) + prev-linked per-lesson audit (data/fv23-numbering-audit-p23.json, documents the contradiction with p21b plan and p22 extracts assumptions — both files byte-untouched) + assignment manifest (data/lesson-assignment-p23.json, generator tools/gen_lesson_pairing_p23.js CI-safe): 44/99 units with topic-correct lessons, 57/63 lessons in the learner UI, 6 lessons withheld (u46 R0&Re, u47 Generation interval, u48 Herd effects, u49 Vaccine efficacy, u59 Outbreak modelling, u60 Scenario & sensitivity — owner-decision candidates); units without a verified match show no lesson button instead of a mismatched one. core.js identity gate replaced by manifest consumption (non-fatal load); no new lessons composed from p22 extracts (learner-UI forbidden). New release site/releases/EPIACADEMY-V2.6.0-BATCH23.html (2,481,204 bytes, SHA-256 bb5106dff3f9d3114a0d3eb239793ba28a45cd444941811d8279cd8653be6b40, deterministic, offline file:// capable; prior V2.5.0-BATCH21a kept untouched as historical asset). Tests: test_lesson_pairing_p23.js 24/24 PASS; verify.js 170→176/176 PASS (5 new BATCH23 checks); integration test repinned to V2.6.0 with positive flow U19→u1 topic-assigned and new negative check (U1 shows no full-lesson button); full suite 14/14 PASS; SHA256SUMS regenerated 223 files, 0 mismatches. Recovery snapshot before work: recovery/platform-new-BATCH22-snapshot.tar.gz (SHA-256 96abde3e76a9e6ebcb47f5e1c117874640d67b7e116d60192c226505579fd9ef). Arabic report: platform-new/docs/batch23-progress-report.md. Owner-escalation triggers now include D-B23-1 reversal or assigning the 6 withheld lessons.

## BATCH22 — Delegated-authority execution phase (2026-12-08)
Executed under the owner's delegated authority granted at BATCH21b acceptance; no learner-UI change, no calculators merge, no accreditation-status change, frozen registries byte-identical, M4 v1 untouched. New artifacts: (1) verbatim FV23 deep-lesson extracts U64–U99 (data/fv23-unit-extracts-u64-99.json, generator tools/gen_fv23_extracts_u64_99_p22.js, rules E1–E6, UTF-16 spans + live exact-rebuild 36/36 blocks + 35/35 cards, status verbatim_extraction_source_material_draft, learner-UI forbidden, U76 card-absent evidence with FV23's own retired-duplicate note); (2) calculators verification stages 1–3 executed for the 5 postponed calculators with independent from-scratch reference implementations (data/calculator-verification-stages-p22.json, stage2 13/13 edge cases PASS, stage3 4/5 exact matches + one documented scientific finding: correlation spearman_rho recorded 0.75 is the no-ties shortcut despite y-ties the spec itself requires; exact midrank-Pearson = 0.7378647873726218; required action: correct to 0.7379 or label; merge_allowed=false everywhere, stages 4–6 open, calculators.json stays 12); (3) I-205 conflict register with the three documented definitions and reversible decision D-I205-1 (I-205 keeps Outbreak Investigation, I-209 = Association & Impact, MIYAR/Pack-13 recorded as historical variants, identity_change=false, renames remain owner-reserved; courses.json untouched); (4) competency review package REC-V5-COMPETENCIES-01-04 + REC-V5-RUBRIC-C1-C6 as prepared_not_executed with unsigned signoff (GAP-C67 stays open, no closure claim, PC-1..PC-6 remain the ratified framework); (5) M4 v2 linkage (data/course-unit-linkage-m4-v2.json, schema /1.1, rules D9–D11 on top of D1–D8): course-side tokens now derived from FV23 curriculum-table outcome text (27 rows parsed verbatim; I-209/E-501..504 title-only), 29 provisional links on 26 units, 73 unlinked, 15 courses with units, level-consistency 0 violations, per-unit delta_vs_v1, negative finding recorded (0 course-code mentions inside U64–U99 deep blocks), v1 file byte-untouched (supersedes-not-edits). Tests: tests/test_gap_closure_p22.js 15/15 PASS (CI-safe: no /mnt/vibefs reads; verifies stored spans/digests/structure and asserts the Spearman finding); verify.js extended 165→170/170 PASS (5 new BATCH22 checks); full suite PASS. Recovery snapshot before work: recovery/platform-new-BATCH21b-snapshot.tar.gz (SHA-256 184099beb41484a1eaab1d13f54cd50db4af5d51d821733269dc209282f8c584). Generators remain CI-excluded. Arabic report: docs/batch22-progress-report.md. Owner-escalation triggers unchanged: GAP-C67 closure, I-205/I-209 identity change, frozen-records modifications.

## BATCH21b — Gap-closure phase (2026-01-05)
Evidence-driven gap closure on top of BATCH21a; no learner-UI change, no accreditation-status change, frozen registries byte-identical. New: (1) historical evidence file (data/historical-evidence-fv23-docx.json, generator tools/gen_historical_evidence_p21b.js, 18/18 exact-rebuild verbatim verification with dual codepoint/UTF-16 offsets) proving the authoritative FV23 arithmetic 33 = 31 available + P-402 locked + E-506 planned @0h (1185/1145/40 hours) and that NO historical unit→course table exists; (2) provisional M4 course↔unit linkage (data/course-unit-linkage-m4.json, generator tools/gen_linkage_m4.js, documented rules D1–D8): 99 rows, 7 evidence-backed provisional links on 6 units, 93 unlinked, learner-UI/coverage-gated until specialist review; (3) units-64-99 completion plan (data/units-64-99-completion-plan.json, 36/36 planned_not_authored with documented FV-09/10/11 source material); (4) GAP-C67 audit (data/competencies-recovered-evidence.json): status open_no_verbatim_source_for_67, 6-source search log with digests, all near-competency "67" hits documented as false positives, 4 recovered assets (V5 COMP-01..04, rubric C1–C6, DOCX LO-1..10, FV23 U64–75 formative 12) held as evidence only, NOT merged; competencies.json stays PC-1..PC-6; (5) calculators-merge plan (6-stage verification-first, no merge this batch, calculators.json stays 12); (6) decision report D1–D4 for P-402/E-505/E-506/I-205 incl. newly documented three-conflicting-definitions finding on I-205 (owner-reserved); (7) Arabic course-count reconciliation resolving 31+3 vs 33 by the FV23 preserved-counts block. Tests: tests/test_gap_closure_p21b.js 22/22 PASS; verify.js extended 159→165/165 PASS; full suite PASS (p9b 22, p9c 12, p8 15, p9 15, stats 13, engines p7d 14, engines p7c 17, equivalence 15, integration 36, final audit 12). Recovery snapshot before work: recovery/platform-new-BATCH21a-snapshot.tar.gz (SHA-256 52279b94128f2da0a733fac476812ede0ac51bc71ee2bc6491a83b6e4876477d). Generators remain CI-excluded (gen_*.js). Owner decisions D1–D4 + GAP-C67 closure + recovered-assets ratification presented in docs/decision-report-p402-e505-e506-i205-p21b.md — awaiting owner.


## BATCH21a — Final reconciliation audit (2026-01-05)
Read-only academic/technical audit on top of the BATCH21a integration; the cumulative release content is unchanged (SHA-256 788facf38f2931bd6723bd91529d67a153680d84d19d8652caf6e772e5acd5e3, 2,464,557 bytes). Resolved by evidence: 31 full courses vs 33 declared (absent: P-402 closed, E-505 draft, E-506 outline; I-205 conflict open, owner-reserved); 12 legacy interactive calculators vs 14 P9 cards (5 authored P7b calculators deliberately unmerged pending academic ratification); 6 practical competencies vs the historical 67 kept as open GAP-C67 with no replacement claim; honest coverage map (99 units, 63 with full lessons, unit→course linkage not established — M4 open); historical-fidelity proof recomputed live: 99/99 units, 63/63 lessons, 31/31 course titles matched against the committed BATCH20a/b/c recovery corpus. New: tools/audit_final_reconciliation.js, data/final-audit-batch21a.json, tests/test_final_audit.js (12/12 PASS), docs/final-audit-report-batch21a.md; verify.js extended to 159/159. No accreditation statuses changed; learner UI untouched; P10 not started.

## BATCH21a (P9c-integration) — Main platform update + single-file cumulative release (2026-01-05)
Platform: `platform-new/` (new rebuild). Merge of PR #3 (P9c specialist-review package + CI hardening) into `main` via local merge `c148413` (CLI PR-merge blocked in environment); no accreditation registry, review-status, or learner-interface file touched by that merge.

### Deliverables
1. **Learner courses catalog**: nav item + independent courses view in `site/index.html` + `site/core.js` + `site/core.css` — 31 courses across the five academic levels (F8/I9/A7/P3/E4) with codes, bilingual titles, hours; zero technical/accreditation labels in the learner UI (enforced by a verify.js check).
2. **Single-file cumulative release**: `platform-new/site/releases/EPIACADEMY-V2.5.0-BATCH21a.html` (2,464,557 bytes · 2.35 MB · SHA-256 788facf38f2931bd6723bd91529d67a153680d84d19d8652caf6e772e5acd5e3) built by `platform-new/tools/build_release_html.js` (deterministic, FATAL gates on any missing asset). Inlines core.css/core.js/calculators.js byte-verbatim and embeds all datasets + all 63 full lessons under `window.EPIACADEMY_EMBED` keyed by the same fetch paths — opens directly from file://, fully offline, zero content loss.
3. **Offline shell**: `site/sw.js` cache bumped to `epiacademy-v4` with courses.json precache.
4. **Recovery**: `recovery/platform-new-P9ct1-snapshot.tar.gz` (SHA-256 f259508bc5d174da66628831a1f01968d8230fa7629b85f49e4c2b05e3120eb7) taken before any modification.

### Tests (executed)
- New `platform-new/tests/test_platform_integration.js`: 36/36 PASS — runtime boot of the learner core on embedded data in a fake-DOM harness with networking disabled (levels 99 units 21/32/46, dictionary, lazy full-lesson load, courses catalog, progress).
- `platform-new/tests/verify.js`: 155/155 PASS (5 new integration checks).
- Full suite PASS: p9b 20, p9c 12, p8 15, p9 15, stats 14, engines p7d 14, engines p7c 17, equivalence 15.
- Builder determinism: two consecutive runs produce identical SHA-256.

### Not done / open
No accreditation status changed anywhere; AP banks and the 64 flagged units remain excluded from the learner UI (P9c package stays prepared_not_executed); P10 admin interface still suspended; PC-7 unratified; GAP-C67 and I-205 unchanged; no field browser measurements claimed. Report: `platform-new/docs/platform-integration-report.md`.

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
