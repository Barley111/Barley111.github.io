/* ============================================================
   信号站 SIGNAL.BASE · site-nav.js
   ------------------------------------------------------------
   负责渲染「全站公共外壳」并挂上交互，配置全部来自 site-config.js：
     1) 顶部导航（分组下拉 / 当前页高亮 / 移动端菜单）
     2) 左侧导览栏底部快捷入口
     3) 站内搜索浮层（Ctrl+K，索引自动读取首页文章卡片）
     4) 访客主题切换（终端 / 萌二，记住选择）
     5) 文章阅读进度条、回到顶部、滚动时导航投影
   页面里只需要留一个空壳： <header class="nav"><div id="siteNav"></div></header>
   ============================================================ */
(function () {
  "use strict";

  var CFG = window.SITE || {};
  var inSubdir = /\/(posts|countdown)\//.test(location.pathname);
  var BASE = inSubdir ? "../" : "";

  /* ---------- 小工具 ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  }
  function toPath(href) {
    try { return new URL(href, location.href).pathname; } catch (e) { return href; }
  }
  /* 图标用内联 SVG：不依赖字体，任何系统都能显示 */
  function icon(name) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 16 16");
    s.setAttribute("width", "14");
    s.setAttribute("height", "14");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    s.innerHTML = {
      search: '<circle cx="6.8" cy="6.8" r="4.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.2 10.2 L14 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
      moon: '<circle cx="8" cy="8" r="5.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 2.6 A5.4 5.4 0 0 1 8 13.4 Z" fill="currentColor"/>',
      sun: '<circle cx="8" cy="8" r="3.1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.4v1.8M8 12.8v1.8M1.4 8h1.8M12.8 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M12.6 3.4l-1.3 1.3M4.7 11.3l-1.3 1.3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
      menu: '<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'
    }[name] || "";
    return s;
  }
  function currentPath() { return location.pathname.replace(/\/index\.html$/, "/"); }
  function isCurrent(href) {
    var p = toPath(BASE + href).replace(/\/index\.html$/, "/");
    return p === currentPath();
  }

  /* ============================================================
     一、顶部导航
     ============================================================ */
  function buildNav() {
    var mount = document.getElementById("siteNav");
    if (!mount) { return; }

    /* 1. Logo */
    var logo = el("a", "logo");
    logo.href = BASE + "index.html";
    logo.appendChild(el("span", "logo-mark", CFG.mark || "▲"));
    var lt = el("span", "logo-text");
    lt.appendChild(document.createTextNode(CFG.name || "信号站"));
    lt.appendChild(el("small", null, CFG.en || "SIGNAL.BASE"));
    logo.appendChild(lt);
    mount.appendChild(logo);

    /* 2. 主菜单 */
    var nav = el("nav", "nav-links");
    nav.setAttribute("aria-label", "主导航");

    (CFG.nav || []).forEach(function (item) {
      if (item.children && item.children.length) {
        var groupActive = item.children.some(function (c) { return isCurrent(c.href); });
        var wrap = el("div", "nav-group" + (groupActive ? " active" : ""));

        var btn = el("button", "nav-parent");
        btn.type = "button";
        btn.setAttribute("aria-expanded", "false");
        btn.setAttribute("aria-haspopup", "true");
        var bspan = el("span", null, item.label);
        btn.appendChild(bspan);
        btn.appendChild(el("i", "caret", "▾"));
        wrap.appendChild(btn);

        var menu = el("div", "nav-menu");
        menu.setAttribute("role", "menu");
        item.children.forEach(function (c) {
          var a = el("a", "nav-menu-item" + (isCurrent(c.href) ? " current" : ""));
          a.href = BASE + c.href;
          a.setAttribute("role", "menuitem");
          if (isCurrent(c.href)) { a.setAttribute("aria-current", "page"); }
          var top = el("div", "nm-top");
          top.appendChild(el("span", "nm-label", c.label));
          if (c.en) { top.appendChild(el("span", "nm-en", c.en)); }
          a.appendChild(top);
          if (c.desc) { a.appendChild(el("span", "nm-desc", c.desc)); }
          menu.appendChild(a);
        });
        wrap.appendChild(menu);

        /* 点击 / 键盘：桌面用 hover 打开，触屏用点击切换 */
        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          var open = !wrap.classList.contains("open");
          closeMenus();
          wrap.classList.toggle("open", open);
          btn.setAttribute("aria-expanded", open ? "true" : "false");
        });
        menu.addEventListener("click", function () { closeMenus(); });

        /* 键盘操作：↓ 展开并进第一项，↑↓/Home/End 在菜单里走，Esc 收起来 */
        var menuItems = Array.prototype.slice.call(menu.querySelectorAll(".nav-menu-item"));
        function focusItem(idx) {
          if (!menuItems.length) { return; }
          var n = (idx + menuItems.length) % menuItems.length;
          menuItems[n].focus();
        }
        btn.addEventListener("keydown", function (e) {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            closeMenus(wrap);
            wrap.classList.add("open");
            btn.setAttribute("aria-expanded", "true");
            focusItem(0);
          }
        });
        menu.addEventListener("keydown", function (e) {
          var cur = menuItems.indexOf(document.activeElement);
          if (e.key === "ArrowDown") { e.preventDefault(); focusItem(cur + 1); }
          else if (e.key === "ArrowUp") { e.preventDefault(); focusItem(cur - 1); }
          else if (e.key === "Home") { e.preventDefault(); focusItem(0); }
          else if (e.key === "End") { e.preventDefault(); focusItem(menuItems.length - 1); }
          else if (e.key === "Escape") {
            e.preventDefault();
            closeMenus();
            btn.focus();
          }
        });
        /* Tab 离开整个分组时顺手收起，别留一块悬空面板 */
        wrap.addEventListener("focusout", function (e) {
          if (e.relatedTarget && !wrap.contains(e.relatedTarget)) {
            wrap.classList.remove("open");
            btn.setAttribute("aria-expanded", "false");
          }
        });
        nav.appendChild(wrap);
      } else {
        var a2 = el("a", isCurrent(item.href) ? "active" : "");
        a2.href = BASE + item.href;
        a2.appendChild(el("span", null, item.label));
        nav.appendChild(a2);
      }
    });
    mount.appendChild(nav);

    /* 3. 右侧工具区：搜索 / 主题 */
    var tools = el("div", "nav-tools");

    var searchBtn = el("button", "nav-tool");
    searchBtn.type = "button";
    searchBtn.title = "站内搜索（Ctrl+K）";
    searchBtn.setAttribute("aria-label", "站内搜索");
    searchBtn.appendChild(icon("search"));
    tools.appendChild(searchBtn);

    var themeBtn = el("button", "nav-tool");
    themeBtn.type = "button";
    themeBtn.title = "切换主题：终端 / 萌二";
    themeBtn.setAttribute("aria-label", "切换主题");
    tools.appendChild(themeBtn);

    var burger = el("button", "nav-burger");
    burger.type = "button";
    burger.setAttribute("aria-label", "展开菜单");
    burger.appendChild(icon("menu"));
    tools.appendChild(burger);

    mount.appendChild(tools);

    /* 4. 在线状态 */
    var status = el("div", "nav-status");
    status.appendChild(el("span", "dot"));
    status.appendChild(document.createTextNode("ONLINE"));
    mount.appendChild(status);

    /* 5. 事件绑定 */
    var groups = Array.prototype.slice.call(nav.querySelectorAll(".nav-group"));
    function closeMenus(except) {
      groups.forEach(function (g) {
        if (g === except) { return; }
        g.classList.remove("open");
        var b = g.querySelector(".nav-parent");
        if (b) { b.setAttribute("aria-expanded", "false"); }
      });
    }
    document.addEventListener("click", function () { closeMenus(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeMenus(); closeMobile(); }
    });

    searchBtn.addEventListener("click", function (e) { e.stopPropagation(); openSearch(); });
    themeBtn.addEventListener("click", toggleTheme);
    refreshThemeBtn(themeBtn);
    burger.addEventListener("click", function (e) { e.stopPropagation(); toggleMobile(); });

    buildMobileNav();
  }

  /* ============================================================
     二、移动端抽屉菜单（≤860px 替代横向菜单）
     ============================================================ */
  var mobilePanel = null;
  function buildMobileNav() {
    var panel = el("div", "mobile-nav");
    panel.id = "mobileNav";

    var head = el("div", "mn-head");
    head.appendChild(el("span", null, "NAV.SYSTEM"));
    var close = el("button", "mn-close", "✕");
    close.type = "button";
    close.addEventListener("click", closeMobile);
    head.appendChild(close);
    panel.appendChild(head);

    var body = el("div", "mn-body");
    (CFG.nav || []).forEach(function (item) {
      if (item.children && item.children.length) {
        body.appendChild(el("div", "mn-title", item.label + " // " + (item.en || "")));
        item.children.forEach(function (c) {
          var a = el("a", "mn-link" + (isCurrent(c.href) ? " current" : ""));
          a.href = BASE + c.href;
          a.appendChild(el("span", null, c.label));
          if (c.en) { a.appendChild(el("em", null, c.en)); }
          body.appendChild(a);
        });
      } else {
        var a2 = el("a", "mn-link mn-single" + (isCurrent(item.href) ? " current" : ""));
        a2.href = BASE + item.href;
        a2.appendChild(el("span", null, item.label));
        if (item.en) { a2.appendChild(el("em", null, item.en)); }
        body.appendChild(a2);
      }
    });

    var foot = el("div", "mn-foot");
    var gh = el("a", null, "GITHUB ↗");
    gh.href = CFG.github || "#";
    gh.target = "_blank";
    gh.rel = "noopener";
    foot.appendChild(gh);
    foot.appendChild(el("span", "rail-ver", "VER " + (CFG.version || "1.0.0")));
    body.appendChild(foot);
    panel.appendChild(body);

    panel.addEventListener("click", function (e) { e.stopPropagation(); });
    document.body.appendChild(panel);
    mobilePanel = panel;

    var scrim = el("div", "mn-scrim");
    scrim.addEventListener("click", closeMobile);
    document.body.appendChild(scrim);
  }
  function toggleMobile() {
    var open = !document.body.classList.contains("mn-open");
    document.body.classList.toggle("mn-open", open);
  }
  function closeMobile() { document.body.classList.remove("mn-open"); }

  /* ============================================================
     三、主题切换（访客自选，存 localStorage，默认取 theme.js 的站点主题）
     ============================================================ */
  function currentTheme() {
    return document.documentElement.dataset.theme || window.SITE_THEME || "terminal";
  }
  /* 访客选的偏好：terminal / moe / auto */
  function currentPref() {
    var saved = null;
    try { saved = localStorage.getItem("signal-theme"); } catch (e) { }
    if (saved === "moe" || saved === "terminal" || saved === "auto") { return saved; }
    return window.SITE_THEME_PREF || "terminal";
  }
  var PREF_LABEL = { terminal: "终端", moe: "萌二", auto: "跟随系统" };
  var PREF_NEXT = { terminal: "moe", moe: "auto", auto: "terminal" };
  function refreshThemeBtn(btn) {
    if (!btn) { return; }
    var pref = currentPref();
    var moe = currentTheme() === "moe";
    btn.innerHTML = "";
    btn.appendChild(icon(moe ? "sun" : "moon"));
    if (pref === "auto") {
      var dot = el("b", "nav-auto-dot");
      dot.textContent = "A";
      btn.appendChild(dot);
    }
    btn.classList.toggle("on", !moe);
    btn.title = "主题：" + PREF_LABEL[pref] + " · 点击切到" + PREF_LABEL[PREF_NEXT[pref]];
    btn.setAttribute("aria-label", btn.title);
    syncThemeColor();
  }
  /* 手机浏览器地址栏颜色跟着主题走 */
  function syncThemeColor() {
    var m = document.querySelector('meta[name="theme-color"]');
    if (!m) { return; }
    m.setAttribute("content", currentTheme() === "moe" ? "#fff6fa" : "#0a0e13");
  }
  function applyPref(pref) {
    var next = pref === "auto"
      ? ((window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "moe" : "terminal")
      : pref;
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("signal-theme", pref); } catch (e) { }
    refreshThemeBtn(document.querySelectorAll(".nav-tool")[1]);
    document.dispatchEvent(new CustomEvent("themechange", { detail: next }));
  }
  function toggleTheme() {
    applyPref(PREF_NEXT[currentPref()] || "moe");
  }
  /* 选了「跟随系统」时，系统日夜切换要实时跟上 */
  (function watchSystem() {
    if (!window.matchMedia) { return; }
    var mq = window.matchMedia("(prefers-color-scheme: light)");
    var onChange = function () {
      if (currentPref() === "auto") { applyPref("auto"); }
    };
    if (mq.addEventListener) { mq.addEventListener("change", onChange); }
    else if (mq.addListener) { mq.addListener(onChange); }
  })();

  /* ============================================================
     四、站内搜索（Ctrl+K）
     索引来源：首页 POSTS:AUTO 区块里的文章卡片（无需手动维护）
     ============================================================ */
  var searchLayer = null, searchInput = null, searchList = null, postsCache = null, activeIndex = -1;
  var postText = {}, renderSeq = 0;   /* 正文全文索引缓存 + 结果批次号 */

  function buildSearch() {
    var layer = el("div", "search-layer");
    layer.hidden = true;

    var box = el("div", "search-box");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");

    var head = el("div", "search-head");
    head.appendChild(el("span", "sh-title", "SEARCH // 站内检索"));
    var esc = el("button", "sh-esc", "ESC");
    esc.type = "button";
    esc.addEventListener("click", closeSearch);
    head.appendChild(esc);
    box.appendChild(head);

    var input = document.createElement("input");
    input.type = "search";
    input.className = "search-input";
    input.placeholder = "输入关键词：克苏鲁 / 搭建 / 音乐 / 随笔……";
    input.autocomplete = "off";
    box.appendChild(input);

    var list = el("div", "search-list");
    box.appendChild(list);

    var foot = el("div", "search-foot");
    foot.appendChild(el("span", null, "↑↓ 选择 · Enter 打开 · 没选中就跳完整搜索页 · Esc 关闭"));
    foot.appendChild(el("span", null, "索引自动读取首页文章"));
    box.appendChild(foot);

    layer.appendChild(box);
    document.body.appendChild(layer);

    layer.addEventListener("click", function (e) { if (e.target === layer) { closeSearch(); } });
    input.addEventListener("input", function () { renderResults(input.value); });
    list.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest(".sr-item")) { saveRecent(input.value); }
    });
    input.addEventListener("keydown", function (e) {
      var items = list.querySelectorAll(".sr-item");
      if (e.key === "ArrowDown") { e.preventDefault(); moveSel(items, 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); moveSel(items, -1); }
      else if (e.key === "Enter") {
        var cur = list.querySelector(".sr-item.sel") || items[0];
        if (cur) { saveRecent(input.value); location.href = cur.getAttribute("href"); }
        else if (input.value.trim()) {
          /* 没有选中项时，带着关键词去完整结果页（v1.11，大站式搜索入口） */
          saveRecent(input.value);
          location.href = BASE + "search.html?q=" + encodeURIComponent(input.value.trim());
        }
      }
    });

    searchLayer = layer;
    searchInput = input;
    searchList = list;

    /* ?s=关键词 可直接带着搜索进来（能分享搜索结果） */
    try {
      var q0 = new URLSearchParams(location.search).get("s");
      if (q0) {
        setTimeout(function () {
          openSearch();
          input.value = q0;
          renderResults(q0);
        }, 60);
      }
    } catch (e) { }

    document.addEventListener("keydown", function (e) {
      var t = e.target || {};
      var typing = t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        openSearch();
      }
    });

    /* 页面上任何 [data-open-search] 都能拉出搜索层（404 页在用） */
    document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("[data-open-search]") : null;
      if (!t) { return; }
      e.preventDefault();
      openSearch();
    });
  }

  /* 把命中的关键词包成 <mark>，长文只截命中附近的一小段 */
  function highlight(text, q) {
    var frag = document.createDocumentFragment();
    text = String(text || "");
    if (!q) { frag.appendChild(document.createTextNode(text)); return frag; }
    var lower = text.toLowerCase(), i = 0, guard = 0;
    while (guard++ < 40) {
      var k = lower.indexOf(q, i);
      if (k === -1) { frag.appendChild(document.createTextNode(text.slice(i))); break; }
      if (k > i) { frag.appendChild(document.createTextNode(text.slice(i, k))); }
      var m = document.createElement("mark");
      m.className = "sr-mark";
      m.textContent = text.substr(k, q.length);
      frag.appendChild(m);
      i = k + q.length;
    }
    return frag;
  }

  function moveSel(items, dir) {    if (!items.length) { return; }
    activeIndex = (activeIndex + dir + items.length) % items.length;
    Array.prototype.forEach.call(items, function (n, i) { n.classList.toggle("sel", i === activeIndex); });
    items[activeIndex].scrollIntoView({ block: "nearest" });
  }

  function loadPosts() {
    if (postsCache) { return Promise.resolve(postsCache); }
    return fetch(BASE + "index.html", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) { throw new Error(r.status); } return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var out = [];
        Array.prototype.forEach.call(doc.querySelectorAll(".post-card:not(.placeholder)"), function (card) {
          var h = card.querySelector("h3"), p = card.querySelector("p");
          out.push({
            href: (card.getAttribute("href") || "").replace(/^\.\//, ""),
            title: h ? h.textContent.trim() : "未命名信号",
            desc: p ? p.textContent.trim() : "",
            date: (card.querySelector(".date") || {}).textContent || "",
            tags: Array.prototype.map.call(card.querySelectorAll(".tag"), function (t) { return t.textContent.trim(); }).join(" ")
          });
        });
        postsCache = out;
        return out;
      });
  }

  function openSearch() {
    if (!searchLayer) { return; }
    searchLayer.hidden = false;
    document.body.classList.add("searching");
    searchInput.value = "";
    activeIndex = -1;
    renderResults("");
    setTimeout(function () { searchInput.focus(); }, 20);
  }
  /* 给移动端底部工具条复用（v1.7.5） */
  window.SIGNAL_OPEN_SEARCH = openSearch;
  function closeSearch() {
    if (!searchLayer) { return; }
    searchLayer.hidden = true;
    document.body.classList.remove("searching");
    /* 焦点还给触发按钮，键盘用户不会掉到页面顶部（v1.8.4） */
    var op = document.querySelector("[data-open-search]");
    if (op && op.focus) { try { op.focus({ preventScroll: true }); } catch (e) { } }
  }

  /* 最近搜过的词（只存在本机，最多 4 条） */
  function recentList() {
    try { return JSON.parse(localStorage.getItem("signal-search-recent") || "[]").slice(0, 4); }
    catch (e) { return []; }
  }
  function saveRecent(q) {
    q = (q || "").trim();
    if (!q) { return; }
    var arr = recentList().filter(function (x) { return x !== q; });
    arr.unshift(q);
    try { localStorage.setItem("signal-search-recent", JSON.stringify(arr.slice(0, 4))); } catch (e) { }
  }

  function renderResults(q) {
    q = (q || "").trim().toLowerCase();
    renderSeq += 1;
    searchList.innerHTML = "";

    if (!q) {
      var rec = recentList();
      if (rec.length) {
        var rh = el("div", "sr-hint");
        rh.appendChild(el("span", null, "最近搜过："));
        rec.forEach(function (k) {
          var rb = el("button", "sr-chip sr-chip-recent", k);
          rb.type = "button";
          rb.addEventListener("click", function () { searchInput.value = k; renderResults(k); searchInput.focus(); });
          rh.appendChild(rb);
        });
        searchList.appendChild(rh);
      }
      var hint = el("div", "sr-hint");
      hint.appendChild(el("span", null, "试试这些关键词："));
      (CFG.searchHints || []).forEach(function (k) {
        var b = el("button", "sr-chip", k);
        b.type = "button";
        b.addEventListener("click", function () { searchInput.value = k; renderResults(k); searchInput.focus(); });
        hint.appendChild(b);
      });
      searchList.appendChild(hint);
      var allEntry = el("a", "sr-all", "打开完整搜索页（支持标签筛选与分享）▸");
      allEntry.href = BASE + "search.html";
      searchList.appendChild(allEntry);
      loadPosts().catch(function () { });
      return;
    }

    searchList.appendChild(el("div", "sr-loading", "正在接收索引数据…"));
    loadPosts().then(function (posts) {
      searchList.innerHTML = "";
      var hits = posts.filter(function (p) {
        return (p.title + " " + p.desc + " " + p.tags + " " + p.date).toLowerCase().indexOf(q) > -1;
      });
      var emptyNode = null;
      if (!hits.length) {
        emptyNode = el("div", "sr-empty", "标题和摘要里没有「" + q + "」，下面翻翻正文有没有提到。");
        searchList.appendChild(emptyNode);
        /* 没命中就给条路：按标签翻，别让搜索变成死胡同 */
        var tagSet = [];
        posts.forEach(function (p) {
          (p.tags || "").split(/\s*·\s*|\s+/).forEach(function (t) {
            t = t.trim();
            if (t && tagSet.indexOf(t) === -1) { tagSet.push(t); }
          });
        });
        if (tagSet.length) {
          var th = el("div", "sr-hint");
          th.appendChild(el("span", null, "按标签找："));
          tagSet.slice(0, 8).forEach(function (t) {
            var tb = el("a", "sr-chip", t);
            tb.href = BASE + "tags.html#" + encodeURIComponent(t);
            th.appendChild(tb);
          });
          searchList.appendChild(th);
        }
        /* 不 return：下面还要再搜一遍正文，标题没中不代表正文里没提 */
      }
      hits.forEach(function (p) {
        var a = el("a", "sr-item");
        a.href = BASE + p.href;
        var top = el("div", "sr-top");
        top.appendChild(el("span", "sr-title")).appendChild(highlight(p.title, q));
        if (p.date) { top.appendChild(el("span", "sr-date", p.date.trim())); }
        a.appendChild(top);
        var meta = el("div", "sr-meta", p.tags);
        if (p.tags) { a.appendChild(meta); }
        if (p.desc) {
          var pEl = el("p", "sr-desc");
          pEl.appendChild(highlight(p.desc, q));
          a.appendChild(pEl);
        }
        searchList.appendChild(a);
      });

      /* 正文全文命中：篇数少，顺手把正文也搜一遍，抓过的存进 postText 免得反复下 */
      if (q.length >= 2) {
        var mySeq = renderSeq;
        Promise.all(posts.map(function (p) {
          if (postText[p.href] != null) { return Promise.resolve(postText[p.href]); }
          return fetch(BASE + p.href, { cache: "no-cache" })
            .then(function (r) { return r.ok ? r.text() : ""; })
            .then(function (t) {
              var d = new DOMParser().parseFromString(t, "text/html");
              var b = d.querySelector(".article-body");
              var txt = b ? b.textContent.replace(/\s+/g, " ").trim() : "";
              postText[p.href] = txt;
              return txt;
            })
            .catch(function () { postText[p.href] = ""; return ""; });
        })).then(function (texts) {
          if (mySeq !== renderSeq) { return; }   /* 用户又敲了字，这批结果作废 */
          var extra = [];
          texts.forEach(function (txt, i) {
            var p = posts[i];
            if (!txt || hits.indexOf(p) > -1) { return; }
            var at = txt.toLowerCase().indexOf(q);
            if (at < 0) { return; }
            extra.push({ p: p, ctx: txt.slice(Math.max(0, at - 26), at + q.length + 46) });
          });
          if (!extra.length) { return; }
          if (emptyNode && emptyNode.parentNode) { emptyNode.remove(); }
          var gh = el("div", "sr-hint sr-group");
          gh.appendChild(el("span", null, "正文里也提到了："));
          searchList.appendChild(gh);
          extra.slice(0, 5).forEach(function (x) {
            var a2 = el("a", "sr-item sr-body-hit");
            a2.href = BASE + x.p.href;
            var top2 = el("div", "sr-top");
            top2.appendChild(el("span", "sr-title", x.p.title));
            a2.appendChild(top2);
            var pe = el("p", "sr-desc");
            pe.appendChild(highlight("…" + x.ctx + "…", q));
            a2.appendChild(pe);
            searchList.appendChild(a2);
          });
        }).catch(function () { });
      }
      var more = el("a", "sr-all", "在完整搜索页查看「" + q + "」的全部结果 ▸");
      more.href = BASE + "search.html?q=" + encodeURIComponent(q);
      searchList.appendChild(more);
    }).catch(function () {
      searchList.innerHTML = "";
      searchList.appendChild(el("div", "sr-empty", "索引读取失败：用 file:// 直接打开时浏览器会拦截读取，请用「启动博客.bat」启动本地服务器后再搜索。"));
    });
  }

  /* ============================================================
     五、阅读进度条 / 回到顶部 / 滚动阴影 / 导览栏页脚
     ============================================================ */
  function buildExtras() {
    var topBtn = null;
    /* 阅读进度（只有文章页有 .article-body） */
    if (document.querySelector(".article-body")) {
      var bar = el("div", "read-progress");
      bar.appendChild(el("i"));
      document.body.appendChild(bar);
      var fill = bar.firstChild;
      var onScroll = function () {
        var doc = document.documentElement;
        var max = doc.scrollHeight - window.innerHeight;
        var pct = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
        fill.style.width = pct + "%";
        /* 回到顶部按钮外圈同步显示阅读百分比 */
        if (topBtn) { topBtn.style.setProperty("--p", pct.toFixed(1)); }
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }

    /* 回到顶部 */
    var top = el("button", "to-top", "▲");
    top.type = "button";
    top.title = "回到顶部";
    top.setAttribute("aria-label", "回到顶部");
    top.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    document.body.appendChild(top);
    topBtn = top;

    var header = document.querySelector("header.nav");
    var lastY = window.scrollY;
    var hideAt = 0;
    var tick = function () {
      var y = window.scrollY;
      if (header) {
        header.classList.toggle("scrolled", y > 8);
        /* 向下滚时收起导航，往上回滚 40px 或回到顶部时立刻回来（v1.7.5） */
        var hidden = header.classList.contains("nav-up");
        if (!hidden && y > 240 && y - lastY > 6) {
          header.classList.add("nav-up");
          hideAt = y;
          Array.prototype.forEach.call(document.querySelectorAll(".nav-drop.open"), function (d) {
            d.classList.remove("open");
          });
        } else if (hidden && (y < hideAt - 40 || y <= 120)) {
          header.classList.remove("nav-up");
        }
      }
      lastY = y;
      top.classList.toggle("show", y > 520);
    };
    window.addEventListener("scroll", tick, { passive: true });
    tick();

    /* 左侧导览栏页脚：由配置生成，避免和顶部菜单两处维护 */
    var railFoot = document.querySelector(".rail-foot");
    if (railFoot && (CFG.railFoot || []).length) {
      railFoot.innerHTML = "";
      CFG.railFoot.forEach(function (l) {
        var a = el("a", null, "▸ " + l.label);
        a.href = BASE + l.href;
        railFoot.appendChild(a);
      });
      railFoot.appendChild(el("span", "rail-ver", "VER " + (CFG.version || "1.0.0")));
    }

    /* 页脚：站名、站内地图、订阅入口，全部由配置生成 */
    var fi = document.querySelector(".footer-inner");
    if (fi && !fi.dataset.rendered) {
      var year = new Date().getFullYear();
      fi.innerHTML = "";

      var top = el("div", "f-top");

      var brand = el("div", "f-brand");
      var bn = el("div", "fb-name");
      bn.appendChild(el("b", null, CFG.name || ""));
      bn.appendChild(el("span", null, CFG.en || ""));
      brand.appendChild(bn);
      brand.appendChild(el("p", "fb-tag", CFG.tagline || ""));

      var col1 = el("div", "f-col");
      col1.appendChild(el("h4", null, "站内 / SITEMAP"));
      [["全部文章", "index.html#posts"], ["站内归档", "archive.html"], ["标签索引", "tags.html"],
       ["数据看板", "stats.html"], ["关于本站", "about.html"]].forEach(function (p) {
        var a = el("a", null, p[0]);
        a.href = BASE + p[1];
        col1.appendChild(a);
      });

      var col2 = el("div", "f-col");
      col2.appendChild(el("h4", null, "订阅 / FOLLOW"));
      var rss = el("a", "f-rss", "◎ RSS 订阅");
      rss.href = BASE + "feed.xml";
      rss.title = "复制网址到任意 RSS 阅读器即可订阅本站";
      col2.appendChild(rss);
      var gh = el("a", null, "⌥ GitHub 仓库");
      gh.href = CFG.github || "#";
      gh.target = "_blank";
      gh.rel = "noopener";
      col2.appendChild(gh);
      var mail = el("a", null, "✉ 留言板");
      mail.href = BASE + "feedback.html";
      col2.appendChild(mail);

      top.appendChild(brand);
      top.appendChild(col1);
      top.appendChild(col2);
      fi.appendChild(top);

      var bottom = el("div", "f-bottom");
      bottom.appendChild(el("span", null, "© " + year + " " + (CFG.name || "") + " " + (CFG.en || "")));
      bottom.appendChild(el("span", null, CFG.footer || ""));
      bottom.appendChild(el("span", "f-ver", "VER " + (CFG.version || "1.0.0")));
      fi.appendChild(bottom);
      fi.dataset.rendered = "1";
    }

    /* 生活区 / 任意带 data-zoom 的图片：点击放大（文章正文由 article.js 自己处理） */
    var box = null;
    document.addEventListener("click", function (e) {
      var img = e.target && e.target.closest ? e.target.closest(".life-card img, [data-zoom]") : null;
      if (!img || img.tagName !== "IMG") { return; }
      e.preventDefault();
      if (!box) {
        box = el("div", "lightbox");
        box.addEventListener("click", function () { box.classList.remove("show"); });
        document.body.appendChild(box);
        document.addEventListener("keydown", function (ev) {
          if (ev.key === "Escape") { box.classList.remove("show"); }
        });
      }
      box.innerHTML = "";
      var big = document.createElement("img");
      big.src = img.currentSrc || img.src;
      big.alt = img.alt || "";
      box.appendChild(big);
      box.appendChild(el("span", "lb-hint", "点击任意处关闭"));
      box.classList.add("show");
    });
  }

  /* ---------- 启动 ---------- */
  buildNav();
  buildSearch();
  buildExtras();

  /* 键盘 / 屏幕阅读器：开头放一个「直达正文」，按 Tab 才出现 */
  (function skipLink() {
    var main = document.querySelector("main");
    if (!main) { return; }
    if (!main.id) { main.id = "main"; }
    var a = document.createElement("a");
    a.className = "skip-link";
    a.href = "#main";
    a.textContent = "跳到正文 SKIP";
    document.body.insertBefore(a, document.body.firstChild);
  })();
})();

