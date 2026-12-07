/* EPIACADEMY offline shell — cache core + core datasets; cache lessons on demand. */
var CACHE = "epiacademy-v1";
var CORE = [
  "./",
  "index.html",
  "core.css",
  "core.js",
  "../data/units.json",
  "../data/dictionary.json"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }));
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
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      var network = fetch(e.request).then(function (res) {
        if (res && res.ok && (url.pathname.indexOf("/lessons/") >= 0 || CORE.indexOf("./" + url.pathname.split("/").pop()) >= 0)) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
