// BATCH27 — depth audit generator (deterministic, CI-safe, derived data layer)
// Derives the scientific-expansion depth audit for all 99 units from live units.json.
// Governance: derived audit only — modifies nothing; units.json must still be at its
// BATCH27 prestate (sha pinned below) when this runs.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data");
function sha256(buf){ return crypto.createHash("sha256").update(buf).digest("hex"); }
function fatal(msg){ console.error("FATAL: " + msg); process.exit(1); }
const DATE_CONSTANT = "2026-12-08";
const UNITS_PRE_SHA = "c2e8718eb3e62cdd93a3c5129a9b30a0046e0c12dd7e9b1836cf7b6f2939f5e4";
const DEPTH_CONTENT_FILE = "units-depth-content-p27.json";
const DEPTH_CONTENT_IDS = [64,65,66,67,68,70,71,72,73,74,76,78];

const units = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"));
const unitsRaw = fs.readFileSync(path.join(DATA, "units.json"), "utf8");
const unitsPre = sha256(unitsRaw);
if (unitsPre !== UNITS_PRE_SHA) fatal("units.json prestate sha mismatch: got " + unitsPre + " expected " + UNITS_PRE_SHA + " (run BEFORE the depth merge generator)");
if (units.length !== 99) fatal("expected 99 units, got " + units.length);

const depthContent = JSON.parse(fs.readFileSync(path.join(DATA, DEPTH_CONTENT_FILE), "utf8"));
const depthContentRaw = fs.readFileSync(path.join(DATA, DEPTH_CONTENT_FILE), "utf8");
const depthContentSha = sha256(depthContentRaw);
if (!Array.isArray(depthContent.units) || depthContent.units.length !== 12) fatal("depth content file must carry exactly 12 units");
const trancheIds = depthContent.units.map(u => u.id).sort((a,b)=>a-b);
if (JSON.stringify(trancheIds) !== JSON.stringify(DEPTH_CONTENT_IDS)) fatal("depth content tranche ids mismatch: " + JSON.stringify(trancheIds));
for (const t of depthContent.units){
  if (!t.block_html || t.block_html.indexOf("Topic Depth") < 0) fatal("depth block for unit " + t.id + " missing Topic Depth marker");
  if (/BATCH|SHA-256|Internally Accredited|Under Review/.test(t.block_html)) fatal("technical label in depth block for unit " + t.id);
  if (t.block_html.indexOf("\\\\") >= 0) fatal("backslash defect in depth block for unit " + t.id);
}

// ---- metric (documented convention) ----
// SE region = content from first "Scientific Expansion" up to the next <h4 tag.
// Normalize: strip tags, collapse whitespace, remove unit title EN/AR halves, re-collapse.
function seRegion(content){
  const i = content.indexOf("Scientific Expansion");
  if (i < 0) return null;
  const rest = content.slice(i);
  const h4 = rest.indexOf("<h4", rest.indexOf(">") + 1);
  return h4 < 0 ? rest : rest.slice(0, h4);
}
function stripTags(s){ return s.replace(/<[^>]*>/g, " "); }
function norm(s){ return s.replace(/\s+/g, " ").trim(); }
function normalizedSE(unit){
  const r = seRegion(unit.content);
  if (r === null) return null;
  let n = norm(stripTags(r));
  for (const half of unit.title.split("/")) n = n.split(norm(half)).join("");
  return norm(n);
}

// ---- group computation ----
const noSE = [];
const groups = {}; // normalized -> ids
for (const u of units){
  const n = normalizedSE(u);
  if (n === null){ noSE.push(u.id); continue; }
  (groups[n] = groups[n] || []).push(u.id);
}
if (noSE.length !== 0) fatal("units without Scientific Expansion region: " + noSE.join(","));
const keys = Object.keys(groups);
if (keys.length !== 7) fatal("expected exactly 7 distinct normalized SE strings, got " + keys.length);
const byId = {}; for (const u of units) byId[u.id] = u;
const sized = keys.map(k => ({ key: k, ids: groups[k].slice().sort((a,b)=>a-b) }));
sized.sort((a,b)=>b.ids.length - a.ids.length || a.ids[0] - b.ids[0]);

