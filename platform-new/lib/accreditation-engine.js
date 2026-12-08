/* P8: internal scientific & academic accreditation engine.
 * Pure functions, no dependencies, no file I/O — a driver collects evidence
 * and passes it in. The engine NEVER grants "Internally Accredited" merely for
 * passing programmatic tests: mandatory criteria bind to sufficient evidence
 * types, domain ceilings cap field-dependent components at "Validated", and any
 * exception flag routes the decision to Conditional or independent review.
 * Internal accreditation is NOT governmental or international accreditation. */

const STATUS_RANK = { "Draft": 0, "Under Review": 1, "Conditional": 2, "Validated": 3, "Internally Accredited": 4 };

const TRANSITIONS = {
  "Draft": ["Under Review"],
  "Under Review": ["Validated", "Conditional", "Rejected", "Internally Accredited", "Draft"],
  "Validated": ["Internally Accredited", "Conditional", "Suspended", "Under Review"],
  "Internally Accredited": ["Suspended", "Under Review", "Conditional"],
  "Conditional": ["Internally Accredited", "Validated", "Under Review", "Rejected", "Suspended"],
  "Rejected": ["Under Review"],
  "Suspended": ["Under Review"]
};

function evaluateCriterion(criterion, evidenceMap) {
  const ev = evidenceMap[criterion.id];
  if (!ev) return { id: criterion.id, met: false, reason_ar: "لا دليل مقدَّم لهذا المعيار" };
  return { id: criterion.id, met: !!ev.met, reason_ar: ev.reason_ar || "", evidence_ref: ev.evidence_ref || criterion.evidence };
}

function computeQualityScore(domain, results) {
  const quality = domain.criteria.filter(c => !c.mandatory);
  if (quality.length === 0) return 1.0;
  const met = quality.filter(c => results[c.id] && results[c.id].met).length;
  return met / quality.length;
}

/* outcome precedence: mandatory-fail > independent-review escalation >
 * conditional flags > quality gate, all capped by the domain ceiling. */
