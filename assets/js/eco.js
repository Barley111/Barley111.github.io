/* ============================================================
   信号站 SIGNAL.BASE · eco.js（v1.10）
   无障碍 / 省电三件小事：
   ① 系统开了「减少动效」、或浏览器开了省流量、或地址带 ?eco=1 时，
      给 <html> 加 .eco —— CSS 里关掉背景特效和渐显
   ② 标签页切到后台时加 .asleep，回来再摘掉（纯装饰动画停住，省一点电）
   ③ 给还没写 loading / decoding 的图补上懒加载
   只读写 DOM 类名，不动内容，出问题删掉这个文件即可。
   ============================================================ */
(function () {
  "use strict";
  var doc = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  var conn = navigator.connection || {};
  var saving = !!conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "");
  try {
    if (/(?:^|[?&])eco=1/.test(location.search)) { saving = true; }
  } catch (e) { /* 读取 location 失败就算了 */ }

  function apply() {
    var eco = saving || (mq && mq.matches);
    doc.classList.toggle("eco", !!eco);
    window.SIGNAL_ECO = !!eco;
  }
  apply();

  if (mq && mq.addEventListener) {
    mq.addEventListener("change", apply);
  } else if (mq && mq.addListener) {
    mq.addListener(apply);
  }

  document.addEventListener("visibilitychange", function () {
    doc.classList.toggle("asleep", !!document.hidden);
  });

  function lazify() {
    var imgs = document.images;
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      if (!im.getAttribute("loading")) { im.loading = "lazy"; }
      if (!im.getAttribute("decoding")) { im.decoding = "async"; }
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", lazify);
    window.addEventListener("load", lazify);
  } else {
    lazify();
  }
})();
