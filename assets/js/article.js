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

        /* 分享到微博 / Telegram / X（新窗口打开，不带走当前页） */
        var shareWrap = el("span", "pt-share");
        var shareList = [
          ["微博", "https://service.weibo.com/share/share.php?url={u}&title={t}"],
          ["TG", "https://t.me/share/url?url={u}&text={t}"],
          ["X", "https://twitter.com/intent/tweet?url={u}&text={t}"]
        ];
        var postTitle = (document.querySelector(".article h1") || {}).textContent || document.title;
        shareList.forEach(function (s) {
          var a = el("a", null, s[0]);
          a.href = s[1].replace("{u}", encodeURIComponent(location.href)).replace("{t}", encodeURIComponent(postTitle.trim()));
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          shareWrap.appendChild(a);
        });
        tools.appendChild(shareWrap);

        /* 稍后读：本机存一份，shelf.html 里统一看 */
        if (window.SIGNAL_SHELF) {
          var shItem = {
            href: "posts/" + here,
            title: postTitle.trim(),
            date: ((document.querySelector(".article-meta .date") || {}).textContent || "").trim(),
            tags: Array.prototype.map.call(document.querySelectorAll(".article-meta .tag"), function (t) { return t.textContent.trim(); })
          };
          var sh = el("button", "pt-copy pt-shelf", "");
          sh.type = "button";
          function syncShelf() {
            var on = window.SIGNAL_SHELF.has(shItem.href);
            sh.textContent = on ? "★ 已在稍后读" : "☆ 稍后读";
            sh.classList.toggle("on", on);
          }
          sh.addEventListener("click", function () {
            var added = window.SIGNAL_SHELF.toggle(shItem);
            syncShelf();
            toast(added ? "已加入稍后读 ★" : "已移出稍后读");
          });
          syncShelf();
          tools.appendChild(sh);
        }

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

      /* 超长代码块：默认折到 14 行，点一下展开/收起 */
      var lines = (code.textContent || "").replace(/\n$/, "").split("\n").length;
      if (lines > 16) {
        pre.classList.add("is-folded");
        var fold = el("button", "fold-btn", "展开全部 " + lines + " 行 ▾");
        fold.type = "button";
        fold.addEventListener("click", function () {
          var folded = pre.classList.toggle("is-folded");
          fold.textContent = folded ? "展开全部 " + lines + " 行 ▾" : "收起 ▴";
        });
        pre.appendChild(fold);
      }
    });
  }

  /* ---------- 3. 图片灯箱（左右切换 / 点图放大 / 说明文字） ---------- */
  function enhanceImages() {
    var imgs = Array.prototype.slice.call(body.querySelectorAll("img"));
    if (!imgs.length) { return; }
    var box = null, big = null, cap = null, cur = 0, zoomed = false;

    function render() {
      var img = imgs[cur];
      big.src = img.currentSrc || img.src;
      big.alt = img.alt || "";
      big.style.transform = "";
      big.style.transformOrigin = "center center";
      zoomed = false;
      cap.textContent = (img.alt || "图片") + "  ·  " + (cur + 1) + " / " + imgs.length;
    }
    function close() { if (!box) { return; } box.classList.remove("show"); setTimeout(function () { if (box && !box.classList.contains("show")) { box.hidden = true; } }, 260); }
    function open(i) {
      if (!box) {
        box = el("div", "lightbox");
        big = document.createElement("img");
        big.className = "lb-img";
        cap = el("span", "lb-cap");
        box.appendChild(big);
        box.appendChild(cap);
        box.appendChild(el("span", "lb-hint", "← → 切换 · 点图放大 · Esc 关闭"));
        box.addEventListener("click", function (e) { if (e.target === box) { close(); } });
        big.addEventListener("click", function (e) {
          e.stopPropagation();
          var r = big.getBoundingClientRect();
          var x = ((e.clientX - r.left) / r.width) * 100;
          var y = ((e.clientY - r.top) / r.height) * 100;
          zoomed = !zoomed;
          big.style.transformOrigin = x + "% " + y + "%";
          big.style.transform = zoomed ? "scale(2)" : "";
        });
        document.body.appendChild(box);
        document.addEventListener("keydown", function (e) {
          if (!box || box.hidden) { return; }
          if (e.key === "Escape") { close(); }
          else if (e.key === "ArrowRight") { cur = (cur + 1) % imgs.length; render(); }
          else if (e.key === "ArrowLeft") { cur = (cur - 1 + imgs.length) % imgs.length; render(); }
        });
      }
      cur = i;
      render();
      box.hidden = false;
      requestAnimationFrame(function () { box.classList.add("show"); });
    }

    imgs.forEach(function (img, i) {
      img.classList.add("zoomable");
      img.addEventListener("click", function () { open(i); });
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

  /* ---------- 7. 数学公式：正文里出现 $…$ / $$…$$ / \( \) 才去加载 KaTeX ---------- */
  function maybeMath() {
    var html = body ? body.innerHTML : "";
    if (!/(\\\(|\\\[|\$\$|class="[^"]*\bmath\b)/.test(html)) { return; }
    var CDN = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/";
    var css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = CDN + "katex.min.css";
    css.crossOrigin = "anonymous";
    document.head.appendChild(css);
    var core = document.createElement("script");
    core.src = CDN + "katex.min.js";
    core.crossOrigin = "anonymous";
    core.onload = function () {
      var auto = document.createElement("script");
      auto.src = CDN + "contrib/auto-render.min.js";
      auto.crossOrigin = "anonymous";
      auto.onload = function () {
        if (!window.renderMathInElement) { return; }
        try {
          renderMathInElement(body, {
            delimiters: [
              { left: "$$", right: "$$", display: true },
              { left: "\\[", right: "\\]", display: true },
              { left: "\\(", right: "\\)", display: false }
            ],
            throwOnError: false,
            ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"]
          });
          document.dispatchEvent(new CustomEvent("mathrendered"));
        } catch (e) { }
      };
      document.head.appendChild(auto);
    };
    core.onerror = function () { };
    document.head.appendChild(core);
  }

  /* ---------- 8. 文末讨论区：开了 giscus 就挂评论，没开就给留言板入口 ---------- */
  function comments() {
    var CFG = window.SITE || {};
    var c = CFG.comments || {};
    var anchor = document.querySelector(".article-nav") || document.querySelector(".article-body");
    if (!anchor || !anchor.parentNode) { return; }

    var sec = document.createElement("section");
    sec.className = "post-comments";

    var head = el("div", "pc-head");
    head.appendChild(el("span", "pc-t", "讨论区"));
    head.appendChild(el("span", "pc-en", "DISCUSS // COMMENTS"));
    sec.appendChild(head);

    if (c.enabled && c.repoId && c.categoryId) {
      var holder = el("div", "giscus-holder");
      sec.appendChild(holder);
      var s = document.createElement("script");
      s.src = "https://giscus.app/client.js";
      s.async = true;
      s.crossOrigin = "anonymous";
      s.setAttribute("data-repo", c.repo);
      s.setAttribute("data-repo-id", c.repoId);
      s.setAttribute("data-category", c.category || "Announcements");
      s.setAttribute("data-category-id", c.categoryId);
      s.setAttribute("data-mapping", "pathname");
      s.setAttribute("data-strict", "0");
      s.setAttribute("data-reactions-enabled", "1");
      s.setAttribute("data-emit-metadata", "0");
      s.setAttribute("data-input-position", "top");
      s.setAttribute("data-theme", document.documentElement.dataset.theme === "moe" ? "light" : "dark_dimmed");
      s.setAttribute("data-lang", "zh-CN");
      s.setAttribute("data-loading", "lazy");
      holder.appendChild(s);
      /* 切主题时同步评论配色 */
      document.addEventListener("themechange", function (e) {
        var f = document.querySelector("iframe.giscus-frame");
        if (!f || !f.contentWindow) { return; }
        f.contentWindow.postMessage({
          giscus: { setConfig: { theme: e.detail === "moe" ? "light" : "dark_dimmed" } }
        }, "https://giscus.app");
      });
    } else {
      var note = el("p", "pc-note", "还没接评论系统（打开 assets/js/site-config.js 里的 comments 就能挂上 GitHub Discussions）。现在有话想说，直接去留言板：");
      sec.appendChild(note);
      var a = el("a", "pc-link", "➤ 打开留言板 MAIL");
      a.href = BASE + "feedback.html";
      sec.appendChild(a);
    }

    anchor.parentNode.insertBefore(sec, anchor.nextSibling);
  }

  /* ---------- 0. 文章头的标签变成可点（跳到 tags.html#标签） ---------- */
  function linkTags() {
    var tags = document.querySelectorAll(".article-meta .tag");
    Array.prototype.forEach.call(tags, function (t) {
      var name = (t.textContent || "").trim();
      if (!name) { return; }
      var a = document.createElement("a");
      a.className = t.className + " tag-link";
      a.href = BASE + "tags.html#" + encodeURIComponent(name);
      a.textContent = name;
      a.title = "看「" + name + "」下的全部文章";
      t.parentNode.replaceChild(a, t);
    });
  }

  /* ---------- 9. 读到哪儿了：滚动位置存本机，下次打开问一句「继续读」 ---------- */
  function readMemory() {
    var key = "signal-read:" + location.pathname;
    var docH = function () {
      return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    };
    var pctNow = function () { return Math.min(100, Math.round((window.scrollY / docH()) * 100)); };
    var lastSave = 0;
    window.addEventListener("scroll", function () {
      var t = Date.now();
      if (t - lastSave < 700) { return; }
      lastSave = t;
      try {
        localStorage.setItem(key, String(pctNow()));
        localStorage.setItem("signal-read-at:" + location.pathname, String(Date.now()));
      } catch (e) { }
    }, { passive: true });

    var saved = 0;
    try { saved = parseInt(localStorage.getItem(key) || "0", 10) || 0; } catch (e) { }
    if (saved < 8 || saved > 93) { return; }

    var tip = el("div", "resume-tip");
    tip.innerHTML = '<span class="rt-t">上次读到 <b>' + saved + '%</b></span>';
    var go = el("button", "rt-go", "继续读");
    go.type = "button";
    go.addEventListener("click", function () {
      window.scrollTo({ top: Math.round(docH() * (saved / 100)), behavior: "smooth" });
      tip.remove();
    });
    var x = el("button", "rt-x", "✕");
    x.type = "button";
    x.title = "关掉（也会清掉这条记录）";
    x.addEventListener("click", function () {
      try { localStorage.removeItem(key); } catch (e) { }
      tip.remove();
    });
    tip.appendChild(go);
    tip.appendChild(x);
    document.body.appendChild(tip);
    setTimeout(function () { tip.classList.add("show"); }, 400);
  }

  /* ---------- 10. 正文顶部折叠目录（窄屏没有左侧导览栏，目录就放进正文） ---------- */
  function inlineToc() {
    var hs = body.querySelectorAll("h2");
    if (hs.length < 2) { return; }
    if (body.querySelector(".art-toc")) { return; }

    var box = el("details", "art-toc");
    var sum = el("summary", null, "本页目录");
    sum.appendChild(el("em", null, "TOC // " + hs.length + " 节"));
    box.appendChild(sum);

    var list = el("ol", "toc-list");
    Array.prototype.forEach.call(hs, function (h, i) {
      if (!h.id) { h.id = "post-toc-" + (i + 1); }
      var li = el("li");
      var a = el("a", null, h.textContent.replace(/#\s*$/, "").trim());
      a.href = "#" + h.id;
      a.addEventListener("click", function () { box.removeAttribute("open"); });
      li.appendChild(a);
      list.appendChild(li);
    });
    box.appendChild(list);

    /* 滚动到哪一节，目录里就点亮哪一条 */
    if ("IntersectionObserver" in window) {
      var map = {};
      Array.prototype.forEach.call(list.querySelectorAll("a"), function (a) {
        map[a.getAttribute("href").slice(1)] = a;
      });
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting || !map[en.target.id]) { return; }
          Array.prototype.forEach.call(list.querySelectorAll("a"), function (a) { a.classList.remove("cur"); });
          map[en.target.id].classList.add("cur");
        });
      }, { rootMargin: "-15% 0px -70% 0px", threshold: 0 });
      Array.prototype.forEach.call(hs, function (h) { if (h.id) { spy.observe(h); } });
    }

    body.insertBefore(box, body.firstElementChild || null);
  }

  buildPostNav();
  enhanceCode();
  enhanceImages();
  readingTime();
  lazyImages();
  maybeMath();
  linkTags();
  comments();
  readMemory();
  window.addEventListener("load", function () {
    inlineToc();
    anchors();
  });
})();
