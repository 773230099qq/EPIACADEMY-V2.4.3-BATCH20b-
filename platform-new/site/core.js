/* EPIACADEMY core — learner shell. Content loads on demand from data/.
   Data paths resolve relative to site/, with fallback to platform-new root,
   so the app works whether served from /site/ or from platform-new root. */
(function () {
  "use strict";

  var LEVELS = [
    { id: "L1", name: "Foundation — التأسيسي", desc: "لغة الوبائيات الأساسية: الوصف، القياس الأولي، أساسيات الترصد.",
      align: "مواءمة معيارية: Tier 1 في الأكاديميات الأوروبية لطبّ الوبائيات (AEC) · Frontline في برامج علم الأوبئة الميداني (FETP).",
      prereq: "المتطلبات السابقة: لا شيء — هذه هي نقطة الدخول.",
      assess: "التقييم: حساب + وصف + قائمة خط + منحنى، ثم مهام أداء مستقلة." },
    { id: "L2", name: "Intermediate — المتوسط", desc: "الانتقال إلى القياس والتفسير: مقاييس الارتباط، الإحصاء الاستدلالي، تصميم الدراسات.",
      align: "مواءمة معيارية: Tier 2 (AEC) · Intermediate (FETP).",
      prereq: "المتطلبات السابقة: إتمام مستوى التأسيس (F-101 إلى F-108).",
      assess: "التقييم: جداول 2×2 + طبّقية + تقييم ترصد، ثم مهام أداء مستقلة." },
    { id: "L3", name: "Advanced — المتقدم", desc: "التحليل المتقدم والاستدلال السببي ونقد الأدلة وإدارة الفاشيات.",
      align: "مواءمة معيارية: Tier 3a (AEC) · Advanced (FETP).",
      prereq: "المتطلبات السابقة: إتمام المستوى المتوسط (I-201 إلى I-209).",
      assess: "التقييم: DAG + تحليل + نموذج + حساسية، ثم مهام أداء مستقلة." },
    { id: "L4", name: "Professional — المهني", desc: "ممارسة مهنية كاملة: إدارة بيانات، تحليل ترصد، تقييم برامج، قيادة وقرار. (قيَد التأسيس — مسودة منهج بانتظار الاعتماد)",
      align: "مواءمة معيارية: ممارسة مُوكَّلة عبر EPAs (ten Cate) مع أدوات تقييم العمل (Norcini).",
      prereq: "المتطلبات السابقة: إتمام المستوى المتقدم (A-301 إلى A-307).",
      assess: "التقييم: تحقيق فاشية + SitRep + قرار قابل للدفاع، ثم مهام أداء مستقلة." },
    { id: "L5", name: "Expert — الخبير", desc: "بحث أصيل، تركيب أدلة، سياسات صحية وقيادة منظومات. (قيَد التأسيس)",
      align: "مواءمة معيارية: قيادة علمية Tier 3b (AEC) مع حجة صلاحية لقرارات الاعتماد (Kane).",
      prereq: "المتطلبات السابقة: إتمام المستوى المهني (P-401 إلى P-404).",
      assess: "التقييم: مشروع ختامي + دفاع + ملف مهني، ثم مهام أداء مستقلة." }
  ];

  var state = {
    units: null,
    dict: null,
    quiz: null,
    calcs: null,
    labs: null,
    comps: null,
    courses: null,
    tasks: null,
    lessonMap: { assignments: {} },
    done: JSON.parse(localStorage.getItem("epiacademy.done") || "{}")
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function saveDone() {
    localStorage.setItem("epiacademy.done", JSON.stringify(state.done));
  }
  function show(view) {
    var views = document.querySelectorAll(".view");
    for (var i = 0; i < views.length; i++) views[i].classList.remove("active");
    var v = $("#view-" + view);
    if (v) v.classList.add("active");
    var btns = document.querySelectorAll("#mainNav button");
    for (var j = 0; j < btns.length; j++) {
      btns[j].classList.toggle("active", btns[j].getAttribute("data-view") === view ||
        (view === "unit" && btns[j].getAttribute("data-view") === "levels"));
    }
    window.scrollTo(0, 0);
  }

  /* ---------- data loading (embedded release, then multi-base fetch) ----------
     The single-file release embeds all datasets under window.EPIACADEMY_EMBED
     keyed by the same candidate paths used by the multi-file version, so the
     release works from file:// with zero network access. */
  function dataCandidates(name) {
    return ["data/" + name, "../data/" + name];
  }
  function embeddedValue(path) {
    var emb = window.EPIACADEMY_EMBED;
    if (!emb || !emb.data) return null;
    return Object.prototype.hasOwnProperty.call(emb.data, path) ? emb.data[path] : null;
  }
  function fetchJSON(url) {
    var emb = embeddedValue(url);
    if (emb !== null) return Promise.resolve(emb);
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status + " " + url);
      return r.json();
    });
  }
  function fetchData(name) { return fetchFirst(dataCandidates(name)); }
  function decodeEntities(s) {
    if (!s) return s;
    return String(s)
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/>/g, ">")
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  }
  function fetchFirst(candidates) {
    var idx = 0;
    function attempt() {
      if (idx >= candidates.length) {
        return Promise.reject(new Error("Not found at any data path: " + candidates.join(", ")));
      }
      return fetchJSON(candidates[idx++]).catch(attempt);
    }
    return attempt();
  }

  /* ---------- Levels ---------- */
  function renderLevels() {
    var root = $("#view-levels");
    root.innerHTML = "";
    var grid = el("div", "grid");
    LEVELS.forEach(function (lv) {
      var count = state.units
        ? state.units.filter(function (u) { return u.provisional_level === lv.id; }).length
        : null;
      var card = el("div", "card");
      var badge = el("span", "level-badge" + (count ? "" : " tbd"),
        count ? lv.id + " · " + count + " وحدة" : lv.id + " · قيَد التأسيس");
      card.appendChild(badge);
      card.appendChild(el("h3", null, lv.name));
      card.appendChild(el("p", null, lv.desc));
      if (lv.align) card.appendChild(el("p", "level-align", lv.align));
      if (lv.prereq) card.appendChild(el("p", "level-prereq", lv.prereq));
      if (lv.assess) card.appendChild(el("p", "level-assess", lv.assess));
      card.addEventListener("click", function () { renderLevelUnits(lv.id); });
      grid.appendChild(card);
    });
    root.appendChild(el("h2", null, "المستويات الأكاديمية الخمسة"));
    root.appendChild(el("p", "empty-note",
      "الربط الأولي للوحدات معتمد كأساس عمل قابل للنقض ويُراجع وحدة-بوحدة قبل الاعتماد النهائي."));
    root.appendChild(grid);
  }

  function renderLevelUnits(levelId) {
    var root = $("#view-unit");
    root.innerHTML = "";
    var back = el("button", "back-btn", "← رجوع إلى المستويات");
    back.addEventListener("click", function () { show("levels"); });
    root.appendChild(back);
    var lv = LEVELS.filter(function (x) { return x.id === levelId; })[0];
    root.appendChild(el("h2", null, lv.name));
    var grid = el("div", "grid");
    state.units.filter(function (u) { return u.provisional_level === levelId; })
      .forEach(function (u) {
        var card = el("div", "card unit-item");
        card.appendChild(el("span", "level-badge", "U" + u.id + " · " + u.level));
        card.appendChild(el("h3", null, u.title));
        if (u.objectives && u.objectives.length)
          card.appendChild(el("p", "obj", u.objectives.join(" — ")));
        if (state.done["U" + u.id]) card.appendChild(el("p", "done-mark", "✓ مُنجز"));
        card.addEventListener("click", function () { renderUnit(u); });
        grid.appendChild(card);
      });
    root.appendChild(grid);
    show("unit");
  }

  function renderUnit(u) {
    var root = $("#view-unit");
    root.innerHTML = "";
    var back = el("button", "back-btn", "← رجوع إلى " + u.provisional_level);
    back.addEventListener("click", function () { renderLevelUnits(u.provisional_level); });
    root.appendChild(back);

    var head = el("div", "card");
    head.appendChild(el("span", "level-badge", "U" + u.id + " · " + u.level + " · " + (u.category || "")));
    head.appendChild(el("h2", null, u.title));
    if (u.objectives && u.objectives.length) {
      var objList = el("ul");
      u.objectives.forEach(function (o) { objList.appendChild(el("li", null, o)); });
      head.appendChild(objList);
    }
    var doneBtn = el("button", "open-lesson",
      state.done["U" + u.id] ? "✓ مُنجز — إلغاء" : "تحديد كمُنجز");
    doneBtn.addEventListener("click", function () {
      if (state.done["U" + u.id]) delete state.done["U" + u.id];
      else state.done["U" + u.id] = true;
      saveDone();
      renderUnit(u);
    });
    head.appendChild(doneBtn);
    root.appendChild(head);

    var body = el("div", "lesson-body");
    body.innerHTML = u.content || "";
    root.appendChild(body);

    /* Lesson availability comes from the generated assignment
       (data/lesson-assignment-p23.json), not from identity numbering. A unit
       with no verified topic-matched lesson shows no full-lesson button. */
    var lessonFiles = (state.lessonMap && state.lessonMap.assignments &&
      state.lessonMap.assignments["u" + u.id] && state.lessonMap.assignments["u" + u.id].lesson_files) || [];
    lessonFiles.forEach(function (lf, li) {
      var openBtn = el("button", "open-lesson",
        li === 0 ? "فتح الدرس الكامل" : "درس مرافق (" + (li + 1) + ")");
      openBtn.addEventListener("click", function () {
        fetchFirst(dataCandidates(lf))
          .then(function (html) {
            var full = el("div", "lesson-body");
            full.innerHTML = html;
            root.appendChild(full);
            openBtn.disabled = true;
            openBtn.textContent = "الدرس الكامل معروض أدناه";
          })
          .catch(function () { openBtn.textContent = "تعذّر تحميل الدرس الكامل"; });
      });
      root.appendChild(openBtn);
    });
    show("unit");
  }

  /* ---------- Dictionary ---------- */
  function renderDictionary() {
    var root = $("#view-dictionary");
    if (root.children.length) { show("dictionary"); return; }
    root.appendChild(el("h2", null, "قاموس المصطلحات العلمية — 1000 مصطلح"));
    var input = el("input", "search-box");
    input.type = "search";
    input.placeholder = "ابحث بالإنجليزية أو العربية…";
    root.appendChild(input);
    var results = el("div", "grid");
    root.appendChild(results);
    input.addEventListener("input", function () {
      dictSearch(input.value.trim(), results);
    });
    dictSearch("", results);
    show("dictionary");
  }

  function dictSearch(q, results) {
    var ql = q.toLowerCase();
    var hits = state.dict.filter(function (t) {
      return !ql || (t.en || "").toLowerCase().indexOf(ql) >= 0 ||
        (t.ar || "").indexOf(ql) >= 0;
    }).slice(0, 60);
    results.innerHTML = "";
    if (!hits.length) {
      results.appendChild(el("p", "empty-note", "لا نتائج."));
      return;
    }
    hits.forEach(function (t) {
      var card = el("div", "card term-card");
      card.appendChild(el("h3", null, t.en + " — " + t.ar));
      if (t.pron) card.appendChild(el("p", "pron", t.pron));
      if (t.cat) card.appendChild(el("p", "cat", t.cat));
      if (t.example) card.appendChild(el("p", "example", t.example));
      if (t.exampleAr) card.appendChild(el("p", "exampleAr", t.exampleAr));
      results.appendChild(card);
    });
    if (state.dict.length > 60 && ql === "") {
      results.appendChild(el("p", "empty-note", "اعرض أول 60 مصطلحًا — ابحث لتضييق النتائج."));
    }
  }

  /* ---------- Calculators (independent component) ---------- */
  function renderCalculators() {
    if (state.calcs) { buildCalculators(); return; }
    fetchData("calculators.json").then(function (defs) {
      state.calcs = defs;
      buildCalculators();
    }).catch(function (e) {
      show("calculators");
      $("#view-calculators").appendChild(
        el("p", "empty-note", "تعذر تحميل تعريفات الحاسبات: " + e.message));
    });
  }

  function buildCalculators() {
    var root = $("#view-calculators");
    root.innerHTML = "";
    root.appendChild(el("h2", null, "الحاسبات الوبائية — 12 حاسبة"));
    root.appendChild(el("p", "empty-note",
      "معادلات ورسائل الحماية مطابقة للحاسبات المتحقَّق منها (اختبار تكافؤ 15/15)."));
    var grid = el("div", "grid");
    state.calcs.forEach(function (def) {
      var card = el("div", "card calc-card");
      card.appendChild(el("span", "level-badge", def.legacy_ref));
      card.appendChild(el("h3", null, def.title_en + " — " + def.title_ar));
      var form = el("div", "calc-inputs");
      def.inputs.forEach(function (inp) {
        var field = el("label", "calc-field");
        field.appendChild(el("span", null, inp.label_en + " / " + inp.label_ar));
        var input = el("input");
        input.type = "number";
        input.step = "any";
        input.dataset.key = inp.key;
        field.appendChild(input);
        form.appendChild(field);
      });
      card.appendChild(form);
      var runBtn = el("button", "open-lesson", "احسب");
      var out = el("p", "calc-out", "");
      runBtn.addEventListener("click", function () {
        var values = {};
        var inputs = form.querySelectorAll("input");
        for (var i = 0; i < inputs.length; i++) values[inputs[i].dataset.key] = inputs[i].value;
        try {
          out.textContent = window.EPIACADEMY_CALC.compute(def, values);
        } catch (err) {
          out.textContent = "خطأ: " + err.message;
        }
      });
      card.appendChild(runBtn);
      card.appendChild(out);
      grid.appendChild(card);
    });
    root.appendChild(grid);
    show("calculators");
  }

  /* ---------- Knowledge check (independent component) ---------- */
  var QUIZ_BANKS = [
    { id: "F", name: "أساسيات (Foundation)" },
    { id: "I", name: "متوسط (Intermediate)" },
    { id: "E", name: "متقدم (Advanced)" }
  ];

  function renderQuiz() {
    if (state.quiz) { buildQuiz("F"); return; }
    fetchData("quizzes.json").then(function (banks) {
      state.quiz = banks;
      buildQuiz("F");
    }).catch(function (e) {
      show("quiz");
      $("#view-quiz").appendChild(
        el("p", "empty-note", "تعذر تحميل بنوك الأسئلة: " + e.message));
    });
  }

  function buildQuiz(bankId) {
    var root = $("#view-quiz");
    root.innerHTML = "";
    root.appendChild(el("h2", null, "فحص معرفة"));
    var tabs = el("div", "quiz-tabs");
    QUIZ_BANKS.forEach(function (b) {
      var n = state.quiz[b.id] ? state.quiz[b.id].length : 0;
      var btn = el("button", "quiz-tab" + (b.id === bankId ? " active" : ""),
        b.name + " (" + n + ")");
      btn.addEventListener("click", function () { buildQuiz(b.id); });
      tabs.appendChild(btn);
    });
    root.appendChild(tabs);

    var items = state.quiz[bankId] || [];
    var answers = [];
    items.forEach(function (item, qi) {
      var card = el("div", "card quiz-item");
      card.appendChild(el("h3", null, (qi + 1) + ". " + item.q));
      var chosen = { v: null };
      answers.push(chosen);
      var opts = el("div", "quiz-opts");
      item.a.forEach(function (opt, oi) {
        var lab = el("label", "quiz-opt");
        var radio = el("input");
        radio.type = "radio";
        radio.name = "q" + qi;
        radio.value = String(oi);
        radio.addEventListener("change", function () { chosen.v = oi; });
        lab.appendChild(radio);
        lab.appendChild(document.createTextNode(opt));
        opts.appendChild(lab);
      });
      card.appendChild(opts);
      root.appendChild(card);
    });

    var scoreBtn = el("button", "open-lesson", "تصحيح");
    var feedback = el("div", "quiz-feedback", "");
    scoreBtn.addEventListener("click", function () {
      var score = 0;
      feedback.innerHTML = "";
      items.forEach(function (item, qi) {
        var line = el("p", null, "");
        if (answers[qi].v === item.c) {
          score++;
          line.textContent = "✓ " + (qi + 1) + " — صحيح. " + item.ex;
          line.className = "quiz-ok";
        } else {
          line.textContent = "✗ " + (qi + 1) + " — الإجابة الصحيحة: " + item.a[item.c] + ". " + item.ex;
          line.className = "quiz-bad";
        }
        feedback.appendChild(line);
      });
      var total = el("p", "quiz-score", "النتيجة: " + score + " / " + items.length);
      feedback.insertBefore(total, feedback.firstChild);
    });
    root.appendChild(scoreBtn);
    root.appendChild(feedback);
    root.appendChild(el("p", "empty-note",
      "تنبيه: هذا تدريب معرفة فقط — ليس بوابة انتقال بين المستويات. الانتقال يتطلب نظام التقييم الكامل (تطبيق عملي + Rubrics + أدلة أداء)."));
    show("quiz");
  }

  /* ---------- Labs (independent component) ---------- */
  var LAB_FAMILIES = [
    { id: "lab", name: "مختبرات أساسية" },
    { id: "applied", name: "وحدات تطبيقية" },
    { id: "skills", name: "مختبرات مهارات (بيانات اصطناعية)" },
    { id: "stub", name: "مخططات لم تكتمل بعد" }
  ];
  var LAB_STATUS = {
    ready: "جاهز للتدريب",
    under_correction: "تحت التصحيح — لا يُدرَّس كما هو",
    synthetic_training: "بيانات تدريبية اصطناعية فقط",
    stub: "مخطط — بانتظار التأليف"
  };

  function renderLabs() {
    if (state.labs) { buildLabs(); return; }
    Promise.all([
      fetchData("labs.json"),
      fetchData("competencies.json")
    ]).then(function (res) {
      state.labs = res[0];
      state.comps = res[1];
      buildLabs();
    }).catch(function (e) {
      show("labs");
      $("#view-labs").appendChild(
        el("p", "empty-note", "تعذر تحميل المختبرات: " + e.message));
    });
  }

  function buildLabs() {
    var root = $("#view-labs");
    root.innerHTML = "";
    root.appendChild(el("h2", null, "المختبرات والتطبيقات العملية"));

    var compCard = el("div", "card comp-card");
    compCard.appendChild(el("h3", null, "الكفاءات العملية الست — مخرجات قابلة للتقييم"));
    var compList = el("ul");
    state.comps.forEach(function (c) {
      var li = el("li");
      li.appendChild(el("strong", null, c.id + " — " + c.name_ar + ": "));
      li.appendChild(document.createTextNode(c.task_ar));
      compList.appendChild(li);
    });
    compCard.appendChild(compList);
    root.appendChild(compCard);

    LAB_FAMILIES.forEach(function (fam) {
      var items = state.labs.filter(function (l) { return l.family === fam.id; });
      if (!items.length) return;
      root.appendChild(el("h3", "lab-family-title", fam.name));
      var grid = el("div", "grid");
      items.forEach(function (lab) {
        var card = el("div", "card lab-card");
        var badge = el("span", "level-badge lab-status-" + lab.status, LAB_STATUS[lab.status] || lab.status);
        card.appendChild(badge);
        card.appendChild(el("h3", null, lab.title_en || lab.title_ar));
        if (lab.title_ar && lab.title_en) card.appendChild(el("p", null, lab.title_ar));
        var detail = el("div", "lab-detail");
        detail.innerHTML = lab.html;
        detail.style.display = "none";
        var openBtn = el("button", "open-lesson", "عرض المختبر");
        openBtn.addEventListener("click", function () {
          var open = detail.style.display !== "none";
          detail.style.display = open ? "none" : "block";
          openBtn.textContent = open ? "عرض المختبر" : "إخفاء";
        });
        card.appendChild(openBtn);
        card.appendChild(detail);
        grid.appendChild(card);
      });
      root.appendChild(grid);
    });
    root.appendChild(el("p", "empty-note",
      "جميع بيانات المختبرات تدريبية اصطناعية. المختبرات 6–8 مخططات لم تكتمل، والتطبيق ب تحت تصحيح موثق — تُعرض بحالتها الحقيقية دون إخفاء."));
    show("labs");
  }

  /* ---------- Courses (academic catalog) ---------- */
  var COURSE_LEVELS = [
    { key: "Foundation", ar: "التأسيسي" },
    { key: "Intermediate", ar: "المتوسط" },
    { key: "Advanced", ar: "المتقدم" },
    { key: "Professional", ar: "المهني" },
    { key: "Expert", ar: "الخبير" }
  ];

  function renderCourses() {
    if (state.courses) { buildCourses(); return; }
    fetchData("courses.json").then(function (data) {
      state.courses = data;
      buildCourses();
    }).catch(function (e) {
      show("courses");
      $("#view-courses").appendChild(
        el("p", "empty-note", "تعذر تحميل دليل المساقات: " + e.message));
    });
  }

  function buildCourses() {
    var root = $("#view-courses");
    root.innerHTML = "";
    root.appendChild(el("h2", null, "دليل المساقات الأكاديمية"));
    var catalog = (state.courses && state.courses.courses) || [];
    COURSE_LEVELS.forEach(function (lv) {
      var items = catalog.filter(function (c) { return c.level === lv.key; });
      if (!items.length) return;
      root.appendChild(el("h3", "lab-family-title", "المستوى " + lv.ar + " — " + lv.key));
      var grid = el("div", "grid");
      items.forEach(function (c) {
        var card = el("div", "card course-card");
        card.appendChild(el("span", "level-badge", c.code));
        card.appendChild(el("h3", null, c.title_en ? decodeEntities(c.title_en) : ""));
        card.appendChild(el("p", "course-title-ar", c.title_ar ? decodeEntities(c.title_ar) : ""));
        card.appendChild(el("p", "course-hours",
          "الساعات المعتمدة: " + c.hours + " ساعة"));
        grid.appendChild(card);
      });
      root.appendChild(grid);
    });
    var totalHours = catalog.reduce(function (s, c) { return s + (c.hours || 0); }, 0);
    root.appendChild(el("p", "empty-note",
      catalog.length + " مساقاً أكاديمياً · " + totalHours + " ساعة معتمدة إجمالاً."));
    show("courses");
  }

  /* ---------- Progress ---------- */
  function renderAssessments() {
    var root = $("#view-assessments");
    root.innerHTML = "";
    root.appendChild(el("h2", null, "مهام الأداء المستقل"));
    fetchData("assessment-tasks-learner-p34.json").then(function (doc) {
      state.tasks = doc;
      if (root.children.length > 2) return;
      root.appendChild(el("p", "empty-note", doc.note || ""));
      var intro = el("p", null, "لكل مهمة: اقرأ السيناريو، استخدم المعطيات، وأنتِج المخرجات المطلوبة من عملك الخاص قبل مقارنة أي حل نموذجي.");
      root.appendChild(intro);
      var grid = el("div", "grid");
      (doc.tasks || []).forEach(function (t) {
        var card = el("div", "card task-card");
        card.appendChild(el("span", "level-badge", t.pc_id + " · " + (t.pc_name_ar || "")));
        card.appendChild(el("h3", null, t.title_ar || t.title_en || t.task_id));
        if (t.task_ar) card.appendChild(el("p", null, t.task_ar));
        if (t.given && Object.keys(t.given).length) {
          var given = el("p", "task-given", "المعطيات: " +
            Object.keys(t.given).map(function (k) { return k + " = " + t.given[k]; }).join("؛ "));
          card.appendChild(given);
        }
        if (t.required_outputs_ar && t.required_outputs_ar.length) {
          var ol = el("ol", "task-outputs");
          t.required_outputs_ar.forEach(function (o) { ol.appendChild(el("li", null, o)); });
          card.appendChild(ol);
        }
        if (t.mastery_threshold_proposal) card.appendChild(el("p", "task-threshold", "حد الإتقان: " + t.mastery_threshold_proposal));
        if (t.critical_errors_checked && t.critical_errors_checked.length) {
          var ce = el("p", "task-critical", "أخطاء منهجية تُبطِل الاجتياز: " + t.critical_errors_checked.join(" · "));
          card.appendChild(ce);
        }
        grid.appendChild(card);
      });
      root.appendChild(grid);
      var rub = el("div", "card rubric-card");
      rub.appendChild(el("h3", null, "مجالات الروبرك الخمسة"));
      (doc.rubric_domains || []).forEach(function (d) { rub.appendChild(el("p", null, d)); });
      root.appendChild(rub);
    }).catch(function (e) {
      root.appendChild(el("p", "empty-note", "تعذّر تحميل بيانات التقييم."));
    });
  }

  function renderExpertTrack() {
    var root = $("#view-expert");
    root.innerHTML = "";
    root.appendChild(el("h2", null, "مسار الخبير — ديناميكيات الانتقال ونمذجة الفاشيات"));
    fetchData("units-expert-track-p35.json").then(function (doc) {
      state.expertTrack = doc;
      if (root.children.length > 2) return;
      if (doc.track && doc.track.prerequisite_chain_note_ar) {
        root.appendChild(el("p", "empty-note", doc.track.prerequisite_chain_note_ar));
      }
      var grid = el("div", "grid");
      (doc.units || []).forEach(function (u) {
        var card = el("div", "card task-card expert-unit-card");
        card.appendChild(el("span", "level-badge",
          (u.level === "Expert" ? "المستوى الخبير" : "المستوى المتقدم") + " · " + (u.category || "")));
        card.appendChild(el("h3", null, u.title_ar || u.title_en || u.unit_id));
        if (u.title_en) card.appendChild(el("p", "expert-title-en", u.title_en));
        if (u.objectives && u.objectives.length) {
          var objWrap = el("div", "expert-objectives");
          objWrap.appendChild(el("p", "expert-heading", "أهداف التعلم"));
          var ul = el("ul", "task-outputs");
          u.objectives.forEach(function (o) { ul.appendChild(el("li", null, o)); });
          objWrap.appendChild(ul);
          card.appendChild(objWrap);
        }
        if (u.content) {
          var body = el("div", "expert-content");
          body.innerHTML = u.content;
          card.appendChild(body);
        }
        var we = u.worked_example;
        if (we) {
          var weBox = el("div", "expert-worked");
          weBox.appendChild(el("p", "expert-heading", "مثال محسوب — " + (we.title_ar || we.title_en || "")));
          if (we.given && Object.keys(we.given).length) {
            weBox.appendChild(el("p", "task-given", "المعطيات: " +
              Object.keys(we.given).map(function (k) { return k + " = " + we.given[k]; }).join("؛ ")));
          }
          if (we.steps_ar && we.steps_ar.length) {
            var ol = el("ol", "expert-steps");
            we.steps_ar.forEach(function (s) { ol.appendChild(el("li", null, s)); });
            weBox.appendChild(ol);
          }
          if (we.results && Object.keys(we.results).length) {
            weBox.appendChild(el("p", "expert-results", "النتائج: " +
              Object.keys(we.results).map(function (k) { return k + " = " + we.results[k]; }).join("؛ ")));
          }
          if (we.interpretation_ar) weBox.appendChild(el("p", "expert-interp", we.interpretation_ar));
          card.appendChild(weBox);
        }
        if (u.assessment_blueprint && u.assessment_blueprint.length) {
          var bp = el("div", "expert-blueprint");
          bp.appendChild(el("p", "expert-heading", "تدريب أداء — بنود التقييم"));
          u.assessment_blueprint.forEach(function (it) {
            bp.appendChild(el("p", "expert-blueprint-item", (it.type === "decision" ? "قرار: " : "حساب: ") + (it.item_ar || it.item_en || "")));
          });
          card.appendChild(bp);
        }
        if (u.standards_refs && u.standards_refs.reference_ids) {
          card.appendChild(el("p", "expert-standards",
            "مواءمة معيارية: " + u.standards_refs.reference_ids.join(" · ") +
            " (مراجع دولية متحقق منها)"));
        }
        if (u.prerequisites_unit_ids && u.prerequisites_unit_ids.length) {
          card.appendChild(el("p", "expert-prereq",
            "الوحدات التمهيدية: U" + u.prerequisites_unit_ids.join("، U")));
        }
        grid.appendChild(card);
      });
      root.appendChild(grid);
    }).catch(function (e) {
      root.appendChild(el("p", "empty-note", "تعذّر تحميل بيانات مسار الخبير."));
    });
  }

  function renderProfessionalTrack() {
    var root = $("#view-professional");
    root.innerHTML = "";
    root.appendChild(el("h2", null, "المسار المهني — القيادة الميدانية والممارسة التطبيقية ومن الدليل إلى العمل"));
    fetchData("units-professional-track-p36-v2.json").then(function (doc) {
      state.professionalTrack = doc;
      if (root.children.length > 2) return;
      if (doc.track && doc.track.prerequisite_chain_note_ar) {
        root.appendChild(el("p", "empty-note", doc.track.prerequisite_chain_note_ar));
      }
      var grid = el("div", "grid");
      (doc.units || []).forEach(function (u) {
        var card = el("div", "card task-card expert-unit-card");
        card.appendChild(el("span", "level-badge",
          (u.level === "Professional" ? "المستوى المهني" : u.level) + " · " + (u.category || "")));
        card.appendChild(el("h3", null, u.title_ar || u.title_en || u.unit_id));
        if (u.title_en) card.appendChild(el("p", "expert-title-en", u.title_en));
        if (u.objectives && u.objectives.length) {
          var objWrap = el("div", "expert-objectives");
          objWrap.appendChild(el("p", "expert-heading", "أهداف التعلم"));
          var ul = el("ul", "task-outputs");
          u.objectives.forEach(function (o) { ul.appendChild(el("li", null, o)); });
          objWrap.appendChild(ul);
          card.appendChild(objWrap);
        }
        if (u.content) {
          var body = el("div", "expert-content");
          body.innerHTML = u.content;
          card.appendChild(body);
        }
        var we = u.worked_example;
        if (we) {
          var weBox = el("div", "expert-worked");
          weBox.appendChild(el("p", "expert-heading", "مثال محسوب — " + (we.title_ar || we.title_en || "")));
          if (we.given && Object.keys(we.given).length) {
            weBox.appendChild(el("p", "task-given", "المعطيات: " +
              Object.keys(we.given).map(function (k) { return k + " = " + we.given[k]; }).join("؛ ")));
          }
          if (we.steps_ar && we.steps_ar.length) {
            var ol = el("ol", "expert-steps");
            we.steps_ar.forEach(function (s) { ol.appendChild(el("li", null, s)); });
            weBox.appendChild(ol);
          }
          if (we.results && Object.keys(we.results).length) {
            weBox.appendChild(el("p", "expert-results", "النتائج: " +
              Object.keys(we.results).map(function (k) { return k + " = " + we.results[k]; }).join("؛ ")));
          }
          if (we.interpretation_ar) weBox.appendChild(el("p", "expert-interp", we.interpretation_ar));
          card.appendChild(weBox);
        }
        if (u.assessment_blueprint && u.assessment_blueprint.length) {
          var bp = el("div", "expert-blueprint");
          bp.appendChild(el("p", "expert-heading", "تدريب أداء — بنود التقييم"));
          u.assessment_blueprint.forEach(function (it) {
            bp.appendChild(el("p", "expert-blueprint-item", (it.type === "decision" ? "قرار: " : "حساب: ") + (it.item_ar || it.item_en || "")));
          });
          card.appendChild(bp);
        }
        if (u.standards_refs && u.standards_refs.reference_ids) {
          card.appendChild(el("p", "expert-standards",
            "مواءمة معيارية: " + u.standards_refs.reference_ids.join(" · ") +
            " (مراجع دولية متحقق منها)"));
        }
        if (u.prerequisites_unit_ids && u.prerequisites_unit_ids.length) {
          card.appendChild(el("p", "expert-prereq",
            "الوحدات التمهيدية: U" + u.prerequisites_unit_ids.join("، U")));
        }
        grid.appendChild(card);
      });
      root.appendChild(grid);
    }).catch(function (e) {
      root.appendChild(el("p", "empty-note", "تعذّر تحميل بيانات المسار المهني."));
    });
  }

  function renderProgress() {

    var root = $("#view-progress");
    root.innerHTML = "";
    root.appendChild(el("h2", null, "تقدمي"));
    LEVELS.forEach(function (lv) {
      var units = state.units.filter(function (u) { return u.provisional_level === lv.id; });
      if (!units.length) return;
      var done = units.filter(function (u) { return state.done["U" + u.id]; }).length;
      var row = el("div", "progress-row");
      var label = el("span", null, lv.name + " · " + done + " / " + units.length);
      var bar = el("div", "progress-bar");
      var fill = el("span");
      fill.style.width = (units.length ? Math.round(done / units.length * 100) : 0) + "%";
      bar.appendChild(fill);
      row.appendChild(label);
      row.appendChild(bar);
      root.appendChild(row);
    });
    root.appendChild(el("p", "empty-note",
      "ملاحظة: إكمال الوحدات مؤشر متابعة وليس إثبات كفاءة — اجتياز المستويات يتطلب نظام التقييم الكامل (معرفة + عملي + Rubrics + أدلة أداء)."));
    show("progress");
  }

  /* ---------- Boot ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    Promise.all([
      fetchData("units.json"),
      fetchData("dictionary.json"),
      fetchData("lesson-assignment-p23.json").catch(function () { return { assignments: {} }; })
    ]).then(function (res) {
      state.units = res[0];
      state.dict = res[1];
      state.lessonMap = res[2];
      renderLevels();
      renderDictionary();
    }).catch(function (e) {
      $("#view-levels").appendChild(
        el("p", "empty-note",
          "تعذر تحميل بيانات المنصة: " + e.message +
          " — للنسخة متعددة الملفات: شغّل المنصة من جذر platform-new ثم افتح /site/. " +
          "للاستخدام دون اتصال مباشرة من file:// افتح ملف الإصدار الأحادي التراكمي من releases/."));
    });

    document.getElementById("mainNav").addEventListener("click", function (ev) {
      var btn = ev.target.closest("button");
      if (!btn) return;
      var v = btn.getAttribute("data-view");
      if (v === "progress") renderProgress();
      else if (v === "dictionary") renderDictionary();
      else if (v === "courses") renderCourses();
      else if (v === "calculators") renderCalculators();
      else if (v === "quiz") renderQuiz();
      else if (v === "labs") renderLabs();
      else if (v === "assessments") renderAssessments();
      else if (v === "expert") renderExpertTrack();
      else if (v === "professional") renderProfessionalTrack();
      else show(v);
    });

    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    }
  });
})();