// generic skeletons: the two 32-unit groups
const genericGroups = sized.filter(g => g.ids.length === 32);
if (genericGroups.length !== 2) fatal("expected exactly 2 generic 32-unit skeleton groups, got " + genericGroups.length);
const [interG, advG] = genericGroups;
for (const id of interG.ids){ if (byId[id].level !== "Intermediate") fatal("generic Intermediate skeleton contains non-Intermediate unit " + id); }
for (const id of advG.ids){ if (byId[id].level !== "Advanced") fatal("generic Advanced skeleton contains non-Advanced unit " + id); }
if (interG.key === advG.key) fatal("the two generic skeletons must be distinct");
const genericIds = interG.ids.concat(advG.ids).sort((a,b)=>a-b);
if (genericIds.length !== 64) fatal("generic union must be 64 units, got " + genericIds.length);

// substantive groups: the five remaining groups
const subGroups = sized.filter(g => g.ids.length !== 32);
if (subGroups.length !== 5) fatal("expected exactly 5 substantive groups, got " + subGroups.length);
const subSizes = subGroups.map(g => g.ids.length).sort((a,b)=>b-a);
if (JSON.stringify(subSizes) !== JSON.stringify([8,8,7,6,6])) fatal("substantive group sizes must be [8,8,7,6,6], got " + JSON.stringify(subSizes));
const EXPECTED_SUB = [[1,8],[82,89],[28,34],[46,51],[64,69]];
for (let i=0;i<5;i++){
  const ids = subGroups[i].ids;
  const [lo,hi] = EXPECTED_SUB[i];
  const contig = []; for (let x=lo;x<=hi;x++) contig.push(x);
  if (JSON.stringify(ids) !== JSON.stringify(contig)) fatal("substantive group " + i + " ids mismatch: got " + ids.join(",") + " expected " + contig.join(","));
  for (const id of ids){ if (byId[id].level !== "Basic") fatal("substantive group unit " + id + " must be Basic level"); }
}
const subIds = subGroups.flatMap(g => g.ids).sort((a,b)=>a-b);
if (subIds.length !== 35) fatal("substantive union must be 35 units, got " + subIds.length);
const all = genericIds.concat(subIds);
if (all.length !== 99 || new Set(all).size !== 99) fatal("generic + substantive must partition all 99 units");

// substantive group labels by category (each group is one contiguous category block)
const SUB_LABELS = { 1: "public_health_basic", 82: "surveillance_outbreak_basic", 28: "research_methodology_basic", 46: "biostatistics_basic", 64: "epidemiology_basic" };
for (const g of subGroups){
  const cats = new Set(g.ids.map(id => byId[id].category));
  if (cats.size !== 1) fatal("substantive group starting " + g.ids[0] + " spans multiple categories");
  g.label = SUB_LABELS[g.ids[0]];
  if (!g.label) fatal("no label for substantive group starting " + g.ids[0]);
}

// ---- Lahj cholera worked example markers ----
function skeletonOf(id){ return seRegion(byId[id].content); }
const lahlMarkers = ["209.1", "1.56", "0.87", "Lahj"];
const interSkel = skeletonOf(interG.ids[0]);
const advSkel = skeletonOf(advG.ids[0]);
const interMarkers = lahlMarkers.map(m => ({ marker: m, present: interSkel.indexOf(m) >= 0 }));
const advMarkers = lahlMarkers.map(m => ({ marker: m, present: advSkel.indexOf(m) >= 0 }));
if (!interMarkers.every(m => m.present)) fatal("Intermediate generic skeleton must embed the full Lahj example (AR 209.1 / RR 1.56 / CFR 0.87%)");
// Advanced skeleton embeds the Lahj SETTING with different figures (decision/policy variant):
const advSpecificMarkers = ["Lahj", "879", "13.7%"];
if (!advSpecificMarkers.every(m => advSkel.indexOf(m) >= 0)) fatal("Advanced generic skeleton must embed the Lahj decision/policy variant (lab Culture 879 / 13.7% capacity gap)");
for (const id of advG.ids){ const s = skeletonOf(id); if (s.indexOf("Lahj") < 0 || s.indexOf("879") < 0 || s.indexOf("13.7%") < 0) fatal("generic Advanced unit " + id + " lacks the shared Lahj variant markers"); }
for (const id of interG.ids){ const s = skeletonOf(id); if (s.indexOf("209.1") < 0 || s.indexOf("1.56") < 0 || s.indexOf("0.87") < 0) fatal("generic Intermediate unit " + id + " lacks the shared Lahj numbers"); }