/* ---------- 占位卡点击提示（v1.33） ---------- */
(function () {
  function toast(msg) {
    var t = document.querySelector(".site-toast");
    if (!t) {
      t = document.createElement("div");
      t.className = "site-toast";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }
  /* 给别的脚本（稍后读、复制等）复用同一个提示条 */
  window.SIGNAL_TOAST = toast;
  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-todo]") : null;
    if (!el) { return; }
    e.preventDefault();
    toast("这块还没填：" + el.getAttribute("data-todo"));
  });
})();

/* ---------- Service Worker 注册（离线可翻旧文章，v1.35） ---------- */
(function () {
  if (!("serviceWorker" in navigator)) { return; }
  if (location.protocol !== "http:" && location.protocol !== "https:") { return; }
  var root = /\/(posts|countdown)\//.test(location.pathname) ? "../" : "./";
  function boot() {
    navigator.serviceWorker.register(root + "sw.js").catch(function () { });
  }
  if (document.readyState === "complete") { boot(); }
  else { window.addEventListener("load", boot); }
})();

/* ---------- 快捷键：T 切主题、? 看说明（v1.36） ---------- */
(function () {
  var box = null, mask = null, gAt = 0;
  var GO_PREFIX = /\/(posts|countdown)\//.test(location.pathname) ? "../" : "";
  var GO = {
    h: GO_PREFIX + "index.html",
    a: GO_PREFIX + "archive.html",
    s: GO_PREFIX + "stats.html",
    t: GO_PREFIX + "tags.html",
    l: GO_PREFIX + "life.html",
    n: GO_PREFIX + "links.html",
    m: GO_PREFIX + "feedback.html",
    g: GO_PREFIX + "games.html",
    p: GO_PREFIX + "index.html#projects",
    b: GO_PREFIX + "shelf.html",
    c: GO_PREFIX + "changelog.html",
    d: GO_PREFIX + "schedule.html",
    y: GO_PREFIX + "history.html"
  };

  function build() {
    mask = document.createElement("div");
    mask.className = "keys-mask";
    mask.hidden = true;
    box = document.createElement("div");
    box.className = "keys-box";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "键盘快捷键");
    box.innerHTML =
      '<div class="keys-head"><b>快捷键 / KEYMAP</b><button class="keys-x" aria-label="关闭">✕</button></div>' +
      '<ul class="keys-list">' +
      '<li><kbd>/</kbd><kbd>Ctrl</kbd>+<kbd>K</kbd><span>打开站内搜索</span></li>' +
      '<li><kbd>T</kbd><span>主题循环：终端 → 萌二 → 跟随系统</span></li>' +
      '<li><kbd>G</kbd><kbd>H</kbd><span>两键跳转：G 后接 H 首页 / A 归档 / S 统计 / T 标签 / L 生活 / N 友链 / M 留言 / G 游戏 / B 书架 / C 日志 / D 日程 / Y 阅读足迹</span></li>' +
      '<li><kbd>?</kbd><span>打开这份说明</span></li>' +
      '<li><kbd>Esc</kbd><span>关掉搜索 / 灯箱 / 本面板</span></li>' +
      '<li><kbd>←</kbd><kbd>→</kbd><span>文章页：上一篇 / 下一篇；图片灯箱里：翻图</span></li>' +
      '<li><kbd>A−</kbd><kbd>A+</kbd><span>文章页工具条：调正文字号</span></li>' +
      "</ul>";
    document.body.appendChild(mask);
    document.body.appendChild(box);
    mask.addEventListener("click", close);
    box.querySelector(".keys-x").addEventListener("click", close);
  }

  function open() {
    if (!box) { build(); }
    mask.hidden = false;
    box.classList.add("show");
  }
  function close() {
    if (!box) { return; }
    mask.hidden = true;
    box.classList.remove("show");
  }

  document.addEventListener("keydown", function (e) {
    var t = e.target || {};
    var typing = t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable;
    if (typing || e.ctrlKey || e.metaKey || e.altKey) { return; }
    /* g 开头两键跳转：gh 首页 / ga 归档 / gs 统计 / gt 标签 / gl 生活 / gn 友链 / gm 留言板 / gg 游戏 */
    var k = String(e.key).toLowerCase();
    if (k === "g") { gAt = Date.now(); return; }
    if (gAt && Date.now() - gAt < 1400 && GO[k]) {
      e.preventDefault();
      gAt = 0;
      location.href = GO[k];
      return;
    }
    gAt = 0;
    if (e.key === "?") {
      e.preventDefault();
      if (box && box.classList.contains("show")) { close(); } else { open(); }
    } else if (e.key === "Escape") {
      close();
    } else if (k === "t") {
      var btn = document.querySelectorAll(".nav-tool")[1];
      if (btn) { btn.click(); }
    }
  });
})();

