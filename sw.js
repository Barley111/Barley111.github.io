/* 信号站 Service Worker —— 离线也能翻旧文章
   改完站点后想把缓存刷掉：把 VER 改一个版本号再发布即可 */
var VER = "signal-1.10.0";
var CORE = [
  "./",
  "index.html",
  "offline.html",
  "404.html",
  "archive.html",
  "tags.html",
  "stats.html",
  "shelf.html",
  "history.html",
  "changelog.html",
  "links.html",
  "about.html",
  "assets/css/style.css",
  "assets/js/site-config.js",
  "assets/js/site-nav.js",
  "assets/js/main.js",
  "assets/js/theme.js",
  "assets/js/seo.js",
  "assets/img/icon.svg",
  "site.webmanifest"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(VER).then(function (c) {
      return Promise.all(CORE.map(function (u) {
        return c.add(new Request(u, { cache: "reload" })).catch(function () { });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VER; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") { return; }
  var url = new URL(req.url);
  if (url.origin !== location.origin) { return; }

  /* 页面：先走网络（保证看到最新），断网再回缓存 */
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(VER).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match("offline.html") || caches.match("index.html") || caches.match("./");
        });
      })
    );
    return;
  }

  /* 静态资源：先给缓存（快），后台顺手更新 */
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(VER).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
