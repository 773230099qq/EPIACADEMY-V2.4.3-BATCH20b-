"use strict";
// Authored bilingual content for the Professional Track units (p36).
// Established under the owner's full authorization with the five academic levels as top priority.
// No technical labels anywhere in this content (learner-safe by design).
var P36 = {
  "PU-36-1": {
    unit_id: "PU-36-1",
    title_en: "Leading Field Epidemiology Teams and Situation Reporting",
    title_ar: "قيادة فرق الوبائيات الميدانية والتقارير الظرفية",
    category: "Public Health",
    level: "Professional",
    target_courses: ["P-401"],
    prerequisites_unit_ids: [73, 92],
    prerequisites_rationale_en: "Incidence and prevalence (U73) supply the attack-rate arithmetic used in every situation report; outbreak investigation (U92) supplies the field context the team leader must direct.",
    prerequisites_rationale_ar: "الوحدة 73 (الحدوث والانتشار) توفر حسابية معدل الهجوم المستخدمة في كل تقرير ظرفي؛ والوحدة 92 (تحقيق الفاشية) توفر السياق الميداني الذي يوجهه قائد الفريق.",
    objectives: [
      "Lead a field team through a structured outbreak response, assigning roles and setting reporting rhythms / قيادة فريق ميداني عبر استجابة منظمة للفاشية مع توزيع الأدوار وضبط إيقاع التقارير",
      "Write a concise situation report (SitRep) whose numbers are internally consistent and decision-ready / كتابة تقرير ظرفي موجز أرقامه متسقة داخليًا وجاهزة لاتخاذ القرار",
      "Convert attack-rate comparisons between wards or villages into an explicit escalation decision / تحويل مقارنات معدل الهجوم بين الأحياء أو القرى إلى قرار تصعيد صريح"
    ],
    content: `<p><b>EN: The professional epidemiologist is judged less by personal analyses and more by the decisions the whole team produces. Leading a field response means designing the case definition workflow, assigning investigation lines, and fixing a reporting rhythm: what is counted, by whom, verified how, and released when. A situation report is not a data dump; it is an argument built from a handful of numbers — population at risk, cases by place and time, attack rates by subgroup, and the two or three actions taken since the last report.</b></p>
<p><b>AR: يُقاس أداء الوبائيّ المهني بأقل من تحليلاته الشخصية وبأكثر من القرارات التي يُنتجها الفريق كامل. قيادة الاستجابة الميدانية تعني تصميم سير عمل تعريف الحالة، وتوزيع خطوط التحقيق، وضبط إيقاع التقارير: ماذا يُعَدّ، ومن يعده، وكيف يُتحقق منه، ومتى يُنشر. والتقرير الظرفي ليس مكب بيانات؛ بل حجة مبنية من حِفنة أرقام: المعرضون للخطر، والحالات بالمكان والزمان، ومعدلات الهجوم حسب الفئات، والإجراءين أو الثلاثة المتخذة منذ التقرير السابق.</b></p>
<p><b>EN: Numbers in a SitRep must be traceable. Each attack rate should carry its own denominator, and every comparison should state what would change the decision. Leaders also manage uncertainty out loud: counts lag onset, denominators drift, and a rising rate can reflect better detection rather than worse transmission. Saying which artefacts are plausible — and which are ruled out — is what makes a professional report trustworthy.</b></p>
<p><b>AR: يجب أن تكون الأرقام في التقرير الظرفي قابلة للتتبع. كل معدل هجوم يحمل مقامه الخاص، وكل مقارنة تذكر ما الذي سيغيّر القرار. ويدير القادة عدم اليقين بصوت مسموع: العدّادات تتأخر عن بدء الأعراض، والمقامات تنزاح، وارتفاع المعدل قد يعني تحسّن الكشف لا تفاقم الانتقال. ذكر أيّ التشوهات محتمل وأيّها مستبعد هو ما يجعل التقرير المهني موثوقًا.</b></p>
<h4 style="color:var(--green);margin:12px 0 4px;">🔬 Scientific Expansion — from counts to command decisions</h4>
<p><b>EN: The escalation logic is comparative, not absolute. A single attack rate means little; the ratio between subgroups locates the transmission advantage and therefore the intervention target. When ward B's rate is nearly three times ward A's, resources move to B not because 16% is high in the abstract but because the contrast localizes the driver — a contaminated point source, a closed setting, or a missed vulnerable group. The professional habit is to pair every rate with its comparison, every comparison with a decision threshold, and every decision with a review date.</b></p>
<p><b>AR: منطق التصعيد مقارَن لا مطلق. معدل هجوم واحد لا يعني شيئًا؛ النسبة بين الفئات هي التي تحدّد موقع ميزة الانتقال، وبالتالي هدف التدخل. حين يكون معدل الحيّ (ب) نحو ثلاثة أمثال الحيّ (أ)، تنقل الموارد إلى (ب) ليس لأن 16% مرتفع مجردًا، بل لأن هذا التباين يحدد مواقع الدافع: منبع تلوث نقطي، أو بيئة مغلقة، أو فئة هشة أُغفل تشملها. والعادة المهنية: كل معدل مقترن بمقارنته، وكل مقارنة بعتبة قرار، وكل قرار بتاريخ مراجعة.</b></p>`,
    worked_example: {
      title_en: "Ward attack rates and the escalation decision",
      title_ar: "معدلات الهجوم في حيين وقرار التصعيد",
      given: { "wardA_cases": 12, "wardA_residents": 200, "wardB_cases": 30, "wardB_residents": 180 },
      steps_ar: [
        "احسب معدل الهجوم في الحيّ (أ): الحالات ÷ السكان = 12 ÷ 200.",
        "احسب معدل الهجوم في الحيّ (ب): 30 ÷ 180.",
        "حوّل الناتجين إلى نسب مئوية بمنزلتين عشريتين للمقارنة الظرفية.",
        "احسب نسبة المعدلات (RR) بمقام معدل الحيّ (أ): معدل (ب) ÷ معدل (أ).",
        "قرر: إذا تجاوز RR العتبة 2 فالحل مركزي في (ب) أولوية التصعيد، مع مراجعة بعد 48 ساعة."
      ],
      results: { "AR_wardA": "6.0%", "AR_wardB": "16.7% (16.6667% to 4dp)", "RR_B_vs_A": "2.7778" },
      interpretation_ar: "معدل الهجوم في الحيّ (ب) يعادل 2.78 مرة مثيله في (أ)، وهو تباين يتجاوز عتبة التصعيد (RR > 2)؛ فيوجَّه الفريق الميداني إلى (ب) أولًا (تفتيش المنبع وتقوية الفرز)، على أن يُعاد حساب المعدلين في التقرير الظرفي التالي لقياس أثر التدخل."
    },
    assessment_blueprint: [
      { type: "calculation", item_en: "From the line list: ward A has 12 cases among 200 residents and ward B has 30 cases among 180 residents. Compute both attack rates and their ratio, then state which ward the team prioritises and why.", item_ar: "من قائمة الحالات: الحيّ (أ) به 12 حالة بين 200 نسمة والحيّ (ب) به 30 حالة بين 180 نسمة. احسب معدلي الهجوم ونسبتهما، ثم حدد الحيّ الذي يعطيه الفريق الأولوية ولماذا." },
      { type: "decision", item_en: "Your next SitRep shows ward B's attack rate rising while total case counts fall. List the two artefact explanations you must rule out before declaring deterioration, and the single data check that separates them.", item_ar: "يُظهر تقريرك الظرفي التالي ارتفاع معدل الهجوم في (ب) مع انخفاض العدد الكلي للحالات. اذكر تفسيرَي التشوه اللذين يجب استبعادهما قبل إعلان التفاقم، والفحص البياني الواحد الذي يفصل بينهما." }
    ]
  },
  "PU-36-2": {
    unit_id: "PU-36-2",
    title_en: "Applied Outbreak Investigation and Screening Strategy Design",
    title_ar: "تحقيق الفاشيات التطبيقي وتصميم استراتيجيات الفرز",
    category: "Surveillance & Outbreak",
    level: "Professional",
    target_courses: ["P-403"],
    prerequisites_unit_ids: [64, 92],
    prerequisites_unit_ids_note: "association measures (U64) supply RR-style trade-off thinking; outbreak investigation (U92) supplies the field workflow into which screening strategies are inserted",
    prerequisites_rationale_en: "Measures of association (U64) give the quantitative trade-off language; outbreak investigation (U92) gives the field workflow in which a screening strategy must actually run.",
    prerequisites_rationale_ar: "مقاييس الارتباط (الوحدة 64) تمنح لغة الموازنات الكمية؛ وتحقيق الفاشية (الوحدة 92) يمنح سير العمل الميداني الذي تعمل داخله استراتيجية الفرز فعلًا.",
    objectives: [
      "Design a two-tier screening strategy for an outbreak setting and defend its sensitivity-specificity budget / تصميم استراتيجية فرز من طبقتين لبيئة فاشية والدفاع عن ميزانيتها من الحساسية والنوعية",
      "Compute the combined operating characteristics of tests used in parallel or in series / حساب الخصائص التشغيلية المجمعة لاختبارات تُستخدم على التوازي أو على التسلسل",
      "Choose between parallel and serial testing by weighing missed cases against false isolations / الاختيار بين الفرز المتوازي والمتسلسل بموازنة الحالات الفائتة ضد العزل الخاطئ"
    ],
    content: `<p><b>EN: In an outbreak, screening is a resource-allocation decision, not a laboratory preference. Parallel testing (both tests, anyone positive counts) maximises sensitivity: it suits screening when a missed case is expensive — a carer in a neonatal unit, a food handler in an ongoing point-source outbreak. Serial testing (both tests, only double positives count) maximises specificity: it suits confirmatory stages where false positives trigger isolation, contact tracing, or recall costs.</b></p>
<p><b>AR: في الفاشية، الفرز قرار توزيع موارد لا تفضيل مخبري. الفرز المتوازي (كلا الاختبارين، وأي إيجابي يُحسب) يعظّم الحساسية: وهو المناسب حين تكون الحالة الفائتة مكلفة — مُعالج في قسم حديثي الولادة، أو عامل طعام في فاشية منبع نقطي مستمر. أما الفرز المتسلسل (كلا الاختبارين، والإيجابي المزدوج فقط يُحسب) فيعظّم النوعية: وهو المناسب لمراحل التأكيد حيث تُثار بفعل الإيجابيات الكاذبة تكاليف عزل أو تتبع مخالطين أو استدعاء.</b></p>
<p><b>EN: The combined arithmetic is exact and worth memorising. Parallel sensitivity rises: Se_combined = Se1 + Se2 − (Se1 × Se2), because only people missed by both tests escape. Parallel specificity falls: Sp_combined = Sp1 × Sp2, because both tests must clear a true negative. Serial testing mirrors this: specificity rises, sensitivity falls. The professional skill is not computing these once but choosing the stage at which each test sits, so the field team's isolation capacity is spent on true positives.</b></p>
<p><b>AR: الحسابية المجمعة دقيقة وتستحق الحفظ. الحساسية على التوازي ترتفع: الحساسية المجمعة = ح1 + ح2 − (ح1 × ح2)، لأن من تفلت منهما معًا فقط هي الفائتة. والنوعية على التوازي تنخفض: النوعية المجمعة = ن1 × ن2، لأن الاختبارين معًا يجب أن يُصفّيا سالبًا حقيقيًا. والفرز المتسلسل يعكس ذلك: النوعية ترتفع والحساسية تنخفض. والمهارة المهنية ليست حساب ذلك مرة، بل اختيار المرحلة التي يجلس فيها كل اختبار حتى تُنفق طاقة عزل الفريق على الإيجابيات الحقيقية.</b></p>
<h4 style="color:var(--green);margin:12px 0 4px;">🔬 Scientific Expansion — the isolation-capacity budget</h4>
<p><b>EN: Every screening strategy spends two budgets: the clinical budget (missed cases) and the operational budget (false isolations). With a prevalence p, the expected share of positives is p×Se + (1−p)×(1−Sp); multiplying by the daily testing volume gives the isolation load the ward must absorb. A strategy with 98% sensitivity but low specificity can paralyse a 20-bed unit with false isolations, while a high-specificity serial design quietly accumulates missed cases that reignite the outbreak a generation later. Stating both budgets in the outbreak plan is a professional obligation, not a courtesy.</b></p>
<p><b>AR: كل استراتيجية فرز تنفق ميزانيتين: الميزانية الإكلينيكية (الحالات الفائتة) والميزانية التشغيلية (العزل الكاذب). وبانتشار p تكون الحصة المتوقعة من الإيجابيات p×ح + (1−p)×(1−ن)؛ وبضربها في حجم الفحص اليومي نحصل على حمل العزل الذي يستوعبه القسم. استراتيجية بحساسية 98% ونوعية منخفضة قد تشلّ قسمًا من 20 سريرًا بالعزل الكاذب، بينما تُراكم خطة متسلسلة عالية النوعية حالات فائتة تعيد إشعال الفاشية بعد جيل. ذكر الميزانيتين معًا في خطة الفاشية التزام مهني لا مجاملة.</b></p>`,
    worked_example: {
      title_en: "Parallel screening for a food-handler investigation",
      title_ar: "فرز متوازٍ في تحقيق عاملَي طعام",
      given: { "Se_rapid": 0.90, "Se_culture_confirm": 0.80, "Sp_rapid": 0.95, "Sp_culture_confirm": 0.90 },
      steps_ar: [
        "طبّق قاعدة التوازي للحساسية: ح المجمعة = ح1 + ح2 − (ح1 × ح2) = 0.90 + 0.80 − 0.72.",
        "احسب حاصل ضرب الحساسيتين الذي سيُطرح: 0.90 × 0.80 = 0.72.",
        "طبّق قاعدة التوازي للنوعية: ن المجمعة = ن1 × ن2 = 0.95 × 0.90.",
        "قارن النتيجتين بشاشة الاختبار الواحد (0.90 / 0.95) واستخرج الاتجاه: حساسية أعلى مقابل نوعية أدنى.",
        "قرر المرحلة: التوازي يصلح للفرز الأولي حين الحالة الفائتة مكلفة، والتأكيد التسلسلي يحفظ النوعية قبل قرار العزل."
      ],
      results: { "Se_combined_parallel": "0.98", "Sp_combined_parallel": "0.855" },
      interpretation_ar: "الفرز المتوازي يرفع الحساسية من 0.90 إلى 0.98 (الحالات الفائتة تهبط من 10% إلى 2%) لكنه يُجّر النوعية من 0.95 إلى 0.855؛ أي أن نحو 14.5% من غير المصابين سيصنفون إيجابيين زائفين في الفرز الأولي. لذا يُستخدم المتوازي لاكتشاف واسع في محيط العاملين، ثم يُتبع بمرحلة تأكيد متسلسلة قبل أي عزل."
    },
    assessment_blueprint: [
      { type: "calculation", item_en: "A rapid test (Se 0.90, Sp 0.95) is run in parallel with a confirmatory culture (Se 0.80, Sp 0.90). Compute the combined sensitivity and specificity, and state how many false positives per 1,000 true negatives this design produces.", item_ar: "يُجرى اختبار سريع (حساسية 0.90، نوعية 0.95) على التوازي مع مزرعة تأكيدية (حساسية 0.80، نوعية 0.90). احسب الحساسية والنوعية المجمعتين، وبيّن كم إيجابيًا زائفًا لكل 1,000 سالب حقيقي تنتجه هذه الخطة." },
      { type: "decision", item_en: "The ward can isolate only 6 people per day but 25 test positive daily under the parallel strategy. Decide and justify: keep parallel screening, or move culture to a serial confirmatory stage, and state which budget you are protecting.", item_ar: "لا يستطيع القسم عزل سوى 6 أشخاص يوميًا بينما يظهر 25 إيجابيًا يوميًا تحت خطة التوازي. قرر وبرر: الاستمرار في الفرز المتوازي أم نقل المزرعة إلى مرحلة تأكيد متسلسلة، وحدد أي الميزانيتين تحمي." }
    ]
  },
  "PU-36-3": {
    unit_id: "PU-36-3",
    title_en: "Evidence Synthesis for Policy Recommendations",
    title_ar: "التوليف الدليلي من أجل التوصيات السياساتية",
    category: "Epidemiology",
    level: "Professional",
    target_courses: ["P-404"],
    prerequisites_unit_ids: [63, 64],
    prerequisites_rationale_en: "Critical appraisal (U63) supplies the quality judgement that sets each study's weight; measures of association (U64) supply the effect scale being pooled.",
    prerequisites_rationale_ar: "التقييم النقدي (الوحدة 63) يمنح حكم الجودة الذي يحدد وزن كل دراسة؛ ومقاييس الارتباط (الوحدة 64) تمنح مقياس الأثر الذي يُجمَّع.",
    objectives: [
      "Pool study results on a consistent scale using explicit weights / تجميع نتائج الدراسات على مقياس متسق بأوزان معلنة",
      "Explain why pooling is done on the log scale for ratio measures and what the pooled value means / تفسير سبب التجميع على المقياس اللوغاريتمي لمقاييس النسب ومعنى القيمة المجمعة",
      "Translate a pooled estimate with its uncertainty into a policy recommendation with a named decision rule / ترجمة تقدير مجمع بعدم اليقين إلى توصية سياساتية بقاعدة قرار مسماة"
    ],
    content: `<p><b>EN: Policy bodies do not read studies; they read syntheses. A professional synthesis states the effect measure, the scale, and the weights before it states the answer. Ratio measures such as RR and OR are pooled on the log scale: ratios multiply, logs add, so averaging logs is the only averaging that treats a halving and a doubling symmetrically. Weights are not votes; they are precision — typically inverse-variance weights in which a large, clean study simply counts more.</b></p>
<p><b>AR: الهيئات السياساتية لا تقرأ الدراسات؛ بل تقرأ التوليفات. والتوليف المهني يذكر مقياس الأثر والمقياس والأوزان قبل أن يذكر الجواب. ومقاييس النسب كـ RR وOR تُجمَّع على المقياس اللوغاريتمي: النسب تُضرب واللوغاريتمات تُجمع، فمتوسط اللوغاريتمات هو التوسط الوحيد الذي يعامل النصف والتضاعف بتماثل. والأوزان ليست أصواتًا؛ بل دقة — عادة أوزان معكوسة التباين تكون فيها الدراسة الكبيرة النظيفة أكبر عددًا ببساطة.</b></p>
<p><b>EN: Heterogeneity is the professional's first question, not an afterthought. When studies disagree more than chance allows, a single pooled number hides a distribution of truths — different populations, doses, or designs. The honest synthesis either explores the source of the spread (subgroups, meta-regression concepts) or refuses to pool and presents the range. Translating the result into policy also means naming the decision rule in advance: what pooled effect, with what certainty, triggers recommendation, conditional recommendation, or no recommendation.</b></p>
<p><b>AR: التباين بين الدراسات هو السؤال المهني الأول لا اهتمامًا لاحقًا. حين تختلف الدراسات أكثر مما تسمح الصدفة، فإن الرقم المجمع الواحد يخفي توزيعًا من الحقائق: سكان مختلفون، جرعات مختلفة، تصميمات مختلفة. والتوليف الأمين إما أن يبحث عن مصدر الانتشار (تحت المجموعات ومفاهيم الانحدار التوليفي) أو يرفض التجميع ويعرض المدى. وترجمة النتيجة إلى سياسة تعني أيضًا تسمية قاعدة القرار مسبقًا: أي أثر مجمع، وبأي ثقة، يستدعي توصية كاملة أو مشروطة أو لا توصية.</b></p>
<h4 style="color:var(--green);margin:12px 0 4px;">🔬 Scientific Expansion — symmetry and the log scale</h4>
<p><b>EN: Consider two studies: one finds RR 0.60 (risk cut by 40%), the other RR 0.75. On the raw scale the arithmetic mean 0.675 is biased upward: a study that doubled risk (RR 2.0) would pull it as far as a study that quartered risk pulls it on the log scale. The log scale gives equal voice to equal proportional effects. This is why every serious guideline document — and every pooled estimate a professional presents to a policy committee — is built on weighted log averages, with the pooled RR recovered by exponentiating the weighted mean.</b></p>
<p><b>AR: تأمل دراستين: واحدة تجد RR = 0.60 (خفض الخطر 40%) والأخرى RR = 0.75. على المقياس الخام متوسطهما الحسابي 0.675 متحيز نحو الأعلى: دراسة تضاعف الخطر (RR = 2.0) تجذبه بقدر ما تجذبه دراسة تُخفض الخطر إلى الربع على المقياس اللوغاريتمي. والمقياس اللوغاريتمي يعطي صوتًا متساويًا للأثر النسبي المتساوي. ولهذا بنى كل وثيقة إرشادية جادة — وكل تقدير مجمع يعرضه مهني على لجنة سياسات — على متوسطات لوغاريتمية موزونة، ويُستعاد الـ RR المجمع بترديد (إكسبيعانشيشن) المتوسط الموزون.</b></p>`,
    worked_example: {
      title_en: "Fixed-effect pooling of two protection studies",
      title_ar: "تجميع ثابت الأثر لدراستي وقاية",
      given: { "RR_study1": 0.60, "RR_study2": 0.75, "weight_study1": 0.6, "weight_study2": 0.4 },
      steps_ar: [
        "حوّل كل نسبة إلى لوغاريتمها الطبيعي: ln(0.60) وln(0.75).",
        "احسب المتوسط اللوغاريتمي الموزون: 0.6×ln(0.60) + 0.4×ln(0.75).",
        "تأكد أن الوزنين يجمعان إلى 1.0 قبل التطبيق.",
        "استعد التقدير المجمع بترديد الناتج: RR المجمع = e^(المتوسط الموزون).",
        "قارن بالمتوسط الحسابي الخام 0.675 لعرض انحياز المقياس الخام أمام لجنة السياسات.",
        "صُغ التوصية بقاعدة قرار مسماة: RR مجمع < 0.70 بثقة معتدلة ⇒ توصية مشروطة بالتدخل."
      ],
      results: { "lnRR_pooled": "-0.4216", "RR_pooled": "0.6560" },
      interpretation_ar: "التقدير المجمع RR = 0.656 يعني خفضًا للخطر بنحو 34.4% بعد دمج الدليلين بأوزان الدقة، وهو أدنى من العتبة 0.70 المسمّاة في قاعدة القرار ⇒ توصية مشروطة. لاحظ أن المتوسط الخام 0.675 كان سيضخّم الأثر المُبلغ إلى اللجنة؛ لذا يُذكر المقياس اللوغاريتمي صراحة في ملف التوصية."
    },
    assessment_blueprint: [
      { type: "calculation", item_en: "Two studies give RR 0.60 (weight 0.6) and RR 0.75 (weight 0.4). Compute the weighted log mean and the pooled RR, and state how far the raw arithmetic mean would overstate the benefit.", item_ar: "دراستان تعطيان RR = 0.60 (وزن 0.6) وRR = 0.75 (وزن 0.4). احسب المتوسط اللوغاريتمي الموزون والـ RR المجمع، وبيّن كم يبالغ المتوسط الحسابي الخام في تضخيم المنفعة." },
      { type: "decision", item_en: "A third study arrives with RR 1.10 but a much smaller sample. Decide: pool it, subgroup it, or report the spread un-pooled — and name the heterogeneity question you would answer first.", item_ar: "تصل دراسة ثالثة بـ RR = 1.10 لكن بعينة أصغر بكثير. قرر: تجميعها أم إدراجها تحت مجموعة فرعية أم عرض المدى دون تجميع — وسمِّ سؤال التباين الذي تجيب عنه أولًا." }
    ]
  },
  "PU-36-4": {
    unit_id: "PU-36-4",
    title_en: "Health Economics and Decision-Making in Public Health Programmes",
    title_ar: "اقتصاديات الصحة واتخاذ القرار في البرامج الصحية",
    category: "Public Health",
    level: "Professional",
    target_courses: ["P-404"],
    prerequisites_unit_ids: [27, 73],
    prerequisites_rationale_en: "Population-level programme context (U27) and incidence measures (U73) supply the burden arithmetic that every economic evaluation converts into value for money.",
    prerequisites_rationale_ar: "سياق البرامج على مستوى المجتمع (الوحدة 27) ومقاييس الحدوث (الوحدة 73) يوفران حسابية العبء التي يحوّلها كل تقييم اقتصادي إلى قيمة مقابل المال.",
    objectives: [
      "Compute the prevented fraction of a programme from coverage and efficacy / حساب الكسر المتوقَّى من برنامج انطلاقًا من التغطية والفاعلية",
      "Convert averted cases into programme value per currency unit spent / تحويل الحالات المتوقَّاة إلى قيمة البرنامج لكل وحدة نقدية منفقة",
      "Present an economic argument to a budget committee with its assumptions named / عرض حجة اقتصادية على لجنة الميزانية مع تسمية افتراضاتها"
    ],
    content: `<p><b>EN: A professional programme leader defends budgets with arithmetic, not adjectives. The chain is short and auditable: coverage × efficacy gives the prevented fraction; the prevented fraction applied to baseline risk gives cases averted; the programme cost divided by cases averted gives cost per case averted. Each link names its assumption — VE measured where? baseline risk in whom? over what period? — and the budget committee sees exactly which assumption would move the answer.</b></p>
<p><b>AR: قائد البرامج المهني يدافع عن الميزانيات بحسابيات لا بصفات. والسلسلة قصيرة وقابلة للتدقيق: التغطية × الفاعلية تعطي الكسر المتوقَّى؛ والكسر المتوقَّى مطبقًا على الخطر القاعدي يعطي الحالات المتوقَّاة؛ وتكلفة البرنامج مقسومة على الحالات المتوقَّاة تعطي تكلفة الحالة المتوقَّاة. كل حلقة تسمّي افتراضها: أين قيست الفاعلية؟ وفي من الخطر القاعدي؟ وعلى أي مدة؟ وترى لجنة الميزانية بدقة أي افتراض يحرك الجواب.</b></p>
<p><b>EN: Two disciplines keep these numbers honest. First, avoid double counting: prevented fraction in the population is Pe × VE only when the vaccinated and unvaccinated face independent risks and indirect effects are excluded — with strong herd protection the simple product underestimates programme value, which should be stated, not hidden. Second, separate efficiency from affordability: cost per case averted answers "is this worth buying?", while total budget answers "can we buy it?". A recommendation that silently assumes both is the most common professional error in programme financing.</b></p>
<p><b>AR: يقيم هذان الانضباطان صدق الأرقام. أولًا: تجنّب العد المزدوج — الكسر المتوقَّى في المجتمع = التغطية × الفاعلية فقط حين يكون خطر المطعَّمين وغير المطعَّمين مستقلًا وتُستبعد الأثر غير المباشرة؛ ومع حماية قطيع قوية يقلل الناتج البسيط من قيمة البرنامج، ويجب قول ذلك لا إخفاؤه. ثانيًا: افصل الكفاءة عن القدرة على الإنفاق: تكلفة الحالة المتوقَّاة تجيب «هل يستحق الشراء؟»، والميزانية الكلية تجيب «هل نقدر على الشراء؟». والتوصية التي تفترض الاثنين بصمت أشيع خطأ مهني في تمويل البرامج.</b></p>
<h4 style="color:var(--green);margin:12px 0 4px;">🔬 Scientific Expansion — from cost per case to cost per DALY</h4>
<p><b>EN: Cost per case averted is a first-stage currency; funding bodies often ask for cost per DALY averted, which adds a severity weight per case. The same audit trail applies: cases averted × average DALYs lost per case = DALYs averted; programme cost ÷ DALYs averted = cost per DALY. Presenting both figures — and the threshold comparison against a stated reference value — lets the committee choose its own yardstick while seeing exactly how the recommendation would change under each. That transparency, more than any single number, is what converts evidence into funded action.</b></p>
<p><b>AR: تكلفة الحالة المتوقَّاة عملة المرحلة الأولى؛ وهيئات التمويل كثيرًا ما تطلب تكلفة كل DALY متوقَّاة، وهي تضيف وزن شدة لكل حالة. ويصلح مسار التدقيق نفسه: الحالات المتوقَّاة × متوسط سنوات العجز المفقودة لكل حالة = DALY متوقَّاة؛ وتكلفة البرنامج ÷ DALY المتوقَّاة = تكلفة DALY. وعرض الرقمين مع مقارنة العتبة بقيمة مرجعية مسماة يتيح للجنة اختيار مسطرتها الخاصة مع رؤية كيفية تغير التوصية تحت كل مسطرة. وهذه الشفافية أكثر من أي رقم واحد هي ما يحوّل الدليل إلى عمل ممول.</b></p>`,
    worked_example: {
      title_en: "Vaccination programme value for money",
      title_ar: "قيمة مقابل المال في برنامج تطعيم",
      given: { "coverage_Pe": 0.85, "vaccine_efficacy_VE": 0.90, "baseline_risk_cases_per_1000": 50, "programme_cost_USD": 50000 },
      steps_ar: [
        "احسب الكسر المتوقَّى في المجتمع: التغطية × الفاعلية = 0.85 × 0.90.",
        "طبّق الكسر على العبء القاعدي: 50 حالة متوقعة لكل 1,000.",
        "احسب الحالات المتوقَّاة: 50 × 0.765.",
        "اقسم تكلفة البرنامج على الحالات المتوقَّاة لإنتاج تكلفة الحالة المتوقَّاة.",
        "سمِّ الافتراضات: الفاعلية مقاسة ميدانيًا، الخطر القاعدي لفترة واحدة، لا عد مزدوج بالأثر غير المباشرة."
      ],
      results: { "prevented_fraction": "0.765 (76.5%)", "cases_averted_per_1000": "38.25", "cost_per_case_averted_USD": "1307.19" },
      interpretation_ar: "البرنامج يمنع 38.25 حالة لكل 1,000 نسمة بتكلفة 1,307.19 دولارًا لكل حالة متوقَّاة. إن كانت العتبة المرجعية للجنة أعلى من هذه القيمة فالتوصية إيجابية؛ ويُذكر صراحة أن الأثر غير المباشرة (حماية القطيع) مستبعدة من الحساب — أي أن القيمة المعلنة حد أدنى محافظ وليست تقديرًا مفرط التفاؤل."
    },
    assessment_blueprint: [
      { type: "calculation", item_en: "A programme reaches 85% coverage with a 90%-efficacy vaccine in a population whose baseline risk is 50 cases per 1,000 per year, at a total cost of 50,000 USD. Compute the prevented fraction, cases averted per 1,000, and cost per case averted.", item_ar: "يبلغ برنامج تغطية 85% بلقاح فاعليته 90% في مجتمع خطره القاعدي 50 حالة لكل 1,000 سنويًا، بتكلفة كلية 50,000 دولار. احسب الكسر المتوقَّى والحالات المتوقَّاة لكل 1,000 وتكلفة الحالة المتوقَّاة." },
      { type: "decision", item_en: "The committee's threshold is 1,000 USD per case averted and your base case gives 1,307 USD. Decide: reject the programme, or present the herd-protection adjustment — and name the assumption whose change could bring the figure under threshold.", item_ar: "عتبة اللجنة 1,000 دولار لكل حالة متوقَّاة وحالتك الأساسية تعطي 1,307. قرر: رفض البرنامج أم عرض تسوية حماية القطيع — وسمِّ الافتراض الذي قد يُنزل الرقم تحت العتبة إذا تغيّر." }
    ]
  }
};
if (typeof module !== "undefined" && module.exports) { module.exports = P36; }
