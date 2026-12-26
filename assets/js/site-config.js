/* ============================================================
   信号站 SIGNAL.BASE · site-config.js   「全站唯一的导航 / 站点信息配置」
   ------------------------------------------------------------
   ★ 想改导航？只改这个文件，所有页面自动同步（顶部菜单、下拉、
     移动端抽屉、左侧导览栏页脚、页脚版权都由 site-nav.js 渲染）。
   ★ 新增页面：把 html 放进项目根目录，然后在 nav 里加一行即可。
   ★ label 中文名 / en 英文小字 / desc 下拉里的说明文字（可省略）
   ============================================================ */
window.SITE = {
  name: "信号站",
  en: "SIGNAL.BASE",
  mark: "▲",
  tagline: "一个接收并转播「热爱」的中继站",
  version: "1.4.0",
  github: "https://github.com/Barley111",
  footer: "POWERED BY HTML/CSS · DEPLOYING TO GITHUB PAGES",

  /* ---------- 顶部导航（桌面端；有 children 的自动变成下拉菜单） ---------- */
  nav: [
    { label: "首页", en: "HOME", href: "index.html" },
    {
      label: "内容", en: "CONTENT",
      children: [
        { label: "全部文章", en: "POSTS.ALL", href: "index.html#posts", desc: "按时间倒序的全部信号" },
        { label: "站内归档", en: "ARCHIVE", href: "archive.html", desc: "按标签 / 时间筛选旧文" },
        { label: "标签索引", en: "TAGS", href: "tags.html", desc: "点标签看同一主题的文章" },
        { label: "项目展示", en: "PROJECTS", href: "index.html#projects", desc: "正在折腾的东西" },
        { label: "信号歌单", en: "PLAYLIST", href: "index.html#music", desc: "近期循环的曲子" }
      ]
    },
    {
      label: "生活", en: "LIFE",
      children: [
        { label: "生活区", en: "LIFE.LOG", href: "life.html", desc: "日常、照片与视频时间轴" },
        { label: "日程安排", en: "SCHEDULE", href: "schedule.html", desc: "倒计时、月历与待办" },
        { label: "倒计时", en: "COUNTDOWN", href: "countdown/index.html", desc: "重要日子的读秒现场" },
        { label: "游戏档案", en: "GAME.DATA", href: "games.html", desc: "宝可梦队伍与干员编队" }
      ]
    },
    {
      label: "互动", en: "LINK",
      children: [
        { label: "留言板", en: "MAIL", href: "feedback.html", desc: "提建议、报 bug 或唠嗑" },
        { label: "友情链接", en: "LINKS", href: "links.html", desc: "附近值得收听的电台" }
      ]
    },
    { label: "关于", en: "ABOUT", href: "about.html" }
  ],

  /* ---------- 左侧导览栏底部的快捷入口 ---------- */
  railFoot: [
    { label: "关于 ABOUT", href: "about.html" },
    { label: "意见箱 MAIL", href: "feedback.html" },
    { label: "归档 ARCHIVE", href: "archive.html" },
    { label: "日程 SCHEDULE", href: "schedule.html" },
    { label: "倒计时 COUNTDOWN", href: "countdown/index.html" },
    { label: "生活区 LIFE", href: "life.html" },
    { label: "友链 LINKS", href: "links.html" },
    { label: "游戏档案 GAME", href: "games.html" }
  ],

  /* ---------- 搜索浮层的兜底推荐（输入框为空时显示） ---------- */
  searchHints: ["克苏鲁", "搭建记录", "宝可梦", "音乐", "随笔"]
};
