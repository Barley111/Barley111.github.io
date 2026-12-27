/* ============================================================
   信号站 SIGNAL.BASE · main.js
   功能：终端打字机 / HUD 数据统计 / 滚动显现
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 终端打字机 ---------- */
  var typer = document.getElementById("typer");
  if (typer) {
    var phrases = [];
    try { phrases = JSON.parse(typer.getAttribute("data-lines") || "[]"); } catch (e) { phrases = []; }

    if (phrases.length && !reduceMotion) {
      var pi = 0, ci = 0, deleting = false;
      var tick = function () {
        var cur = phrases[pi];
        ci += deleting ? -1 : 1;
        typer.textContent = cur.slice(0, ci);
        var delay = deleting ? 32 : 110;
        if (!deleting && ci === cur.length) { delay = 2600; deleting = true; }
        else if (deleting && ci === 0) { deleting = false; pi = (pi + 1) % phrases.length; delay = 500; }
        setTimeout(tick, delay);
      };
      tick();
    } else if (phrases.length) {
      typer.textContent = phrases[0];
    }
  }

  /* ---------- 兜底：1.6 秒后还没露出来的元素直接显示 ----------
     （IntersectionObserver 失效、被浏览器省电模式拦掉时的保险） */
  setTimeout(function () {
    Array.prototype.forEach.call(document.querySelectorAll(".reveal:not(.in)"), function (el) {
      el.classList.add("in");
    });
  }, 1600);

  /* ---------- HUD：建站天数 ---------- */
  var startDate = new Date("2026-11-11T00:00:00");
  var days = Math.max(1, Math.floor((Date.now() - startDate.getTime()) / 86400000) + 1);
  Array.prototype.forEach.call(document.querySelectorAll("[data-days]"), function (el) {
    el.textContent = String(days).padStart(3, "0");
  });

  /* ---------- HUD：文章计数（自动统计卡片数量） ---------- */
  var count = document.querySelectorAll(".post-card:not(.placeholder)").length;
  Array.prototype.forEach.call(document.querySelectorAll("[data-post-count]"), function (el) {
    el.textContent = String(count).padStart(2, "0");
  });

  /* ---------- HUD：标签数 / 最后更新 / 版本号（全部自动统计） ---------- */
  var postCards = document.querySelectorAll(".post-card:not(.placeholder)");
  var tagBook = {};
  var dateList = [];
  Array.prototype.forEach.call(postCards, function (c) {
    Array.prototype.forEach.call(c.querySelectorAll(".tag"), function (t) {
      var k = t.textContent.trim();
      if (k) { tagBook[k] = 1; }
    });
    var dNode = c.querySelector(".date, time");
    if (dNode) {
      var m = /(\d{4})[-.\/](\d{2})[-.\/](\d{2})/.exec(dNode.textContent);
      if (m) { dateList.push(m[1] + "-" + m[2] + "-" + m[3]); }
    }
  });
  dateList.sort();
  var chipHost = document.querySelector(".hud");
  function addChip(label, value, title) {
    if (!chipHost) { return; }
    var chip = document.createElement("div");
    chip.className = "hud-chip";
    if (title) { chip.title = title; }
    chip.innerHTML = "<span>" + label + "</span><b>" + value + "</b>";
    chipHost.appendChild(chip);
    return chip;
  }
  if (chipHost && !chipHost.querySelector("[data-tag-count]")) {
    var tagN = Object.keys(tagBook).length;
    if (tagN) {
      var tagChip = addChip("TAGS", String(tagN).padStart(2, "0"), "站内不同标签数量");
      if (tagChip) { tagChip.setAttribute("data-tag-count", tagN); }
    }
    if (dateList.length) {
      var lastChip = addChip("LAST", dateList[dateList.length - 1].slice(5), "最近一篇文章的发布日期");
      if (lastChip) { lastChip.setAttribute("data-last-post", dateList[dateList.length - 1]); }
    }
  }
  var ver = (window.SITE && window.SITE.version) || "";
  Array.prototype.forEach.call(document.querySelectorAll("[data-ver]"), function (el) {
    if (ver) { el.textContent = ver; }
  });

  /* ---------- HUD：随机抽一篇（文章多于 1 篇才出现） ---------- */
  var hud = document.querySelector(".hud");
  var postCards = document.querySelectorAll(".post-card:not(.placeholder)");
  if (hud && postCards.length > 1 && !hud.querySelector(".hud-random")) {
    var dice = document.createElement("a");
    dice.className = "hud-chip hud-random";
    dice.href = "#";
    dice.title = "随便点开一篇旧信号";
    dice.innerHTML = "<span>RANDOM</span><b>随机一篇</b>";
    dice.addEventListener("click", function (e) {
      e.preventDefault();
      var pick = postCards[Math.floor(Math.random() * postCards.length)];
      var href = pick.getAttribute("href");
      if (href) { location.href = href; }
    });
    hud.appendChild(dice);
  }

  /* ---------- 卡片角标：这篇上次读到百分之几（本机记录，没有就不显示） ---------- */
  Array.prototype.forEach.call(postCards, function (card) {
    var href = card.getAttribute("href");
    if (!href || card.querySelector(".pc-read")) { return; }
    var path;
    try { path = new URL(href, location.href).pathname; } catch (e) { return; }
    var pct = 0;
    try { pct = parseInt(localStorage.getItem("signal-read:" + path) || "0", 10) || 0; } catch (e) { }
    if (pct < 8) { return; }
    var tag = document.createElement("span");
    tag.className = "pc-read" + (pct > 93 ? " done" : "");
    tag.textContent = pct > 93 ? "已读完" : "读到 " + pct + "%";
    card.appendChild(tag);
  });

  /* ---------- 继续阅读：上次读到一半的那篇，首页给条捷径（v1.7.7） ---------- */
  (function () {
    if (!chipHost) { return; }
    var best = null;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf("signal-read:") !== 0) { continue; }
        var path = k.slice("signal-read:".length);
        var pct = parseInt(localStorage.getItem(k) || "0", 10) || 0;
        if (pct < 8 || pct > 92) { continue; }
        var at = parseInt(localStorage.getItem("signal-read-at:" + path) || "0", 10) || 0;
        if (!best || at > best.at) { best = { path: path, pct: pct, at: at }; }
      }
    } catch (e) { return; }
    if (!best) { return; }

    var hit = null;
    Array.prototype.forEach.call(postCards, function (card) {
      if (hit) { return; }
      var href = card.getAttribute("href");
      var real = "";
      try { real = new URL(href, location.href).pathname; } catch (e) { return; }
      if (real === best.path) { hit = card; }
    });
    if (!hit) { return; }
    var h3 = hit.querySelector("h3");
    var href = hit.getAttribute("href");

    var bar = document.createElement("div");
    bar.className = "resume-bar";
    bar.innerHTML =
      '<span class="rb-k">上次读到</span>' +
      '<a class="rb-link"></a>' +
      '<span class="rb-pct"></span>' +
      '<span class="rb-go">接着读 ▸</span>' +
      '<button class="rb-x" type="button" aria-label="收起">✕</button>';
    var a = bar.querySelector(".rb-link");
    a.href = href || "#posts";
    a.textContent = h3 ? h3.textContent.trim() : best.path;
    bar.querySelector(".rb-pct").textContent = best.pct + "%";
    bar.querySelector(".rb-x").addEventListener("click", function () { bar.remove(); });

    var hud = chipHost;
    if (hud.parentNode) { hud.parentNode.insertBefore(bar, hud.nextSibling); }
  })();

  /* ---------- 最新一条信号：直接读页面里的第一张文章卡 ---------- */
  var boxLatest = document.getElementById("latestSignal");
  if (boxLatest && postCards.length) {
    var first = postCards[0];
    var fh = first.querySelector("h3");
    if (fh) {
      var fd = (first.querySelector(".date") || {}).textContent || "";
      var tagNames = Array.prototype.map.call(first.querySelectorAll(".tag"), function (t) {
        return t.textContent.trim();
      }).filter(Boolean);

      var lab = document.createElement("div");
      lab.className = "ls-head";
      var labT = document.createElement("span");
      labT.className = "ls-lab";
      labT.textContent = "最新信号 LATEST";
      lab.appendChild(labT);
      if (fd) {
        var meta = document.createElement("span");
        meta.className = "ls-meta";
        meta.textContent = fd + (tagNames.length ? " · " + tagNames.join(" / ") : "");
        lab.appendChild(meta);
      }

      var link = document.createElement("a");
      link.className = "ls-link";
      link.href = first.getAttribute("href") || "#posts";

      var title = document.createElement("b");
      title.className = "ls-title";
      title.textContent = fh.textContent.trim();

      var go = document.createElement("i");
      go.className = "ls-go";
      go.textContent = "读这一篇 ▸";

      link.appendChild(title);
      link.appendChild(go);
      boxLatest.appendChild(lab);
      boxLatest.appendChild(link);
      boxLatest.hidden = false;
    }
  }

  /* ---------- 滚动显现 ---------- */
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08 });
    Array.prototype.forEach.call(document.querySelectorAll(".reveal"), function (el) {
      io.observe(el);
    });
  } else {
    Array.prototype.forEach.call(document.querySelectorAll(".reveal"), function (el) {
      el.classList.add("in");
    });
  }

  /* ---------- 左侧导览栏 ---------- */
  var rail = document.getElementById("rail");
  if (rail) {
    var railNav = document.getElementById("rail-nav");
    var articleBody = document.querySelector(".article-body");

    /* 文章页：从小节标题自动生成目录（标题自带中文序号，不再加数字编号） */
    if (railNav && articleBody) {
      var headings = articleBody.querySelectorAll("h2");
      Array.prototype.forEach.call(headings, function (h, i) {
        if (!h.id) { h.id = "post-toc-" + (i + 1); }
        var a = document.createElement("a");
        a.className = "rail-link";
        a.href = "#" + h.id;
        a.appendChild(document.createTextNode(h.textContent));
        railNav.appendChild(a);
      });
    }

    /* 滚动侦测：高亮当前所在区域 */
    var links = Array.prototype.slice.call(rail.querySelectorAll(".rail-link"));
    var byId = {};
    links.forEach(function (l) {
      byId[l.getAttribute("href").slice(1)] = l;
    });
    if ("IntersectionObserver" in window && links.length) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && byId[en.target.id]) {
            links.forEach(function (l) { l.classList.remove("active"); });
            byId[en.target.id].classList.add("active");
          }
        });
      }, { rootMargin: "-15% 0px -65% 0px", threshold: 0 });
      Object.keys(byId).forEach(function (id) {
        var el = document.getElementById(id);
        if (el) { spy.observe(el); }
      });
    }

    /* 移动端抽屉开关 */
    var fab = document.getElementById("menuBtn");
    var scrim = document.getElementById("scrim");
    var closeRail = function () {
      rail.classList.remove("open");
      if (scrim) { scrim.classList.remove("show"); }
    };
    if (fab) {
      fab.addEventListener("click", function () {
        var open = rail.classList.toggle("open");
        if (scrim) { scrim.classList.toggle("show", open); }
      });
    }
    if (scrim) { scrim.addEventListener("click", closeRail); }
    Array.prototype.forEach.call(rail.querySelectorAll("a"), function (a) {
      a.addEventListener("click", function () {
        if (window.innerWidth < 1080) { closeRail(); }
      });
    });
  }

  /* ---------- 稍后读：卡片右上角 ☆，本机保存，shelf.html 统一看 ---------- */
  /* 存的东西：{href, title, date, tags[]}；只在本机，不上传 */
  var SHELF_KEY = "signal-shelf";
  function shelfRead() {
    try { return JSON.parse(localStorage.getItem(SHELF_KEY) || "[]") || []; } catch (e) { return []; }
  }
  function shelfWrite(list) {
    try { localStorage.setItem(SHELF_KEY, JSON.stringify(list)); } catch (e) { }
  }
  function shelfHas(href) {
    var list = shelfRead();
    for (var i = 0; i < list.length; i++) { if (list[i].href === href) { return true; } }
    return false;
  }
  function shelfToggle(item) {
    var list = shelfRead();
    var idx = -1;
    for (var i = 0; i < list.length; i++) { if (list[i].href === item.href) { idx = i; } }
    if (idx > -1) { list.splice(idx, 1); } else { list.unshift(item); }
    shelfWrite(list);
    return idx === -1;   /* true = 刚加入 */
  }
  window.SIGNAL_SHELF = { read: shelfRead, write: shelfWrite, has: shelfHas, toggle: shelfToggle };

  Array.prototype.forEach.call(document.querySelectorAll(".post-card:not(.placeholder)"), function (card) {
    var href = card.getAttribute("href");
    if (!href) { return; }
    var h3 = card.querySelector("h3");
    var dateEl = card.querySelector(".date");
    var tags = Array.prototype.map.call(card.querySelectorAll(".tag"), function (t) { return t.textContent.trim(); });

    var btn = document.createElement("span");
    btn.className = "pc-save" + (shelfHas(href) ? " on" : "");
    btn.setAttribute("role", "button");
    btn.setAttribute("tabindex", "0");
    btn.title = "稍后读（存在本机）";
    btn.textContent = "☆";
    function sync() {
      var on = shelfHas(href);
      btn.classList.toggle("on", on);
      btn.textContent = on ? "★" : "☆";
      btn.title = on ? "已在稍后读，点一下移出" : "稍后读（存在本机）";
    }
    function flip(e) {
      e.preventDefault();
      e.stopPropagation();
      var added = shelfToggle({
        href: href,
        title: h3 ? h3.textContent.trim() : href,
        date: dateEl ? dateEl.textContent.trim() : "",
        tags: tags
      });
      sync();
      btn.classList.add("pop");
      setTimeout(function () { btn.classList.remove("pop"); }, 320);
      if (window.SIGNAL_TOAST) { window.SIGNAL_TOAST(added ? "已加入稍后读 ★" : "已移出稍后读"); }
    }
    btn.addEventListener("click", flip);
    btn.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { flip(e); }
    });
    card.appendChild(btn);
    sync();

    /* 新信号角标：14 天内发的标 NEW，过期的自然消失，不用手动删 */
    if (dateEl) {
      var dm = /(\d{4})-(\d{2})-(\d{2})/.exec(dateEl.textContent || "");
      if (dm) {
        var pub = new Date(+dm[1], +dm[2] - 1, +dm[3]);
        var days = Math.floor((Date.now() - pub.getTime()) / 86400000);
        if (days >= 0 && days <= 14) {
          var nb = document.createElement("span");
          nb.className = "pc-new";
          nb.textContent = days === 0 ? "NEW · 今天" : "NEW · " + days + " 天前";
          card.appendChild(nb);
        }
      }
    }
  });

  /* 首页 HUD 里补一格「书架」：有存货才显示数量，点了就去 shelf.html */
  var hud = document.querySelector(".hud");
  if (hud && !hud.querySelector('[data-hud="shelf"]')) {
    var shelfCount = shelfRead().length;
    if (shelfCount > 0) {
      var shelfChip = document.createElement("a");
      shelfChip.className = "hud-chip";
      shelfChip.href = "shelf.html";
      shelfChip.setAttribute("data-hud", "shelf");
      var s1 = document.createElement("span");
      s1.textContent = "SHELF";
      var s2 = document.createElement("b");
      s2.textContent = "书架 " + (shelfCount < 10 ? "0" + shelfCount : shelfCount);
      shelfChip.appendChild(s1);
      shelfChip.appendChild(s2);
      hud.appendChild(shelfChip);
    }
  }

  /* ---------- 管理入口：仅站长浏览器可见 ---------- */
  /* 登录过管理终端的浏览器会在 7 天内显示入口链接；游客浏览器完全无痕迹 */
  var ADMIN_FLAG = "signal-admin-last-auth";
  var ADMIN_TTL = 7 * 24 * 60 * 60 * 1000;
  var railFoot = document.querySelector(".rail-foot");
  if (railFoot) {
    var lastAuth = 0;
    try { lastAuth = parseInt(localStorage.getItem(ADMIN_FLAG) || "0", 10) || 0; } catch (e) { }
    if (lastAuth && Date.now() - lastAuth < ADMIN_TTL) {
      var adminPrefix = location.pathname.indexOf("/posts/") > -1 ? "../" : "";
      var adminLink = document.createElement("a");
      adminLink.href = adminPrefix + "admin.html";
      adminLink.textContent = "⚙ 管理 ADMIN";
      railFoot.insertBefore(adminLink, railFoot.querySelector(".rail-ver"));
    }
  }

  /* ---------- 计划模块：点击循环状态并本地保存 ---------- */
  var PLAN_LABELS = { todo: "待启动", doing: "进行中", done: "已完成" };
  var PLAN_NEXT = { todo: "doing", doing: "done", done: "todo" };
  var planStore = {};
  try { planStore = JSON.parse(localStorage.getItem("signal-plans-v1") || "{}") || {}; } catch (e) { planStore = {}; }

  Array.prototype.forEach.call(document.querySelectorAll(".plan-item"), function (item) {
    var id = item.getAttribute("data-plan-id");
    var stateLabel = item.querySelector(".plan-status");
    var sync = function () {
      if (stateLabel) {
        stateLabel.textContent = PLAN_LABELS[item.getAttribute("data-state")] || "待启动";
      }
    };
    if (id && planStore[id]) { item.setAttribute("data-state", planStore[id]); }
    sync();
    item.addEventListener("click", function () {
      var next = PLAN_NEXT[item.getAttribute("data-state")] || "todo";
      item.setAttribute("data-state", next);
      sync();
      if (id) {
        planStore[id] = next;
        try { localStorage.setItem("signal-plans-v1", JSON.stringify(planStore)); } catch (e) { /* 忽略 */ }
      }
    });
  });

  /* ---------- 项目区：按状态筛卡片（数量从卡片自己数，不写死，v1.7.9） ---------- */
  (function () {
    var sec = document.getElementById("projects");
    if (!sec) { return; }
    var grid = sec.querySelector(".proj-grid");
    var cards = Array.prototype.slice.call(sec.querySelectorAll(".proj-card"));
    if (!grid || cards.length < 3) { return; }

    var defs = [], map = {};
    cards.forEach(function (c) {
      var st = c.querySelector(".proj-status");
      var key = st ? (st.getAttribute("data-s") || "other") : "other";
      var label = st ? st.textContent.trim() : "其他";
      if (!map[key]) { map[key] = { key: key, label: label, n: 0 }; defs.push(map[key]); }
      map[key].n++;
    });
    if (defs.length < 2) { return; }

    var bar = document.createElement("div");
    bar.className = "proj-filter";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "按状态筛选项目");

    var cur = "all";
    var chips = [];
    function chip(key, label, n) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "pf-chip" + (key === cur ? " on" : "");
      b.textContent = label + " " + n;
      b.setAttribute("data-key", key);
      b.addEventListener("click", function () {
        cur = key;
        chips.forEach(function (x) { x.classList.toggle("on", x.getAttribute("data-key") === key); });
        cards.forEach(function (c) {
          var st = c.querySelector(".proj-status");
          var k = st ? (st.getAttribute("data-s") || "other") : "other";
          c.classList.toggle("pf-off", key !== "all" && k !== key);
        });
        if (window.SIGNAL_TOAST && key !== "all") {
          var d = map[key];
          window.SIGNAL_TOAST("只看" + (d ? d.label : "") + " · " + (d ? d.n : 0) + " 个");
        }
      });
      chips.push(b);
      bar.appendChild(b);
    }
    chip("all", "全部", cards.length);
    defs.forEach(function (d) { chip(d.key, d.label, d.n); });

    grid.parentNode.insertBefore(bar, grid);
    document.documentElement.classList.add("has-pf");
  })();
})();
