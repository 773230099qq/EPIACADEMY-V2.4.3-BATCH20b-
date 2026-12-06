# EPIACADEMY Competency Assessment Framework — 1.0

**Status:** ADOPTED as the platform's governing competency-assessment standard (design-adopted, **empirically unvalidated**) — per owner delegation of 2026-12-06: "القرار للمنصة وحسب المراجع العلمية والعالمية". The Decision Record below binds every adoption decision to its cited scientific basis. **Certification remains disabled** (cut score = null) until the validation plan (§10) completes; the shipped rubric engine, weights, lessons, and rules are unchanged by this adoption.
**Date:** 2026-12-06 · **Lineage:** Platform-Fixed (v5 cumulative) · **Supersedes:** Draft 1.0 (same content; status and Decision Record added).
**Compliance with constraints:** rubric engine unchanged · weights unchanged · OUTB-101/OUTB-102 untouched · no OUTB-103 started · cumulative file and recovery copies untouched.

---

## 0. Decision Record — 2026-12-06 (platform authority, grounded in cited references)

| # | Question delegated to the platform | Decision | Scientific basis | Implementation status |
|---|---|---|---|---|
| D-1 | Role of the two rubrics | Confirmed: 7-criteria instrument = dossier screening gate; C1–C6/100 = scoring rubric. The mapping table (§3.1) shows the same construct space; role separation is the defensible resolution. | S3 (product-checklist assessment), S6 (EPA framing), S9 (rater synthesis) | **Already shipped in v5** (Rubric & Decision Engine page). No further change. |
| D-2 | C6 non-compensatory rule | **Retained** as platform rule, with the four binding mitigations of §5 (behavioral anchors; dual rating on C6; flag-rate monitoring with ~10% recalibration trigger; operational fail rule = "either rater ≤ 2" until pilot data may justify the post-adjudication rule). | Necessity-of-component logic: S13, S12, S14; cost acknowledged and managed per S11 | Already enforced structurally in v5; §5 conditions now binding governance. |
| D-3 | Cut score | **Remains null.** Standard setting requires a qualified human expert panel (S15, S16); no simulation, and no platform authority, can substitute for it. Competent stays impossible to issue until §6 executes. | S15 Cizek & Bunch 2007; S16 Norcini 2003 (defensibility criteria) | Non-negotiable block, by design. |
| D-4 | Weights (20/20/20/15/15/10) | **Unchanged.** Documented rationale (§4.4) recorded; formal adjustment only via CVR panel exercise in a governed batch. | S4 (Technical-Core emphasis); §4.4 rationale | No change. |
| D-5 | Behavioral anchors (Annex A) | **Adopted as provisional working anchors** for rater-manual development (P2/P3 preparation) — draft anchors are scientifically superior to none (unanchored scales are the dominant reliability threat, §3.2 F4). **Ratification by external expert panel remains an open P1/P2 item**; anchors are not yet shipped into any assessment product. | S8 (scoring-inference evidence), S15 (anchored descriptors in Angoff) | Documentation only; no engine change. |
| D-6 | Mastery ladder | **Adopted:** M0 knowledge-ready → M1 supervised practice → M2 competent for the task → M3 entrustable. M2 decision machinery is implemented (training mode); M3 certification requires ≥2 independent competent dossiers + field sign-off and stays disabled. | S5 Miller; S7 ten Cate 2021; S2 COHFE-04 | Platform principle "completion ≠ competency ≠ certification" now scientifically grounded. |
| D-7 | Out-of-scope COHFE domains (surveillance, laboratory, One Health, leadership, training) | Declared roadmap boundaries (§3.2): they require new task types, not more rubric criteria on the same dossier. | S1 COHFE 14-domain structure | Recorded as scope law for future batches. |
| D-8 | Next implementable steps under this adoption | Permitted without violating the null-cut-score block: (a) rater manual with provisional anchors; (b) calibration-dossier specifications; (c) in-product adoption note on the Rubric page in the next governed batch that already touches it (economical-batch rule — no standalone rebuild). | S9 (rater calibration), §10 P2–P3 | Queued; not executed in this commit. |

### 0.1 Adoption acceptance and decision-stability rule (2026-12-06)

The owner accepted ECF 1.0 **as a governing design standard, not an empirically validated one**, and set the strategic policy for all subsequent batches:

1. **Decision-stability rule:** D-1…D-8 are **closed decisions**. No batch re-opens the rubric roles, the C6 rule, the weights, the mastery ladder, or the scope law. Reopening any of them requires new empirical evidence and passes through the P7 governance gate (§10) — not through routine development.
2. **Acceptance caveat (recorded verbatim in substance):** the acceptance was given on the basis of the presented decision report; the owner did **not** independently inspect the framework file or PR #1 contents, so execution and fingerprints are not independently confirmed. This strengthens (does not weaken) the standing recommendation that external expert review precede the P4 pilot.
3. **Work focus from this point:** building the application and calibration evidence — rater manual, calibration dossiers, dual-rating pilot (P4), psychometric analysis (P5) — per D-8. Documentation-only; no engine, weight, lesson, or rule changes.

---

## 1. Purpose and method

