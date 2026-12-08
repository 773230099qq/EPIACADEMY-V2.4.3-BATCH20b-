#!/usr/bin/env node
'use strict';
/*
 * gen_units_64_99_plan.js — BATCH21b completion plan for the 36 units without full lessons.
 *
 * Emits (deterministically):
 *   data/units-64-99-completion-plan.json
 *
 * Scope and honesty rules:
 * - This is a PLAN ONLY. No lesson content is authored here and nothing is added to the
 *   learner interface. Every entry is status "planned_not_authored".
 * - Units 64-99 (36 units) lack full lesson files in data/lessons/ (units 1-63 have them).
 * - Historical source material documented in FV23 (see data/historical-evidence-fv23-docx.json):
 *   FV progress log records deep coverage FV-09 (U64-U75), FV-10 (U76-U87), FV-11 (U88-U99+U37)
 *   with a stated per-unit standard, and 12 scenario-based formative items for U64-U75 with
 *   keys/rationales whose own scope-limits text states what they do and do not close.
 * - The plan points to that source material; extraction and authoring require a later batch
 *   with academic review. GAP coverage is not claimed.
 *
 * Run: node tools/gen_units_64_99_plan.js
 */

const fs = require('fs');
const path = require('path');

const DATE_CONSTANT = '2026-12-08';

function fvBatchFor(unitId) {
  if (unitId === 37) return { batch: 'FV-11 FINAL', range: 'U88-U99 + U37' };
  if (unitId >= 64 && unitId <= 75) return { batch: 'FV-09', range: 'U64-U75' };
  if (unitId >= 76 && unitId <= 87) return { batch: 'FV-10', range: 'U76-U87' };
  if (unitId >= 88 && unitId <= 99) return { batch: 'FV-11 FINAL', range: 'U88-U99 + U37' };
  return null;
}

function main() {
  const units = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'units.json'), 'utf8'));
  const lessonsDir = path.join(__dirname, '..', 'data', 'lessons');

  const entries = [];
  for (const u of units) {
    if (u.id < 64) continue;
    const lessonPath = path.join(lessonsDir, 'u' + u.id + '.html');
    const hasLesson = fs.existsSync(lessonPath);
    const fv = fvBatchFor(u.id);
    entries.push({
      unit_id: u.id,
      title: u.title,
      level: u.level,
      category: u.category,
      objectives: u.objectives || [],
      has_full_lesson: hasLesson,
      historical_source_material: fv ? {
        fv_batch: fv.batch,
        unit_range: fv.range,
        standard_claim: 'FV23 progress log states full deep treatment per unit (English sufficient for independent learning, operational definition, equation/tool, solved example, field case, practice application, exercise + answer, mapped reference). Verified presence in FV23 is documented via excerpt offsets; verbatim extraction per unit is a later, reviewed step.',
        evidence_file: 'data/historical-evidence-fv23-docx.json',
        evidence_excerpts: ['fv23_fv_progress_log', 'fv23_u64_75_items_header', 'fv23_u64_75_scoring', 'fv23_u64_75_scope_limits']
      } : null,
      planned_deliverables: [
        'full bilingual lesson (EN scientific language, precise Arabic support) built from verified source material',
        'measurable learning objectives with observable verbs, conditions and performance standards',
        'formative assessment item(s) with keys and rationales',
        'performance-evidence task linked to the unit objectives (not a generic activity)',
        'mapped primary references with source checks'
      ],
      status: 'planned_not_authored',
      note: u.id <= 75
        ? 'FV23 also carries 12 scenario-based formative items for U64-U75 with keys/rationales; their own scope-limits text states they cover only those twelve items and close nothing else. Extraction requires academic review; no merge into platform assessment banks in this batch.'
        : 'No unit-specific formative items documented beyond the FV deep-treatment standard; source extraction is the first planned step.'
    });
  }

  const out = {
    schema: 'epiacademy.units-completion-plan/1.0',
    batch: 'BATCH21b',
    generated_by: 'tools/gen_units_64_99_plan.js',
    deterministic: true,
    date_constant: DATE_CONSTANT,
    status: 'plan_only_no_content_authored',
    summary: {
      units_analysed: entries.length,
      units_with_full_lesson: entries.filter(e => e.has_full_lesson).length,
      units_without_full_lesson: entries.filter(e => !e.has_full_lesson).length,
      units_with_documented_fv_source: entries.filter(e => e.historical_source_material).length
    },
    governance: {
      no_learner_ui_additions: true,
      no_content_authored_in_this_batch: true,
      extraction_requires_academic_review: true,
      accreditation_status_unchanged: true
    },
    entries: entries
  };

  const p = path.join(__dirname, '..', 'data', 'units-64-99-completion-plan.json');
  fs.writeFileSync(p, JSON.stringify(out, null, 2) + '\n');
  console.log('WROTE data/units-64-99-completion-plan.json', fs.statSync(p).size, 'bytes');
  console.log('summary:', JSON.stringify(out.summary));
}

main();
