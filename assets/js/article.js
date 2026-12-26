/* ============================================================
   信号站 SIGNAL.BASE · article.js（只在文章页引入）
   ------------------------------------------------------------
   文章页增强：
     1) 文末「上一篇 / 下一篇」——索引自动读首页文章卡片，新文章不用改代码
     2) 代码块一键复制
     3) 图片点击放大（灯箱），Esc / 点击空白关闭
     4) 文末工具条：回归档、复制本页链接
   加文章只需要写正文，以上全部自动生效。
   ============================================================ */
(function () {
  "use strict";

  var body = document.querySelector(".article-body");
  if (!body) { return; }

  var BASE = location.pathname.indexOf("/posts/") > -1 ? "../" : "";
  var here = decodeURIComponent(location.pathname.split("/").pop() || "");

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }
  function toast(msg) {
    var t = document.querySelector(".art-toast");
    if (!t) {
      t = el("div", "art-toast");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  /* ---------- 1. 上一篇 / 下一篇 ---------- */
  function buildPostNav() {
    fetch(BASE + "index.html", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) { throw new Error(r.status); } return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var posts = [];
        Array.prototype.forEach.call(doc.querySelectorAll(".post-card:not(.placeholder)"), function (card) {
          var href = card.getAttribute("href") || "";
          var h = card.querySelector("h3");
          if (!href || !h) { return; }
          posts.push({
            href: href,
            file: href.split("/").pop(),
            title: h.textContent.trim(),
            date: (card.querySelector(".date") || {}).textContent || "",
            tags: Array.prototype.map.call(card.querySelectorAll(".tag"), function (t) { return t.textContent.trim(); })
          });
        });
        var i = posts.findIndex(function (p) { return p.file === here; });
        if (i < 0) { return; }

        /* 同类信号：按共同标签数排序，最多 3 篇 */
        var me = posts[i];
        var rel = posts.filter(function (p) { return p.file !== here; })
          .map(function (p) {
            var shared = p.tags.filter(function (t) { return me.tags.indexOf(t) > -1; }).length;
            return { p: p, n: shared };
          })
          .filter(function (x) { return x.n > 0; })
          .sort(function (a, b) { return b.n - a.n || String(b.p.date).localeCompare(String(a.p.date)); })
          .slice(0, 3);

        if (!rel.length) {
          /* 没有共同标签就退回「最新两篇」，别让这一栏空着 */
          rel = posts.filter(function (p) { return p.file !== here; })
            .slice(0, 2)
            .map(function (p) { return { p: p, n: 0 }; });
        }

        if (rel.length) {
          var rb = el("div", "related-block");
          rb.appendChild(el("div", "rel-head", rel[0].n > 0 ? "同类信号 RELATED // 按标签匹配" : "其他信号 OTHER // 最新两篇"));
          var rl = el("div", "rel-list");
          rel.forEach(function (x) {
            var a = el("a", "rel-item");
            a.href = "../" + x.p.href;
            a.appendChild(el("span", null, x.p.title));
            a.appendChild(el("em", null, x.p.tags.slice(0, 2).join(" · ")));
            rl.appendChild(a);
          });
          rb.appendChild(rl);
          body.appendChild(rb);
        }

        var newer = i > 0 ? posts[i - 1] : null;
        var older = i < posts.length - 1 ? posts[i + 1] : null;

        var nav = el("nav", "post-nav");
        if (newer) {
          var a1 = el("a", "pn-item newer");
          a1.href = "../" + newer.href;
          a1.appendChild(el("span", "pn-label", "▸ 更新的一篇"));
          a1.appendChild(el("strong", null, newer.title));
          nav.appendChild(a1);
        }
        if (older) {
          var a2 = el("a", "pn-item older");
          a2.href = "../" + older.href;
          a2.appendChild(el("span", "pn-label", "▸ 更早的一篇"));
          a2.appendChild(el("strong", null, older.title));
          nav.appendChild(a2);
        }
        if (nav.children.length) {
          body.appendChild(nav);
          /* 旧版手写的「◂ 上一篇」行由新版两向导航替代，避免重复 */
          Array.prototype.forEach.call(document.querySelectorAll(".article-nav"), function (old) {
            old.classList.add("legacy");
          });
        }

        /* ← / → 键翻上下篇（输入框里不触发） */
        if (newer || older) {
          document.addEventListener("keydown", function (e) {
            var tag = (e.target.tagName || "").toLowerCase();
            if (tag === "input" || tag === "textarea" || e.target.isContentEditable) { return; }
            if (e.metaKey || e.ctrlKey || e.altKey) { return; }
            if (e.key === "ArrowLeft" && older) { location.href = "../" + older.href; }
            if (e.key === "ArrowRight" && newer) { location.href = "../" + newer.href; }
          });
        }

        var tools = el("div", "post-tools");
        var back = el("a", null, "▸ 全部归档 ARCHIVE");
        back.href = BASE + "archive.html";
        tools.appendChild(back);

        var hint = el("span", "pt-hint", "← → 键可翻上下篇");
        tools.appendChild(hint);

        var copy = el("button", "pt-copy", "⧉ 复制本页链接");
        copy.type = "button";
        copy.addEventListener("click", function () {
          var url = location.href;
          if (navigator.clipboard) {
            navigator.clipboard.writeText(url).then(function () { toast("链接已复制 ✓"); }, function () { toast("复制失败，请手动复制地址栏"); });
          } else {
            toast("请手动复制地址栏链接");
          }
        });
        tools.appendChild(copy);

        /* 正文字号：A− / A+，选择存在本机，下次打开还是这个大小 */
        var FS_KEY = "signal-read-size";
        var bodyEl = document.querySelector(".article-body");
        var saved = parseInt(localStorage.getItem(FS_KEY) || "", 10);
        var cur = (saved >= 14 && saved <= 21) ? saved : 16;
        var fsWrap = el("span", "pt-fontsize");
        var minus = el("button", "pt-fs", "A−");
        var label = el("span", "pt-fs-label", cur + "px");
        var plus = el("button", "pt-fs", "A+");
        minus.type = "button";
        plus.type = "button";
        function applyFs(v) {
          cur = Math.min(21, Math.max(14, v));
          if (bodyEl) { bodyEl.style.fontSize = cur + "px"; }
          label.textContent = cur + "px";
          try { localStorage.setItem(FS_KEY, String(cur)); } catch (e) { }
        }
        minus.addEventListener("click", function () { applyFs(cur - 1); });
        plus.addEventListener("click", function () { applyFs(cur + 1); });
        fsWrap.appendChild(minus);
        fsWrap.appendChild(label);
        fsWrap.appendChild(plus);
        tools.appendChild(fsWrap);
        if (saved) { applyFs(cur); }

        body.appendChild(tools);
      })
      .catch(function () { /* file:// 下读取失败就静默跳过 */ });
  }

  /* ---------- 2. 代码块复制 ---------- */
  function enhanceCode() {
    Array.prototype.forEach.call(body.querySelectorAll("pre"), function (pre) {
      var code = pre.querySelector("code") || pre;
      var btn = el("button", "copy-btn", "COPY");
      btn.type = "button";
      btn.addEventListener("click", function () {
        var text = code.textContent;
        var done = function () { btn.textContent = "COPIED ✓"; setTimeout(function () { btn.textContent = "COPY"; }, 1600); };
        if (navigator.clipboard) { navigator.clipboard.writeText(text).then(done, function () { toast("复制失败"); }); }
        else {
          var ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); done(); } catch (e) { toast("复制失败"); }
          document.body.removeChild(ta);
        }
      });
      pre.classList.add("has-copy");
      pre.appendChild(btn);
    });
  }

  /* ---------- 3. 图片灯箱 ---------- */
  function enhanceImages() {
    var box = null;
    function open(src, alt) {
      if (!box) {
        box = el("div", "lightbox");
        box.addEventListener("click", close);
        document.body.appendChild(box);
      }
      box.innerHTML = "";
      var img = document.createElement("img");
      img.src = src;
      img.alt = alt || "";
      box.appendChild(img);
      box.appendChild(el("span", "lb-hint", "点击任意处关闭"));
      requestAnimationFrame(function () { box.classList.add("show"); });
    }
    function close() { if (box) { box.classList.remove("show"); } }
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { close(); } });

    Array.prototype.forEach.call(body.querySelectorAll("img"), function (img) {
      img.classList.add("zoomable");
      img.addEventListener("click", function () { open(img.currentSrc || img.src, img.alt); });
    });
  }

  /* ---------- 4. 阅读时长自动计算（不再手写「阅读约 X 分钟」） ---------- */
  function readingTime() {
    var text = body.textContent || "";
    var cn = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    var en = (text.match(/[A-Za-z]+/g) || []).length;
    var minutes = Math.max(1, Math.round(cn / 300 + en / 200));
    var meta = document.querySelector(".article-meta");
    if (!meta) { return; }
    var span = null;
    Array.prototype.forEach.call(meta.children, function (n) {
      if (/阅读/.test(n.textContent)) { span = n; }
    });
    var label = "阅读约 " + minutes + " 分钟";
    var words = cn + en ? Math.round(cn + en) : 0;
    if (words) { label += " · " + words + " 字"; }
    if (span) { span.textContent = label; }
    else {
      var s = el("span", null, label);
      meta.appendChild(s);
    }
  }

  /* ---------- 5. 图片懒加载 ---------- */
  function lazyImages() {
    Array.prototype.forEach.call(body.querySelectorAll("img"), function (img) {
      img.loading = "lazy";
      img.decoding = "async";
    });
  }

  /* ---------- 6. 标题锚点：点 # 复制本节链接 ----------
     必须等 main.js 生成完目录再执行，否则「#」会被算进目录文字 */
  function anchors() {
    Array.prototype.forEach.call(body.querySelectorAll("h2"), function (h, i) {
      if (!h.id) { h.id = "post-toc-" + (i + 1); }
      if (h.querySelector(".h-anchor")) { return; }
      h.classList.add("anchored");
      var a = el("a", "h-anchor", "#");
      a.href = "#" + h.id;
      a.setAttribute("aria-label", "复制本节链接");
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var url = location.origin + location.pathname + "#" + h.id;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(url).then(function () { toast("本节链接已复制 ✓"); });
        }
        history.replaceState(null, "", "#" + h.id);
        h.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      h.appendChild(a);
    });
  }

  buildPostNav();
  enhanceCode();
  enhanceImages();
  readingTime();
  lazyImages();
  window.addEventListener("load", anchors);
})();
