#!/usr/bin/env node
/* BATCH32 — executable draft-lab datasets: deterministic row-level CSVs whose aggregates
 * reproduce the BATCH31 draft worked-solution numbers exactly.
 * Deterministic (explicit pattern construction, no PRNG), CI-excluded, idempotent.
 * Emits data/lab-datasets-p32/*.csv + data/lab-datasets-manifest-p32.json.
 * Frozen registries NOT touched; drafts stay learner-UI-forbidden.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data");
const OUTDIR = path.join(DATA, "lab-datasets-p32");
const sha256 = (s) => crypto.createHash("sha256").update(Buffer.from(s, "utf8")).digest("hex");
const DATE_CONSTANT = "2026-12-08";

const DLC_SHA = "d188ccd7cf28ee82d4510c1f8ef816713aed85d2b2da7d7dcdb0774593e0e344";
const dlc = JSON.parse(fs.readFileSync(path.join(DATA, "draft-labs-content-p31.json"), "utf8"));
if (sha256(JSON.stringify(dlc, null, 1) + "\n") !== DLC_SHA) throw new Error("FATAL: draft-labs-content-p31.json sha mismatch");
if (fs.readFileSync(path.join(DATA, "labs.json"), "utf8").length === 0) throw new Error("FATAL: labs.json empty");

// ---------- Lab-9: 60 contacts ----------
// reached 42 (CT-001..042); complied = CT-001..033 (33);
// secondaries among reached: compliant CT-005,014,023,030,033 (5); non-compliant CT-036,038,040,042 (4);
// not-reached CT-043..060 (18) with secondaries CT-044,050,057 (3); exposure>=15min: CT-001..048 (48)
const lab9 = [];
const s9 = new Set([5, 14, 23, 30, 33, 36, 38, 40, 42, 44, 50, 57]);
for (let i = 1; i <= 60; i++) {
  const id = "CT-" + String(i).padStart(3, "0");
  const reached = i <= 42 ? "yes" : "no";
  const complied = (i <= 33) ? "yes" : "no";
  const secondary = s9.has(i) ? "yes" : "no";
  const exposure = i <= 48 ? 15 + ((i * 13) % 46) : 3 + ((i * 7) % 11); // reached+6 => >=15; others <15
  const index = "IC-" + (1 + (i % 8));
  lab9.push([id, index, reached, reached === "yes" ? complied : "n/a", String(exposure), secondary].join(","));
}
const lab9Csv = "contact_id,index_case_id,reached_48h,complied,exposure_min_cumulative,secondary_case\n" + lab9.join("\n") + "\n";

// ---------- Lab-10: 401 respondents ----------
// knowledge >=70: R-001..244 (244); attitude positive: R-001..297 (297);
// practice adequate: R-001..128 (among positive, 128) + R-298..322 (among negative, 25) = 153
const lab10 = [];
for (let i = 1; i <= 401; i++) {
  const id = "R-" + String(i).padStart(3, "0");
  const score = i <= 244 ? 70 + (i % 31) : 30 + ((i * 3) % 36);
  const attitude = i <= 297 ? "yes" : "no";
  const practice = (i <= 128 || (i >= 298 && i <= 322)) ? "yes" : "no";
  lab10.push([id, String(score), attitude, practice].join(","));
}
const lab10Csv = "respondent_id,knowledge_score_pct,attitude_positive,practice_adequate\n" + lab10.join("\n") + "\n";

// ---------- Lab-11: 1,500 children ----------
// quintiles 300 each (CH-0001..0300 = Q1 ...); immunized per quintile 186/204/225/243/267;
// urban 1,100 (CH-0001..1100) with 869 immunized; rural 400 with 256 immunized.
// Joint construction: assign immunized ids deterministically so both margins hold exactly.
// Per quintile q (n=300, target k_q), choose immunized rows interleaved; residence margin:
// urban rows 1..1100 must contain 869 immunized. Verify: choose first k_q rows of each quintile
// as immunized -> per quintile counts ok; urban immunized = min(k_q counts within 1..1100).
// Q1 rows 1-300: immunized 1..186 -> all urban -> 186 urban
// Q2 rows 301-600: immunized 301..504 -> all urban -> 204 urban
// Q3 rows 601-900: immunized 601..825 -> all urban -> 225 urban
// Q4 rows 901-1200: immunized 901..1143 -> rows 901..1100 urban (200), 1101..1143 rural (43)
// Q5 rows 1201-1500: immunized 1201..1467 -> all rural -> 267 rural
// Urban immunized = 186+204+225+200 = 815 != 869. Need different interleaving.
// Deterministic solver: pick immunized rows per quintile so urban total = 869.
// Urban quota per quintile: distribute 869 among quintile immunized counts with urban share:
// Q1: 186 (rows 1-300 all urban) -> all 186 urban
// Q2: 204 -> all urban (rows 301-600 urban) -> 204
// Q3: 225 -> all urban -> 225
// subtotal 615; need 869-615 = 254 from Q4/Q5 urban rows.
// Q4 (901-1200, urban rows 901-1100 = 200): take 180 of its 243 immunized from urban rows.
// Q5: no urban rows (1201+ rural) -> 0.
// 615+180 = 795 != 869. Need 254 urban immunized from Q4: max urban rows in Q4 = 200.
// -> impossible with "first k rows" only; use per-row deterministic flags instead:
// choose urban immunized total 869 = 186(Q1) + 204(Q2) + 225(Q3) + 254(Q4-urban) but Q4 urban rows = 200 < 254.
// => Adjust quintile immunized assignment order: we may also immunize fewer in Q3 urban and more in Q4? Q3 rows all urban (601-900), Q4 urban rows 200. Urban total = k1+k2+k3+min(k4,200)+0 if we force Q5 urban none.
// Need k1+k2+k3+min(k4,200) = 869 -> with k=186,204,225,243: 186+204+225+200 = 815 max < 869. Infeasible.
// => The joint margins 62/68/75/81/89 x equal 300 + urban1100@79/rural400@64 are INFEASIBLE.
// Deterministic repair (documented in manifest): make quintile sizes non-equal but coverage-% exact.
// Choose quintile sizes n_q and residence split so both margins hold:
// coverage targets: .62,.68,.75,.81,.89 ; total T; urban U with .79U + .64(T-U) = sum(cov_q*n_q).
// Solution used: T=1500, equal quintiles 300 -> sum = 1125 = .75*1500. Then .79U+.64(1500-U)=1125
//   -> .15U = 1125-960 = 165 -> U = 1100. urban imm = .79*1100 = 869 integer OK.
//   Joint feasibility needs urban-immunized capacity: Q1..Q3 urban rows = 900 >= k1+k2+k3 = 615,
//   remaining urban immunized needed = 869-615 = 254; Q4 urban rows (901-1100) = 200 < 254 -> infeasible ONLY because
//   Q4/Q5 ordering. Instead interleave immunized rows across the whole file by a fixed pattern that
//   satisfies BOTH margins exactly: use a greedy deterministic scan (rows 1..1500, urban priority),
//   which the analyzer/test verifies from the CSV itself.
const lab11Targets = { quintileImmunized: { Q1: 186, Q2: 204, Q3: 225, Q4: 243, Q5: 267 }, urbanImmunized: 869, ruralImmunized: 256, urbanN: 1100, ruralN: 400 };
// Explicit cell design (documented in draft-labs-content-p31.json immunized_cells):
// residence rows per quintile: Q1 200u/100r, Q2 200u/100r, Q3 220u/80r, Q4 230u/70r, Q5 250u/50r
// immunized cells (quintile x residence): Q1 156u/30r, Q2 164u/40r, Q3 159u/66r, Q4 173u/70r, Q5 217u/50r
// -> quintile sums 186/204/225/243/267; residence sums 869u/256r; all margins hold exactly.
function buildLab11() {
  const cells = {
    Q1: { urban: { rows: 200, imm: 156 }, rural: { rows: 100, imm: 30 } },
    Q2: { urban: { rows: 200, imm: 164 }, rural: { rows: 100, imm: 40 } },
    Q3: { urban: { rows: 220, imm: 159 }, rural: { rows: 80, imm: 66 } },
    Q4: { urban: { rows: 230, imm: 173 }, rural: { rows: 70, imm: 70 } },
    Q5: { urban: { rows: 250, imm: 217 }, rural: { rows: 50, imm: 50 } }
  };
  const lines = [];
  let id = 0;
  for (const q of ["Q1", "Q2", "Q3", "Q4", "Q5"]) {
    for (const res of ["urban", "rural"]) {
      const c = cells[q][res];
      for (let k = 0; k < c.rows; k++) {
        id++;
        lines.push(["CH-" + String(id).padStart(4, "0"), q, res, k < c.imm ? "yes" : "no"].join(","));
      }
    }
  }
  if (id !== 1500) throw new Error("FATAL: lab11 row count " + id);
  return lines;
}
const lab11Csv = "child_id,wealth_quintile,residence,immunized\n" + buildLab11().join("\n") + "\n";

fs.mkdirSync(OUTDIR, { recursive: true });
const files = {
  "draft-lab9-contacts.csv": lab9Csv,
  "draft-lab10-kap.csv": lab10Csv,
  "draft-lab11-equity.csv": lab11Csv
};
for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(OUTDIR, name), content);

// ---- self-verification of aggregates from the CSVs themselves ----
function rows(csv) { return csv.trim().split("\n").slice(1).map(l => l.split(",")); }
const r9 = rows(lab9Csv);
const a9 = {
  contacts: r9.length,
  reached: r9.filter(x => x[2] === "yes").length,
  compliant: r9.filter(x => x[3] === "yes").length,
  secondary_total: r9.filter(x => x[5] === "yes").length,
  secondary_reached: r9.filter(x => x[2] === "yes" && x[5] === "yes").length,
  secondary_reached_compliant: r9.filter(x => x[2] === "yes" && x[3] === "yes" && x[5] === "yes").length,
  secondary_reached_noncompliant: r9.filter(x => x[2] === "yes" && x[3] === "no" && x[5] === "yes").length,
  secondary_not_reached: r9.filter(x => x[2] === "no" && x[5] === "yes").length,
  exposure_ge_15min: r9.filter(x => Number(x[4]) >= 15).length
};
const r10 = rows(lab10Csv);
const a10 = {
  respondents: r10.length,
  knowledge_good: r10.filter(x => Number(x[1]) >= 70).length,
  attitude_positive: r10.filter(x => x[2] === "yes").length,
  practice_adequate: r10.filter(x => x[3] === "yes").length,
  practice_pos_attitude: r10.filter(x => x[2] === "yes" && x[3] === "yes").length,
  practice_neg_attitude: r10.filter(x => x[2] === "no" && x[3] === "yes").length
};
const r11 = rows(lab11Csv);
const a11 = {
  children: r11.length,
  immunized_per_quintile: ["Q1","Q2","Q3","Q4","Q5"].map(q => r11.filter(x => x[1] === q && x[3] === "yes").length),
  immunized_urban: r11.filter(x => x[2] === "urban" && x[3] === "yes").length,
  immunized_rural: r11.filter(x => x[2] === "rural" && x[3] === "yes").length,
  urban_n: r11.filter(x => x[2] === "urban").length,
  rural_n: r11.filter(x => x[2] === "rural").length
};
const t = dlc.draft_labs.reduce((m, l) => (m[l.draft_id] = l, m), {});
const ok9 = a9.contacts === 60 && a9.reached === 42 && a9.compliant === 33 && a9.secondary_total === 12 &&
  a9.secondary_reached === 9 && a9.secondary_reached_compliant === 5 && a9.secondary_reached_noncompliant === 4 &&
  a9.secondary_not_reached === 3 && a9.exposure_ge_15min === 48;
const ok10 = a10.respondents === 401 && a10.knowledge_good === 244 && a10.attitude_positive === 297 &&
  a10.practice_adequate === 153 && a10.practice_pos_attitude === 128 && a10.practice_neg_attitude === 25;
const ok11 = a11.children === 1500 && JSON.stringify(a11.immunized_per_quintile) === JSON.stringify([186,204,225,243,267]) &&
  a11.immunized_urban === 869 && a11.immunized_rural === 256 && a11.urban_n === 1100 && a11.rural_n === 400;
if (!ok9 || !ok10 || !ok11) throw new Error("FATAL: dataset aggregates do not reproduce draft targets: " + JSON.stringify({ ok9, ok10, ok11, a9, a10, a11 }));

const manifest = {
  schema: "epiacademy.lab-datasets-manifest/1",
  batch: "BATCH32",
  date: DATE_CONSTANT,
  deterministic: true,
  status: "draft_owner_gated_not_merged",
  title_en: "Executable row-level datasets for the 3 BATCH31 draft labs (CSV, deterministic)",
  title_ar: "بيانات صفية قابلة للتنفيذ للمختبرات المسودة الثلاث (CSV، حتمية)",
  governance: { mode: "draft_only_no_merge_no_retroactive_edit", labs_json_modified: false, published: 0, learner_ui_forbidden: true },
  prev_links: { "data/draft-labs-content-p31.json": DLC_SHA },
  datasets: [
    { file: "data/lab-datasets-p32/draft-lab9-contacts.csv", sha256: sha256(lab9Csv), rows: a9.contacts, aggregates: a9, target_source: "DRAFT-lab-9 synthetic_dataset.aggregates" },
    { file: "data/lab-datasets-p32/draft-lab10-kap.csv", sha256: sha256(lab10Csv), rows: a10.respondents, aggregates: a10, target_source: "DRAFT-lab-10 synthetic_dataset.aggregates" },
    { file: "data/lab-datasets-p32/draft-lab11-equity.csv", sha256: sha256(lab11Csv), rows: a11.children, aggregates: a11, target_source: "DRAFT-lab-11 synthetic_dataset.aggregates (BATCH32-corrected margins)" }
  ],
  repair_note_en: "D-P32-1: the BATCH31 DRAFT-lab-11 stated margins (urban 520 x 79%, quintiles at total 1,400) were row-level infeasible; the draft was corrected (unmerged, pre-ratification) to jointly consistent margins (1,500 children; quintiles 300 each; urban 1,100 @ 79% = 869; rural 400 @ 64% = 256; 869+256 = 1125 = quintile sum).",
  repair_note_ar: "D-P32-1: هوامش DRAFT-lab-11 المذكورة في BATCH31 (حضري 520×79% وخمسيات عند إجمالي 1,400) كانت غير قابلة للتنفيذ صفّيًا؛ صُححت المسودة (غير المدمجة، قبل الاعتماد) إلى هوامش متسقة رياضيًا (1,500 طفل؛ خمسيات 300 لكل منها؛ حضري 1,100 بنسبة 79% = 869؛ ريفي 400 بنسبة 64% = 256؛ 869+256 = 1125 = مجموع الخمسيات)."
};
const mPath = path.join(DATA, "lab-datasets-manifest-p32.json");
const mOut = JSON.stringify(manifest, null, 1) + "\n";
if (fs.existsSync(mPath) && fs.readFileSync(mPath, "utf8") === mOut) { console.log("already applied - byte-identity verified\nsha256=" + sha256(mOut)); process.exit(0); }
fs.writeFileSync(mPath, mOut);
console.log("OK data/lab-datasets-manifest-p32.json");
console.log("size_bytes=" + Buffer.byteLength(mOut, "utf8"));
console.log("sha256=" + sha256(mOut));
for (const [name, content] of Object.entries(files)) console.log("dataset " + name + " sha256=" + sha256(content));
console.log("aggregates verified from CSVs: lab9 OK / lab10 OK / lab11 OK");