### 1.1 Purpose
EPIACADEMY currently carries two assessment instruments that emerged with the platform (the 7-criteria dossier gate and the C1–C6 weighted rubric) plus a task-level critical-error policy. This document designs an **institutional, science-based competency framework (ECF — EPIACADEMY Competency Framework)** that:

1. grounds both instruments in international field-epidemiology competency frameworks and in peer-reviewed assessment science;
2. closes their identified gaps and overlaps with a documented rationale;
3. defines observable indicators, mastery levels, weights rationale, pass/fail rules, and adjudication mechanisms;
4. supplies a scientifically defensible method for the still-missing cut score;
5. states a validation and adoption plan that must complete **before** any further engine change.

### 1.2 Method used to build this draft
(a) Reference review prioritizing WHO (COHFE framework and its evaluation/certification guidance), CDC/CSTE applied-epidemiology competencies, and the CDC FETP standard core curriculum; (b) competency-based-education (CBME) and assessment-methodology literature (EPAs/entrustment, scoring models, standard setting, validity argument); (c) mapping of the two existing instruments onto the reference frameworks; (d) gap analysis; (e) framework drafting with a reference traceability matrix; (f) explicit validation plan. Every framework element carries a source; nothing rests on invention.

---

## 2. Reference base (annotated)

| Ref | Source | What it contributes |
|---|---|---|
| **S1** | WHO, FAO, WOAH. **Competencies for One Health Field Epidemiology (COHFE) framework**, WHO/WSE/SRV/FEP/2023.1 (who.int/initiatives/cohfe-framework) | 14 competency domains (10 technical + 4 functional: Leadership & Management; Communication & Community Engagement; Training; **Ethics**) at three training levels (frontline, intermediate, advanced). Primary WHO reference for domain structure. |
| **S2** | WHO/FAO/WOAH. **COHFE 04 — Guidance for One Health field epidemiology learning evaluation and certification** (iris.who.int; WOAH 2024 PDF) | Best-practice guidance for evaluating and certifying that participants meet minimum competencies: separation of learning activity, evaluation, and certification; mentor-based evaluation; explicit treatment of competence as multidimensional and dynamic. |
| **S3** | CDC. **Field Epidemiology Training Program Standard Core Curriculum** (stacks.cdc.gov/view/cdc/29401) | FETP competencies by domain (epidemiologic methods, surveillance, …) and a **"Sample Checklist of Products Which Demonstrate Competency"** — the direct precedent for EPIACADEMY's dossier (product-based) assessment. |
| **S4** | CSTE (with CDC). **Applied Epidemiology Competencies (AECs)** — 2008, revised **2023** (cste.org resource library) | Practice competencies for applied epidemiologists in tiers (entry → senior); Domains 1–4 designated "Technical Core"; 2023 revision is the current standard of practice document. |
| **S5** | Miller GE. The assessment of clinical skills/competence/performance. *Acad Med.* 1990;65(9):S63–S67 | Miller's pyramid (knows → knows how → shows how → does): the canonical justification for assessing at the "does" level via authentic products. |
| **S6** | ten Cate O. Entrustability of professional activities and competency-based training. *Med Educ.* 2005;39(12):1176–1177; and **AMEE Guide No. 140** (*Med Teach.* 2020; DOI 10.1080/0142159X.2020.1838465) | EPAs: competencies become assessable when bundled into authentic professional activities with explicit descriptions (title, required competencies, expected products). |
| **S7** | ten Cate O, et al. Entrustment decision making: extending Miller's pyramid. *Acad Med.* 2021;96(2):199–204 | Fifth level — "trusted to act independently" — the defensible meaning of **certification**. |
| **S8** | Touchie C, ten Cate O, Park YS, Kinnear B, Taylor D. Validity theory applied to entrustment. In: *EPAs and Entrustment Decision-Making in Health Professions Education.* Ubiquity Press, 2024 (NCBI Bookshelf NBK619405) | Kane's four inferences (scoring, generalization, extrapolation, implication) + Messick's sources of validity evidence — the structure used in §8 of this draft. |
| **S9** | ten Cate O, et al. Workplace-based assessment to support entrustment decision-making: four sources of information. Ubiquity Press, 2024 (NBK619407) | Independent raters, sufficient data points, and synthesis by a committee (competency committee analogue) for summative decisions. |
| **S10** | Meyers CV. Scoring models in competency-based educational assessment. *J Competency-Based Education.* 2018;3(3) (DOI 10.1002/cbe2.1173) | Compensatory vs **conjunctive** scoring models: when each component must independently meet a standard. |
| **S11** | Möltner A, Tımbıl S, Jünger J. The reliability of the pass/fail decision for assessments comprised of multiple components. *GMS Z Med Ausbild.* 2015;32(4):Doc42 (DOI 10.3205/zma000984) | Documented cost of conjunctive rules: overall decision reliability is limited by the least reliable component — the trade-off that must be managed (§5). |
| **S12** | Haladyna TA, Hess RK. An evaluation of conjunctive and compensatory standard-setting strategies; and *Conjunctive standards in OSCEs* (Univ. of Leeds whitepaper, eprints.whiterose.ac.uk/168283) | Conjunctive standards are standard practice where a component is independently necessary (e.g., safety). |
| **S13** | ETS. **A Primer on Setting Cut Scores on Tests of Educational Achievement** (ets.org) | Choice between compensatory and conjunctive scoring; conjunctive justified when each component represents an independently necessary competency. |
| **S14** | Friedman Ben-David M. **AMEE Guide No. 18: Standard setting in student assessment.** *Med Teach.* 2000;22(4) | When conjunctive standards are justified (components weakly related / independently necessary); aggregate vs separate standards. |
| **S15** | Angoff WH. Scales, norms, and equivalent scores. In: *Educational Measurement*, 2nd ed. ACE, 1971; Cizek GJ, Bunch MB. **Standard Setting: A Guide to Establishing and Evaluating Performance Standards on Tests.** Sage, 2007; Cizek GJ (ed). **Setting Performance Standards**, 2nd ed. Routledge, 2012 | The modified-Angoff family and the requirements for a defensible standard-setting process (multiple rounds, feedback, documentation). |
| **S16** | Norcini JJ. Setting standards on educational examinations. *Occup Med (Lond).* 2003;18(3):459–466 (as summarized in S15) | The four defensibility criteria for a cut score: qualified judges, defined borderline candidate, documented process, evidence of internal consistency + plausibility. |
| **S17** | Borderline regression method literature for performance assessments (e.g., Wood TJ et al., small-cohort comparisons; see S15 ch. on OSCE standard setting) | Empirical cross-check method for the cut score once a cohort of scored dossiers exists; caution for small cohorts. |

