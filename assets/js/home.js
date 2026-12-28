/* ============================================================
   信号站 SIGNAL.BASE · home.js（v1.11）
   大站首页三件事：右栏推荐、视频分区、焦点轮播。
   数据全部来自已有页面（index 卡片 / life.html / media 清单），不引库。
   ============================================================ */
(function () {
  "use strict";

  /* ---------- 右栏推荐：最新两篇 + 搜索入口 ---------- */
  function side() {
    var host = document.getElementById("feedSide");
    if (!host) { return; }
    fetch("assets/posts.json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : { items: [] }; })
      .then(function (data) {
        var items = (data.items || []).slice(0, 2);
        items.forEach(function (it) {
          var a = document.createElement("a");
          a.className = "mini-card";
          a.href = it.href;
          var top = document.createElement("span");
          top.className = "mini-meta";
          top.textContent = it.date + " · " + (it.tags[0] || "信号");
          var b = document.createElement("b");
          b.textContent = it.title;
          a.appendChild(top);
          a.appendChild(b);
          host.appendChild(a);
        });
        var s = document.createElement("a");
        s.className = "mini-card mini-search";
        s.href = "search.html";
        s.innerHTML = '<span class="mini-meta">SEARCH // 全站</span><b>想找什么？去搜全站 ▸</b>';
        host.appendChild(s);
      })
      .catch(function () {
        host.innerHTML = '<a class="mini-card" href="search.html"><b>去搜全站 ▸</b></a>';
      });
  }

  /* ---------- 视频分区：life.html 里有 BV 号的动态自动上卡 ---------- */
  function videos() {
    var grid = document.getElementById("videoGrid");
    if (!grid) { return; }
    fetch("life.html", { cache: "no-cache" })
      .then(function (r) { return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var scripts = doc.querySelectorAll("script");
        var posts = [];
        Array.prototype.forEach.call(scripts, function (sc) {
          var txt = sc.textContent || "";
          if (txt.indexOf("LIFE:AUTO START") === -1) { return; }
          var m = txt.match(/var LIFE_POSTS = (\[[\s\S]*?\]);/);
          if (!m) { return; }
          try { posts = JSON.parse(m[1]); } catch (e) { posts = []; }
        });
        var vids = posts.filter(function (p) { return p.video && /^BV[0-9A-Za-z]+$/.test(p.video); });
        if (!vids.length) {
          grid.innerHTML = '<a class="vc-card" href="life.html"><span class="vc-cover"><span class="vc-play">▶</span></span><span class="vc-title">视频都放在生活区，去逛逛 ▸</span></a>';
          return;
        }
        vids.slice(0, 4).forEach(function (p, i) {
          var a = document.createElement("a");
          a.className = "vc-card";
          a.href = "life.html";
          a.title = p.title + "（在生活区内播放）";
          var cover = document.createElement("span");
          cover.className = "vc-cover";
          if (p.imgs && p.imgs[0]) {
            var im = document.createElement("img");
            im.src = p.imgs[0];
            im.alt = p.title;
            im.loading = "lazy";
            cover.appendChild(im);
          }
          var play = document.createElement("span");
          play.className = "vc-play";
          play.textContent = "▶";
          cover.appendChild(play);
          var bv = document.createElement("span");
          bv.className = "vc-bv";
          bv.textContent = "B站 · " + p.video;
          cover.appendChild(bv);
          a.appendChild(cover);
          var t = document.createElement("span");
          t.className = "vc-title";
          t.textContent = p.title;
          a.appendChild(t);
          var meta = document.createElement("span");
          meta.className = "vc-meta";
          meta.textContent = (p.date || "") + " · " + (p.mood || "日常");
          a.appendChild(meta);
          grid.appendChild(a);
        });
      })
      .catch(function () {
        grid.innerHTML = '<a class="vc-card" href="life.html"><span class="vc-cover"><span class="vc-play">▶</span></span><span class="vc-title">视频在生活区，点这里去看 ▸</span></a>';
      });
  }

  /* ---------- 焦点轮播：5.5s 一张，可点圆点、← → 键、悬停暂停 ---------- */
  function spot() {
    var box = document.getElementById("spot");
    if (!box) { return; }
    var slides = box.querySelectorAll(".spot-slide");
    if (slides.length < 2) { return; }
    var dots = document.getElementById("spotDots");
    var num = document.getElementById("spotNum");
    var cur = 0, timer = null;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function go(i) {
      cur = (i + slides.length) % slides.length;
      Array.prototype.forEach.call(slides, function (s, k) {
        s.classList.toggle("on", k === cur);
        s.setAttribute("aria-hidden", k === cur ? "false" : "true");
        s.tabIndex = k === cur ? 0 : -1;
      });
      dots.innerHTML = "";
      Array.prototype.forEach.call(slides, function (_s, k) {
        var d = document.createElement("button");
        d.type = "button";
        d.className = "spot-dot" + (k === cur ? " on" : "");
        d.setAttribute("aria-label", "第 " + (k + 1) + " 张");
        d.addEventListener("click", function (e) { e.preventDefault(); go(k); restart(); });
        dots.appendChild(d);
      });
      if (num) { num.textContent = (cur + 1) + " / " + slides.length; }
    }
    function restart() {
      if (timer) { clearInterval(timer); timer = null; }
      if (reduce) { return; }
      timer = setInterval(function () { if (!document.hidden) { go(cur + 1); } }, 5500);
    }
    box.addEventListener("mouseenter", function () { if (timer) { clearInterval(timer); timer = null; } });
    box.addEventListener("mouseleave", restart);
    box.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(cur + 1); restart(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(cur - 1); restart(); }
    });
    /* 触屏左右划 */
    var x0 = null;
    box.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (x0 == null) { return; }
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) { go(cur + (dx < 0 ? 1 : -1)); restart(); }
      x0 = null;
    }, { passive: true });

    go(0);
    restart();
  }

  /* ---------- 频道条：滚动到对应区块时高亮 ---------- */
  function channels() {
    var nav = document.getElementById("feedChannels");
    if (!nav) { return; }
    var links = nav.querySelectorAll('a[href^="#"]');
    function mark(id) {
      Array.prototype.forEach.call(nav.querySelectorAll("a"), function (a) {
        a.classList.toggle("on", a.getAttribute("href") === "#" + id);
      });
    }
    Array.prototype.forEach.call(links, function (a) {
      a.addEventListener("click", function () { mark(a.getAttribute("href").slice(1)); });
    });
    window.addEventListener("scroll", function () {
      var v = document.getElementById("videos");
      var p = document.getElementById("posts");
      var y = window.scrollY + 160;
      if (v && y >= v.offsetTop) { mark("videos"); }
      else if (p && y >= p.offsetTop) { mark("posts"); }
    }, { passive: true });
  }

  side();
  videos();
  spot();
  channels();
})();
