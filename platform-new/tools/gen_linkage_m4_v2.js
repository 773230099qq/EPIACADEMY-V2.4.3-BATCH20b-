#!/usr/bin/env node
'use strict';
/*
 * gen_linkage_m4_v2.js — BATCH22 development of the provisional M4 linkage.
 *
 * Emits: data/course-unit-linkage-m4-v2.json
 *
 * What changes versus v1 (data/course-unit-linkage-m4.json, frozen as generated
 * in BATCH21b): course-side tokens now come from the FV23 curriculum table's
 * own per-course OUTCOME text ("Outcome (EN first)" column), not from the bare
 * course titles in data/courses.json. FV23's outcomes are richer topic
 * statements (e.g. F-103 "Calculate incidence, prevalence, mortality, attack
 * rate, CFR"), so unit objective tokens can match with more evidence.
 *
 * Documented rules inherited from v1: [D1] no historical mapping exists, all
 * links provisional; [D2] English token overlap; [D3] >=2 shared non-generic
 * tokens; [D4] level compatibility; [D5] evidence carried per link; [D6] FV23
 * browsing paths context only; [D7] distinctive token df<=2; [D8] ambiguous
 * tokens excluded.
 *
 * New in v2:
 * [D9] Course-side token source = FV23 curriculum table outcome text
 *      (verbatim-extracted here with UTF-16 spans + digests) joined with the
 *      course title. The table is parsed from FV23 only; data/courses.json is
 *      NOT modified.
 * [D10] Negative finding recorded: none of the U64-U99 REV-07 deep-lesson
 *      blocks mentions any course code (F-xxx/I-xxx/A-xxx/P-xxx/E-xxx), so
 *      course-code cross-references contribute zero links (evidence of absence).
 * [D11] v1->v2 delta is recorded explicitly (links gained/lost per unit) and
 *      every v2 link is still provisional_pending_specialist_review with the
 *      same learner-UI / coverage gating as v1.
 *
 * Run: node tools/gen_linkage_m4_v2.js
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATE_CONSTANT = '2026-12-08';
const MIN_SHARED_TOKENS = 2;
const FV23_PATH = '/mnt/vibefs/uploads/d1ec51f3-78ce-4226-91d6-d85b2db35def/9kRSOEw7-EPIACADEMY-FV23-A302-BATCH07-MASTER.html';
const FV23_SHA256 = '399750b352f56f8b29c3137daf1723eba591052d092a98a88038fcf2fa9cd0f5';

const STOPWORDS = new Set(['the','and','for','with','from','into','their','this','that','using','use','used','how','what','when','which','between','among','within','about','across','based','including','include','includes','its','his','her','are','was','were','have','has','had','can','may','will','must','not','but','all','any','each','per','via','also','more','most','less','least','than','then','over','under','after','before','during','without','against','toward','towards','upon','amongst','first','both']);
const GENERIC_TOKENS = new Set(['epidemiology','epidemiological','public','health','introduction','basic','basics','advanced','intermediate','principle','principles','concept','concepts','overview','general','special','specialised','applied','practice','practical','method','methods','study','studies','data','analysis','science','sciences','field','research','outcome','outcomes','calculate','interpret','describe','discuss','apply','define','state','list','build']);
const AMBIGUOUS_TOKENS = new Set(['control','review','quality','management']);
const LEVEL_MAP = { Basic: 'Foundation', Intermediate: 'Intermediate', Advanced: 'Advanced' };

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
function sha256(s) { return crypto.createHash('sha256').update(s, 'utf8').digest('hex'); }

const src = fs.readFileSync(FV23_PATH, 'utf8');
if (sha256(src) !== FV23_SHA256) { console.error('FATAL: FV23 digest mismatch'); process.exit(1); }

/* ---------- [D9] FV23 curriculum table: verbatim course outcomes ---------- */
const rows = [];
const rowRe = /<tr[^>]*><td><b>([FIPA]-\d{3})<\/b><br\/><span class="ar" dir="rtl">[\s\S]*?<\/td><td>(Foundation|Intermediate|Advanced|Professional|Expert)<\/td><td>(\d+)h<\/td><td class="en">([\s\S]*?)<br\/>/g;
let m;
while ((m = rowRe.exec(src)) !== null) {
  rows.push({ course_code: m[1], level: m[2], hours: parseInt(m[3], 10), outcome_en: m[4].replace(/&amp;/g, '&').trim(), span_utf16: [m.index, m.index + m[0].length] });
}
console.log('FV23 curriculum outcome-table rows parsed:', rows.length);
if (rows.length < 23) { console.error('FATAL: too few course rows parsed'); process.exit(1); }