---

## 3. Evaluation of the two existing instruments (Mun 7-criteria; K9 C1–C6)

### 3.1 Construct mapping and overlap

| Mun criterion (gate, 3-pt) | K9 criterion (scoring, 5-pt, weight) | Assessment |
|---|---|---|
| Case Definition (Core, min 2) | C1 Case Definition (20) | Same construct — **redundant in content, different in function** (gate vs score). |
| Data Cleaning (Core, min 2) | C2 Data Cleaning & Verification (20) | Same construct. |
| Interpretation (Core, min 2) | C3 Interpretation & Reasoning (20) | Same construct. |
| Decision (Core, min 2) | C4 Decision & Communication (15) | Same construct; K9 folds communication in. |
| Calculations (Supporting, min 1) | C5 Calculations & Denominators (15) | Same construct. |
| Documentation & Provenance (Supporting, min 1) | C6 Documentation, Provenance & Ethics (10) | Same construct; C6 adds ethics. |
| Defense (Supporting, min 1) | — (split across C3 reasoning + C4 communication) | **Partial loss in K9**: "defends the decision without claiming what the data do not show" is a distinct observable behavior; it survives only implicitly. |

**Findings (validated by the mapping):**
- **F1 — No construct conflict.** The two instruments cover the same construct space; the conflict was *functional* (both presented as scoring systems), already resolved in v5 by role separation (gate → scoring). Content consistency between the two is itself a (weak) content-validity signal.
- **F2 — Granularity difference.** Mun separates "Defense"; K9 merges it. Recommendation (proposed, needs approval): keep the merge for scoring but write an explicit Defense indicator under C3/C4 (§4.2) so the behavior remains observable.
- **F3 — Neither instrument has a documented derivation.** Mun's thresholds (Core ≥ 2 / Supporting ≥ 1) and K9's weights (20/20/20/15/15/10) appear to be expert-judgment artifacts of the original build. This is a legitimacy gap this framework addresses (§4.4, §6) — without changing them unilaterally.
- **F4 — Scale anchor absence.** Both scales (1–3 and 1–5) are unanchored: no behavioral definition of what a 1, 3, or 5 looks like. Unanchored scales are the largest single threat to inter-rater reliability. → Annex A provides provisional working anchors (D-5).
- **F5 — Both instruments are outcome-dossier-bound.** They measure the "shows how / does" band (S5) via authentic products — consistent with S3's product-checklist model and S6's EPA logic. They do **not** measure knowledge directly (covered separately by lesson knowledge checks) — appropriate division, matching the platform's Learning-Completion vs Competency-Assessment separation (S2).
- **F6 — C6 risk.** Ethics and confidentiality are folded into C6 together with documentation; COHFE treats Ethics as a standalone functional domain (S1). Managed in §5 and §4.3.

### 3.2 Gap analysis vs international frameworks (COHFE 14 domains × ECF coverage)

| COHFE domain (S1) | Covered by ECF? | Note |
|---|---|---|
| 1 Foundational knowledge & skills | Partially — lesson knowledge checks | Knowledge is assessed per-lesson; not part of the dossier rubric. |
| 2 Surveillance systems | **Out of scope (declared boundary)** | Not yet taught by the platform; mapped to future task types. |
| 3 Field investigations | **Covered** — D1–D3 | The dossier is an outbreak-investigation product set. |
| 4 Disease management | Out of scope (declared boundary) | Clinical domain. |
| 5 Laboratory capacity | Out of scope (declared boundary) | Referenced in lessons (case classification) but not assessed. |
| 6 IPC, biosafety, biosecurity | Out of scope (declared boundary) | — |
| 7 Preparedness & response | Partially — D4 decision-making | Within outbreak-response scope only. |
| 8 Epidemiological studies | Partially — D2, D3 | Foundational measures (AR/RR/RD); analytic study design is future scope. |
| 9 Data management, biostatistics & informatics | **Covered** — D1, D2 | Denominator discipline, data integrity, calculations. |
| 10 Ecosystem Health | Out of scope (declared boundary) | One Health extension; future. |
| 11 Leadership & management | Out of scope (declared boundary) | — |
| 12 Communication & community engagement | **Partial gap** — C4 covers decision communication only; risk/community communication absent → proposed indicator D4-3 (§4.2), full domain deferred. | Closest real gap in the current rubric. |
| 13 Training | Out of scope (declared boundary) | — |
| 14 Ethics | **Covered but embedded** — inside C6 | See §5: retained inside C6 with explicit anchors, rather than left implicit. |

