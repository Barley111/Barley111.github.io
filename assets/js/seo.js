/* 结构化数据（JSON-LD）：让搜索引擎和社交平台更懂这个站
   —— 全站注入 WebSite + BreadcrumbList，文章页额外注入 BlogPosting
   —— 纯前端生成，页面里不用手写，加新文章也不用改 */
(function () {
  var SITE = window.SITE || {};
  var BASE = /\/(posts|countdown)\//.test(location.pathname) ? "../" : "";
  /* 站点根地址：文章页 /countdown 页要先退一级 */
  var root = location.origin + (BASE ? "/" : location.pathname.replace(/[^\/]*$/, ""));
  var abs = function (p) { return root + p.replace(/^\.\.\//, ""); };

  function meta(name) {
    var m = document.querySelector('meta[name="' + name + '"], meta[property="' + name + '"]');
    return m ? m.getAttribute("content") : "";
  }

  function push(obj) {
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify(obj);
    document.head.appendChild(s);
  }

  var siteName = (SITE.name || "信号站") + (SITE.en ? " " + SITE.en : "");
  var home = abs("index.html");

  /* 站点本体 */
  push({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    alternateName: SITE.en || "",
    url: home,
    description: meta("description"),
    inLanguage: "zh-CN",
    potentialAction: {
      "@type": "SearchAction",
      target: home + "?q={search_term_string}",
      "query-input": "required name=search_term_string"
    }
  });

  /* 面包屑：首页 → 当前页 */
  var title = document.title.split("·")[0].trim();
  var crumbs = [{ "@type": "ListItem", position: 1, name: "首页", item: home }];
  if (/\/(posts|countdown)\//.test(location.pathname)) {
    crumbs.push({ "@type": "ListItem", position: 2, name: "文章", item: abs("archive.html") });
  }
  if (!/index\.html$/.test(location.pathname) && location.pathname !== "/") {
    crumbs.push({ "@type": "ListItem", position: crumbs.length + 1, name: title, item: location.href.split("?")[0].split("#")[0] });
  }
  push({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs });

  /* 文章页 */
  var h1 = document.querySelector(".article h1");
  if (h1) {
    var dateEl = document.querySelector(".article .date");
    var bodyEl = document.querySelector(".article-body");
    var words = bodyEl ? (bodyEl.innerText || "").replace(/\s/g, "").length : 0;
    var post = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: h1.textContent.trim(),
      description: meta("description"),
      datePublished: dateEl ? dateEl.textContent.trim() : "",
      dateModified: dateEl ? dateEl.textContent.trim() : "",
      inLanguage: "zh-CN",
      wordCount: words,
      mainEntityOfPage: { "@type": "WebPage", "@id": location.href.split("?")[0] },
      author: { "@type": "Person", name: (SITE.author || "ZP"), url: home },
      publisher: { "@type": "Organization", name: siteName, url: home },
      isPartOf: { "@type": "WebSite", name: siteName, url: home }
    };
    var tags = [].map.call(document.querySelectorAll(".article .tag"), function (t) { return t.textContent.trim(); });
    if (tags.length) { post.keywords = tags.join(", "); }
    var cover = document.querySelector(".article-body img");
    post.image = cover && cover.getAttribute("src")
      ? cover.src
      : home + "assets/img/og-cover.jpg";
    push(post);
  }
})();
