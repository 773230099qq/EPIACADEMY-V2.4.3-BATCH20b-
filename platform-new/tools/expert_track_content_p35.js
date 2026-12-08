/* Authored bilingual content for the six Expert Track units (p35).
 * Consumed by tools/gen_units_expert_track_p35.js. Keep learner-safe:
 * no technical labels, no withheld material, worked examples with verifiable numbers. */
"use strict";

const C = {};

C["PU-26-1"] = {
  title_en: "Reproduction Number R0 and Effective Re - From Concept to Outbreak Decision",
  title_ar: "عدد الاستنساخ R0 والفعال Re — من المفهوم إلى قرار الفاشية",
  category: "Surveillance & Outbreak",
  objectives: [
    "Distinguish R0, Re and Rt and select the right quantity for each outbreak decision / التمييز بين R0 وRe وRt واختيار الكمية الصحيحة لكل قرار في الفاشية",
    "Estimate R from growth ratio, doubling time and removal data, stating the bias each method carries / تقدير R من نسبة النمو وزمن التضاعف وبيانات الافتراق مع بيان اتجاه التحيز لكل طريقة",
    "Use Re thresholds and uncertainty windows to justify escalation and de-escalation decisions / استخدام عتبات Re ونوافذ عدم اليقين لتبرير قرارات التصعيد والتراجع"
  ],
  content: `<p><b>EN: The reproduction number is a threshold quantity, not an intensity measure.</b> R0 is the average number of secondary infections produced by one case in a fully susceptible population; Re (often written Rt when tracked over time) is the same average under current immunity, behaviour and control. The control-relevant fact is the threshold: Re above 1 means each case replaces itself and the outbreak accelerates; Re below 1 means transmission is shrinking. R0 carries the pathogen-and-contact mix that existed before control; Re carries the consequence of everything done since.</p> <p><b>AR: عدد الاستنساخ كمية عتبة لا مقياس شدة.</b> R0 هو متوسط الإصابات الثانوية التي يحدثها حالة واحدة في مجتمع كامل القابلية للعدوى؛ وRe (ويكتب Rt عند تتبعه زمنيًا) هو المتوسط نفسه تحت المناعة والسلوك والتدخلات الحالية. والحقيقة القرارية هي العتبة: Re أكبر من 1 تعني أن كل حالة تعوّض نفسها فتتسارع الفاشية؛ وRe أصغر من 1 تعني أن الانتقال يتقلص. R0 يحمل خليط الممرض والمخالطة قبل التدخل، وRe يحمل نتيجة كل ما فُعل بعده.</p> <p><b>EN: Estimation routes and their biases.</b> From the per-generation growth ratio: R equals the observed ratio directly, assuming the generation interval is stable and ascertainment has not changed across generations. From the epidemic growth rate r with an exponential fit: R is approximately exp(r multiplied by T) for a fixed generation interval T — sensitive to early-reporting artefacts and smoothing choices. From removal or serial-interval data: more robust but slower, and it inherits any misspecification of the delay distribution. Every estimate must be quoted with its uncertainty window; a point estimate without a window is not a decision input.</p> <p><b>AR: طرق التقدير وتحيزاتها.</b> من نسبة النمو لكل جيل: R يساوي النسبة الملاحظة مباشرة، بافتراض ثبات فترة الجيل وعدم تغيّر نسبة الكشف بين الأجيال. من معدل النمو الأسي r: R يساوي تقريبًا exp(r × T) لفترة جيل ثابتة T — وهو حساس لآثار الإبلاغ المبكر ولخيارات التنعيم. من بيانات الافتراق أو التسلسل: أكثر متانة لكن أبطأ، ويرث أي خطأ في تحديد توزيع التأخير. كل تقدير يجب أن يُذكر مع نافذة عدم اليقين؛ فالتقدير النقطي بلا نافذة ليس مدخل قرار.</p> <h4 style="color:var(--green);margin-top:12px">🔬 Scientific Expansion - Expert Level - توسيع علمي</h4><p><b>EN: Decision use. Set escalation triggers at Re above 1 with a narrowing uncertainty band, and require de-escalation evidence of Re below 1 sustained across at least one full incubation-plus-serial-interval window, because a single below-threshold reading can be a reporting artefact. Common misuse: quoting R as if it measured outbreak speed (the growth rate r does that), comparing R0 across settings as if it were a biological constant (it embeds contact structure), and acting on a wide-window estimate as if it were precise. Connect this unit to the field sequence in U92: Re estimation enters at step 7 (hypothesis evaluation) and re-enters at every SitRep cycle of step 9.</b></p> <p><b>AR: الاستخدام القراري. اجعل عتبة التصعيد Re أكبر من 1 مع نافذة عدم يقين تضيق، واطلب لدليل التراجع Re أصغر من 1 مستقرًا عبر نافذة كاملة من الحضانة زائد التسلسل، لأن قراءة واحدة تحت العتبة قد تكون أثر إبلاغ. سوء الاستخدام الشائع: ذكر R كأنه يقيس سرعة الفاشية (معدل النمو r هو من يفعل ذلك)، ومقارنة R0 بين سياقات كأنه ثابت حيوي (إنه يضمّن بنية المخالطة)، والتصرف على تقدير واسع النافذة كأنه دقيق. اربط هذه الوحدة بالتسلسل الميداني في U92: يدخل تقدير Re عند الخطوة 7 ويعود في كل دورة SitRep عند الخطوة 9.</b></p>`,
  worked_example: {
    title_en: "From a doubling outbreak to a control requirement",
    title_ar: "من فاشية متضاعفة إلى متطلب ضبط",
    given: { growth_ratio_per_generation: "1.8", generation_interval_days: "5", baseline_cases_per_week: "30" },
    steps_ar: [
      "R لكل جيل = نسبة النمو الملاحظة = 1.8",
      "معدل النمو الأسي r = ln(1.8)/5 = 0.1176 يوميًا",
      "زمن التضاعف = ln(2)/r = 5.90 يومًا",
      "بعد 4 أجيال: 30 × 1.8^4 = 314.9 أي نحو 315 حالة أسبوعيًا إن لم يتغير شيء",
      "متطلب الضبط: خفض الانتقال بنسبة 1 - 1/1.8 = 44.4% على الأقل ليصبح Re بحد 1 أو أقل"
    ],
    results: { R_per_generation: "1.80", r_per_day: "0.1176", doubling_days: "5.90", cases_after_4_generations: "314.93", transmission_reduction_needed: "44.4%" },
    interpretation_ar: "نسبة نمو 1.8 لكل جيل تعني فاشية تتضاعف كل ستة أيام تقريبًا؛ أي تدخل لا يسحب 44% من الانتقال على الأقل سيترك الفاشية تنمو، وقرار التراجع لاحقًا يتطلب Re أصغر من 1 عبر نافذة كاملة من الحضانة زائد التسلسل."
  }
};

