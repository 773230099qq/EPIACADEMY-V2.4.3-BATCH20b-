#!/usr/bin/env node
'use strict';
/*
 * gen_historical_evidence_p21b.js - BATCH21b gap-closure evidence generator.
 *
 * Emits (deterministically, byte-identical on every run):
 *   data/historical-evidence-fv23-docx.json
 *   data/competencies-recovered-evidence.json
 *
 * Design notes:
 * - All verbatim excerpts, byte offsets and source digests are embedded constants,
 *   captured on 2026-12-08 (date constant) from the recorded source files. The
 *   generator therefore produces identical output with or without the source
 *   files being present (they are external uploads, not committed to the repo).
 * - When a source file IS present at its recorded path and matches its recorded
 *   SHA-256, each excerpt is additionally re-verified live (offset + substring
 *   match) and the verification result is printed to stdout only - it is never
 *   written into the JSON, keeping the emitted files byte-identical everywhere.
 * - This generator touches no frozen registry and no accreditation status.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATE_CONSTANT = '2026-12-08';

const SOURCES = {
  fv23: {
    id: 'FV23-A302-BATCH07-MASTER',
    path: '/mnt/vibefs/uploads/d1ec51f3-78ce-4226-91d6-d85b2db35def/9kRSOEw7-EPIACADEMY-FV23-A302-BATCH07-MASTER.html',
    sha256: '399750b352f56f8b29c3137daf1723eba591052d092a98a88038fcf2fa9cd0f5',
    bytes: 5251240,
    availability: 'external_upload_not_in_repo'
  },
  docx: {
    id: 'EPIACADEMY_Academic_Architecture_and_Competency_Framework_Draft_01.docx',
    path: '/mnt/vibefs/uploads/2f3ed524-016c-4436-9534-843f727d5dd7/BnToCTM3-EPIACADEMY_Academic_Architecture_and_Competency_Framework_Draft_01.docx',
    sha256: '26d6afb44f0b9f41aaa385e3f8f6e955b530ed61863c1644cc991136b4925798',
    bytes: 45492,
    availability: 'external_upload_not_in_repo'
  },
  fixed_v6: {
    id: 'EPIACADEMY-Platform-Fixed-v6.html',
    path: path.join(__dirname, '..', '..', 'platform-fixed-v6', 'EPIACADEMY-Platform-Fixed-v6.html'),
    sha256: '71228a9995c0f9044c1830b816d80b04ff9d70c6fe28b25975b14fff36405183',
    bytes: 744918,
    availability: 'in_repo'
  }
};

const FV23_EXCERPTS = {
  "preserved_counts_en": {
    "cp": [
      191280,
      191980
    ],
    "u16": [
      191283,
      191983
    ],
    "verbatim": "Preserved counts (unchanged): 33 course records; 32 positive-hour records including locked P-402; 31 available positive-hour courses; E-506 planned at 0h; 1,185 nominal / 1,145 available / 40 locked. Hours are provisional self-study estimates, not contact hours, not accreditation. 99 units; 97 linked; 140 established + 6 proposed E-505 = 146 recorded; 2 orphans U6/U76.أعداد محفوظة (دون تغيير): 33 سجل مقرر؛ 32 سجلًا بساعات إيجابية منها P-402 المقفل؛ 31 مقررًا متاحًا بساعات إيجابية؛ E-506 مخطط بـ 0 ساعة؛ 1,185 اسمي / 1,145 متاح / 40 مقفل. والساعات تقديرات دراسة ذاتية مؤقتة، ليست ساعات تواصل ولا اعتمادًا. 99 وحدة؛ 97 مرتبطة؛ 140 مثب"
  },
  "preserved_counts_ar": {
    "cp": [
      191703,
      192403
    ],
    "u16": [
      191706,
      192406
    ],
    "verbatim": "أعداد محفوظة (دون تغيير): 33 سجل مقرر؛ 32 سجلًا بساعات إيجابية منها P-402 المقفل؛ 31 مقررًا متاحًا بساعات إيجابية؛ E-506 مخطط بـ 0 ساعة؛ 1,185 اسمي / 1,145 متاح / 40 مقفل. والساعات تقديرات دراسة ذاتية مؤقتة، ليست ساعات تواصل ولا اعتمادًا. 99 وحدة؛ 97 مرتبطة؛ 140 مثبتًا + 6 مقترحة لـ E-505 = 146 مسجلًا؛ وحدتان يتيمتان U6/U76.CourseLevelHoursOutcome (EN first)F-101مقدمة في علم الوبائياتFoundation30hIntroduction to Epidemiology — Describe distribution and determinants; use descriptive epidemiology.<span"
  },
  "honest_note_en": {
    "cp": [
      190418,
      191218
    ],
    "u16": [
      190421,
      191221
    ],
    "verbatim": "Honest note: The unit ranges below (Foundation path U1–U15, Analysis U16–U35, Field U36–U55, Expert U56–U99) are a suggested learning path for browsing, not an official unit-to-course mapping from the file. The file says 97 units linked, 2 orphans U6/U76, but does not give a unit-to-course table. Use the Curriculum table for official course codes. ملاحظة بأمانة: مديات الوحدات أدناه (مسار أساس U1–U15 وتحليل U16–U35 وميدان U36–U55 وخبير U56–U99) مسار تعلم مقترح للتصفح لا ربط رسمي وحدة-بمقرر من الملف. والملف يقول 97 وحدة مرتبطة و2 يتيمتان U6/U76 لكنه لا يعطي جدول وحدة-بمقرر. واستخدم جدول المنهج للأكواد الرسمية. Curriculum — Five-Level Competency Curriculum / ال"
  },
  "honest_note_ar": {
    "cp": [
      190820,
      191620
    ],
    "u16": [
      190823,
      191623
    ],
    "verbatim": "ملاحظة بأمانة: مديات الوحدات أدناه (مسار أساس U1–U15 وتحليل U16–U35 وميدان U36–U55 وخبير U56–U99) مسار تعلم مقترح للتصفح لا ربط رسمي وحدة-بمقرر من الملف. والملف يقول 97 وحدة مرتبطة و2 يتيمتان U6/U76 لكنه لا يعطي جدول وحدة-بمقرر. واستخدم جدول المنهج للأكواد الرسمية. Curriculum — Five-Level Competency Curriculum / المنهج — منهج الكفاءات ذو المستويات الخمسةPreserved counts (unchanged): 33 course records; 32 positive-hour records including locked P-402; 31 available positive-hour courses; E-506 planned at 0h; 1,185 nominal / 1,145 available / 40 locked. Hours are provisional self-study estimates, not contact hours, not accreditation. 99 units; 97 linked; 140 established + 6 propos"
  },
  "p402_locked": {
    "cp": [
      65707,
      66127
    ],
    "u16": [
      65707,
      66127
    ],
    "verbatim": "P-402Professional / مهنيLOCKEDمقفل — موضوع مهني خاص40h (estimated / تقديرية)No recovered teaching package in the 31-record annexLOCKED by source; no teaching package or unit link; do not unlock without approved specification. P-403Professional / مهنيApplied Epidemiology in Practice<td dir=\""
  },
  "e505_draft": {
    "cp": [
      51023,
      51523
    ],
    "u16": [
      51023,
      51523
    ],
    "verbatim": "E-505 — خبير: وبائيات متخصصة — مسودة محددةExpert • 45h • تقديرية • estimatedExpert: Specialised Epidemiology — Specified Draft — Specified draft in V2.0. Six-unit mapping remains proposed pending independent review. See E-505 note.خبير: وبائيات متخصصة — مسودة محددةProgress per course: — (unit-to-course mapping not in file, not invented. Overall progress on Home.)<"
  },
  "e506_planned": {
    "cp": [
      51665,
      52165
    ],
    "u16": [
      51665,
      52165
    ],
    "verbatim": "E-506 — خبير: تخصص كابستون مخططExpert • 0h • تقديرية • estimatedExpert: Planned Capstone Specialisation — PLANNED at 0h. No specification claimed as approved. Framework only.خبير: تخصص كابستون مخططProgress per course: — (unit-to-course mapping not in file, not invented. Overall progress on Home.)<button class=\"phase1-btn2\" onclick=\"openCourse('E-506')\" type=\"b"
  },
  "fv_progress_log": {
    "cp": [
      527377,
      528377
    ],
    "u16": [
      527380,
      528380
    ],
    "verbatim": "yCount / StatusNext Units Scientifically Deep (FV-01 + FV-02)26 / 99 — CORRECTED in FV-04 (was miscounted as 24/99) — FV-01: 14 unit numbers in 12 topics: U2,U3,U4,U7,U8,U22,U26,U29,U31,U33,U34,U35,U36,U41 + FV-02: 12 units: U1,U5,U6,U9,U10,U21,U23,U24,U25,U27,U28,U30FV-04: DONE — U11,U12,U13,U14,U15,U16,U17,U18,U19,U20,U32,U38 (12) — Total deep 38/99. FV-06: DONE — U39,U40,U42,U43,U44,U45,U46,U47,U48,U49,U50,U51 (12) — Total deep 50/99. FV-08: DONE — U52-U63 (12) — Total deep 62/99. FV-09: DONE — U64-U75 (12) + E-504 — Total deep 74/99. FV-10: DONE — U76-U87 (12) — Total deep 86/99. FV-11 FINAL: DONE — U88-U99 + U37 (13) — Total deep 99/99 — ALL UNITS DEEP. DICT-9+10: DONE — 60 terms — Total dictionary 390/500. DICT-11+12: DONE — 60 terms — Total dictionary 450/500. DICT-13+14: DONE — 50 terms — 500 entries, 465 unique. DICT-15 CORRECTION: DONE — 35 new unique — Total dictionar"
  },
  "u64_75_items_header": {
    "cp": [
      747715,
      748365
    ],
    "u16": [
      747718,
      748368
    ],
    "verbatim": "/p> U64–U75 Applied Assessment Review — Batch 2 Assessment status: The following are new scenario-based formative items with answer keys and rationales. They supplement rather than silently replace any pre-existing quiz. They are not a psychometrically validated examination; pilot analysis and item review remain required before high-stakes use. Applied scenario items (one per unit) U64 — Missing data. In a line list, onset date is missing more often in remote facilities; remoteness is observed. Which statement is best? <"
  },
  "u64_75_scoring": {
    "cp": [
      754051,
      754451
    ],
    "u16": [
      754054,
      754454
    ],
    "verbatim": "Suggested formative interpretation: 10–12 = competent on these scenarios; 8–9 = targeted remediation; 0–7 = revisit the relevant units. This cut-score is a provisional instructional rule, not a validated pass standard. U64–U75 Competency Alignment &amp; Analytic Scoring — Batch 17 Purpose"
  },
  "u64_75_scope_limits": {
    "cp": [
      762573,
      763533
    ],
    "u16": [
      762576,
      763536
    ],
    "verbatim": "_______________________U75___________________________________ Closure limitation: This mapping covers the twelve scenario-based items in this section only. It does not establish that every legacy quiz item, all performance rubrics, all course outcomes or every practical activity in U64–U75 has been audited. Those inventories and their item-level source checks remain open. حدود الإغلاق: تغطي هذه المواءمة السيناريوهات الاثني عشر في هذا القسم فقط. ولا تثبت أن جميع أسئلة الاختبارات القديمة أو سلالم تقييم الأداء أو مخرجات المقررات أو الأنشطة العملية في U64–U75 قد دُققت. يظل جردها والتحقق من مصادر كل بند عملاً مفتوحاً. Dictionary Tranche 6 — 30 Terms — القاموس الشريحة 6 — 30 مصطلحًا Status: All 30 below are Educational"
  },
  "i208_record": {
    "cp": [
      62567,
      62987
    ],
    "u16": [
      62567,
      62987
    ],
    "verbatim": "I-208Intermediate / متوسطDomain Epidemiologiesوبائيات المجالات35h (estimated / تقديرية)Recovered package present in NEXT annex; institutional mapping/sign-off pendingCourse card only; package not present in the 31-record recovered set. A-301Advanced / متقدمAdvanced Analytic Methods<td dir=\""
  },
  "mapping_not_in_file": {
    "cp": [
      32393,
      32693
    ],
    "u16": [
      32393,
      32693
    ],
    "verbatim": "iptive epidemiology.مقدمة في علم الوبائياتProgress per course: — (unit-to-course mapping not in file, not invented. Overall progress on Home.)<button class=\"phase1-btn2\" onclick=\"openCourse('F-101')\" type=\"button"
  },
  "suggested_paths": {
    "cp": [
      52129,
      52629
    ],
    "u16": [
      52129,
      52629
    ],
    "verbatim": "nclick=\"openCourse('E-506')\" type=\"button\">فتح المقرر • Open Course Unit-to-course mapping: Not in file. Path groups units by suggested learning path (Foundation U1–U15, Analysis U16–U35, Field U36–U55, Expert U56–U99) for browsing only. Not an official mapping. Do not cite as official.ربط وحدة-بمقرر: ليس في الملف. والمسار يجمع الوحدات بمسار تعلم مقترح (أساس U1–U15 وتحليل U16–U35 وميدان U36–U55 وخبير U5"
  },
  "level_cards": [
    {
      "cp": [
        187986,
        188103
      ],
      "u16": [
        187989,
        188106
      ],
      "h3": "1 — الأساس • Foundation",
      "meta": "F-101 إلى F-108 • 8 مقررات • 30h لكل مقرر",
      "verbatim": "1 — الأساس • FoundationF-101 إلى F-108 • 8 مقررات • 30h لكل مقرر"
    },
    {
      "cp": [
        188593,
        188713
      ],
      "u16": [
        188596,
        188716
      ],
      "h3": "2 — المتوسط • Intermediate",
      "meta": "I-201 إلى I-208 • 8 مقررات • 35h لكل مقرر",
      "verbatim": "2 — المتوسط • IntermediateI-201 إلى I-208 • 8 مقررات • 35h لكل مقرر"
    },
    {
      "cp": [
        189190,
        189325
      ],
      "u16": [
        189193,
        189328
      ],
      "h3": "3 — المتقدم + الميداني • Advanced + Field",
      "meta": "A-301 إلى A-307 • 7 مقررات • 40h لكل مقرر",
      "verbatim": "3 — المتقدم + الميداني • Advanced + FieldA-301 إلى A-307 • 7 مقررات • 40h لكل مقرر"
    },
    {
      "cp": [
        189789,
        189922
      ],
      "u16": [
        189792,
        189925
      ],
      "h3": "4 — الخبير + كابستون • Expert + Capstone",
      "meta": "E-501 إلى E-506 • 6 مقررات • E-505 مقترح",
      "verbatim": "4 — الخبير + كابستون • Expert + CapstoneE-501 إلى E-506 • 6 مقررات • E-505 مقترح"
    }
  ]
};

const DOCX = {
  lo_1_10: [
  "LO-1 Detect and describe a public-health signal using a defined population, place, period and source.",
  "LO-2 Verify an alert and apply a documented case/event definition consistently.",
  "LO-3 Assess surveillance data quality, including completeness, timeliness, representativeness and provenance.",
  "LO-4 Construct and validate a line list while preserving source values and recording every transformation.",
  "LO-5 Select, calculate and label epidemiological measures using a justified numerator, denominator, population and time period.",
  "LO-6 Interpret patterns and associations while distinguishing description, inference and causal claims; identify uncertainty, bias and confounding.",
  "LO-7 Recommend a proportionate response linked to evidence, authority, feasibility and explicit decision thresholds.",
  "LO-8 Monitor operational resources using appropriate supply indicators without confusing them with epidemiological measures.",
  "LO-9 Communicate findings and limitations in a traceable decision dossier and defend the recommendation.",
  "LO-10 Reproduce the analysis from source data and an auditable transformation log."
],
  status: {
  "line": 4,
  "text": "6 December 2026 | Status: Working design — not academic approval"
},
  governance: {
  "line": 9,
  "text": "Governance rule: English is the authoritative academic language; Arabic is concise supporting explanation. No claim of execution, learner testing, pilot validation, accreditation or approval is made in this document."
},
  v5_rev_conflict: {
  "line": 8,
  "text": "V5 source defines five different tracks (OUTB, SURV, SYST, EPI, DEC), a seven-criterion rubric scored 0–3 with a stated pass threshold of 15/21 and core/supporting minima, ten critical errors, and ten gates. This is a source-level conflict with Rev-03.13, not a cosmetic variation."
},
  competency_levels: {
  "line": 66,
  "text": "These are performance levels, not course grades. Level 2 is the proposed minimum for core competencies. The descriptors must be contextualized for each criterion and task before operational use."
},
  critical_error_rule: {
  "line": 207,
  "text": "A critical error triggers “Not Yet Competent” for the affected task regardless of the numeric total, followed by documented feedback and reassessment. The exact severity taxonomy and remediation rules require expert review before pilot use."
}
};

const FIXED_V6 = {
  competencies: [
  {
    "id": "COMP-01",
    "name": "Case definition and line-list verification",
    "outcome": "Applies the full case definition, removes duplicates and out-of-definition cases, and logs every correction without overwriting the original.",
    "task": "OUTB-101 — Clean the line list and build the curve",
    "domain": "Surveillance and outbreak investigation",
    "ar": "تعريف الحالة والتحقق من قائمة الحالات."
  },
  {
    "id": "COMP-02",
    "name": "Measures with stated denominators",
    "outcome": "Calculates attack rate, risk ratio, risk difference, case-fatality rate, completeness, and timeliness with population, period, source, and missing-data handling stated.",
    "task": "OUTB-102 / SURV-102 — Calculate AR, RR, RD, CFR, and reporting indicators",
    "domain": "Data analysis and interpretation",
    "ar": "القياس بمقامات معلنة ومصدر موثّق."
  },
  {
    "id": "COMP-03",
    "name": "Interpretation under uncertainty",
    "outcome": "Separates description from causation, states bias and confounding with likely direction, and separates Known / Likely / Unknown.",
    "task": "EPI-102 — Appraise denominator sources, bias, and confounding",
    "domain": "Epidemiologic study design",
    "ar": "التفسير في ظل عدم اليقين."
  },
  {
    "id": "COMP-04",
    "name": "Evidence-based decision and communication",
    "outcome": "Links a decision to evidence and its limits, applies control criteria without declaring control from a decline alone, and documents the decision for review.",
    "task": "DEC-102 — Build the decision file",
    "domain": "Communication and decision memo",
    "ar": "القرار والتواصل المبني على الأدلة."
  }
],
  rubric: [
  {
    "code": "C1",
    "name": "Case Definition",
    "weight": 20,
    "desc": "Applies the full definition: symptoms, period, and the same conditions for resident and visitor."
  },
  {
    "code": "C2",
    "name": "Data Cleaning & Verification",
    "weight": 20,
    "desc": "Removes duplicates and out-of-definition cases; handles missing and contradictory data without guessing."
  },
  {
    "code": "C3",
    "name": "Interpretation & Reasoning",
    "weight": 20,
    "desc": "Separates description from causation; explains uncertainty, bias, and confounding."
  },
  {
    "code": "C4",
    "name": "Decision & Communication",
    "weight": 15,
    "desc": "Links the decision to evidence and distinguishes Known, Likely, and Unknown."
  },
  {
    "code": "C5",
    "name": "Calculations & Denominators",
    "weight": 15,
    "desc": "Correct calculations with documented denominators and precise indicator labels."
  },
  {
    "code": "C6",
    "name": "Documentation, Provenance & Ethics",
    "weight": 10,
    "desc": "Preserves the original, records every change, protects confidentiality. Non-compensatory: a fail in C6 means fail overall."
  }
],
  rubric_offset: 584507,
  no_evidence_no_competency: {
  "offset": 574436,
  "text": "Competency Achievement is proven with evidence, not with lesson completion. Four states only: Not Assessed, In Progress, Not Yet Competent, Competent. No Evidence, No Competency Cl"
},
  states: {
  "offset": 574512,
  "text": "Four states only: Not Assessed, In Progress, Not Yet Competent, Competent. No Evidence, No Competency Claim. Competent is never granted automatically from completing a lesson or a test.\",glossary:\"English terms first, wi"
}
};

const SEARCH_LOG_67 = [
  {
    "source": "FV23-MASTER",
    "sha256": "399750b352f56f8b29c3137daf1723eba591052d092a98a88038fcf2fa9cd0f5",
    "bytes": 5251240,
    "token_67_occurrences": 204,
    "occurrences_near_competency_term": 2
  },
  {
    "source": "CUMULATIVE-BATCH20-2026-12-06",
    "sha256": "065af15a8742de49919bcebc30a813a39f8cea2e6f5cdf79675e2fdbcdf4f05f",
    "bytes": 4802418,
    "token_67_occurrences": 128,
    "occurrences_near_competency_term": 1
  },
  {
    "source": "fixed-v6",
    "sha256": "71228a9995c0f9044c1830b816d80b04ff9d70c6fe28b25975b14fff36405183",
    "bytes": 744918,
    "token_67_occurrences": 51,
    "occurrences_near_competency_term": 0
  },
  {
    "source": "recovery-20a",
    "sha256": "8cd00da65461a9825204f5ddcd4d6e9bf4ce68e4621ae78d1b4cd67b5fae42a1",
    "bytes": 4802963,
    "token_67_occurrences": 128,
    "occurrences_near_competency_term": 1
  },
  {
    "source": "recovery-20b",
    "sha256": "b74ab54aebc24ecc6bd8c1f0ca2f9279c1a508747d6c9df6f15e93e166644c89",
    "bytes": 4649232,
    "token_67_occurrences": 127,
    "occurrences_near_competency_term": 1
  },
  {
    "source": "recovery-20c",
    "sha256": "13da6774db7c3da158c0e613915af9d63a9e06336339ed2314682a083ed3f73d",
    "bytes": 4653437,
    "token_67_occurrences": 127,
    "occurrences_near_competency_term": 1
  }
];
const FALSE_POSITIVES = [
  {
    "source": "FV23-A302-BATCH07-MASTER",
    "context": "section heading \"Academic review and competency check - 67\" is the U67 unit review, not a count of competencies"
  },
  {
    "source": "CUMULATIVE/recovery BATCH20",
    "context": "\"OR 2.67 CI 1.09-6.52\" is an odds-ratio statistic adjacent to Arabic competency wording, not a count"
  }
];

function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }

function stripTags(h) { return h.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }

function liveVerify() {
  const results = [];
  for (const key of Object.keys(SOURCES)) {
    const s = SOURCES[key];
    try {
      const raw = fs.readFileSync(s.path);
      const digest = sha256(raw);
      if (digest !== s.sha256) { results.push(s.id + ': DIGEST MISMATCH (got ' + digest.slice(0, 16) + '...)'); continue; }
      results.push(s.id + ': digest OK');
      if (key === 'fv23') {
        const t = raw.toString('utf8');
        let ok = 0, bad = 0;
        for (const k of Object.keys(FV23_EXCERPTS)) {
          const e = FV23_EXCERPTS[k];
          const items = Array.isArray(e) ? e : [e];
          for (const it of items) {
            const rebuilt = stripTags(t.slice(it.u16[0], it.u16[1]));
            const target = it.verbatim;
            if (rebuilt === target) ok++; else { bad++; results.push('  EXCERPT MISMATCH: ' + k); }
          }
        }
        results.push('  FV23 excerpt re-verification (exact rebuild): ' + ok + ' matched, ' + bad + ' mismatched');
      }
    } catch (err) {
      results.push(s.id + ': not present at recorded path (embedded constants used)');
    }
  }
  return results;
}

function buildEvidence() {
  const ex = {};
  for (const k of Object.keys(FV23_EXCERPTS)) {
    const e = FV23_EXCERPTS[k];
    const mk = (it, lang) => ({
      source: SOURCES.fv23.id,
      raw_span_codepoints: it.cp,
      raw_span_utf16: it.u16,
      verbatim: it.verbatim,
      lang: lang
    });
    if (k === 'level_cards') ex['fv23_' + k] = e.map(it => mk(it, 'en+ar'));
    else ex['fv23_' + k] = mk(e, k.endsWith('_ar') ? 'ar' : 'en');
  }
  return {
    schema: 'epiacademy.historical-evidence/1.0',
    batch: 'BATCH21b',
    generated_by: 'tools/gen_historical_evidence_p21b.js',
    deterministic: true,
    date_constant: DATE_CONSTANT,
    purpose: 'Verbatim evidence extracts from the surviving original sources (FV23 MASTER, DOCX architecture draft, platform-fixed-v6) recorded with byte offsets and digests, in support of: course-count arithmetic resolution, unit-to-course mapping status (M4), GAP-C67 recovery status, and the units 64-99 completion plan.',
    sources: Object.keys(SOURCES).map(k => ({ key: k, id: SOURCES[k].id, recorded_path: SOURCES[k].path, sha256: SOURCES[k].sha256, bytes: SOURCES[k].bytes, availability: SOURCES[k].availability })),
    method: 'Excerpts were captured verbatim (HTML stripped, whitespace normalised) at recorded byte offsets on the date constant. Embedded constants guarantee reproducibility; live re-verification (digest + offset + substring) runs when sources are present and is reported on stdout only.',
    excerpts: ex,
    course_count_arithmetic: {
      statement: 'FV23 preserved-counts block is the authoritative historical arithmetic: 33 course records = 31 available positive-hour courses + P-402 (locked, 40h, counted within the 32 positive-hour records) + E-506 (planned at 0h).',
      decomposition: { records_total: 33, available_positive_hour: 31, locked_positive_hour: 1, locked_course: 'P-402', planned_zero_hour: 1, planned_zero_hour_course: 'E-506', nominal_hours: 1185, available_hours: 1145, locked_hours: 40 },
      level_card_structure: { Foundation: 'F-101..F-108 = 8 courses x 30h', Intermediate: 'I-201..I-208 = 8 courses x 35h', Advanced: 'A-301..A-307 = 7 courses x 40h', Professional: 'P-401..P-404 = 4 records x 40h (P-402 LOCKED)', Expert: 'E-501..E-506 = 6 records (E-505 draft/proposed, E-506 planned 0h)' },
      relation_to_platform: 'The new platform ships the 31 available positive-hour courses; P-402, E-505 and E-506 are recorded dispositions, not missing evaluation targets. courses.json reconciliation "declared 33" is thereby fully explained with no unaccounted course.'
    },
    unit_course_mapping_status: {
      status: 'no_historical_mapping_table_exists',
      evidence: ['fv23_honest_note_en', 'fv23_honest_note_ar', 'fv23_mapping_not_in_file', 'fv23_suggested_paths'],
      note: 'FV23 itself states the file gives no unit-to-course table and that its four unit ranges are a suggested browsing path, not an official mapping. Consequently M4 linkage must be built as provisional, evidence-documented linkage (data/course-unit-linkage-m4.json), never presented as recovered historical data.',
      fv23_claims_still_untraceable: 'FV23 asserts "97 linked; 140 established + 6 proposed E-505 = 146 recorded; 2 orphans U6/U76" but provides no table; the underlying origin data is not present in any surviving file.'
    },
    u64_u75_source_material: {
      status: 'documented_in_FV23_not_extracted_into_platform',
      items_count_claim: 12,
      evidence: ['fv23_u64_75_items_header', 'fv23_u64_75_scoring', 'fv23_u64_75_scope_limits'],
      note: 'FV23 Batch 2 added 12 scenario-based formative items (one per unit U64-U75) with keys/rationales, plus a Batch 17 competency-alignment pass, and explicitly limits what that alignment closes. These are source material for the units-64-99 completion plan; they are NOT merged into platform assessment banks.'
    },
    governance: {
      no_retroactive_edit: true,
      frozen_registries_untouched: true,
      accreditation_status_unchanged: true,
      learner_ui_untouched: true
    }
  };
}

function buildCompetencyEvidence() {
  return {
    schema: 'epiacademy.gap-c67-evidence/1.0',
    batch: 'BATCH21b',
    generated_by: 'tools/gen_historical_evidence_p21b.js',
    deterministic: true,
    date_constant: DATE_CONSTANT,
    gap_id: 'GAP-C67',
    status: 'open_no_verbatim_source_for_67',
    claim_under_audit: {
      claim: 'A historical register of 67 competencies exists (recorded in P1 gap register 03-gap-register.md).',
      audit_result: 'Exhaustive search across all surviving sources (see search_log) found no list of 67 competencies in any file. The number 67 itself is untraceable: every occurrence of the token 67 near a competency term is a false positive (the U67 unit-review heading "competency check - 67", and the statistic OR 2.67).',
      conclusion: 'GAP-C67 remains open. No replacement list is created and no count is claimed. Closing the gap requires the owner to supply the original register (or its hosting document).'
    },
    search_log: SEARCH_LOG_67,
    false_positives: FALSE_POSITIVES,
    recovered_assets: [
      {
        asset_id: 'REC-V5-COMPETENCIES-01-04',
        class: 'competency_definitions_verbatim',
        source: SOURCES.fixed_v6.id,
        source_sha256: SOURCES.fixed_v6.sha256,
        items: FIXED_V6.competencies,
        status: 'recovered_verbatim_pending_academic_ratification',
        disposition: 'Held in this evidence file only. NOT merged into data/competencies.json (PC-1..PC-6 remain the six ratified practical competencies). Merging requires independent academic review.'
      },
      {
        asset_id: 'REC-V5-RUBRIC-C1-C6',
        class: 'scoring_rubric_verbatim',
        source: SOURCES.fixed_v6.id,
        source_sha256: SOURCES.fixed_v6.sha256,
        items: FIXED_V6.rubric,
        notes: 'Weights sum to 100; criterion C6 (Documentation, Provenance & Ethics) is explicitly non-compensatory in the source. This aligns with the platform critical-error rule but is a separate historical rubric, not the P5/P6 rubric system.',
        status: 'recovered_verbatim_pending_academic_ratification',
        disposition: 'Evidence only; no merge, no status change.'
      },
      {
        asset_id: 'REC-DOCX-LO-1-10',
        class: 'program_learning_outcomes_verbatim',
        source: SOURCES.docx.id,
        source_sha256: SOURCES.docx.sha256,
        items: DOCX.lo_1_10,
        status: 'recovered_verbatim_design_draft',
        disposition: 'Per owner directive these are NOT a replacement for GAP-C67 and are not treated as the historical competency register. Retained as program-level learning-outcome source material for curriculum work. The DOCX itself declares: Working design - not academic approval.'
      },
      {
        asset_id: 'REC-FV23-U64-U75-FORMATIVE-12',
        class: 'formative_assessment_source_material',
        source: SOURCES.fv23.id,
        source_sha256: SOURCES.fv23.sha256,
        items_count: 12,
        pointer: 'FV23 sections: U64-U75 Applied Assessment Review (Batch 2) and U64-U75 Competency Alignment & Analytic Scoring (Batch 17); see data/historical-evidence-fv23-docx.json excerpt offsets.',
        status: 'documented_pointer_not_extracted',
        disposition: 'Source material for the units-64-99 completion plan; not merged into platform assessment banks.'
      }
    ],
    additional_context: {
      docx_status: DOCX.status,
      docx_governance: DOCX.governance,
      docx_v5_rev0313_conflict: DOCX.v5_rev_conflict,
      docx_competency_levels: DOCX.competency_levels,
      docx_critical_error_rule: DOCX.critical_error_rule,
      fixed_v6_states: FIXED_V6.states,
      fixed_v6_no_evidence_no_competency: FIXED_V6.no_evidence_no_competency
    },
    recovery_requirements: [
      'Owner supplies the original document that listed the 67 competencies (or an archival copy), OR authorises declaring the register permanently unrecoverable.',
      'Until then GAP-C67 stays an independent declared gap; no count claims, no substitute framework, no retroactive attribution.'
    ],
    governance: {
      pc_1_to_pc_6_unchanged: true,
      no_invented_competencies: true,
      no_retroactive_edit: true,
      accreditation_status_unchanged: true,
      learner_ui_untouched: true
    }
  };
}

function write(file, obj) {
  const p = path.join(__dirname, '..', file);
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n');
  console.log('WROTE', file, fs.statSync(p).size, 'bytes');
}

write('data/historical-evidence-fv23-docx.json', buildEvidence());
write('data/competencies-recovered-evidence.json', buildCompetencyEvidence());
console.log('Live source verification:');
for (const line of liveVerify()) console.log(' -', line);