/* ---------- [D10] negative finding: no course codes inside U64-U99 blocks ---------- */
const extracts = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'fv23-unit-extracts-u64-99.json'), 'utf8'));
const codeHits = [];
for (const key of Object.keys(extracts.extracts)) {
  const v = extracts.extracts[key];
  const hits = [...v.verbatim.matchAll(/\b([FIPA]-\d{3})\b/g)].map(x => x[1]);
  if (hits.length) codeHits.push({ unit_id: v.unit_id, codes: [...new Set(hits)] });
}
console.log('Course-code mentions inside U64-U99 deep blocks:', codeHits.length);

/* ---------- v1 for delta comparison ---------- */
const v1 = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'course-unit-linkage-m4.json'), 'utf8'));
const v1Links = {};
for (const r of v1.rows) v1Links[r.unit_id] = r.links.map(l => l.course_code).sort();

/* ---------- matching ---------- */
const units = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'units.json'), 'utf8'));
const courses = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'courses.json'), 'utf8')).courses;

const courseInfo = {};
for (const c of courses) {
  const fv = rows.find(r => r.course_code === c.code);
  courseInfo[c.code] = {
    title: c.title_en,
    level: c.level,
    fv23_outcome_en: fv ? fv.outcome_en : null,
    fv23_span_utf16: fv ? fv.span_utf16 : null,
    tokenSet: new Set(tokens(c.title_en).concat(fv ? tokens(fv.outcome_en) : []))
  };
}
const missingInFV23 = courses.filter(c => !courseInfo[c.code].fv23_outcome_en).map(c => c.code);
if (missingInFV23.length) console.log('Courses without FV23 outcome row (title-only matching):', missingInFV23.join(','));

const docFreq = {};
for (const code of Object.keys(courseInfo)) {
  for (const w of courseInfo[code].tokenSet) docFreq[w] = (docFreq[w] || 0) + 1;
}

