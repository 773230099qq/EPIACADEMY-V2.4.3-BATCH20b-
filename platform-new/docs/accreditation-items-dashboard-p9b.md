# EPIACADEMY — P9b Accreditation Item Dashboard

تاريخ التقييم المثبّت: 2026-01-05 · المحرك: p9b-engine-1.0 · المعايير: p9b-standards-2.0

## 1) البطاقات حسب النوع (أبعاد الجودة مفصولة)

| النوع | العدد | IA | Validated | Conditional | Under Review | متوسط اكتمال البيانات | متوسط الاستيفاء البنيوي | التحقق العلمي (توزيع) | الفاعلية المثبتة |
|---|---|---|---|---|---|---|---|---|---|
| unit | 99 | 8 | 0 | 27 | 64 | 1 | 0.943 | escalate_specialist:87 verified_automated:9 insufficient_evidence:3 | not_assessed |
| course | 32 | 0 | 0 | 32 | 0 | 1 | 0.766 | escalate_specialist:32 | not_assessed |
| lab | 13 | 0 | 10 | 3 | 0 | 1 | 1 | verified_documented_review:10 escalate_specialist:3 | not_assessed |
| assessment | 7 | 0 | 1 | 3 | 3 | 1 | 1 | escalate_specialist:7 | not_assessed |
| calculator | 14 | 0 | 6 | 0 | 8 | 1 | 0.714 | verified_independent_reference:6 escalate_specialist:8 | not_assessed |

## 2) الإجماليات حسب الحالة

| الحالة | العدد |
|---|---|
| Conditional | 65 |
| Under Review | 75 |
| Internally Accredited | 8 |
| Validated | 17 |
| **الإجمالي** | **165** |

## 3) شاشات المخاطر (موثقة في المعايير، عالية الحساسية [D])

- R1 (محتوى قياس وبائي + نمط رقمي): 87 وحدة
- R3 (لغة سببية \b(proves|causes)\b): 32 وحدة
- E1c (بلا مرساة معجم): 23 وحدة
- R2 (قرارات ربط مفتوحة): 3 وحدات (U008, U017, U096)

شاشة R1 المعتمدة هنا تعريف حتمي عالي الحساسية [D]: 87 وحدة مُعلَّمة في بيانات 2026-01-05. التقدير الاستكشافي في تجهيز P9b (شاشة القرب 60 حرفاً) أعطى 69 وحدة — الفرق موثق: التعريف الملتزَم أوسع عمداً حتى لا تصل أي وحدة ذات محتوى رقمي وبائي إلى الاعتماد الآلي دون مراجعة أرقامها. تعريف الشاشة مسجّل نصياً أعلاه وقابل لإعادة التشغيل حرفياً من المولّد.

## 4) مطابقة سجل المقررات

بطاقات المقررات = **32 = 31 مقرراً كامل التعريف + بطاقة تعارض I-205**. لا مقرراً في السجل تُرك بلا تقييم. التوثيق الكامل: docs/course-registry-reconciliation-p9b.md — P-402/E-505/E-506 إعلانات بلا محتوى قابل للتقييم ومحفوظة كما هي.

## 5) الحاسبات — خطة التحقق المستقل

- **6 منفَّذة** (executed_p7d_hand_derived) → Validated بسقف المجال: risk_ratio, odds_ratio, proportion_ci, sample_size_proportion, diagnostic_accuracy, vaccine_efficacy.
- **8 مخطَّطة** (planned) → Under Review: standardized_rate, incidence_density, cfr/attack_rate/prevalence, correlation, central_tendency, bayes_posterior, z_score, anova_oneway.
- مرور اختبارات JavaScript ليس دليلاً كافياً على الصلاحية الإحصائية — الخطة: data/calculator-verification-plan-p9b.json.

## 6) الإجراءات التصحيحية V2

إجمالي: 65 إجراءً قابلاً للإغلاق (فجوة، دليل، مخرج، معيار قبول، مسؤول، حالة، دليل إعادة تقييم). توزيع الحالات: planned=58, blocked_pending_owner=4, open=3.

## 7) معايرة العتبات [D]

التوزيع الملاحظ (n=165): min=0, p25=1, median=1, p75=1, max=1 → عتبة مقترحة 1 **للدورة التالية فقط، بلا أثر رجعي**.

## 8) الفجوات المعلنة (لا تُغلق بصمت)

- GAP-C67 (الكفاءات التاريخية الـ67) — فجوة مستقلة.
- I-205 — محفوظة للمالك، لا دمج صامت.
- GAP-FIELD-CAL — لا فاعلية تعليمية مثبتة ولا معايرة ميدانية منفَّذة.
- PC-7 — مقترحة بانتظار مراجعة أكاديمية مستقلة (قرار المالك المسجل في P7d).
- بنوك AP — مؤلَّفة حديثاً بانتظار مراجعة متخصصة مستقلة (authored_p9b_pending_specialist_review).
- 8 حاسبات بانتظار تنفيذ بنود التحقق المستقل.

## 9) إعادة التوليد

```bash
node tests/gen_accreditation_items_p9b.js
node tests/verify.js
node tests/test_accreditation_p9b.js
```