// ---- misalignment finding: U52 (T-test) carries a cholera outbreak worked example ----
const u52 = byId[52];
if (!u52 || u52.title.indexOf("T-test") < 0) fatal("U52 must be the T-test unit for the misalignment finding");
if (!interG.ids.includes(52)) fatal("U52 must belong to the generic Intermediate skeleton group");
const u52HasCholera = skeletonOf(52).indexOf("Lahj") >= 0 && skeletonOf(52).indexOf("1.56") >= 0;
if (!u52HasCholera) fatal("U52 SE region must embed the cholera worked example (misalignment evidence)");

// ---- tranche / remaining ----
// Tranche composition (verified live, honest recount): NOT all 12 tranche units are generic.
// 5 are generic-Intermediate (70-74), 2 are generic-Advanced (76,78), and 5 are Basic units that
// already carry SUBSTANTIVE category-level blocks (64-68) receiving an additional topic-specific
// depth enhancement. Generic units actually developed: 7; remaining generic pending: 57.
const trancheInter = DEPTH_CONTENT_IDS.filter(id => interG.ids.includes(id));
const trancheAdv = DEPTH_CONTENT_IDS.filter(id => advG.ids.includes(id));
const trancheSub = DEPTH_CONTENT_IDS.filter(id => subIds.includes(id));
if (trancheInter.length !== 5 || trancheAdv.length !== 2 || trancheSub.length !== 5)
  fatal("tranche composition must be 5 generic-Intermediate + 2 generic-Advanced + 5 substantive-Basic, got " + trancheInter.length + "/" + trancheAdv.length + "/" + trancheSub.length);
if (trancheInter.join(",") !== "70,71,72,73,74") fatal("tranche generic-Intermediate ids mismatch: " + trancheInter.join(","));
if (trancheAdv.join(",") !== "76,78") fatal("tranche generic-Advanced ids mismatch: " + trancheAdv.join(","));
if (trancheSub.join(",") !== "64,65,66,67,68") fatal("tranche substantive-Basic ids mismatch: " + trancheSub.join(","));
const remaining = genericIds.filter(id => !DEPTH_CONTENT_IDS.includes(id));
if (remaining.length !== 57) fatal("remaining generic units must be 57, got " + remaining.length);

// ---- level-appropriate depth policy ----
const DEPTH_POLICY = {
  Basic: {
    requirement_en: "Concept definition plus at least one contextual example; a category-level worked example is acceptable at this tier.",
    requirement_ar: "تعريف المفهوم مع مثال سياقي واحد على الأقل؛ يُقبل مثال عمل على مستوى الفئة في هذا المستوى.",
    substantive_group_verdict: "meets_basic_policy_via_category_level_examples"
  },
  Intermediate: {
    requirement_en: "A topic-specific worked example with numbers belonging to the unit's own subject (e.g. a T-test unit must work a T-test example, not a cholera outbreak example).",
    requirement_ar: "مثال عمل خاص بموضوع الوحدة بأرقام تنتمي إلى موضوعها (وحدة اختبار T يجب أن تعرض مثال اختبار T لا مثال فاشية كوليرا).",
    generic_group_verdict: "fails_intermediate_policy"
  },
  Advanced: {
    requirement_en: "Topic-specific worked example plus method critique, assumptions, limitations, and an advanced application (e.g. effect modification, sensitivity analysis).",
    requirement_ar: "مثال عمل خاص بالموضوع مع نقد منهجي وافتراضات وحدود وتطبيق متقدم (مثل تعديل الأثر وتحليل الحساسية).",
    generic_group_verdict: "fails_advanced_policy"
  }
};