C["PU-26-2"] = {
  title_en: "Generation Interval and Serial Interval - The Clock of Transmission",
  title_ar: "فترة الجيل وفترة التسلسل — ساعة الانتقال",
  category: "Surveillance & Outbreak",
  objectives: [
    "Define the generation and serial intervals and state when each is measurable / تعريف فترتي الجيل والتسلسل وبيان متى تكون كل منهما قابلة للقياس",
    "Convert a growth rate into R under fixed and distributed generation intervals / تحويل معدل النمو إلى R تحت فترتي جيل ثابتة وموزعة",
    "Explain how interval uncertainty propagates into R estimates and outbreak projections / تفسير انتقال عدم اليقين في الفواصل إلى تقديرات R وتوقعات الفاشية"
  ],
  content: `<p><b>EN: Two clocks, one purpose.</b> The generation interval is the time between infection of a primary case and infection of the person that case transmits to; it is rarely observable directly. The serial interval is the time between symptom onset in a case and onset in their linked secondary case; it is observable in the field and used as a proxy. The serial interval is usually slightly longer and differently shaped than the true generation interval, because symptom onset is a noisy marker of infection time. Every growth-to-R conversion and every renewal-equation reconstruction consumes one of these distributions, so its misspecification becomes bias in R.</p> <p><b>AR: ساعتان لغرض واحد.</b> فترة الجيل هي الزمن بين إصابة الحالة الأولى وإصابة الشخص الذي نقلت إليه العدوى؛ وهي نادرًا ما تُلاحظ مباشرة. فترة التسلسل هي الزمن بين ظهور الأعراض في الحالة وظهورها في الحالة الثانوية المرتبطة بها؛ وهي قابلة للرصد ميدانيًا وتُستخدم بديلًا. فترة التسلسل عادة أطول قليلًا ومختلفة الشكل عن فترة الجيل الحقيقية لأن ظهور الأعراض مؤشر مشوّش لزمن الإصابة. كل تحويل من النمو إلى R وكل إعادة بناء بمعادلة التجديد يستهلك أحد هذين التوزيعين، فأي خطأ في تحديده يصير تحيزًا في R.</p> <p><b>EN: Conversion rules.</b> With a fixed generation interval T and exponential growth rate r, R = exp(r multiplied by T). With a gamma-distributed generation interval of mean m and standard deviation s, R = (1 + r x theta) to the power of minus k, where k = (m/s) squared and theta = s squared over m. The distributed version usually gives a somewhat lower R than the fixed-interval shortcut, because variability in infectiousness flattens early growth. Reporting both values shows how much of your R is an artefact of the assumed clock.</p> <p><b>AR: قواعد التحويل.</b> مع فترة جيل ثابتة T ومعدل نمو أسي r: R = exp(r × T). مع فترة جيل موزعة غامية بمتوسط m وانحراف معياري s: R = (1 + r × θ) مرفوعًا إلى سالب k، حيث k = (m/s)² وθ = s²/m. النسخة الموزعة تعطي عادة R أدنى قليلًا من اختصار الفترة الثابتة لأن تفاوت العدوى يهدّئ النمو المبكر. الإبلاغ عن القيمتين معًا يوضح كم من R أثر للساعة المفترضة.</p> <h4 style="color:var(--green);margin-top:12px">🔬 Scientific Expansion - Expert Level - توسيع علمي</h4><p><b>EN: Propagation into decisions. Interval uncertainty moves R and every projection built on it: a serial interval estimated from a handful of transmission pairs, or truncated by censoring at the study end, can shift R enough to flip a threshold decision. Right-truncation makes recent cases under-ascertained and inflates apparent growth; short-armed sampling of pairs biases the interval, and R with it, downward. Best practice: pair every Re estimate with the interval distribution it used, re-estimate when better pair data arrive, and treat interval changes as a reason to re-run the decision analysis, not to defend the old number.</b></p> <p><b>AR: الانتقال إلى القرارات. عدم يقين الفواصل يحرّك R وكل توقع مبني عليه: فترة تسلسل مقدَّرة من عدد قليل من أزواج الانتقال، أو مقطوعة بسبب الرقابة في نهاية الدراسة، قد تحرّك R بما يقلب قرار عتبة. القطع الأيمن يجعل الحالات الأخيرة أقل كشفًا فيضخّم النمو الظاهري؛ وأخذ عينات قصيرة من الأزواج يحاز الفاصل وR معه نحو الانخفاض. الممارسة الفضلى: اربط كل تقدير Re بتوزيع الفاصل المستخدم، وأعد التقدير عند وصول بيانات أزواج أفضل، واعتبر تغيّر الفاصل سببًا لإعادة تحليل القرار لا للدفاع عن الرقم القديم.</b></p>`,
  worked_example: {
    title_en: "One growth rate, two clocks, two R values",
    title_ar: "معدل نمو واحد وساعتان وقيمتا R",
    given: { growth_rate_per_day: "0.20", serial_interval_mean_days: "5.2", serial_interval_sd_days: "1.6", sensitivity_growth_rate: "0.15" },
    steps_ar: [
      "فترة ثابتة: R = exp(0.20 × 5.2) = exp(1.04) = 2.83",
      "فاصل غامي: k = (5.2/1.6)² = 10.5625 و θ = 1.6²/5.2 = 0.4923",
      "R الغامي = (1 + 0.20 × 0.4923) مرفوعًا لسالب 10.5625 ثم مقلوبًا = 2.70",
      "حساسية: عند r = 0.15 تصبح القيمة الثابتة exp(0.78) = 2.18",
      "الفجوة بين 2.83 و2.70 أثر شكل الساعة المفترضة لا اختلاف في الواقع"
    ],
    results: { R_fixed_interval: "2.8292", R_gamma_interval: "2.6964", R_fixed_sensitivity_r015: "2.1815", gamma_shape_k: "10.5625", gamma_scale_theta: "0.4923" },
    interpretation_ar: "الفرق بين 2.83 و2.70 يحدد حجم ما تضيفه بنية التوزيع؛ والفرق بين 2.83 و2.18 عند تغيّر r يحدد حساسية القرار لجودة تقدير النمو. أبلغ عن القيمتين مع تسمية الفاصل المستخدم في كل منهما."
  }
};