Declared boundary: ECF 1.0 covers the **Foundational tier** (COHFE "frontline" analogue) for outbreak-investigation competencies. Scope expansion (surveillance, laboratory, One Health, leadership) is a roadmap item requiring new task types — not more rubric criteria on the same dossier.

---

## 4. The proposed EPIACADEMY Competency Framework (ECF 1.0)

### 4.1 Competency domains

Five domains, each traceable to the international references and each currently taught and assessable by the platform's dossier products:

| Domain | Definition | Evidence products (dossier) | Source basis |
|---|---|---|---|
| **D1 — Case Definition & Data Integrity** | Applies the case definition identically to every group; builds and verifies the line list; every count carries numerator, denominator, population, period, source; exclusions logged with reasons. | Cleaned line list, verification log, exclusion list, stated denominators | C1+C2; S1 (domains 3, 9); S3 (epi methods, products checklist); S4 (Domain 1/Technical Core) |
| **D2 — Measures & Analysis** | Computes frequency and association measures correctly with explicit numerators/denominators/units/periods; distinguishes relative vs absolute measures; states uncertainty. | 2×2 tables, AR/RR/RD computations, CI usage | C5; S1 (domain 9); S4 (analytic/data competencies) |
| **D3 — Interpretation & Causal Reasoning** | Separates description from causation; explains uncertainty, bias, confounding; distinguishes Known / Likely / Unknown; defends without overclaiming. | Interpretation sections, defense notes | C3 (+ Defense behavior); S1 (domains 3, 8); S4 (interpretation) |
| **D4 — Decision & Communication** | Links every decision to evidence; produces defensible recommendations; communicates to the intended audience with stated limits. | Decision log, briefing products | C4; S1 (domains 7, 12); S4 (communication) |
| **D5 — Documentation, Provenance & Ethics** | Preserves originals, logs every change, protects confidentiality, behaves to the professional standard even when it costs analytic convenience. | Audit trail, provenance log, confidentiality handling | C6; S1 (domain 14); S2 (professional standards in evaluation) |

Domain→rubric mapping (unchanged engine): D1→C1+C2, D2→C5, D3→C3, D4→C4, D5→C6. The Defense indicator lives in D3 and is scored within C3/C4 (F2).

### 4.2 Observable performance indicators (measurable, behaviorally phrased)

Each indicator is written so a rater can mark it present/absent from dossier evidence alone.

**D1**
- D1-1 Every case in the analysis meets the written case definition; the definition is quoted and applied identically to all groups.
- D1-2 Duplicates and out-of-definition records are removed, merged with a log entry, and never deleted silently.
- D1-3 Every count states numerator, denominator, population, period, and source.
- D1-4 Contradictory/unverifiable records follow the unresolved path: original preserved, status recorded, exclusion (where applicable) logged.

**D2**
- D2-1 Attack rates/risks computed per group with explicit numerator, denominator, unit, period.
- D2-2 RR and RD computed and labeled correctly (dimensionless ratio; percentage points).
- D2-3 Attributable measures reported with their causal conditionality stated.
- D2-4 No rate is computed or quoted from an unverifiable denominator; unknown-status records reported separately.

**D3**
- D3-1 Association and causation are distinguished; causal language is conditional.
- D3-2 Bias and confounding are addressed (identified, direction stated, control discussed).
- D3-3 Conclusions separate Known / Likely / Unknown.
- D3-4 (Defense) The trainee does not claim what the data do not show; limitations are volunteered, not extracted.

**D4**
- D4-1 Each decision cites its evidence.
- D4-2 Decisions distinguish immediate actions, investigations to commission, and escalations.
- D4-3 Communication states audience, limitation, and denominator basis of every quoted figure.

**D5**
- D5-1 Original data preserved; every change logged (who/when/what/why).
- D5-2 Confidentiality protected in all products (no unnecessary identifiers).
- D5-3 The provenance chain lets an independent reviewer retrace every number to its source.

### 4.3 Mastery levels

Grounded in Miller (S5), the entrustment extension (S7), and COHFE tiers (S1); mapped to the platform's existing separation principle (S2):

| Level | Name | Meaning | Platform correspondence today |
|---|---|---|---|
| M0 | Knowledge-ready | Passes lesson knowledge standard; knows how | Learning Completion (OUTB-101/102 checks) — implemented |
| M1 | Supervised practice | Produces the dossier with supervision and revision | Not yet instrumented (future: mentor loop) |
| M2 | Competent for the task | Dossier passes gate + scoring with two raters | Competency Assessment — instrument implemented (engine training mode); decision blocked pending cut score |
| M3 | Entrustable | Trusted to act independently: ≥2 independent dossiers + field sign-off, per committee synthesis (S7, S9) | Certification — **not implementable yet**; requires M2 operating + cohort data |

