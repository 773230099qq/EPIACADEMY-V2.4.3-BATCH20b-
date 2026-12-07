/* EPIACADEMY core — learner shell. Content loads on demand from data/. */
(function () {
  "use strict";

  var LEVELS = [
    { id: "L1", name: "Foundation — التأسيسي", desc: "لغة الوبائيات الأساسية: الوصف، القياس الأولي، أساسيات الترصد." },
    { id: "L2", name: "Intermediate — المتوسط", desc: "الانتقال إلى القياس والتفسير: مقاييس الارتباط، الإحصاء الاستدلالي، تصميم الدراسات." },
    { id: "L3", name: "Advanced — المتقدم", desc: "التحليل المتقدم والاستدلال السببي ونقد الأدلة وإدارة الفاشيات." },
    { id: "L4", name: "Professional — المهني", desc: "ممارسة مهنية كاملة: إدارة بيانات، تحليل ترصد، تقييم برامج، قيادة وقرار. (قيد التأسيس — مسودة منهج بانتظار الاعتماد)" },
    { id: "L5", name: "Expert — الخبير", desc: "بحث أصيل، تركيب أدلة، سياسات صحية وقيادة منظومات. (قيد التأسيس)" }
  ];

  var state = {
    units: null,
    dict: null,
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

  function fetchJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status + " " + url);
      return r.json();
    });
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
        count ? lv.id + " · " + count + " وحدة" : lv.id + " · قيد التأسيس");
      card.appendChild(badge);
      card.appendChild(el("h3", null, lv.name));
      card.appendChild(el("p", null, lv.desc));
      card.addEventListener("click", function () { renderLevelUnits(lv.id); });
      grid.appendChild(card);
    });
    root.appendChild(el("h2", null, "المستويات الأكاديمية الخمسة"));
    root.appendChild(el("p", "empty-note",
      "الربط الأولي للوحدات معتمد كأساس عمل قابل للنقض ويُراجع وحدة-وحدة قبل الاعتماد النهائي."));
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

    if (u.id <= 63) {
      var openBtn = el("button", "open-lesson", "فتح الدرس الكامل");
      openBtn.addEventListener("click", function () {
        fetch("data/lessons/u" + u.id + ".html")
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
          .then(function (html) {
            var full = el("div", "lesson-body");
            full.innerHTML = html;
            root.appendChild(full);
            openBtn.disabled = true;
            openBtn.textContent = "الدرس الكامل معروض أدناه";
          })
          .catch(function () { openBtn.textContent = "تعذر تحميل الدرس الكامل"; });
      });
      root.appendChild(openBtn);
    }
    show("unit");
  }

  /* ---------- Dictionary ---------- */
  function renderDictionary() {
    var root = $("#view-dictionary");
    if (root.children.length) return;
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
      results.appendChild(el("p", "empty-note", "اعرض أول 60 مصطلحاً — ابحث لتضييق النتائج."));
    }
  }

  /* ---------- Progress ---------- */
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
      fetchJSON("data/units.json"),
      fetchJSON("data/dictionary.json")
    ]).then(function (res) {
      state.units = res[0];
      state.dict = res[1];
      renderLevels();
      renderDictionary();
    }).catch(function (e) {
      $("#view-levels").appendChild(
        el("p", "empty-note", "تعذر تحميل بيانات المنصة: " + e.message));
    });

    document.getElementById("mainNav").addEventListener("click", function (ev) {
      var btn = ev.target.closest("button");
      if (!btn) return;
      var v = btn.getAttribute("data-view");
      if (v === "progress") renderProgress();
      else if (v === "dictionary") show("dictionary");
      else show(v);
    });

    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    }
  });
})();
