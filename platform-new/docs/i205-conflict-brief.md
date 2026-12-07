# I-205 Conflict Brief — P4

**الحالة: مفتوح. القرار محفوظ لصاحب المستودع — لا دمج صامت، ولا إعادة تسمية.**
المصدر: `data/i205-conflict.json` (مستخرج حرفيًا من `EPIACADEMY-V2.4.3-BATCH20c-OPTIMIZED.html` بواسطة `tools/extract_p4_sources.py`).

هذا المستند يعرض التعريفين والأدلة فقط، ولا يحسم التعارض ولا يقدم توصية إلزامية.

## التعريفان

| | التعريف A | التعريف B |
|---|---|---|
| **المصدر** | MIYAR_ASSIGN (كما ورد في سجل التحقق القديم) | Pack 13 (v0.23–v0.34 متطابقة، 2,289 حرفًا) |
| **العنوان** | Applied Biostatistics: Tests and Intervals | Association & Impact |
| **المحتوى** | t-test, chi-square, CI, power | RR, RD, OR, AF, PAF, NNT/NNH |

## الأدلة الحرفية

**من فقرة التعارض الموثقة في الملف القديم (byte offset 3,003,512):**

> "Open conflict - NOT resolved by renaming: MIYAR_ASSIGN lists code I-205 as 'Applied Biostatistics: Tests and Intervals' (t-test, chi-square, CI, power). Pack 13 itself defines I-205 as 'Association & Impact' (RR, RD, OR, AF, PAF, NNT). These are different courses sharing one code. Pack 13 is built on its own L1-L3 + F-103 + F-101 training table. The MIYAR_ASSIGN entry is NOT used as a source for Pack 13 content. The code conflict remains open for a user decision - no silent merge, no renaming."

**من أهداف Pack 13 (byte offset 3,004,091):**

> LO1: From one 2x2, calculate risks, RR, RD, OR with correct denominators, and state what each answers.
> LO2: Distinguish RR from OR: OR approximates RR only when the outcome is rare in both groups; when the outcome is common, OR is further from 1 than RR.
> LO3: Calculate AFe = (RR-1)/RR and PAF = Pe(RR-1)/[1+Pe(RR-1)], always with the "if causal" condition, and explain why PAF is smaller than AFe when not everyone is exposed.
> LO4: Calculate NNT/NNH = 1/RD, report it with its RD, period, and causal caveat; use it to communicate, never to prove.
> LO5: Audit a 2x2 before interpreting: facility completeness + field completeness (exposure/outcome), denominator match, small cells, fair-comparison checklist, stratification before trusting the crude.
> LO6: Interpret an association as a description generating a hypothesis, not causal proof; name chance, bias, confounding, temporality checks.
> LO7: Choose RR vs RD vs PAF vs NNT for the decision at hand (researcher vs programme manager vs planner), and state what each does NOT answer.

## علاقة كل تعريف بالوحدات الـ99

| التعريف | الوحدات المرتبطة (حسب العناوين) |
|---|---|
| A — Tests and Intervals | U52 (t-test)، U60 (اختبارات لا معاملية)، U59 (chi-square — مجاورة) |
| B — Association & Impact | U46/U47 (عائلة RR-OR)، U48 (عائلة AF/PAF — وحدات مجاورة بالعنوان) |

عدد تكرارات الرمز I-205 في الملف: **36**.

## الملاحظات المحايدة

1. التعريفان يصفان **مقررين مختلفين فعلاً** يتشاركان رمزًا واحدًا: A إحصاء تطبيقي (اختبارات وفواصل ثقة)، B مقاييس ارتباط وأثر وبائية. لا يغطي أحدهما الآخر.
2. Pack 13 له محتوى كامل بأهداف تعلم (LO1–LO7)؛ تعريف A موثق كإدخال جدولة (MIYAR_ASSIGN) دون محتوى كامل مقابله في المصدر نفسه.
3. سجل المقررات الحالي (`data/courses.json`) يسجل I-205 = "Outbreak Investigation" وI-209 = "Association & Impact" كعنوانين مستخرجين من 31 مقررًا — وهذا **لا يغلق التعارض**؛ إنه التسجيل الحالي فقط.
4. أي حسم (إعادة تسمية أحد الرمزين، أو دمج، أو فصل) قرار ملك لصاحب المستودع. حتى ذلك الحين: يبقى التعارض مفتوحًا في `data/i205-conflict.json` و`data/courses.json` (open_conflicts)، ويبقى كل ربط للوحدات U46–U48 وU52/U59/U60 بالمقرر I-205 مؤقتًا (provisional).

## الخيارات المتاحة (للاستعراض فقط — لا قرار هنا)

1. إبقاء I-205 لعائلة الارتباط والأثر (تعريف B) وإعطاء الإحصاء التطبيقي رمزًا مستقلًا.
2. إبقاء I-205 للإحصاء التطبيقي (تعريف A) ونقل عائلة الارتباط إلى رمز آخر (مثل I-209 الحالي).
3. فصل: مقرران مستقلان برمزين مختلفين، مع توثيق كل مصدر.
4. عدم الحسم الآن — تبقى الحالة مفتوحة كما هي.