Certification (M3) requires **multiple** independent competent performances, not one — this is the scientific basis for the existing principle "completion ≠ competency ≠ certification."

### 4.4 Weights and their scientific rationale (current weights retained; provisional)

Current C-weights are retained exactly (20/20/20/15/15/10): changing them requires owner approval and, per §6, should ultimately follow a structured judgment exercise, not unilateral redesign.

Rationale that can be documented for the current weights:
- **C1+C2+C3 (60%)** carry the validity of the output: in outbreak investigation, an error in definition, data quality, or interpretation invalidates every downstream number — hence the highest aggregate weight, consistent with the platform's own critical-error policy and with the Technical-Core emphasis of S4.
- **C4+C5 (30%)**: decision quality and computational correctness are essential but derivable from D1–D3 quality; intermediate weight.
- **C6 (10%) + non-compensatory protection (§5)**: documentation/ethics failures are categorical rather than gradable harms; the framework deliberately protects them with a hurdle rather than a heavy weight (dual protection: low weight would under-represent them; high weight would make them compensable — both wrong; hurdle solves it).
- Provisional status: a formal content-validity exercise (Lawshe CVR by an expert panel over the indicators in §4.2) is planned (§10) and may adjust weights — through governance, not by edit.

### 4.5 Pass/fail rules (two-stage model)

| Stage | Instrument | Rule | Outcome |
|---|---|---|---|
| 0 | Eligibility | All required evidence products present and attributable | Dossier accepted for review |
| 1 | Gate (Mun) | Core ≥ 2 **and** Supporting ≥ 1 on every criterion | Pass → scoring; Fail → returned for revision with feedback; original attempt retained |
| 2 | Scoring (K9) | Two independent raters, 1–5 per criterion; composites Σ(score×weight)/100 | Composite reported per rater |
| 3 | Agreement | max per-criterion \|r1−r2\| ≤ 1 | >1 → third-rater adjudication on those criteria (S9) |
| 4 | C6 hurdle | C6 fail flag per §5 | Flag → Competent blocked regardless of composites |
| 5 | Decision | Composite vs **cut score** | Cut score = null today; no Competent issued until §6 completes (governance-gated) |

Failure semantics: "Fail" at any stage is diagnostic, not terminal — resubmission with the original attempt and all scores retained (platform requirement: original attempts and records preserved).

### 4.6 Assessment and adjudication mechanisms
- **Two independent raters**, rating blind to each other (S9). Single-user build limitation declared: the shipped engine is a training/transparency simulation.
- **Rater calibration**: rater manual (anchors, Annex A) + 3 calibration dossiers with expert-moderated consensus scores; raters join the pool only after within-1 agreement on calibration set.
- **Third-rater adjudication** on criteria with |diff| > 1; adjudicated score recorded with reason.
- **Records**: every rating, adjudication, and decision retained with the dossier and mirrored into the platform audit trail (`pushAudit` schema) — consistent with COHFE-04 evaluation documentation practice (S2).
- **Committee function**: final Competent decisions (once a cut score exists) are made by a competency-committee synthesis of the evidence, not by the arithmetic alone (S9).

---

## 5. The C6 non-compensatory rule — documented study

**The psychometric question.** C6 = 10% weight inside a weighted composite is a *compensatory* treatment: a brilliant analysis could arithmetically offset a provenance/ethics failure. The platform's stated rule (and shipped v5 engine) makes C6 *conjunctive*: C6 ≤ 2 by either rater → Competent blocked. Which is right?

**For retention (conjunctive), documented grounds:**
1. **Necessity of the component.** Conjunctive standards are indicated when the component is independently necessary for safe/professional practice (S13, S12, S14 — "a clinician who fails a safety component should not pass on the average"). In field epidemiology, provenance/confidentiality is exactly such a component: an untraceable or confidentiality-breaching analysis can misdirect response, destroy community trust, and violate legal/ethical obligations (IHR 2005 context; S1 domain 14) — regardless of how good the numbers are. The platform's own critical-error policy (#1, #4, #9 fail regardless of other scores) already embodies conjunctive logic for the same reason.
2. **Harm asymmetry.** Documentation failures are categorical (an audit trail either exists or not; confidentiality either held or breached), not gradable harms that can be averaged away.
3. **Consistency with gate philosophy.** The Mun gate is already conjunctive; C6-as-hurdle makes the two instruments philosophically coherent (F1).

**Against / costs, documented:**
1. **Reliability cost.** Conjunctive decisions are limited by the least reliable component (S11, S13). A noisy C6 rating could veto otherwise-valid outcomes.
2. **Definitional looseness.** "Fail in C6" must mean something anchored, not a hunch — currently unanchored (F4).