function decide(domain, results, evidenceMap, thresholds) {
  const threshold = (thresholds && thresholds[domain.id]) || thresholds.default;
  const reasons = [];
  const conditions = [];
  const exceptionsTriggered = [];

  for (const c of domain.criteria) {
    if (!c.mandatory || results[c.id].met) continue;
    if (c.exception) { exceptionsTriggered.push(c.id); continue; }
    const ev = evidenceMap[c.id] || {};
    if (ev.remediation_ar) {
      conditions.push(ev.remediation_ar);
      reasons.push(`إلزامي غير متحقق مع مسار إصلاح: ${c.id} — ${results[c.id].reason_ar}`);
      return { status: "Conditional", auto: true, reasons, conditions,
        escalate_to_independent_review: false, quality_score: computeQualityScore(domain, results) };
    }
    reasons.push(`فشل إلزامي بلا مسار إصلاح: ${c.id} — ${results[c.id].reason_ar}`);
    return { status: "Rejected", auto: true, reasons, conditions: [],
      escalate_to_independent_review: false, quality_score: computeQualityScore(domain, results) };
  }

  const flags = evidenceMap.exception_flags || [];
  if (flags.includes("independent_review_required") ||
      flags.includes("open_critical_gap_touching_component") ||
      flags.includes("conflicting_sources") ||
      exceptionsTriggered.some(id => (evidenceMap[id] || {}).route === "independent_review")) {
    reasons.push("حالة استثنائية تتطلب حكماً علمياً متخصصاً — إحالة لمراجعة مستقلة");
    if (exceptionsTriggered.length) reasons.push("معايير استثناء مفعَّلة: " + exceptionsTriggered.join(", "));
    return { status: "Under Review", auto: false, reasons, conditions: [],
      escalate_to_independent_review: true, quality_score: computeQualityScore(domain, results) };
  }

  if (flags.includes("evidence_stale")) {
    reasons.push("تقادم الأدلة — يتطلب إعادة تقييم قبل أي اعتماد");
    return { status: "Under Review", auto: true, reasons, conditions: [],
      escalate_to_independent_review: false, quality_score: computeQualityScore(domain, results) };
  }

  let status;
  if (flags.includes("field_testing_required")) {
    status = "Validated";
    reasons.push("المعايير التصميمية متحققة — الأدلة الميدانية مطلوبة قبل تجاوز Validated (سقف المجال)");
  } else if (flags.includes("owner_ratification_pending")) {
    status = "Conditional";
    conditions.push("مصادقة المالك معلقة — يُعتمد آلياً بعد تسجيلها");
    reasons.push("الإلزامية والجودة متحققتان مع شرط مصادقة موثق");
  } else {
    const qs = computeQualityScore(domain, results);
    if (qs >= threshold) {
      status = domain.accreditation_ceiling === "Internally Accredited" ? "Internally Accredited" : "Validated";
      reasons.push(`كل الإلزامية متحققة + الجودة ${qs.toFixed(2)} ≥ العتبة ${threshold} — قرار آلي داخلي موثق`);
      if (status === "Validated" && domain.accreditation_ceiling !== "Internally Accredited")
        reasons.push(`سقف المجال ${domain.accreditation_ceiling}` + (domain.ceiling_reason_ar ? `: ${domain.ceiling_reason_ar}` : ""));
    } else {
      status = "Conditional";
      conditions.push(`رفع درجة الجودة من ${qs.toFixed(2)} إلى العتبة ${threshold}`);
      reasons.push(`الإلزامية متحققة لكن الجودة ${qs.toFixed(2)} دون العتبة ${threshold}`);
    }
  }

  if (status === "Internally Accredited" && domain.accreditation_ceiling !== "Internally Accredited") {
    status = domain.accreditation_ceiling;
    reasons.push(`سقف المجال ${domain.accreditation_ceiling} يقيّد الحالة`);
  }
  return { status, auto: true, reasons, conditions,
    escalate_to_independent_review: false, quality_score: computeQualityScore(domain, results) };
}

function transition(current, target) {
  const allowed = TRANSITIONS[current];
  if (!allowed) return { valid: false, reason_ar: "حالة غير معروفة" };
  if (!allowed.includes(target)) {
    return { valid: false, reason_ar: `انتقال غير مسموح من ${current} إلى ${target} — المسموح: ${allowed.join(", ")}` };
  }
  return { valid: true, reason_ar: "" };
}

function detectSuspension(prevEntry, newDecision) {
  if (!prevEntry) return false;
  const was = prevEntry.decision.status;
  return (was === "Internally Accredited" || was === "Validated") &&
    (newDecision.status === "Rejected" || newDecision.status === "Conditional" ||
     newDecision.status === "Under Review");
}

function makeRegistryEntry(opts) {
  const { component_id, domains, prev_entry, decision, criteria_results,
    evidence_digests, timestamp, engine_version, standards_version } = opts;
  if (!component_id || !decision || !criteria_results) throw new Error("registry entry requires component_id, decision, criteria_results");
  const prev_status = prev_entry ? prev_entry.decision.status : null;
  const tr = prev_status ? transition(prev_status, decision.status) : { valid: true, reason_ar: "أول تقييم" };
  const suspended = detectSuspension(prev_entry, decision);
  return {
    entry_id: `${component_id}#${timestamp}#${Math.abs(hash(JSON.stringify(decision))) % 100000}`,
    component_id, timestamp, engine_version, standards_version,
    prev_status, transition_valid: tr.valid, transition_note_ar: tr.reason_ar,
    suspended_from_prior: suspended,
    domains_evaluated: domains,
    decision, criteria_results, evidence_digests,
    append_only: true
  };
}

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; }
  return h;
}

module.exports = { STATUS_RANK, TRANSITIONS, evaluateCriterion, computeQualityScore,
  decide, transition, detectSuspension, makeRegistryEntry, hash };
