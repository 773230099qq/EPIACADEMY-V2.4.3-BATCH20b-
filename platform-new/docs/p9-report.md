# P9 Report — Item-Level Scientific & Academic Accreditation (Courses / Units / Labs / Instruments / Calculators)

**Status:** `authored_p9_pending_owner_acknowledgement`
**Engine version:** `p9-engine-1.0` — **Standards version:** `p9-standards-1.0`
**Recovery snapshot (pre-P9):** `recovery/platform-new-P8-snapshot.tar.gz`
SHA-256: `b3c012374a6366516ee148ed7818b5f860bfc6424e1cd511f07f418512026611`
**Evaluation date fixed for reproducibility:** `EVAL_DATE = 2026-01-05`
**P8 status documented at commit `8ace1e9` (registry 5 IA / 3 Validated / 2 Conditional / 1 Under Review) — unchanged and untouched by P9.**

---

## 1. What was delivered (per the seven directives)

### 1.1 Component-level → item-level accreditation

New item-level standards (`data/accreditation-standards-p9.json`): 5 item-type domains
(IT-UNIT, IT-COURSE, IT-LAB, IT-ASSESS, IT-CALC), each with mandatory criteria, one
**accuracy exception criterion** (U-E1/C-E1/L-E1/A-E1/K-E1, mandatory+exception, routed to
independent review), quality criteria, and ceiling `Validated` — no item reaches
Internally Accredited before individual human scientific review. The P8 decision core is
reused unchanged; extensions are pure functions in `lib/accreditation-item-engine.js`
(item cards, gap collection, corrective-action planning, threshold calibration,
critical-error suspension).

### 1.2–1.3 Real evaluation of 31 course records + 99 units (+ instruments, labs, calculators)

Every card is derived from actual repository evidence, evaluated fresh each run:
objectives/content bilingual substance (automated), Bloom gradient (P7b matrix),
performance evidence plans (P6), competency linkage decisions (matrix + no-domain review),
labs review records, answer keys and computed keys (verify.js live), calculator audit
verdicts + live equivalence run (15/15). **No card is accredited merely for existing.**
Scientific accuracy by human specialist review has **never been performed per item** — so
every card carries its unmet E1 exception, and the engine escalates accordingly. This is the
honest core finding of P9.

### 1.4 Independent accreditation card per item

163 cards in `data/accreditation-items-p9.json` (99 units + 32 courses + 13 labs +
5 assessment instruments + 14 calculator audit entries). Each card: per-criterion results
with Arabic reasons, evidence references, failed-criteria gap list, decision with
`auto`/escalation flags, quality score, unique `entry_id`, `review_due` (+6 months per
D7-M4 policy), append-only.

### 1.5 Corrective actions + suspension

`data/corrective-actions-p9.json`: **41 open actions** — one per Conditional card, each
listing its failed criteria and documented fix path. Suspension policy implemented:
`criticalErrorSuspension()` recommends `Suspended` upon any documented critical scientific
error regardless of prior status (tested for IA/Validated/Under Review priors; transitions
IA→Suspended→Under Review are legal in the 7-state table).

### 1.6 Threshold calibration from actual results

`data/threshold-calibration-p9.json`: observed quality-score distribution
(n=163, median/p25/p75 recorded). The 0.75/0.80 thresholds were used **only for this cycle**,
explicitly labeled [D] design decisions; the calibrated proposal (median-based, floored at
0.75, rounded to 0.05) applies to the **next** re-evaluation cycle only, never retroactively,
and is never claimed scientifically proven.

### 1.7 Automatic internal accreditation preserved; specialist judgment escalated

The P8 engine's decision precedence is unchanged: mandatory failures with fix paths →
Conditional; unmet accuracy exceptions → automatic escalation to independent review
(`auto=false`); only fully-compliant items with no pending exception would be auto-accredited.
In this evaluation **zero items qualified** — because individual human scientific review
genuinely has not occurred yet. That is the map working as designed, not a failure.

---

## 2. The item-level quality map (163 cards)

| Type | Total | IA | Validated | Conditional | Under Review | Avg quality |
|---|---|---|---|---|---|---|
| unit | 99 | 0 | 0 | 3 | 96 | 0.731 |
| course | 32 | 0 | 0 | 32 | 0 | 0.766 |
| lab | 13 | 0 | 0 | 3 | 10 | 1.000 |
| assessment | 5 | 0 | 0 | 3 | 2 | 0.400 |
| calculator | 14 | 0 | 0 | 0 | 14 | 0.571 |
| **total** | **163** | **0** | **0** | **41** | **122** | — |

### What the Conditional cards actually say (41)

- **U008, U017** — linked only to *proposed* PC-7; awaiting owner ratification after
  independent academic review (recorded P7d decision).
- **U096** — One Health unit, linkage deliberately deferred (COHFE option documented in P7).
- **All 32 courses** — C-M2: **no formal unit↔course linkage map exists yet** (waits for
  linkage-v2 / merge-plan M4 after ratifications); Advanced/Professional courses additionally
  lack dedicated quiz banks (C-M3); I-205-CONFLICT card records the two-definition conflict
  reserved for the owner (no silent merge, no renaming).
- **applied_b, labs_6_8** — blocked labs (under-correction / stub) with documented remediation;
  **applied_c** — ready but not approved for teaching (2×2 tables + CI not in text).