**Decision and conditions:**
- **RETAIN** the non-compensatory C6 rule. The necessity argument and harm asymmetry outweigh the reliability cost, *provided* the mitigations below are implemented.
- **Mitigation 1 — behavioral anchors** for C6 at 1/3/5 (Annex A) so "≤ 2" is an observable state, not an impression.
- **Mitigation 2 — two independent raters specifically on C6** + existing adjudication, reducing the noise that drives false vetoes (S9).
- **Mitigation 3 — the operational fail definition is provisional:** the shipped any-rater rule (either rater ≤ 2) is the *conservative* interpretation; after pilot data (§10), the committee may adopt the post-adjudication rule (final C6 score after adjudication ≤ 2). Choosing between them is an empirical governance decision, not an editorial one.
- **Mitigation 4 — flag-rate monitoring.** If the C6 flag rate in pilots is implausibly high (>~10%), the anchors are miscalibrated — fix the anchors before touching the rule.
- **Explicitly rejected alternatives:** (a) C6 as mere 10% weight (compensable — rejected per §5.1); (b) removing C6 (contradicts S1 domain 14 and platform critical-error policy); (c) C6 hurdle only at certification (too late — provenance failures must block the task result where remediation is possible).

---

## 6. Standard-setting methodology for the cut score

**Current state:** cut score = `null`; the engine never issues Competent. This is correct and must not be bypassed: inventing a passing threshold would fail every defensibility criterion (S16).

**Proposed procedure (documented, to be executed in Phase 6 of §10):**
1. **Panel:** 6–10 judges — senior field epidemiologists plus an assessment-literate educator; conflict-of-interest declaration; the "minimally competent candidate" is defined in writing before judging (S15, S16).
2. **Method:** **modified Angoff** over the six criteria in their anchored form (Annex A): each judge estimates the probability that the borderline candidate demonstrates each anchor; ≥2 rounds with normative + reality feedback between rounds (S15).
3. **Aggregation:** per-criterion cut expectations → composite cut via the shipped weights; panel documents the conversion.
4. **Plausibility check:** **Hofstee** bounds collected from the same panel to verify the Angoff result lies within defensible pass-rate ranges (S15).
5. **Empirical cross-check (when data exist):** with ≥10–15 dossiers carrying global "borderline/pass/fail" rater judgments, verify the composite cut against **borderline regression / borderline-group** results (S17); reconcile discrepancies before adoption.
6. **Documentation:** a standard-setting report recording judges, borderline definition, round-by-round variability (internal consistency), final cut, Hofstee bounds, and dissent — per S16's four defensibility criteria.
7. **Adoption:** the cut score enters the engine only by an explicitly approved governed batch, with the same anchoring, testing, and fingerprint discipline as any platform change.
8. Small-cohort caution: if the pilot cohort is small, prefer panel methods with reality checks and pool borderline-regression data across sittings before relying on it (S17).

---

## 7. Reference traceability matrix

| ECF element | Source(s) | Relevant section/point |
|---|---|---|
| Domain structure (technical + functional incl. Ethics) | S1 COHFE | 14-domain list; Technical 1–10; Functional 11–14 |
| Levels (frontline/intermediate/advanced analogue → ECF M0–M3 tiers) | S1; S7 | COHFE level definitions; "trusted to act independently" |
| Product/dossier-based assessment | S3 CDC FETP core curriculum | "Sample Checklist of Products Which Demonstrate Competency" |
| EPA framing of the dossier task | S6 ten Cate 2005; AMEE Guide 140 | Competency→activity bundling; expected products in EPA description |
| Knowledge vs performance assessment separation | S2 COHFE-04; S5 Miller | Learning/evaluation/certification separation; pyramid levels |
| Gate as conjunctive multiple hurdle | S10 Meyers; S13 ETS primer; S14 AMEE Guide 18; S12 | Conjunctive vs compensatory; when conjunctive is justified |
| C6 non-compensatory retention | S13; S12; S14 (justification) · S11 (cost) | Independently-necessary-component logic; reliability trade-off to be managed |
| Two independent raters + adjudication + committee synthesis | S9 (NBK619407); S8 | Four information sources; sufficient data points; committee |
| Validity evaluation structure (§8) | S8 (Kane inferences; Messick sources) | Scoring / generalization / extrapolation / implication |
| Modified Angoff + Hofstee + documentation | S15 Cizek & Bunch 2007; Cizek 2012; Angoff 1971 | Rounds, feedback, borderline-candidate definition |
| Defensibility criteria | S16 Norcini 2003 | Qualified judges; defined borderline; documented process; internal consistency + plausibility |
| Borderline regression cross-check | S17 | Empirical verification with global rater judgments; small-cohort caution |
| Tier analogue for applied epidemiology practice expectations | S4 CSTE AEC 2023 | Tiers; Technical-Core domains |
| Certification ≠ completion | S2 COHFE-04; S7 | Evaluation/certification guidance; entrustment level |

---

## 8. Validity, reliability, feasibility of the framework as designed

Evaluated with Kane's inference structure + Messick's sources (S8):