/* ---------- 顶部公告条（v1.41）：在 site-config.js 里写 notice 才会出现 ---------- */
(function () {
  var CFG = window.SITE || {};
  var n = CFG.notice;
  if (!n || !n.text) { return; }
  var key = "signal-notice-off:" + n.text.slice(0, 40);
  try { if (localStorage.getItem(key) === "1") { return; } } catch (e) { }
  var bar = document.createElement("div");
  bar.className = "site-notice";
  bar.innerHTML = '<span class="sn-dot"></span><span class="sn-text"></span>' +
    (n.link ? '<a class="sn-link"></a>' : "") +
    '<button class="sn-x" type="button" aria-label="关闭公告">✕</button>';
  bar.querySelector(".sn-text").textContent = n.text;
  if (n.link) {
    var a = bar.querySelector(".sn-link");
    a.href = (CFG.base || "") + n.link;
    a.textContent = n.linkText || "查看 ▸";
  }
  bar.querySelector(".sn-x").addEventListener("click", function () {
    bar.remove();
    try { localStorage.setItem(key, "1"); } catch (e) { }
  });
  var host = document.querySelector(".nav");
  if (host && host.parentNode) { host.parentNode.insertBefore(bar, host.nextSibling); }
})();

/* ---------- 装到桌面（PWA 安装入口，v1.6）：浏览器支持时才出现 ---------- */
(function () {
  if (!window.addEventListener) { return; }
  var deferred = null, btn = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferred = e;
    if (btn) { btn.hidden = false; return; }
    var tools = document.querySelector(".nav-tools") || document.querySelector(".nav-inner");
    if (!tools) { return; }
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nav-tool nav-install";
    btn.title = "把这个站装到桌面 / 主屏幕";
    btn.setAttribute("aria-label", btn.title);
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v11"/><path d="m7.5 10.5 4.5 4 4.5-4"/><path d="M4 20h16"/></svg>';
    btn.addEventListener("click", function () {
      if (!deferred) { return; }
      deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; btn.remove(); }).catch(function () { });
    });
    tools.appendChild(btn);
  });
  window.addEventListener("appinstalled", function () { if (btn) { btn.remove(); btn = null; } });
})();

