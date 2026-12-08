/* P9 — item-level accreditation engine extensions.
 * Pure functions, no dependencies, no file I/O. Reuses the P8 decision core
 * (lib/accreditation-engine.js) for statuses, transitions and suspension, and
 * adds: item cards, gap collection, corrective-action planning, threshold
 * calibration from observed distributions, and critical-error suspension.
 * Internal accreditation is NOT governmental or international accreditation. */

const base = require("./accreditation-engine.js");

/* failed criteria only — id, met:false, plus the evidence remediation path when present */
function collectGaps(criteriaResults, evidenceMap) {
  const ev = evidenceMap || {};
  return Object.values(criteriaResults)
    .filter(r => r && r.met === false)
    .map(r => ({
      criterion_id: r.id,
      reason_ar: r.reason_ar || "",
      remediation_ar: (ev[r.id] && ev[r.id].remediation_ar) || null
    }));
}

/* re-evaluation policy: 6 months after review (D7-M4), ISO date string */
function reviewDue(timestamp) {
  const d = new Date(timestamp);
  d.setUTCMonth(d.getUTCMonth() + 6);
  return d.toISOString().slice(0, 10);
}

/* independent accreditation card for one item (course/unit/lab/instrument/calculator) */
function buildItemCard(opts) {
  const { item_type, item_id, title_ar, domain_id, decision, criteria_results,
    evidence_map, prev_entry, timestamp, engine_version, standards_version } = opts;
  if (!item_type || !item_id || !decision || !criteria_results || !timestamp) {
    throw new Error("item card requires item_type, item_id, decision, criteria_results, timestamp");
  }
  const entry = base.makeRegistryEntry({
    component_id: `${item_type}:${item_id}`,
    domains: [domain_id],
    prev_entry,
    decision,
    criteria_results,
    evidence_digests: {},
    timestamp,
    engine_version,
    standards_version
  });
  return Object.assign({}, entry, {
    item_type,
    item_id,
    title_ar: title_ar || "",
    domain_id,
    gaps: collectGaps(criteria_results, evidence_map),
    review_due: reviewDue(timestamp),
    card_kind: "p9_item_card"
  });
}

/* threshold calibration from the OBSERVED quality-score distribution.
 * The result is a design proposal [D] for the next cycle only — never claimed
 * as a scientifically proven boundary. */
function calibrateThresholds(scores, opts) {
  const opts_ = opts || {};
  if (!Array.isArray(scores) || scores.length === 0) {
    throw new Error("calibrateThresholds requires a non-empty array of quality scores");
  }
  const s = scores.slice().sort((a, b) => a - b);
  const q = p => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  const round05 = x => Math.round(x * 20) / 20;
  const floor = typeof opts_.floor === "number" ? opts_.floor : 0.75;
  const median = q(0.5);
  const proposed = round05(Math.max(floor, median));
  return {
    distribution: {
      n: s.length, min: s[0], p25: q(0.25), median,
      p75: q(0.75), max: s[s.length - 1]
    },
    proposed_threshold: proposed,
    method_ar: `العتبة المقترحة = وسيط التوزيع الفعلي لدرجات الجودة (${s.length} عنصراً) مع سقف أدنى ${floor}، مقرّبة إلى 0.05 — قرارات تصميمية [D] تُعاير دورياً`,
    proven_ar: "غير مثبتة علمياً — تُعاد المعايرة كل دورة تقييم",
    effective_ar: opts_.effective_ar || "تسري على دورة إعادة التقييم التالية فقط ولا تُطبق بأثر رجعي",
    current_thresholds: opts_.current || null
  };
}

/* one open corrective action per Conditional/Rejected/Suspended card */
function planCorrectiveActions(cards) {
  const caps = [];
  for (const c of cards) {
    if (!["Conditional", "Rejected", "Suspended"].includes(c.decision.status)) continue;
    caps.push({
      action_id: `CAP-P9-${String(caps.length + 1).padStart(3, "0")}`,
      item_type: c.item_type,
      item_id: c.item_id,
      component_ref: c.component_id,
      status: c.decision.status,
      failed_criteria: (c.gaps || []).map(g => g.criterion_id),
      remediation_ar: (c.decision.conditions || []).concat(
        (c.gaps || []).map(g => g.remediation_ar).filter(Boolean)
      ),
      fix_state: "open",
      source: "data/accreditation-items-p9.json",
      append_only: true
    });
  }
  return caps;
}

/* critical scientific error → recommend suspension regardless of prior status.
 * Without a critical error this falls back to the P8 transition semantics. */
function criticalErrorSuspension(prevCard, newDecision, criticalErrorFound) {
  if (criticalErrorFound) {
    return { suspend: true, reason_ar: "خطأ علمي جوهري مكتشف — تعليق الاعتماد وإجراء تصحيحي قبل إعادة التقييم" };
  }
  const was = prevCard && prevCard.decision ? prevCard.decision.status : null;
  const suspended = base.detectSuspension(prevCard, newDecision);
  return { suspend: suspended,
    reason_ar: suspended ? `انخفاض الحالة من ${was} إلى ${newDecision.status}` : "" };
}

module.exports = {
  STATUS_RANK: base.STATUS_RANK, TRANSITIONS: base.TRANSITIONS,
  collectGaps, reviewDue, buildItemCard, calibrateThresholds,
  planCorrectiveActions, criticalErrorSuspension,
  decide: base.decide, evaluateCriterion: base.evaluateCriterion,
  computeQualityScore: base.computeQualityScore, transition: base.transition,
  detectSuspension: base.detectSuspension, makeRegistryEntry: base.makeRegistryEntry
};