C["PU-26-3"] = {
  title_en: "Herd Immunity and Vaccination Thresholds - Population-Level Protection",
  title_ar: "مناعة القطيع وعتبات التطعيم — الحماية على مستوى المجتمع",
  category: "Public Health",
  objectives: [
    "Derive and apply the herd immunity threshold 1 - 1/R0 / اشتقاق وتطبيق عتبة مناعة القطيع 1 - 1/R0",
    "Convert the threshold into a required vaccination coverage using field effectiveness / تحويل العتبة إلى تغطية تطعيم مطلوبة باستخدام الفعالية الميدانية",
    "Judge when coverage shortfalls translate into continuing transmission and outbreak risk / الحكم على متى يُترجم نقص التغطية إلى استمرار الانتقال وخطر فاشيات"
  ],
  content: `<p><b>EN: The threshold logic.</b> If each case in a fully susceptible population produces R0 secondary cases, the epidemic shrinks once the susceptible fraction falls below 1/R0; the immune fraction needed is 1 - 1/R0. This is a population-average statement: it assumes immunity is randomly distributed and does not wane within the period of interest, and it ignores clustering of unvaccinated people — which is why real outbreaks concentrate in pockets long after average coverage looks adequate.</p> <p><b>AR: منطق العتبة.</b> إذا كانت كل حالة في مجتمع كامل القابلية تنتج R0 حالة ثانوية، فإن الوباء يتقلص حين تهبط نسبة القابلين دون 1/R0؛ ونسبة المناعة اللازمة هي 1 - 1/R0. هذه عبارة عن متوسط المجتمع: تفترض مناعة موزعة عشوائيًا لا تتلاشى خلال فترة الاهتمام، وتتجاهل تكتّل غير المطعّمين — ولهذا تركّز الفاشيات الحقيقية في جيوب محددة بعد فترة طويلة من بدو تغطية متوسطة مطمئنة.</p> <p><b>EN: From threshold to coverage.</b> A vaccine that does not protect everyone converts the immune-fraction threshold into a coverage requirement: required coverage = (1 - 1/R0) divided by VE, where VE is the effectiveness actually achieved in the field, not the trial figure. If coverage falls short, the effective reproduction number becomes Re = R0 x (1 - coverage x VE), and every missing percentage point of coverage keeps part of the outbreak potential alive. The same arithmetic drives school-entry requirements, catch-up campaigns and the choice between ring and mass vaccination.</p> <p><b>AR: من العتبة إلى التغطية.</b> اللقاح الذي لا يحمي الجميع يحوّل عتبة نسبة المناعة إلى متطلب تغطية: التغطية المطلوبة = (1 - 1/R0) ÷ VE، حيث VE هي الفعالية المتحققة فعليًا في الميدان لا الرقم التجريبي. إذا نقصت التغطية يصبح عدد الاستنساخ الفعال Re = R0 × (1 - التغطية × VE)، وكل نقطة تغطية مفقودة تُبقي جزءًا من طاقة الفاشية حيًا. نفس الحساب يقود متطلبات دخول المدارس وحملات التعويض والاختيار بين التطعيم الحلقي والجماهيري.</p> <h4 style="color:var(--green);margin-top:12px">🔬 Scientific Expansion - Expert Level - توسيع علمي</h4><p><b>EN: Where the simple formula breaks. Heterogeneous contact structure lowers the threshold for highly connected groups and raises it for isolated ones - measles control targets children precisely because their contact niche is largest. Waning immunity raises the effective threshold over time and turns one-time coverage into a renewal problem. Clustering keeps local Re above 1 while the district average looks safe; the fix is coverage mapping at the smallest actionable unit, not higher district averages. Use this unit alongside U71 (vaccine evaluation) and U92 (outbreak control step 8) so the threshold is read as an operational plan, not a slogan.</b></p> <p><b>AR: أين ينكسر القانون البسيط. بنية المخالطة غير المتجانسة تخفض العتبة للمجموعات الأكثر ترابطًا وترفعها للمعزولة - تستهدف خطط الحصبة الأطفال تحديدًا لأن حيّز مخالطتهم الأكبر. تلاشي المناعة يرفع العتبة الفعلية عبر الزمن ويحوّل التغطية لمرة واحدة إلى مشكلة تجديد. التكتّل يُبقي Re المحلي فوق 1 بينما يبدو متوسط المقاطعة آمنًا؛ والعلاج خرائط تغطية على أصغر وحدة قابلة للتدخل لا متوسطات أعلى. استخدم هذه الوحدة مع U71 (تقييم اللقاحات) وU92 (خطوة الضبط 8) لقراءة العتبة كخطة تشغيل لا كشعار.</b></p>`,
  worked_example: {
    title_en: "Threshold, coverage requirement and the shortfall",
    title_ar: "العتبة ومتطلب التغطية والنقص",
    given: { basic_reproduction_number: "4", vaccine_effectiveness_field: "0.85", achieved_coverage: "0.80", sensitivity_R0: "5" },
    steps_ar: [
      "عتبة مناعة القطيع = 1 - 1/4 = 75%",
      "التغطية المطلوبة = 0.75 / 0.85 = 88.2%",
      "عند تغطية 80%: النسبة المحصّنة الفعلية = 0.80 × 0.85 = 0.68",
      "Re عند 80% = 4 × (1 - 0.68) = 1.28 أي الانتقال مستمر",
      "حساسية: عند R0 = 5 ترتفع العتبة إلى 80% والتغطية المطلوبة إلى نحو 94.1%"
    ],
    results: { herd_immunity_threshold: "75.0%", required_coverage: "88.24%", Re_at_coverage_80: "1.28", HIT_for_R0_5: "80.0%" },
    interpretation_ar: "فجوة 8.2 نقطة بين التغطية المطلوبة والمتحققة تُبقي Re عند 1.28؛ والخيار ليس تحسين عنوان الحملة الإعلامي بل رفع التغطية في الجيوب الدقيقة حيث يتجاوز Re المحلي 1."
  }
};


