/* 站点默认主题：terminal（终端）/ moe（萌二）
   —— 访客在导航栏点 ◐ 自行切换的主题只存在他自己的浏览器里，不会影响这里 */
window.SITE_THEME = "terminal";
(function () {
  try {
    var saved = localStorage.getItem("signal-theme");
    if (saved === "moe" || saved === "terminal") { window.SITE_THEME = saved; }
  } catch (e) { /* 隐私模式下忽略 */ }
})();
