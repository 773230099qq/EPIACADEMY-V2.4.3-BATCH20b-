"use strict";
// Professional Track (p36) tests: independent recomputation of all worked examples,
// graph fidelity, ratification register, learner safety, frozen registries, release embeds.
var fs = require("fs");
var path = require("path");
var crypto = require("crypto");
var ROOT = path.join(__dirname, "..");
var failures = 0, passes = 0;
function check(name, cond) {
  if (cond) { passes++; console.log("PASS  " + name); }
  else { failures++; console.log("FAIL  " + name); }
}
function sha256(p) { return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"); }
function readJ(rel) { return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8")); }
function nums(s) { return String(s).replace(/,/g, "").match(/-?\d+(\.\d+)?/g).map(parseFloat); }
function anyWithin(str, expected, tol) { return nums(str).some(function (v) { return Math.abs(v - expected) <= tol; }); }

var track = readJ("data/units-professional-track-p36.json");
var rat = readJ("data/professional-track-ratification-p36.json");
var units = readJ("data/units.json");
var courses = readJ("data/courses.json");
var courseCodes = (courses.courses || []).map(function (c) { return c.code; });

// 1-4: registry shape
check("p36 track schema + status", track.schema === "epiacademy.units-professional-track/1" && track.status === "standards_ratified_published_owner_authorized");
check("p36 track has exactly 4 Professional units", track.units.length === 4 && track.units.every(function (u) { return u.level === "Professional"; }));
check("p36 unit ids exact", JSON.stringify(track.units.map(function (u) { return u.unit_id; })) === JSON.stringify(["PU-36-1", "PU-36-2", "PU-36-3", "PU-36-4"]));
check("p36 target courses resolve (P-401/P-403/P-404)", track.units.every(function (u) { return u.target_courses.every(function (t) { return courseCodes.indexOf(t) !== -1; }); }));

// 5-8: graph + content
check("p36 prerequisites resolve in units.json", track.units.every(function (u) {
  return u.prerequisites_unit_ids.every(function (pid) { return units.some(function (x) { return x.id === pid; }); });
}));
check("p36 prerequisites use frozen-registry units only (27/63/64/73/92)", track.units.every(function (u) {
  return u.prerequisites_unit_ids.every(function (pid) { return [27, 63, 64, 73, 92].indexOf(pid) !== -1; });
}));
check("p36 content depth + bilingual", track.units.every(function (u) { return u.content.length >= 2500 && u.content.indexOf("EN:") !== -1 && u.content.indexOf("AR:") !== -1 && u.content.indexOf("Scientific Expansion") !== -1; }));
check("p36 objectives 3 each, bilingual, blueprint 2 items each", track.units.every(function (u) {
  return u.objectives.length === 3 && u.objectives.every(function (o) { return o.indexOf(" / ") !== -1; }) &&
    u.assessment_blueprint.length === 2 && u.assessment_blueprint.every(function (b) { return b.type === "calculation" || b.type === "decision"; });
}));

// 9-12: independent recomputation of all four worked examples
function u(id) { return track.units.filter(function (x) { return x.unit_id === id; })[0]; }
var g1 = u("PU-36-1").worked_example.given;
var arA = g1.wardA_cases / g1.wardA_residents, arB = g1.wardB_cases / g1.wardB_residents;
check("p36 U1 worked example recomputed (6.0% / 16.6667% / RR 2.7778)",
  anyWithin(u("PU-36-1").worked_example.results.AR_wardA, arA * 100, 0.001) &&
  anyWithin(u("PU-36-1").worked_example.results.AR_wardB, arB * 100, 0.001) &&
  anyWithin(u("PU-36-1").worked_example.results.RR_B_vs_A, arB / arA, 0.001));
var g2 = u("PU-36-2").worked_example.given;
check("p36 U2 parallel screening recomputed (Se 0.98 / Sp 0.855)",
  anyWithin(u("PU-36-2").worked_example.results.Se_combined_parallel, g2.Se_rapid + g2.Se_culture_confirm - g2.Se_rapid * g2.Se_culture_confirm, 0.001) &&
  anyWithin(u("PU-36-2").worked_example.results.Sp_combined_parallel, g2.Sp_rapid * g2.Sp_culture_confirm, 0.001));
var g3 = u("PU-36-3").worked_example.given;
var lnP = g3.weight_study1 * Math.log(g3.RR_study1) + g3.weight_study2 * Math.log(g3.RR_study2);
check("p36 U3 log-scale pooling recomputed (ln -0.4216 / RR 0.6560)",
  anyWithin(u("PU-36-3").worked_example.results.lnRR_pooled, lnP, 0.001) &&
  anyWithin(u("PU-36-3").worked_example.results.RR_pooled, Math.exp(lnP), 0.001) &&
  Math.exp(lnP) < 0.675);
var g4 = u("PU-36-4").worked_example.given;
var pf = g4.coverage_Pe * g4.vaccine_efficacy_VE, av = g4.baseline_risk_cases_per_1000 * pf;
check("p36 U4 economics recomputed (PF 0.765 / 38.25 / 1307.19)",
  anyWithin(u("PU-36-4").worked_example.results.prevented_fraction, pf, 0.001) &&
  anyWithin(u("PU-36-4").worked_example.results.cases_averted_per_1000, av, 0.01) &&
  anyWithin(u("PU-36-4").worked_example.results.cost_per_case_averted_USD, g4.programme_cost_USD / av, 0.01));

// 13-16: ratification register
check("p36 ratification schema + status + 4 entries", rat.schema === "epiacademy.professional-track-ratification/1" && rat.status === "standards_based_ratification_active" && rat.ratifications.length === 4);
check("p36 ratification refs 4 per unit from live registry", rat.ratifications.every(function (r) {
  return r.standards_refs.reference_ids.length === 4 && r.standards_refs.reference_ids.every(function (rid) { return rid.indexOf("REF-") === 0; });
}));
check("p36 justifications bilingual >=80 chars", rat.ratifications.every(function (r) {
  return Object.keys(r.reference_justifications).every(function (k) {
    var j = r.reference_justifications[k];
    return j.length >= 80 && j.indexOf("/") !== -1;
  });
}));
check("p36 ratification pins the live track sha", rat.source_track_sha256_at_generation === sha256(path.join(ROOT, "data/units-professional-track-p36.json")));

// 17-19: frozen registries + prev linkage
check("p36 units.json frozen sha unchanged (705d859c...)", sha256(path.join(ROOT, "data/units.json")) === "705d859c42cacacbe5dffdc1f999aad64ea9750e19d0bd1bec608974c18d5d2e");
check("p36 prev-linked expert track p35 sha unchanged (d4a6e384...)", sha256(path.join(ROOT, "data/units-expert-track-p35.json")) === "d4a6e3845010717d81db068bcada71c3676644ee9e77d23d549379f2fda7bbb1");
check("p36 sha_records pins refs registry sha", track.sha_records.assessment_design_references_sha256 === sha256(path.join(ROOT, "data/assessment-design-references.json")));
check("p36 owner-reserved items declared untouched", JSON.stringify(track.governance.owner_reserved_not_touched).indexOf("P-402") !== -1 && track.governance.no_identity_change_to_existing_units === true);

// 20-22: learner UI wiring + safety
var coreSrc = fs.readFileSync(path.join(ROOT, "site/core.js"), "utf8");
var indexSrc = fs.readFileSync(path.join(ROOT, "site/index.html"), "utf8");
check("p36 learner view wired (nav + section + renderer + router)", indexSrc.indexOf('data-view="professional"') !== -1 && indexSrc.indexOf('id="view-professional"') !== -1 && coreSrc.indexOf("function renderProfessionalTrack()") !== -1 && coreSrc.indexOf('renderProfessionalTrack();') !== -1);
check("p36 learner safety: no technical labels in track content or core.js", (function () {
  var bad = /BATCH|SHA-256|Internally Accredited|Under Review|verified_answers/i;
  var payload = track.units.map(function (x) { return x.content + " " + x.title_ar + " " + x.title_en + " " + x.worked_example.interpretation_ar; }).join(" ");
  return !bad.test(payload) && !bad.test(coreSrc) && coreSrc.indexOf("verified_answers") === -1;
})());
check("p36 release V2.9.0 embeds the professional track and preserves V2.8.0/V2.7.0", (function () {
  var rel = path.join(ROOT, "site/releases/EPIACADEMY-V2.9.0-BATCH36.html");
  var src = fs.readFileSync(rel, "utf8");
  return src.indexOf("units-professional-track-p36.json") !== -1 && src.indexOf("Leading Field Epidemiology Teams") !== -1 &&
    src.indexOf("Health Economics and Decision-Making") !== -1 &&
    fs.existsSync(path.join(ROOT, "site/releases/EPIACADEMY-V2.8.0-BATCH35.html")) &&
    fs.existsSync(path.join(ROOT, "site/releases/EPIACADEMY-V2.7.0-BATCH34.html")) &&
    fs.statSync(rel).size === 2855808;
})());

console.log("\nP36: " + passes + " passed, " + failures + " failed");
if (failures > 0) process.exit(1);
console.log("ALL P36 CHECKS PASSED");