// ---- per-unit audit records ----
function groupLabelOf(id){
  if (interG.ids.includes(id)) return "generic_intermediate_skeleton";
  if (advG.ids.includes(id)) return "generic_advanced_skeleton";
  for (const g of subGroups){ if (g.ids.includes(id)) return g.label; }
  return null;
}
const perUnit = units.map(u => {
  const g = groupLabelOf(u.id);
  const isGeneric = g === "generic_intermediate_skeleton" || g === "generic_advanced_skeleton";
  const developed = DEPTH_CONTENT_IDS.includes(u.id);
  let depthStatus;
  if (!isGeneric) depthStatus = developed
    ? "substantive_category_level_block_topic_specific_depth_enhancement_authored_batch27_pending_merge"
    : "substantive_category_level_block_meets_basic_policy";
  else if (developed) depthStatus = "generic_templated_block_topic_specific_depth_authored_batch27_pending_merge";
  else depthStatus = "generic_templated_block_depth_deficit_documented_pending_authoring";
  const deficit = isGeneric ? (u.level === "Intermediate" ? DEPTH_POLICY.Intermediate.requirement_en : DEPTH_POLICY.Advanced.requirement_en) : null;
  return { id: u.id, title: u.title, level: u.level, category: u.category, se_group: g, depth_status: depthStatus, depth_deficit_en: deficit, developed_in_batch27: developed };
});
if (perUnit.length !== 99) fatal("per-unit audit must cover 99 units");
const developedCount = perUnit.filter(p => p.developed_in_batch27).length;
if (developedCount !== 12) fatal("per-unit audit must mark exactly 12 developed units");
const pendingAuthoring = perUnit.filter(p => p.depth_status === "generic_templated_block_depth_deficit_documented_pending_authoring").length;
if (pendingAuthoring !== 57) fatal("per-unit audit must mark exactly 57 pending-authoring generic units");

// ---- honest discrepancy disclosures ----
const DISCREPANCIES = [
  {
    id: "D-P27-1",
    topic_en: "p26 report counted 34 substantive / 65 generic; live recount with the documented metric yields 35 / 64.",
    topic_ar: "سجّل تقرير p26 عدد 34 وحدة ذات توسع علمي و65 وبدونه؛ إعادة العد الحية بالمقياس الموثّق تعطي 35 / 64.",
    resolution: "live_recount_authoritative_35_64",
    note_en: "The p26 figure came from an ad-hoc count before the SE-region metric was frozen. This audit is the authoritative derived record: 35 substantive (category-level Basic groups) / 64 generic (2 level-skeletons).",
    note_ar: "جاء رقم p26 من عدٍّ غير مقنن قبل تثبيت مقياس منطقة التوسع العلمي. هذا التدقيق هو السجل الاشتقاقي المعتمد: 35 وحدة جوهرية (مجموعات أساسية على مستوى الفئة) / 64 وحدة قالبية (هيكلان حسب المستوى)."
  },
  {
    id: "D-P27-2",
    topic_en: "Earlier BATCH27 working note recorded the 35 substantive units as 6 groups (8/8/6/6/6/1) with U32 fully unique; the documented title-half-strip metric yields 5 groups (8/8/7/6/6) with U32 collapsing into the {28..34} Research-Methodology-Basic skeleton.",
    topic_ar: "سجّلت مذكرة عمل سابقة في BATCH27 أن الوحدات الـ35 تشكّل 6 مجموعات (8/8/6/6/6/1) وأن U32 فريدة تمامًا؛ المقياس الموثّق (إزالة نصفي العنوان) يعطي 5 مجموعات (8/8/7/6/6) حيث تنضوي U32 ضمن هيكل مناهج البحث الأساسي {28..34}.",
    resolution: "documented_metric_live_recount_authoritative_5_groups",
    note_en: "Verified live: after stripping the unit title halves and normalizing, U32's SE region is byte-identical to U28's (length 1297 chars). U32 (Sample Size) therefore shares the category-level worked example of units 28-31/33/34 rather than being fully unique. No audit conclusion changes: the substantive blocks remain category-level skeletons appropriate to Basic level, and U52 remains the topic-misalignment exemplar.",
    note_ar: "تحقّق حي: بعد إزالة نصفي عنوان الوحدة والتطبيع، منطقة التوسع في U32 مطابقة بايت-بايت لمنطقة U28 (بطول 1297 حرفًا). وبذلك تتشارك U32 (حجم العينة) مثال العمل على مستوى الفئة مع الوحدات 28-31/33/34 بدل أن تكون فريدة تمامًا. لا تتغير أي نتيجة جوهرية: تبقى الكتل الجوهرية هياكل على مستوى الفئة مناسبة للمستوى الأساسي، وتبقى U52 نموذج عدم التوافق الموضوعي."
  },
  {
    id: "D-P27-3",
    topic_en: "Earlier BATCH27 working note assumed all 12 tranche units belong to the 64 generic set and projected 52 remaining pending units; live classification shows 7 generic (70-74 Intermediate, 76/78 Advanced) + 5 substantive-Basic enhancements (64-68), leaving 57 generic units pending.",
    topic_ar: "افترضت مذكرة عمل سابقة في BATCH27 أن وحدات الدفعة الاثنتي عشرة كلها ضمن المجموعة القالبية الـ64 وأسقطت أن المتبقي 52؛ التصنيف الحي يُظهر 7 قالبية (70-74 وسطى، 76/78 متقدمة) + 5 تعميق لوحدات أساسية جوهرية (64-68)، فيتبقى 57 وحدة قالبية.",
    resolution: "live_classification_authoritative_57_remaining",
    note_en: "No content or governance impact: the same 12 blocks are authored either way; only the deficit accounting is corrected. 57 generic-skeleton units remain documented for future owner-authorized tranches.",
    note_ar: "لا أثر على المحتوى أو الحاكمية: الكتل الاثنتا عشرة نفسها مؤلَّفة في الحالتين؛ التصحيح يمس محاسبة العجز فقط. تبقى 57 وحدة قالبية موثقة لدفعات مستقبلية بإذن المالك."
  }
];