| Inference | Required evidence | Current status | Plan |
|---|---|---|---|
| **Scoring** (scores mean what the rubric says) | Anchored scales; rater training | Anchors absent (F4) → weakest point | Annex A anchors → calibration dossiers → rater manual (Phase 2–3) |
| **Generalization** (score stable across raters/tasks) | Inter-rater reliability; multiple tasks | No data; single-task scope | Pilot dual rating; report ICC and quadratic weighted κ (target ≥ 0.70 per criterion before adoption); extend dossier types (Phase 4–5) |
| **Extrapolation** (performance generalizes to the field) | Authenticity of tasks; criterion measures | Dossier is authentic (S3 model) but synthetic-data-based; no field correlate yet | Field sign-off component for M3 (§4.3); later correlate with supervisor judgments |
| **Implication** (decision consequences are sound) | Decision consistency; consequence monitoring | Null cut score prevents wrongful certification today | Decision-consistency analysis after standard setting; flag-rate monitoring (§5) |

**Content validity:** the §3.1 mapping and §3.2 matrix show full coverage of the declared scope against S1/S3/S4 — a strong start that still requires formal panel judgment (CVR) before claiming content validity.
**Reliability (design-level):** two raters + adjudication + calibration are the right machinery; reliability is an *empirical claim* that only Phase 4–5 data can support. No reliability claim is made in this draft.
**Feasibility in field-training environments:** high — dossier-based, offline-capable (platform's offline-first shim), low-resource, asynchronous independent rating possible; principal costs are rater time and calibration. This matches how FETPs already evaluate (products + mentorship; S2, S3).
**Declared threat:** the single-user build cannot produce validity evidence by itself; all §8 evidence requires the pilot apparatus of §10.

---

## 9. Gaps and limitations (explicit)

1. **No empirical data yet** — every reliability/validity statement above is a plan, not a finding.
2. **Anchors not ratified** — Annex A is adopted as provisional working anchors for rater-manual development only (Decision D-5); they are not shipped into any assessment product and external panel ratification remains open.
3. **Cut score null** — by design, until §6 completes.
4. **Mun thresholds unvalidated** (F3) — gate minima need the same panel justification; include the gate in the standard-setting exercise.
5. **Defense behavior** under-instrumented in K9 (F2) — proposed indicator D3-4; no engine change proposed.
6. **Communication domain** partially covered (§3.2) — D4-3 added; full risk/community communication deferred to future task types.
7. **Single-task scope** — M3 (entrustment) cannot be claimed from one dossier type.
8. **Rater pool** does not exist; calibration apparatus unbuilt.
9. **Out-of-scope COHFE domains** (§3.2) are declared boundaries, not omissions of this framework.
10. **English-first documentation** with Arabic support in-platform; this draft is the English academic reference per platform language policy.

---

## 10. Validation and adoption plan (phases with entry/exit criteria)

| Phase | Work | Entry criterion | Exit criterion |
|---|---|---|---|
| P1 | **Expert content review** of this framework (owner + external field epidemiologist(s)) | This document | Review verdict; revision list. **Status note (2026-12-06):** the platform-side review trigger is satisfied by the owner's delegation of the adoption decision (Decision Record, §0), which produced D-1…D-8. This is an internal design adoption, **not** an external expert review; independent expert review of the framework and Annex A anchors remains a recommended entry criterion before P4 pilot. |
| P2 | **Anchor finalization** (Annex A → ratified anchors for C1–C6 and the Mun gate) | P1 verdict | Anchors ratified; no rubric arithmetic changed |
| P3 | **Rater apparatus**: rater manual; 3 calibration dossiers; calibration protocol | P2 | Raters reach within-1 agreement on calibration set |
| P4 | **Pilot**: dual blind rating of real learner dossiers (OUTB-101/102 tasks) on the platform | P3 + learners | ≥10–15 dually-rated dossiers with records retained |
| P5 | **Psychometric analysis**: inter-rater ICC/κ, adjudication rate, C6 flag rate, decision consistency | P4 data | Targets met (κ/ICC ≥ 0.70; flag rate plausible) or anchors revised and pilot repeated |
| P6 | **Standard setting** per §6 (modified Angoff + Hofstee; borderline cross-check if data allow) | P5 | Documented, defensible cut score report |
| P7 | **Adoption decision (owner)**: approve cut score, confirm C6 operational rule (any-rater vs post-adjudication), approve any engine change | P6 | Approved governance batch — the only point at which the engine changes |

Nothing in P2–P7 modifies the shipped engine, weights, lessons, or certification rules without the explicit approval of P7.

---

## Annex A — Provisional working anchors (Decision D-5)

**Status:** adopted as provisional working anchors for rater-manual development (P2/P3 preparation) only; external panel ratification remains an open P1/P2 item; **NOT shipped into any assessment product**.

Format: what a 1 / 3 / 5 looks like in dossier evidence (2 anchors the mid-point around; 4 = strong at 3 with minor lapses).

- **C1** — 1: definition misquoted or applied unevenly across groups. 3: definition correctly quoted and applied to all groups; minor wording looseness. 5: applied uniformly with edge cases explicitly ruled in/out against the written definition.
- **C2** — 1: duplicates/out-of-definition records remain, or corrections overwrite originals silently. 3: cleaning correct with log; one unresolved item handled by the standard path. 5: all cleaning verified against source; every change logged; unresolved items follow the unresolved path precisely.
- **C3** — 1: description and causation conflated; no uncertainty language. 3: association/causation distinguished; bias/confounding named. 5: direction of bias stated; confounding structure explained; conclusions partitioned Known/Likely/Unknown; claims limited to what the data show.
- **C4** — 1: decisions asserted without evidence. 3: decisions linked to evidence; sensible next steps. 5: decisions tiered (immediate / investigate / escalate) each citing its evidence, with stated limits and audience-appropriate communication.
- **C5** — 1: denominators missing or unverifiable; arithmetic errors. 3: correct computations with stated denominators; minor labeling lapses. 5: all measures carry numerator/denominator/unit/period; uncertainty attached; unknown-status records excluded from denominators and reported separately.
- **C6** — 1: original overwritten or provenance chain broken, or confidentiality breached (automatic non-compensatory fail). 3: originals preserved; changes logged; confidentiality maintained. 5: audit trail complete enough for an independent reviewer to retrace every number, with confidentiality maintained throughout.
- **Mun gate** — Core ≥ 2: "the criterion is substantially demonstrated with correctable lapses"; Core = 1: "a Core behavior failed or is undemonstrable from the dossier"; Supporting ≥ 1: "the behavior is present even if not polished."

## Annex B — Full reference list (with locators)

1. WHO/FAO/WOAH. Competencies for One Health Field Epidemiology (COHFE) framework. WHO/WSE/SRV/FEP/2023.1. https://www.who.int/initiatives/cohfe-framework (14 domains; frontline/intermediate/advanced levels).
2. WHO/FAO/WOAH. COHFE 04 — Guidance for One Health field epidemiology learning evaluation and certification. https://iris.who.int/server/api/core/bitstreams/4b95bc63-9210-4536-bca7-95053f571133/content (also WOAH 2024 PDF, cohfe-04-learning-evaluation-and-certification).
3. CDC. Field Epidemiology Training Program Standard Core Curriculum. https://stacks.cdc.gov/view/cdc/29401 (competencies by domain; sample checklist of products demonstrating competency).
4. CSTE. Applied Epidemiology Competencies (AECs), 2023 revision. https://cdn.ymaws.com/www.cste.org/resource/resmgr/docs/cste_aec_report_onlinedistri.pdf (2008 original: CDC/CSTE).
5. Miller GE. The assessment of clinical skills/competence/performance. Acad Med. 1990;65(9):S63–S67.
6. ten Cate O. Entrustability of professional activities and competency-based training. Med Educ. 2005;39(12):1176–1177.
7. ten Cate O, et al. The recommended description of an entrustable professional activity: AMEE Guide No. 140. Med Teach. 2021;43(10). DOI 10.1080/0142159X.2020.1838465.
8. ten Cate O, et al. Entrustment decision making: extending Miller's pyramid. Acad Med. 2021;96(2):199–204.
9. Touchie C, ten Cate O, Park YS, Kinnear B, Taylor D. Validity theory applied to entrustment as an approach to assessment. In: ten Cate O, et al. (eds). Entrustable Professional Activities and Entrustment Decision-Making in Health Professions Education. Ubiquity Press, 2024. NCBI Bookshelf NBK619405.
10. ten Cate O, et al. Workplace-based assessment to support entrustment decision-making: four sources of information. Ubiquity Press, 2024. NCBI Bookshelf NBK619407.
11. Meyers CV. Scoring models in competency-based educational assessment. J Competency-Based Education. 2018;3(3). DOI 10.1002/cbe2.1173.
12. Möltner A, Tımbıl S, Jünger J. The reliability of the pass/fail decision for assessments comprised of multiple components. GMS Z Med Ausbild. 2015;32(4):Doc42. DOI 10.3205/zma000984.
13. Haladyna TA, Hess RK. An evaluation of conjunctive and compensatory standard-setting strategies (1999); and Conjunctive standards in OSCEs. University of Leeds. https://eprints.whiterose.ac.uk/id/eprint/168283/
14. ETS. A Primer on Setting Cut Scores on Tests of Educational Achievement. https://www.ets.org/Media/Research/pdf/Cut_Scores_Primer.pdf
15. Friedman Ben-David M. Standard setting in student assessment. AMEE Guide No. 18. Med Teach. 2000;22(4). https://uit.no/Content/333596/4%20AMEE%20Guide18%20Standardsetting.pdf
16. Angoff WH. Scales, norms, and equivalent scores. In: Educational Measurement, 2nd ed. American Council on Education, 1971.
17. Cizek GJ, Bunch MB. Standard Setting: A Guide to Establishing and Evaluating Performance Standards on Tests. Sage, 2007.
18. Cizek GJ (ed). Setting Performance Standards: Foundations, Methods, and Innovations. 2nd ed. Routledge, 2012.
19. Norcini JJ. Setting standards on educational examinations. Occup Med (Lond). 2003;18(3):459–466.
20. Wood TJ, et al. Standard setting in a small-scale OSCE: modified borderline-group vs borderline regression methods (and related small-cohort standard-setting literature). https://eprints.whiterose.ac.uk/id/eprint/152089/

*Verification note: S1–S4 and S13–S15 locators were confirmed by direct fetch/search during this phase (2026-12-06); page-level locators for print sources (S5, S16, S19) are the standard published citations. Any locator a reviewer cannot verify should be reported and will be corrected in Draft 1.1.*
