/* P7c: longitudinal portfolio engine (pure functions, no dependencies).
 * Consumes portfolio evidence-timeline entries (schema: data/portfolio-framework.json)
 * and derives a competency profile as DECISION SUPPORT for the entrustment committee.
 * The engine never issues a qualification decision itself — per level-assessment-plan-p7b
 * the committee decides; the engine structures the evidence and applies documented flags. */

const STALE_MONTHS = 18;

function monthsBetween(d1, d2) {
  const a = new Date(d1), b = new Date(d2);
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
}

/* entry: {date, epa, pcs:[..], setting:"S1"|"S2"|"S3", rubric_scores:{domain:0..3},
 *         critical_errors:[..], passed:bool, reflection:..} */
function validateEntry(e) {
  return !!(e && e.date && e.epa && Array.isArray(e.pcs) && e.pcs.length > 0 &&
    ["S1", "S2", "S3"].includes(e.setting) && e.rubric_scores && typeof e.passed === "boolean");
}

function buildCompetencyProfile(timeline, asOf) {
  const bad = timeline.filter(e => !validateEntry(e));
  if (bad.length > 0) throw new Error("invalid timeline entries: " + JSON.stringify(bad));
  const ref = asOf || timeline.map(e => e.date).sort().slice(-1)[0];

  const pcs = {};
  for (const e of timeline) {
    for (const pc of e.pcs) {
      pcs[pc] = pcs[pc] || { independent_performances: 0, passed_independent: 0,
        last_independent_pass: null, last_activity: null, unresolved_critical_errors: 0,
        settings_seen: [], domains_scored: {} };
      const p = pcs[pc];
      if (e.date > (p.last_activity || "")) p.last_activity = e.date;
      if (!p.settings_seen.includes(e.setting)) p.settings_seen.push(e.setting);
      if (e.setting === "S2" || e.setting === "S3") {
        p.independent_performances++;
        if (e.passed) {
          p.passed_independent++;
          if (e.date > (p.last_independent_pass || "")) p.last_independent_pass = e.date;
        }
      }
      if ((e.critical_errors || []).length > 0 && !e.passed) p.unresolved_critical_errors++;
      for (const [d, s] of Object.entries(e.rubric_scores)) {
        (p.domains_scored[d] = p.domains_scored[d] || []).push({ date: e.date, score: s });
      }
    }
  }

  const stale = [];
  for (const [pc, p] of Object.entries(pcs)) {
    if (p.last_independent_pass && monthsBetween(p.last_independent_pass, ref) > STALE_MONTHS)
      stale.push(pc);
    p.evidence_stale = stale.includes(pc);
  }

  const eligiblePCs = Object.entries(pcs)
    .filter(([pc, p]) => p.passed_independent >= 1 && !p.evidence_stale &&
      p.unresolved_critical_errors === 0)
    .map(([pc]) => pc);

  return {
    as_of: ref,
    competency_profile: pcs,
    committee_input: {
      distinct_eligible_pcs: eligiblePCs,
      breadth: eligiblePCs.length,
      stale_pcs: stale,
      unresolved_critical_errors_any:
        Object.values(pcs).some(p => p.unresolved_critical_errors > 0),
      settings_max: timeline.reduce((m, e) => (e.setting > m ? e.setting : m), "S1"),
      note_ar: "مخرج دعم قرار فقط — قرار الإسناد للجنة وفق level-assessment-plan-p7b.json"
    }
  };
}

/* Growth: per BARS domain, first vs last S2/S3 score on that domain. */
function computeGrowthDelta(timeline) {
  const domains = {};
  for (const e of timeline) {
    if (e.setting !== "S2" && e.setting !== "S3") continue;
    for (const [d, s] of Object.entries(e.rubric_scores)) {
      domains[d] = domains[d] || [];
      domains[d].push({ date: e.date, score: s });
    }
  }
  const out = {};
  for (const [d, arr] of Object.entries(domains)) {
    arr.sort((a, b) => a.date < b.date ? -1 : 1);
    out[d] = { first: arr[0].score, last: arr[arr.length - 1].score,
      delta: arr[arr.length - 1].score - arr[0].score, observations: arr.length };
  }
  return out;
}

function buildCommitteeDecisionInput(profile, levelPlan) {
  const ci = profile.committee_input;
  const target = levelPlan.entrustment_target;
  return {
    decision_support: ci,
    entrustment_target_for_level: target,
    checks: [
      { id: "breadth_vs_target", met: ci.breadth >= target ? true : ci.breadth >= Math.floor(target),
        detail_ar: `اتساع الكفاءات المؤهلة ${ci.breadth} مقابل هدف المستوى ${target}` },
      { id: "no_unresolved_critical", met: !ci.unresolved_critical_errors_any },
      { id: "evidence_recency", met: ci.stale_pcs.length === 0 },
      { id: "independent_setting_reached", met: ci.settings_max !== "S1" }
    ]
  };
}

module.exports = { monthsBetween, validateEntry, buildCompetencyProfile,
  computeGrowthDelta, buildCommitteeDecisionInput, STALE_MONTHS };