- **quiz-banks F/I/E** — no bank-level non-compensatory critical-error rule (A-M3);
  bank I's feedback noted as thin (avg 90 chars — quality note, not a failure).

### What the Under Review cards say (122)

Every one of them is blocked by exactly one structural fact: **no per-item human scientific
review has been performed** (E1 exceptions), plus for calculators no external independent
methodological verification (P7c audit was internal). The strongest-quality units already
show it in the distribution; the fix is a review process, not more automation.

### Relation to the P8 component registry (explicit, no silent contradiction)

P8's `core-content-99x1000` entry (Internally Accredited) was decided on **component**
criteria (extraction equivalence 15/15, quiz integrity, dictionary integrity). P9's finer
granularity reveals the per-unit human-accuracy gap. A reconciliation corrective action is
recorded in the registry meta (`p8_reconciliation_note_ar`); the P8 entry itself is not
retroactively modified — reconciliation happens at the next P8 re-evaluation per policy.

## 3. Structural gaps that block full accreditation (the honest list)

1. No per-item human scientific review (U/C/L/A/K-E1) — the largest gap; requires specialist
   reviewers, not more code.
2. No formal unit↔course map (C-M2) — pending M4 after ratifications.
3. No quiz banks for Advanced/Professional (C-M3).
4. 3 blocked labs with documented issues (P3/P4 findings preserved).
5. No bank-level critical-error rules for MCQ banks (A-M3).
6. I-205 two-definition conflict — owner decision reserved.
7. No external independent methodological verification of calculators (K-E1).

## 4. Fixes made during P9 (derivations corrected, no check diluted)

- E1 criteria aligned with the P8 model (mandatory+exception) — the initial P9 draft made
  them non-mandatory, which let escalation be bypassed; caught by inspecting the P8 standards.
- Calculator K-M1 verdict matching extended to all positive audit verdicts
  (`correct*`, `wald_with…`, `duplicate_templates…` with the duplication finding documented
  as a presentation note) — 11 cards were falsely Rejected by an overly narrow regex.
- Lab L-M1/L-M2 derivation fixed: `synthetic_training` skills labs (complete, approved) were
  falsely failing a `status === "ready"` check; `stub`/`under_correction` still fail.
- U-M4 refined: linkage to a *proposed* PC (units 8, 17) is not a decided linkage;
  unit 55's post-fix confirmed linkage counts; unit 96's deferred decision is unmet.
- Quiz bank A-M2: presence-based (an arbitrary >20-char threshold falsely failed bank I);
  thinness recorded as a quality note instead.

## 5. Test results (all actually executed)

| Test | Result |
|---|---|
| `node tests/verify.js` | **132/132 PASS** (122 prior + 10 P9) |
| `node tests/test_accreditation_p9.js` | **15/15 PASS** |
| `node tests/test_accreditation_p8.js` | 15/15 PASS |
| `node tests/test_stats_p7d.js` | 14/14 PASS |
| `node tests/test_engines_p7d.js` | 14/14 PASS |
| `node tests/test_engines_p7c.js` | 17/17 PASS |
| `node tests/calc_equivalence.js` | 15/15 PASS |
| `sha256sum -c SHA256SUMS.txt` | 100% OK (regenerated after all P9 writes) |

## 6. Limits and non-claims

- Internal accreditation ≠ governmental or international accreditation (unchanged).
- The P9 map is an **automated evidence-based evaluation**, not human scientific review;
  it measures what is documented and escalates what is not. It does not claim content is
  scientifically accurate — it claims, per card, exactly what evidence exists.
- No references audit was performed (U-Q1 is an automated presence heuristic, labeled as such
  in every card reason — not a bibliographic verification).
- Quality scores are structural-completeness proxies, not measures of teaching effectiveness;
  psychometric validity remains open (GAP-FIELD-CAL).
- Thresholds: current cycle used [D] 0.75/0.80; calibrated proposal applies next cycle only.

## 7. Decisions awaiting the owner

1. Acknowledge P9 and the 163-card map — status stays
   `authored_p9_pending_owner_acknowledgement`.
2. Commission the per-item human scientific review process (the single change that converts
   Under Review cards upward) — reviewers and scope are an owner decision.
3. Ratify PC-7 and the 26 linkage decisions → triggers M1–M4, resolves U008/U017 and the
   course C-M2 map.
4. Resolve I-205 (decision reserved to owner; two definitions documented).
5. Approve P10 scope (administrative interface for the registry/cards, admin environment only)
   and the next re-evaluation cycle (6 months or on material change).

## 8. SHA-256 (files created/modified in P9)

| File | SHA-256 (first 12) |
|---|---|
| `data/accreditation-standards-p9.json` | `21c81656efc1` |
| `lib/accreditation-item-engine.js` | `05835df81f7f` |
| `tests/gen_accreditation_items_p9.js` | `c468589964ed` |
| `tests/test_accreditation_p9.js` | `81c78e469edb` |
| `data/accreditation-items-p9.json` | `8517928686d5` |
| `data/corrective-actions-p9.json` | `86acc202f97d` |
| `data/threshold-calibration-p9.json` | `99c3a9babec0` |
| `docs/accreditation-items-dashboard-p9.md` | `9fb0cefba110` |
| `tests/verify.js` (extended) | `0d33cbf7baf3` |
| `recovery/platform-new-P8-snapshot.tar.gz` | `b3c012374a63` |

Full digests: `SHA256SUMS.txt` (regenerated; every file verifies).