C["PU-26-4"] = {
  title_en: "Vaccine Efficacy versus Vaccine Effectiveness - From Trial to Field",
  title_ar: "فاعلية اللقاح مقابل فعاليته الميدانية — من التجربة إلى الميدان",
  category: "Public Health",
  objectives: [
    "Distinguish trial efficacy from field effectiveness and name the mechanisms of the gap / التمييز بين الفاعلية التجريبية والفعالية الميدانية وتسمية آليات الفجوة",
    "Compute VEF from field attack rates and quantify the gap against the trial estimate / حساب VEF من معدلات الهجوم الميدانية وتكميم الفجوة مقابل التقدير التجريبي",
    "Estimate the population-level impact of a vaccination programme at a given coverage / تقدير الأثر السكاني لبرنامج تطعيم عند تغطية معينة"
  ],
  content: `<p><b>EN: Two quantities, two questions.</b> Vaccine efficacy answers: under ideal monitored conditions, how much does vaccination reduce disease or infection per vaccinated person relative to unvaccinated controls? Vaccine effectiveness answers: under real conditions - cold-chain breaks, partial dosing, host factors, circulating variants, imperfect match - how much reduction do we actually observe? VEF = 1 - (attack rate vaccinated / attack rate unvaccinated) from a field comparison. The gap between the two is diagnostic, not embarrassing: it tells you where the programme is losing protection (delivery, adherence, match) and is the evidence base for programme repair.</p> <p><b>AR: كميتان وسؤالان.</b> الفاعلية التجريبية تجيب: في ظروف مثالية مراقَبة، كم يخفض التطعيم المرض أو العدوى لكل شخص مطعّم مقارنة بغير المطعّمين؟ والفعالية الميدانية تجيب: في ظروف حقيقية - انقطاع سلسلة التبريد، جرعات ناقصة، عوامل المضيف، متحوّلات منتشرة، توافق ناقص - كم من الخفض نلاحظ فعلًا؟ VEF = 1 - (معدل هجوم المطعّمين ÷ معدل هجوم غير المطعّمين) من مقارنة ميدانية. الفجوة بينهما تشخيصية لا محرجة: تخبرك أين يفقد البرنامج الحماية (التوصيل، الالتزام، التوافق) وهي قاعدة الأدلة لإصلاح البرنامج.</p> <p><b>EN: Measuring VEF honestly.</b> The field comparison inherits the study design's biases: test-negative designs control for care-seeking behaviour; cohort designs need vaccinated and unvaccinated groups comparable on exposure and prior immunity; case-control designs need representative sampling of cases and controls. Confounding runs in the vaccines' favour (healthier people seek vaccination more), which usually biases VEF upward - a reason to trust adjusted estimates. Report VEF with its design label and confidence interval, and never present a trial figure as if it were a field result.</p> <p><b>AR: قياس VEF بأمانة.</b> المقارنة الميدانية ترث تحيزات تصميم الدراسة: تصميم الاختبار السلبي يضبط سلوك طلب الرعاية؛ وتصميم الأتربة يحتاج مجموعتين متقاربتين في التعرض والمناعة السابقة؛ وتصميم الحالات والشواهد يحتاج عينات ممثلة للحالات والشواهد. التحيز يميل لصالح اللقاحات (الأصحاء يطلبون التطعيم أكثر) ما يحاز VEF نحو الأعلى - وهذا سبب للثقة بالتقديرات المضبوطة. أبلغ عن VEF مع تسمية تصميمه وفترته الثقة، ولا تعرض أبدًا رقمًا تجريبيًا كأنه نتيجة ميدانية.</p> <h4 style="color:var(--green);margin-top:12px">🔬 Scientific Expansion - Expert Level - توسيع علمي</h4><p><b>EN: From individual protection to population impact. At coverage c, the population attack rate is c x AR-vaccinated + (1 - c) x AR-unvaccinated, and the population-level reduction against a no-vaccination counterfactual is 1 minus that mixture over AR-unvaccinated - which equals c x VEF when the comparison is clean. This separates two policy levers that are routinely confused: raising coverage moves the population number even when VEF is fixed, while repairing delivery moves VEF even at fixed coverage. Deciding which lever to pull first is exactly the scenario exercise of PU-26-6, and both levers feed the threshold arithmetic of PU-26-3.</b></p> <p><b>AR: من حماية الفرد إلى الأثر السكاني. عند تغطية c، معدل هجوم المجتمع = c × معدل هجوم المطعّمين + (1 - c) × معدل هجوم غير المطعّمين، والخفض السكاني مقابل سيناريو بلا تطعيم = 1 - (هذا الخليط ÷ معدل هجوم غير المطعّمين) — ويساوي c × VEF حين تكون المقارنة نظيفة. هذا يفصل رافعتين سياسيتين تُخلطان دائمًا: رفع التغطية يحرّك الرقم السكاني حتى مع ثبات VEF، وإصلاح التوصيل يحرّك VEF حتى مع ثبات التغطية. وتحديد الرافعة الأولى هو بالضبط تمرين السيناريوهات في PU-26-6، وكلتاهما تُغذي حسابات العتبة في PU-26-3.</b></p>`,
  worked_example: {
    title_en: "A 10-point field gap and its population meaning",
    title_ar: "فجوة ميدانية بعشر نقاط ومعناها السكاني",
    given: { trial_efficacy: "0.90", field_AR_unvaccinated: "0.20", field_AR_vaccinated: "0.04", achieved_coverage: "0.70" },
    steps_ar: [
      "VEF الميداني = 1 - 0.04/0.20 = 0.80",
      "الفجوة عن التجربة = 0.90 - 0.80 = 10 نقاط مئوية",
      "الخطر النسبي الميداني = 0.04/0.20 = 0.20؛ وفارق الهجوم = 0.16 لكل شخص",
      "معدل هجوم المجتمع عند تغطية 70% = 0.70 × 0.04 + 0.30 × 0.20 = 0.088",
      "الخفض السكاني مقابل عدم التطعيم = 1 - 0.088/0.20 = 56%"
    ],
    results: { VEF_field: "0.80", gap_vs_trial_points: "10", RR_field: "0.20", population_AR: "0.088", population_reduction: "56.0%" },
    interpretation_ar: "الفجوة العشرية تشير إلى خسارة في التوصيل أو الالتزام أو التوافق وليست فشلًا للقاح؛ وتغطية 70% تحوّل فعالية فردية 80% إلى خفض سكاني 56% — والاختيار بين إصلاح الرافعتين يُحسم بتمرين السيناريوهات."
  }
};

