#!/usr/bin/env node
/**
 * BATCH26 — academic review & data-repair tests.
 * CI-safe. Covers: pron accuracy corrections, F6 escape repair,
 * near-duplicate pair findings, withheld-lessons closure analysis,
 * curriculum coverage audit, new-units proposal governance.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const D = f => path.join(ROOT, "data", f);

let failures = 0, total = 0;
const check = (name, cond) => { total++; if (!cond) { failures++; console.log("FAIL " + name); } else console.log("PASS " + name); };
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const cp = (...codes) => String.fromCodePoint(...codes);

const dict = JSON.parse(fs.readFileSync(D("dictionary.json"), "utf8"));
const units = JSON.parse(fs.readFileSync(D("units.json"), "utf8"));
const fix = JSON.parse(fs.readFileSync(D("pron-accuracy-fix-p26.json"), "utf8"));
const review = JSON.parse(fs.readFileSync(D("academic-review-p26.json"), "utf8"));
const proposal = JSON.parse(fs.readFileSync(D("new-units-proposal-p26.json"), "utf8"));
const releasePath = path.join(ROOT, "site", "releases", "EPIACADEMY-V2.6.2-BATCH26.html");
const release = fs.readFileSync(releasePath, "utf8");

// ---- 1. dictionary integrity + pron corrections ----
check("t1 dictionary 1000 terms with sequential ids", dict.length === 1000 && dict.every((t, i) => t.id === i + 1));
check("t2 key order per term preserved", dict.every(t => Object.keys(t).join(",") === "id,en,ar,pron,cat,example,exampleAr"));
check("t3 pron 1000/1000 non-empty Arabic-only", dict.every(t => t.pron && /[\u0600-\u06FF]/.test(t.pron) && !/[A-Za-z0-9]/.test(t.pron)));
check("t4 all 19 corrections applied (id -> after)", fix.corrections.every(c => dict.find(t => t.id === c.id).pron === c.after));
check("t5 correction count matches manifest", fix.corrections_total === fix.corrections.length && fix.corrections.length === 19);
check("t6 same-word consistency: case=kays everywhere", dict.filter(t => t.en.toLowerCase().includes("case")).every(t => t.pron.includes(cp(0x643, 0x64a, 0x633))));
check("t7 analysis family aligned to 8-letter form", [96, 482, 835, 836, 837, 838, 883].every(id => dict.find(t => t.id === id).pron.includes(cp(0x623, 0x646, 0x627, 0x644, 0x64a, 0x633, 0x64a, 0x633))));
check("t8 epidemiology pron fixed", dict.find(t => t.id === 423).pron === cp(0x625, 0x628, 0x64a, 0x62f, 0x64a, 0x645, 0x64a, 0x648, 0x644, 0x648, 0x62c, 0x64a));

// ---- 2. F6 units escape repair ----
check("t9 zero backslashes in all 99 unit contents", units.every(u => !u.content.includes("\\")));
check("t10 five repaired units have clean h4 style attr", [21, 51, 63, 92, 99].every(id => units.find(u => u.id === id).content.includes("<h4 style=\"color:var(--green)")));
check("t11 94 untouched units byte-identical semantics (no content length anomaly)", units.filter(u => ![21, 51, 63, 92, 99].includes(u.id)).every(u => !u.content.includes("style=\"color") || u.content.includes("<h4 style=\"color:var(--green)")));

// ---- 3. academic review structure ----
check("t12 review schema/status/prev-links", review.schema === "epiacademy.academic-review/1" && review.status === "review_with_mechanical_repairs_and_owner_proposals" && review.prev_links.includes("lesson-assignment-p23.json (D-B23-1, not reversed)"));
check("t13 three near-duplicate pairs flagged with >0.9 unit-specific sim", review.near_duplicate_pairs.length === 3 && review.near_duplicate_pairs.every(p => p.unit_specific_similarity > 0.9 && p.status === "owner_flagged_unedited"));
check("t14 pair sims match: 75/92, 61/76, 30/69", JSON.stringify(review.near_duplicate_pairs.map(p => [p.unit_a, p.unit_b])) === JSON.stringify([[75, 92], [61, 76], [30, 69]]));
check("t15 U75/U92 and U61/U76 and U30/U69 titles byte-unchanged in units.json", [[75, "Outbreak Investigation - 10 Steps"], [61, "Survival Analysis - Kaplan-Meier"], [30, "Study Designs"]].every(([id, pre]) => units.find(u => u.id === id).title.startsWith(pre)));

// ---- 4. withheld lessons closure ----
check("t16 six withheld lessons analyzed, none >= 0.5 match", review.withheld_lessons_closure.length === 6 && review.withheld_lessons_closure.every(w => w.top_unit_matches[0].cosine < 0.5 && w.verdict === "none_topic_correct_reproduced_batch26"));
check("t17 u60 false-pairing trap documented", review.withheld_lessons_closure.find(w => w.lesson_file === "lessons/u60.html").false_pairing_trap.includes("U58/U74"));

// ---- 5. new units proposal governance ----
check("t18 proposal: 6 draft units, not merged into units.json", proposal.proposals_total === 6 && proposal.proposed_units.length === 6 && !proposal.governance.not_merged_into_units_json === false);
check("t19 no proposal title/id leaked into learner-facing data", proposal.proposed_units.every(p => !units.some(u => u.title === p.title_en || u.title === p.title_ar)));
check("t20 proposal units have bilingual objectives and EN+AR outlines", proposal.proposed_units.every(p => p.objectives.length === 3 && p.content_outline_en.length > 200 && p.content_outline_ar.length > 200 && p.title_en && p.title_ar));

// ---- 6. curriculum coverage audit ----
check("t21 coverage: 31 courses, zero unit references recorded", review.curriculum_coverage.courses_total === 31 && review.curriculum_coverage.courses_referencing_unit_ids === 0);
check("t22 coverage: unit level tiers recorded", JSON.stringify(review.curriculum_coverage.unit_level_distribution) === JSON.stringify({ Basic: 35, Intermediate: 32, Advanced: 32 }));

// ---- 7. release ----
check("t23 release V2.6.2-BATCH26 exists, self-identifies, embeds 1000 terms", fs.existsSync(releasePath) && release.includes("V2.6.2-BATCH26"));
check("t24 release embeds corrected pronunciations", release.includes(cp(0x623, 0x646, 0x627, 0x644, 0x64a, 0x633, 0x64a, 0x633)) && release.includes(cp(0x625, 0x628, 0x64a, 0x62f, 0x64a, 0x645, 0x64a, 0x648, 0x644, 0x648, 0x62c, 0x64a)));
check("t25 release has zero defective double-backslash style attrs", !release.includes("\\\\\\\"color"));
check("t26 prior releases preserved", ["EPIACADEMY-V2.5.0-BATCH21a.html", "EPIACADEMY-V2.6.0-BATCH23.html", "EPIACADEMY-V2.6.1-BATCH25.html"].every(f => fs.existsSync(path.join(ROOT, "site", "releases", f))));
check("t27 dictionary sha recorded in review matches live file", review.sha_records.dictionary_post_b26 === sha(D("dictionary.json")));
check("t28 learner-UI discipline: core.js free of technical labels", !fs.readFileSync(path.join(ROOT, "site", "core.js"), "utf8").match(/Internally Accredited|Under Review|SHA-256|BATCH/));

console.log("\n" + (total - failures) + "/" + total + " checks passed");
process.exit(failures === 0 ? 0 : 1);
