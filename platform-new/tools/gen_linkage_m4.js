#!/usr/bin/env node
'use strict';
/*
 * gen_linkage_m4.js — BATCH21b provisional course-to-unit linkage generator (M4).
 *
 * Emits (deterministically):
 *   data/course-unit-linkage-m4.json
 *
 * Method (documented design decisions, conservative by intent):
 * [D1] No historical unit-to-course mapping exists: FV23's own honest note states
 *      the file gives no unit-to-course table (see data/historical-evidence-fv23-docx.json,
 *      excerpt fv23_honest_note_en / fv23_mapping_not_in_file). Every link produced here
 *      is therefore PROVISIONAL keyword-overlap evidence, never a recovered historical fact.
 * [D2] Match signal: token overlap between the unit English title + English objective
 *      stems and the course English title. Tokens lowercased, punctuation stripped,
 *      length >= 3, stopword-filtered.
 * [D3] Threshold: a link requires >= 2 distinct shared non-generic tokens
 *      (generic list below is a documented design decision, applied uniformly).
 * [D4] Level compatibility filter: unit level Basic/Intermediate/Advanced may only link
 *      to Foundation/Intermediate/Advanced courses respectively. Professional and Expert
 *      courses receive no unit links under this method (units do not carry those levels).
 * [D5] Every produced link carries status "provisional_keyword_overlap" plus the matched
 *      tokens and scores; units below threshold stay "unlinked". Nothing here is learner-
 *      facing and nothing changes accreditation statuses.
 * [D6] The four FV23 suggested browsing paths (U1-15/U16-35/U36-55/U56-99) are recorded
 *      as context only — they are explicitly NOT a mapping and are not used as links.
 * [D7] Distinctive-token rule: a single shared token is sufficient when that token appears
 *      in at most 2 of the 31 course token-sets (document frequency <= 2), because such a
 *      token is topically distinctive (e.g. "cohort"). Generic and stopword tokens never
 *      qualify.
 * [D8] Ambiguous-token exclusion: single-token matches through tokens that change meaning
 *      across course contexts are excluded (documented list AMBIGUOUS_TOKENS), e.g. "control"
 *      (case-control vs control measures), "review" (after-action review vs systematic
 *      review), "quality" (patient safety vs data quality), "management" (data management
 *      vs R/tooling course). Two-token D3 matches are unaffected.
 *
 * Run: node tools/gen_linkage_m4.js
 */

const fs = require('fs');
const path = require('path');

const DATE_CONSTANT = '2026-12-08';
const MIN_SHARED_TOKENS = 2;

const STOPWORDS = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'their', 'this', 'that', 'using', 'use', 'used', 'how', 'what', 'when', 'which', 'between', 'among', 'within', 'about', 'across', 'based', 'including', 'include', 'includes', 'its', 'his', 'her', 'are', 'was', 'were', 'have', 'has', 'had', 'can', 'may', 'will', 'must', 'not', 'but', 'all', 'any', 'each', 'per', 'via', 'also', 'more', 'most', 'less', 'least', 'than', 'then', 'over', 'under', 'after', 'before', 'during', 'without', 'against', 'toward', 'towards', 'upon', 'amongst']);

const GENERIC_TOKENS = new Set(['epidemiology', 'epidemiological', 'public', 'health', 'introduction', 'basic', 'advanced', 'intermediate', 'principle', 'principles', 'concept', 'concepts', 'overview', 'general', 'special', 'specialised', 'applied', 'practice', 'practical', 'method', 'methods', 'study', 'studies', 'data', 'analysis', 'science', 'sciences', 'field', 'research']);

const LEVEL_MAP = { Basic: 'Foundation', Intermediate: 'Intermediate', Advanced: 'Advanced' };

const AMBIGUOUS_TOKENS = new Set(['control', 'review', 'quality', 'management']);

function enPart(s) {
  if (!s) return '';
  const idx = String(s).indexOf(' / ');
  return (idx === -1 ? String(s) : String(s).slice(0, idx)).toLowerCase();
}

function tokens(s) {
  return enPart(s)
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter(w => w.length >= 3 && !STOPWORDS.has(w) && !GENERIC_TOKENS.has(w));
}

