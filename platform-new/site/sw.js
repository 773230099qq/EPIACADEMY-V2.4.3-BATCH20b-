/* EPIACADEMY offline shell — cache core + core datasets; cache everything
   else same-origin on demand (lessons, calculator/quiz data). */
var CACHE = "epiacademy-v4";
var CORE = [
  "./",
  "index.html",
  "core.css",
  "core.js",
  "calculators.js",
  "../data/units.json",
  "../data/dictionary.json",
  "../data/courses.json",
  "../data/calculators.json",
  "../data/quizzes.json",
  "../data/labs.json",
  "../data/competencies.json"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(CORE.map(function (u) {
      return c.add(u).catch(function () {});
    }));
  }));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});

self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      var network = fetch(e.request).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