// ---- output document ----
const doc = {
  schema: "epiacademy.depth-audit/1",
  batch: "BATCH27",
  generated_by: "tools/gen_depth_audit_p27.js",
  deterministic: true,
  date_constant: DATE_CONSTANT,
  status: "derived_depth_audit_data_layer_only_no_content_modified_by_this_generator",
  governance: {
    units_json_read_only_here: true,
    units_json_prestate_pinned: UNITS_PRE_SHA,
    no_unit_identity_change: true,
    no_content_edited_by_this_generator: true,
    learner_ui_untouched: true,
    no_retroactive_edit: true,
    developed_tranche_merge: "separate append-only generator tools/gen_units_depth_p27.js runs after this audit"
  },
  metric: {
    name: "scientific-expansion region normalization",
    definition_en: "SE region = content from the first occurrence of 'Scientific Expansion' up to the next <h4 tag; normalize by stripping HTML tags, collapsing whitespace, removing the unit title EN and AR halves, and re-collapsing whitespace; then count distinct normalized strings.",
    definition_ar: "منطقة التوسع العلمي = المحتوى من أول ورود 'Scientific Expansion' حتى وسم <h4 التالي؛ تُطبَّع بإزالة وسوم HTML ودمج المسافات وحذف نصفي عنوان الوحدة (EN وAR) ثم إعادة دمج المسافات؛ ثم تُحصى السلاسل المطبَّعة المختلفة.",
    baseline_note: "normalized strings are exact-equality grouped (no cosine); this is a stricter, fully deterministic criterion than the p26 duplication metric"
  },
  summary: {
    units_total: 99,
    units_with_se_region: 99,
    distinct_normalized_se_strings: keys.length,
    substantive_units: 35,
    generic_units: 64,
    generic_skeletons: 2,
    generic_intermediate_units: 32,
    generic_advanced_units: 32,
    substantive_group_sizes: subSizes,
    substantive_groups: 5,
    developed_tranche_batch27: 12,
    developed_tranche_generic_units: 7,
    developed_tranche_substantive_enhanced_units: 5,
    remaining_generic_pending_authoring: 57
  },
  generic_skeletons: [
    {
      label: "generic_intermediate_skeleton",
      level: "Intermediate",
      units: interG.ids,
      unit_count: interG.ids.length,
      embedded_worked_example: "Lahj cholera outbreak (AR 209.1 per 100,000, RR 1.56, CFR 0.87%) repeated verbatim in all 32 units regardless of topic (T-test, ANOVA, sensitivity/specificity, incidence/prevalence, surveillance...)",
      embedded_example_markers: interMarkers,
      depth_policy_verdict: DEPTH_POLICY.Intermediate.generic_group_verdict
    },
    {
      label: "generic_advanced_skeleton",
      level: "Advanced",
      units: advG.ids,
      unit_count: advG.ids.length,
      embedded_worked_example: "Lahj-setting decision/policy variant (same governorate, different figures: lab Culture 879 = 13.7% capacity gap; GRADE/NNT/cost-effectiveness framing) repeated in all 32 units regardless of topic (logistic regression, survival analysis, RERI, confounding...) — notably the Intermediate skeleton's cholera numbers (AR 209.1 / RR 1.56 / CFR 0.87%) are ABSENT here, confirming two distinct templates",
      embedded_example_markers: advMarkers,
      depth_policy_verdict: DEPTH_POLICY.Advanced.generic_group_verdict
    }
  ],
  substantive_groups: subGroups.map(g => ({
    label: g.label,
    level: "Basic",
    units: g.ids,
    unit_count: g.ids.length,
    category: byId[g.ids[0]].category,
    verdict: DEPTH_POLICY.Basic.substantive_group_verdict
  })),
  misalignment_exemplar: {
    unit_id: 52,
    title: u52.title,
    level: u52.level,
    finding_en: "U52 is a T-test unit, yet its entire scientific-expansion region works the Lahj CHOLERA OUTBREAK example (RR 1.56) — a topic-misaligned templated example, not T-test mathematics. The same example appears in 32 Intermediate units spanning biostatistics, epidemiology, public health, research methodology and surveillance topics.",
    finding_ar: "U52 وحدة اختبار T، ومع ذلك تعمل منطقة توسعها العلمية بأكملها على مثال فاشية الكوليرا في لحج (RR 1.56) — مثال قالبية غير متوافق مع الموضوع وليس رياضيات اختبار T. ويتكرر المثال نفسه في 32 وحدة وسيطة تغطي الإحياء الإحصائي والوبائيات والصحة العامة ومناهج البحث والترصد.",
    evidence: { in_generic_intermediate_group: true, lahl_example_in_se_region: u52HasCholera, lahj_mentioned: true, rr_1_56_mentioned: true }
  },
  depth_policy: DEPTH_POLICY,
  developed_tranche: {
    source_file: "data/" + DEPTH_CONTENT_FILE,
    source_file_sha256: depthContentSha,
    units: trancheIds,
    unit_count: trancheIds.length,
    composition: {
      generic_intermediate: trancheInter,
      generic_advanced: trancheAdv,
      substantive_basic_enhanced: trancheSub
    },
    status: "authored_topic_specific_bilingual_depth_blocks_pending_append_only_merge_into_units_json",
    note_en: "Each block is a genuine topic-specific worked example with numerically verified calculations in EN+AR, authored to the level-appropriate depth policy. Composition: 7 generic-skeleton units (5 Intermediate + 2 Advanced) whose deficit is remediated, plus 5 Basic units (64-68) that already carry substantive category-level blocks and receive an additional topic-specific depth enhancement. Merged append-only (existing content preserved, nothing deleted or replaced).",
    note_ar: "كل كتلة مثال عمل خاص بموضوع الوحدة بحسابات متحقق رقميًا بلغتين EN+AR، كُتبت وفق سياسة العمق المناسبة للمستوى. التركيبة: 7 وحدات بهياكل قالبية (5 وسطى + 2 متقدمة) يُعالَج عجزها، و5 وحدات أساسية (64-68) تحمل أصلًا كتلًا جوهرية على مستوى الفئة وتتلقى تعميقًا إضافيًا خاصًا بالموضوع. تُدمج إلحاقًا فقط (يُحتفظ بالمحتوى القائم دون حذف أو استبدال)."
  },
  remaining_pending_authoring: {
    units: remaining,
    unit_count: remaining.length,
    status: "depth_deficit_documented_pending_owner_authorized_authoring_in_future_tranches",
    note_en: "57 generic-skeleton units remain pending topic-specific depth authoring (tranche 1 covered 7 of the 64 generic units; the other 5 tranche units were substantive-Basic enhancements); no filler text added to inflate size.",
    note_ar: "تبقى 57 وحدة بهياكل قالبية في انتظار تأليف عمق خاص بالموضوع (غطّت الدفعة الأولى 7 من أصل 64 وحدة قالبية؛ الوحدات الخمس الأخرى في الدفعة كانت تعميقًا لوحدات أساسية جوهرية)؛ لم تُضف نصوص شكلية لزيادة الحجم."
  },
  per_unit_audit: perUnit,
  discrepancy_disclosures: DISCREPANCIES,
  prev_links: {
    units_json_prestate_sha256: UNITS_PRE_SHA,
    academic_review_p26: "data/academic-review-p26.json",
    course_unit_map_p27: "data/course-unit-map-p27.json",
    new_units_development_p27: "data/new-units-development-p27.json"
  },
  sha_records: {
    units_json_prestate_sha256: unitsPre,
    units_depth_content_p27_sha256: depthContentSha
  }
};
const OUT = path.join(DATA, "depth-audit-p27.json");
const out = JSON.stringify(doc, null, 1) + "\n";
fs.writeFileSync(OUT, out);
console.log("wrote data/depth-audit-p27.json");
console.log("sha256: " + sha256(out));
console.log("summary: " + JSON.stringify(doc.summary));