function main() {
  const units = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'units.json'), 'utf8'));
  const courses = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'courses.json'), 'utf8')).courses;

  const courseTokens = {};
  for (const c of courses) {
    courseTokens[c.code] = new Set(tokens(c.title_en).concat(tokens(c.title_ar)));
  }
  const docFreq = {};
  for (const code of Object.keys(courseTokens)) {
    for (const w of courseTokens[code]) docFreq[w] = (docFreq[w] || 0) + 1;
  }

  const rows = [];
  const perCourse = {};
  for (const c of courses) perCourse[c.code] = [];

  for (const u of units) {
    const unitLevel = LEVEL_MAP[u.level] || null;
    const unitTok = new Set(tokens(u.title));
    for (const o of (u.objectives || [])) for (const w of tokens(o)) unitTok.add(w);
    const candidates = [];
    if (unitLevel) {
      for (const c of courses) {
        if (c.level !== unitLevel) continue;
        const shared = [...unitTok].filter(w => courseTokens[c.code].has(w));
        const distinct = shared.length >= MIN_SHARED_TOKENS ||
          (shared.length === 1 && (docFreq[shared[0]] || 0) <= 2 && !AMBIGUOUS_TOKENS.has(shared[0]));
        if (distinct) {
          candidates.push({ course_code: c.code, shared_tokens: shared.sort(), score: shared.length, match_rule: shared.length >= MIN_SHARED_TOKENS ? 'D3_min_two_tokens' : 'D7_distinctive_token_df_le_2' });
        }
      }
    }
    candidates.sort((a, b) => b.score - a.score || a.course_code.localeCompare(b.course_code));
    if (candidates.length) {
      rows.push({ unit_id: u.id, unit_title: u.title, unit_level: u.level, compatible_course_level: unitLevel, linkage_status: 'provisional_keyword_overlap', links: candidates });
      for (const cd of candidates) perCourse[cd.course_code].push(u.id);
    } else {
      rows.push({ unit_id: u.id, unit_title: u.title, unit_level: u.level, compatible_course_level: unitLevel, linkage_status: 'unlinked', links: [] });
    }
  }

  const provisional = rows.filter(r => r.linkage_status === 'provisional_keyword_overlap').length;
  const unlinked = rows.length - provisional;

  const out = {
    schema: 'epiacademy.course-unit-linkage-m4/1.0',
    batch: 'BATCH21b',
    generated_by: 'tools/gen_linkage_m4.js',
    deterministic: true,
    date_constant: DATE_CONSTANT,
    status: 'provisional_pending_specialist_review',
    method: {
      design_decisions: ['D1 no historical mapping exists - all links provisional', 'D2 english token overlap unit-title+objectives vs course-title', 'D3 minimum ' + MIN_SHARED_TOKENS + ' distinct non-generic shared tokens', 'D4 level compatibility filter Basic->Foundation, Intermediate->Intermediate, Advanced->Advanced; no unit links to Professional/Expert', 'D5 every link carries matched tokens as evidence; below-threshold units stay unlinked', 'D6 FV23 suggested browsing paths recorded as context only, never as links', 'D7 single shared token suffices when its course document frequency <= 2 (distinctive token)', 'D8 single-token matches through ambiguous tokens (control, review, quality, management) excluded; D3 two-token matches unaffected'],
      stopwords: [...STOPWORDS].sort(),
      generic_tokens_excluded: [...GENERIC_TOKENS].sort(),
      min_shared_tokens: MIN_SHARED_TOKENS
    },
    historical_mapping_status: {
      status: 'no_historical_mapping_table_exists',
      evidence_file: 'data/historical-evidence-fv23-docx.json',
      evidence_excerpts: ['fv23_honest_note_en', 'fv23_honest_note_ar', 'fv23_mapping_not_in_file', 'fv23_suggested_paths']
    },
    fv23_suggested_paths_context_only: [
      { path: 'Foundation', range: 'U1-U15' },
      { path: 'Analysis', range: 'U16-U35' },
      { path: 'Field', range: 'U36-U55' },
      { path: 'Expert', range: 'U56-U99' }
    ],
    summary: {
      units_total: rows.length,
      units_with_provisional_links: provisional,
      units_unlinked: unlinked,
      courses_total: courses.length,
      courses_with_provisional_units: Object.values(perCourse).filter(a => a.length).length,
      total_links: rows.reduce((n, r) => n + r.links.length, 0)
    },
    governance: {
      review_required_before_any_use: 'These provisional links must not be shown in the learner interface, used for coverage claims, or treated as established until independent specialist review ratifies or rejects each cluster.',
      accreditation_status_unchanged: true,
      learner_ui_untouched: true,
      no_retroactive_edit: true
    },
    rows: rows,
    per_course_provisional_units: perCourse
  };

  const p = path.join(__dirname, '..', 'data', 'course-unit-linkage-m4.json');
  fs.writeFileSync(p, JSON.stringify(out, null, 2) + '\n');
  console.log('WROTE data/course-unit-linkage-m4.json', fs.statSync(p).size, 'bytes');
  console.log('summary:', JSON.stringify(out.summary));
  for (const code of Object.keys(perCourse)) {
    if (perCourse[code].length) console.log(' ', code, '->', perCourse[code].join(','));
  }
}

main();