C["PU-26-5"] = {
  title_en: "SIR and SEIR Compartmental Models - Outbreak Modelling Concepts",
  title_ar: "نماذج المراتب SIR وSEIR — مفاهيم نمذجة الفاشيات",
  category: "Epidemiology",
  objectives: [
    "Read an SIR/SEIR model as a statement of assumptions, not as an oracle / قراءة نموذج SIR/SEIR كبيان افتراضات لا كوحي",
    "Connect R0, transmission and removal rates, early growth rate and final size / الربط بين R0 ومعدلي الانتقال والافتراق ومعدل النمو المبكر والحجم النهائي",
    "Use model outputs (doubling time, peak, final size) as scenario inputs to field decisions / استخدام مخرجات النموذج كمدخلات سيناريو لقرارات الميدان"
  ],
  content: `<p><b>EN: What the compartments encode.</b> An SIR model sorts the population into Susceptible, Infectious and Removed; SEIR inserts a latent (Exposed) stage when infections are not immediately infectious. Two rates drive everything: the transmission rate beta (new infections per susceptible-infectious pair per day) and the removal rate gamma (the inverse of the infectious period). Their ratio is R0 = beta/gamma when everyone is susceptible. The model is a machine for being consistent about consequences: give it assumptions and it returns growth rates, peak timing and final sizes that follow logically from those assumptions - nothing more.</p> <p><b>AR: ما تشفره المراتب.</b> نموذج SIR يوزع المجتمع على قابلين وعدوى ومزالين؛ ويضيف SEIR مرحلة كامنة (معرضين) حين لا تكون الإصابات معدية فور حدوثها. معدلان يحركان كل شيء: معدل الانتقال بيتا (إصابات جديدة لكل زوج قابل-معدٍ يوميًا) ومعدل الافتراق غاما (مقلوب فترة العدوى). ونسبتهما هي R0 = بيتا/غاما حين يكون الجميع قابلين. النموذج آلة للاتساق في العواقب: أعطه الافتراضات فيعيد معدلات نمو وتوقيت ذروة وأحجامًا نهائية تلزم منطقيًا من تلك الافتراضات - لا أكثر.</p> <p><b>EN: The three numbers that matter early.</b> The early exponential growth rate r is approximately beta minus gamma while the susceptible pool is nearly intact, giving a doubling time of ln(2)/r. The peak arrives when susceptibles fall to N/R0 - the moment each case stops replacing itself. The final size solves z = 1 - exp(-R0 x z), the share infected by the end if nothing changes; for R0 = 3 that is about 94% of the population. None of these numbers is a prediction until the assumptions - contact rates, infectious periods, mixing homogeneity - have been defended against field data.</p> <p><b>AR: الأرقام الثلاثة المبكرة.</b> معدل النمو الأسي المبكر r يساوي تقريبًا بيتا ناقص غاما ما دام مخزون القابلين شبه كامل، ويعطي زمن تضاعف ln(2)/r. وتأتي الذروة حين يهبط القابلون إلى N/R0 — لحظة توقف كل حالة عن تعويض نفسها. والحجم النهائي يحل المعادلة z = 1 - exp(-R0 × z)، نصيب المصابين في النهاية إن لم يتغير شيء؛ وعند R0 = 3 يكون نحو 94% من المجتمع. لا أحد من هذه الأرقام توقع حتى تُدافَع الافتراضات - معدلات المخالطة، فترات العدوى، تجانس الخلط - أمام البيانات الميدانية.</p> <h4 style="color:var(--green);margin-top:12px">🔬 Scientific Expansion - Expert Level - توسيع علمي</h4><p><b>EN: Using models without worshipping them. A compartmental model earns its place when it converts contested assumptions into comparable scenario outputs: what changes if the latent period doubles, if 30% of contacts are cut, if a share is already immune? Its failure modes are equally specific: fitting R0 without the generation interval it implies, reading the final size as an inevitable destiny when behaviour changes mid-course, and forgetting that the Exposed compartment delays the peak and can hide infectiousness before symptoms. Pair every model run with the data stream (U97) that could falsify it, and retire the model when that stream diverges.</b></p> <p><b>AR: استخدام النماذج دون تقديسها. يكسب النموذج مكانه حين يحوّل الافتراضات المتنازعًا إلى مخرجات سيناريو قابلة للمقارنة: ماذا يتغير إن ضاعفت فترة الكمون؟ إن قُطعت 30% من المخالطات؟ إن كان جزء محصّنًا مسبقًا؟ وأوضاع فشله محددة بالقدر نفسه: ملاءمة R0 دون فترة الجيل التي يوحي بها، وقراءة الحجم النهائي كمصير محتوم وسط تغيّر السلوك، ونسيان أن مرتب المعرضين يؤجل الذروة وقد يحجب العدوى قبل الأعراض. اقترن كل تشغيل للنموذج بتيار بيانات (U97) يمكنه دحضه، وأحلّ النموذج حين يتباعد ذلك التيار.</b></p>`,
  worked_example: {
    title_en: "One model, three decision numbers",
    title_ar: "نموذج واحد وثلاثة أرقام قرارية",
    given: { basic_reproduction_number: "3", infectious_period_days: "5", population: "10000" },
    steps_ar: [
      "معدل الافتراق غاما = 1/5 = 0.2 يوميًا؛ ومعدل الانتقال بيتا = R0 × غاما = 0.6",
      "النمو المبكر r = بيتا - غاما = 0.4 يوميًا؛ وزمن التضاعف = ln(2)/0.4 = 1.73 يومًا",
      "الذروة حين يهبط القابلون إلى N/R0 = 3,333 شخصًا",
      "الحجم النهائي يحل z = 1 - exp(-3z) فتكون z = 0.9402 أي 94.0% إن لم يتغير شيء",
      "قرار: كل خفض مبكر للمخالطة يربّح زمنًا أطول من نفس الخفض قرب الذروة"
    ],
    results: { beta_per_day: "0.60", r_per_day: "0.40", doubling_days: "1.73", peak_susceptibles: "3333.33", final_size_fraction: "0.9402" },
    interpretation_ar: "النموذج لا يقول ما سيحدث؛ بل يقول ما تترتب على افتراضاتك. زمن التضاعف 1.73 يومًا هو عاقبة الافتراضات الحالية، و94% هي فاتورة عدم التدخل — وكلاهما يتحرك فور تغيير بيتا أو غاما بالتدخل."
  }
};

