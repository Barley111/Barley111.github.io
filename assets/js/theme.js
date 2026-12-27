/* 站点默认主题：terminal（终端）/ moe（萌二）/ auto（跟随系统）
   —— 访客在导航栏点 ◐ 自行切换的主题只存在他自己的浏览器里，不会影响这里
   顺序：终端 → 萌二 → 跟随系统 → 终端 */
window.SITE_THEME_PREF = "terminal";
window.SITE_THEME = "terminal";
(function () {
  var saved = null;
  try { saved = localStorage.getItem("signal-theme"); } catch (e) { /* 隐私模式下忽略 */ }
  if (saved === "moe" || saved === "terminal" || saved === "auto") {
    window.SITE_THEME_PREF = saved;
  }
  var light = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
  if (window.SITE_THEME_PREF === "auto") {
    window.SITE_THEME = light ? "moe" : "terminal";
  } else {
    window.SITE_THEME = window.SITE_THEME_PREF;
  }
})();