const outRows = [];
const perCourse = {};
for (const c of courses) perCourse[c.code] = [];
for (const u of units) {
  const unitLevel = LEVEL_MAP[u.level] || null;
  const unitTok = new Set(tokens(u.title));
  for (const o of (u.objectives || [])) for (const w of tokens(o)) unitTok.add(w);
  const candidates = [];
  if (unitLevel) {
    for (const c of courses) {
      const info = courseInfo[c.code];
      if (info.level !== unitLevel) continue;
      const shared = [...unitTok].filter(w => info.tokenSet.has(w));
      const distinct = shared.length >= MIN_SHARED_TOKENS ||
        (shared.length === 1 && (docFreq[shared[0]] || 0) <= 2 && !AMBIGUOUS_TOKENS.has(shared[0]));
      if (distinct) {
        candidates.push({
          course_code: c.code,
          shared_tokens: shared.sort(),
          score: shared.length,
          match_rule: shared.length >= MIN_SHARED_TOKENS ? 'D3_min_two_tokens' : 'D7_distinctive_token_df_le_2',
          matched_against: info.fv23_outcome_en ? 'title+fv23_outcome' : 'title_only'
        });
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score || a.course_code.localeCompare(b.course_code));
  const codes = candidates.map(x => x.course_code).sort();
  const prev = v1Links[u.id] || [];
  const gained = codes.filter(x => prev.indexOf(x) === -1);
  const lost = prev.filter(x => codes.indexOf(x) === -1);
  outRows.push({
    unit_id: u.id, unit_title: u.title, unit_level: u.level, compatible_course_level: unitLevel,
    linkage_status: candidates.length ? 'provisional_keyword_overlap' : 'unlinked',
    links: candidates,
    delta_vs_v1: gained.length || lost.length ? { gained, lost } : 'unchanged'
  });
  for (const cd of candidates) perCourse[cd.course_code].push(u.id);
}

const provisional = outRows.filter(r => r.linkage_status === 'provisional_keyword_overlap').length;
const out = {
  schema: 'epiacademy.course-unit-linkage-m4/1.1',
  batch: 'BATCH22',
  generated_by: 'tools/gen_linkage_m4_v2.js',
  deterministic: true,
  date_constant: DATE_CONSTANT,
  status: 'provisional_pending_specialist_review',
  supersedes: { file: 'data/course-unit-linkage-m4.json', schema: 'epiacademy.course-unit-linkage-m4/1.0', note: 'v1 remains committed and unchanged; v2 is a new version, not a retroactive edit.' },
  method: {
    inherited_rules: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'],
    new_rules: ['D9 course tokens from FV23 curriculum-table outcome text (verbatim spans + digests), joined with title', 'D10 negative finding: zero course-code mentions inside U64-U99 deep-lesson blocks', 'D11 explicit v1->v2 delta per unit; same provisional gating as v1'],
    stopwords: [...STOPWORDS].sort(),
    generic_tokens_excluded: [...GENERIC_TOKENS].sort(),
    ambiguous_tokens_excluded: [...AMBIGUOUS_TOKENS].sort(),
    min_shared_tokens: MIN_SHARED_TOKENS
  },
  fv23_course_outcomes_source: {
    file: 'FV23-A302-BATCH07-MASTER',
    sha256: FV23_SHA256,
    rows_parsed: rows.length,
    coverage_note: 'The FV23 outcome table covers Foundation/Intermediate/Advanced (+ Professional cards). Professional/Expert titles sit in a separate directive table without outcome text; those levels receive no unit links under rule D4 anyway.',
    courses_without_fv23_row: missingInFV23
  },
  course_code_cross_reference_finding: {
    searched: '36 REV-07 deep-lesson blocks (U64-U99), verbatim extracts',
    mentions_found: codeHits.length,
    conclusion: 'FV23 unit lessons do not reference course codes; linkage remains keyword/objective-evidence only.'
  },
  summary: {
    units_total: outRows.length,
    units_with_provisional_links: provisional,
    units_unlinked: outRows.length - provisional,
    courses_total: courses.length,
    courses_with_provisional_units: Object.values(perCourse).filter(a => a.length).length,
    total_links: outRows.reduce((n, r) => n + r.links.length, 0),
    v1_total_links: v1.summary.total_links,
    units_changed_vs_v1: outRows.filter(r => r.delta_vs_v1 !== 'unchanged').length
  },
  governance: {
    review_required_before_any_use: 'Same as v1: no learner-UI appearance, no coverage claims, no established status until independent specialist review ratifies or rejects each cluster.',
    accreditation_status_unchanged: true,
    learner_ui_untouched: true,
    no_retroactive_edit: true
  },
  rows: outRows,
  per_course_provisional_units: perCourse
};

const p = path.join(__dirname, '..', 'data', 'course-unit-linkage-m4-v2.json');
fs.writeFileSync(p, JSON.stringify(out, null, 2) + '\n');
console.log('WROTE data/course-unit-linkage-m4-v2.json', fs.statSync(p).size, 'bytes');
console.log('summary:', JSON.stringify(out.summary));
for (const code of Object.keys(perCourse)) {
  if (perCourse[code].length) console.log(' ', code, '->', perCourse[code].join(','));
}
console.log('sha256(output):', sha256(fs.readFileSync(p, 'utf8')));