/* ---------- 移动端底部工具条（v1.7.5） ----------
   窄屏时导航收进抽屉，常用动作（首页/归档/搜索/书架）放到底部，
   用大拇指就能到。只在 ≤720px 显示，桌面端完全不插 DOM 之外的东西。 */
(function () {
  if (!window.matchMedia("(max-width: 720px)").matches) { return; }
  var pre = /\/(posts|countdown)\//.test(location.pathname) ? "../" : "";
  var here = location.pathname.replace(/.*\//, "");
  var items = [
    { k: "home", href: pre + "index.html", label: "首页", en: "HOME",
      svg: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/>' },
    { k: "archive", href: pre + "archive.html", label: "归档", en: "LIST",
      svg: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h10"/>' },
    { k: "search", label: "搜索", en: "FIND",
      svg: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>' },
    { k: "shelf", href: pre + "shelf.html", label: "书架", en: "SHELF",
      svg: '<path d="M6 4h9a3 3 0 0 1 3 3v13H8a2 2 0 0 1-2-2z"/><path d="M6 18h12"/>' }
  ];
  var bar = document.createElement("nav");
  bar.className = "m-dock";
  bar.setAttribute("aria-label", "快捷入口");
  items.forEach(function (it) {
    var a = document.createElement(it.href ? "a" : "button");
    if (it.href) { a.href = it.href; }
    else { a.type = "button"; }
    a.className = "m-dock-i";
    if (it.href && here === it.href.replace(/^\.\.\//, "").replace(/^\.\//, "")) {
      a.classList.add("on");
      a.setAttribute("aria-current", "page");
    }
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
      'stroke-linecap="round" stroke-linejoin="round">' + it.svg + "</svg>" +
      '<span class="m-dock-t">' + it.label + "</span>";
    a.setAttribute("aria-label", it.label);
    if (it.k === "search") {
      a.addEventListener("click", function () {
        if (window.SIGNAL_OPEN_SEARCH) { window.SIGNAL_OPEN_SEARCH(); }
      });
    }
    bar.appendChild(a);
  });
  document.body.appendChild(bar);
  document.documentElement.classList.add("has-dock");
})();