C["PU-26-6"] = {
  title_en: "Scenario and Sensitivity Analysis - Decision Under Uncertainty",
  title_ar: "تحليل السيناريوهات والحساسية — القرار تحت عدم اليقين",
  category: "Epidemiology",
  objectives: [
    "Build a transparent scenario table from a simple transmission model / بناء جدول سيناريوهات شفاف من نموذج انتقال بسيط",
    "Run one-way sensitivity on the parameter that carries the most policy weight / تنفيذ حساسية أحادية على المعامل الأثقل وزنًا سياسيًا",
    "Identify the combined-intervention scenario that crosses the control threshold / تحديد سيناريو التدخل المركب الذي يعبر عتبة الضبط"
  ],
  content: `<p><b>EN: Scenarios are disciplined what-ifs.</b> A scenario table varies a small set of decision-controllable inputs (coverage, contact reduction, effectiveness achieved) over plausible ranges and reports the consequence (Re) for each combination - transparently, so any reader can see which assumption produced which number. Sensitivity analysis then varies one parameter at a time across its uncertainty range while holding the others fixed, to expose which assumption the recommendation actually stands on. If a recommendation survives the entire plausible range of a parameter, it is robust; if it flips within the range, the honest output is not a recommendation but a research-and-data demand.</p> <p><b>AR: السيناريوهات افتراضات منضبطة.</b> جدول السيناريوهات يغيّر مجموعة صغيرة من مدخلات القرار (التغطية، خفض المخالطة، الفعالية المتحققة) عبر نطاقات معقولة ويعرض النتيجة (Re) لكل تركيبة - بشفافية تتيح لأي قارئ رؤية أي افتراض أنتج أي رقم. ثم يغيّر تحليل الحساسية معاملًا واحدًا في كل مرة عبر نطاق عدم يقيين مع تثبيت الباقي، ليكشف أي افتراض تقوم عليه التوصية فعلًا. إن نجا التوصية من النطاق المعقول كله فهي متينة؛ وإن انقلبت داخله فالناتج الصادق ليس توصية بل طلب بحث وبيانات.</p> <p><b>EN: The decision arithmetic.</b> With basic reproduction number R0, achieved coverage c and field effectiveness VE, the effective reproduction number is Re = R0 x (1 - c x VE). The threshold coverage is c* = (1 - 1/R0)/VE - the value at which Re crosses 1. Scenarios show where you stand relative to c*; sensitivity on VE shows how much of your safety margin depends on a number you do not fully control. The most decision-relevant scenario is usually the combined one: a modest contact reduction multiplies with vaccination because it lowers the R0 that coverage must beat.</p> <p><b>AR: حساب القرار.</b> عند عدد استنساخ أساسي R0 وتغطية متحققة c وفعالية ميدانية VE: يكون Re = R0 × (1 - c × VE). وعتبة التغطية c* = (1 - 1/R0) ÷ VE — القيمة التي يعبر عندها Re حد 1. السيناريوهات تُظهر موقعك من c*؛ وحساسية VE تُظهر كم من هامش أمانك معلّق برقم لا تتحكم به كليًا. والسيناريو الأكثر صلة بالقرار هو عادة المركب: خفض مخالطة معتدل تتضاعف قيمته مع التطعيم لأنه يخفض R0 التي يجب أن تتغلب عليها التغطية.</p> <h4 style="color:var(--green);margin-top:12px">🔬 Scientific Expansion - Expert Level - توسيع علمي</h4><p><b>EN: Presenting to decision-makers. Lead with the crossing point (which scenario gets under Re = 1), not with the table; then show the one-way sensitivity that most threatens the conclusion; then state the data acquisition that would narrow that parameter - turning uncertainty into an actionable monitoring plan rather than an excuse. Common failure: varying all parameters at once (scenario soup) and reporting the extreme corner as if it were a finding. Tie every table to a decision owned by a named role at a stated review date; an analysis without an owner and a review point is documentation, not decision support.</b></p> <p><b>AR: العرض أمام صانع القرار. ابدأ بنقطة العبور (أي سيناريو ينزل تحت Re = 1) لا بالجدول؛ ثم اعرض الحساسية الأحادية الأكثر تهديدًا للخلاصة؛ ثم حدد اكتساب البيانات الذي سيضيّق ذلك المعامل — محوّلًا عدم اليقين إلى خطة رصد قابلة للتنفيذ لا عذرًا. الفشل الشائع: تغيير كل المعاملات معًا (شوربة سيناريوهات) وعرض الزاوية القصوى كأنها نتيجة. اربط كل جدول بقرار له مالك محدد ودور مراجعة محدد؛ فالتحليل بلا مالك ونقطة مراجعة وثيقة لا دعم قرار.</b></p>`,
  worked_example: {
    title_en: "Three coverage scenarios, one sensitivity, one combined answer",
    title_ar: "ثلاثة سيناريوهات تغطية وحساسية واحدة وإجابة مركبة",
    given: { basic_reproduction_number: "4", vaccine_effectiveness_field: "0.85", coverage_scenarios: "0.40 / 0.60 / 0.80", sensitivity_VE: "0.75", contact_reduction_combined: "0.30" },
    steps_ar: [
      "Re عند تغطية 40% = 4 × (1 - 0.34) = 2.64",
      "Re عند 60% = 4 × (1 - 0.51) = 1.96",
      "Re عند 80% = 4 × (1 - 0.68) = 1.28 أي قريب لكنه فوق العتبة",
      "عتبة التغطية c* = (1 - 1/4)/0.85 = 88.2%",
      "حساسية: عند فعالية 0.75 وتغطية 80% يصبح Re = 1.60",
      "المركب: خفض مخالطة 30% يخفض R0 الفعال إلى 2.8 فتصبح Re = 2.8 × 0.32 = 0.90 تحت العتبة"
    ],
    results: { Re_c40: "2.64", Re_c60: "1.96", Re_c80: "1.28", threshold_coverage: "88.24%", Re_VE75_c80: "1.60", Re_combined: "0.90" },
    interpretation_ar: "لا تغطية واقعية وحدها تصل 88.2% خلال النافذة الزمنية؛ لكن خفض مخالطة 30% مع تغطية 80% ينزل بالفاشية تحت العتبة عند 0.90. التوصية مركبة ومتينة ضمنيًا عبر حساسية الفعالية — مع متطلب رصد يعيد الحساب كل أسبوعين."
  }
};

module.exports = C;
