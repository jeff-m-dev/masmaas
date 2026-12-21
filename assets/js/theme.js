/* Ma's MaaS Docs — 交互：侧栏高亮 / TOC / 主题切换 / 搜索 / 抽屉 */
(function () {
  "use strict";
  var els = {
    sidebar: document.getElementById("sidebar"),
    toc: document.getElementById("toc"),
    menuBtn: document.getElementById("menuBtn"),
    overlay: document.getElementById("drawerOverlay"),
    themeBtn: document.getElementById("themeBtn"),
    searchWrap: document.getElementById("searchWrap"),
    searchInput: document.getElementById("searchInput"),
    searchResults: document.getElementById("searchResults"),
    searchKbd: document.getElementById("searchKbd"),
  };

  /* ---- 主题 ---- */
  try {
    if (localStorage.getItem("masmaas-theme") === "dark") document.body.dataset.theme = "dark";
  } catch (_) {}
  if (els.themeBtn) els.themeBtn.addEventListener("click", function () {
    var dark = document.body.dataset.theme === "dark";
    document.body.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("masmaas-theme", dark ? "light" : "dark"); } catch (_) {}
  });

  /* ---- 抽屉 ---- */
  function closeDrawer() { document.body.classList.remove("drawer-open"); if (els.overlay) els.overlay.hidden = true; }
  if (els.menuBtn) els.menuBtn.addEventListener("click", function () {
    var open = document.body.classList.toggle("drawer-open");
    if (els.overlay) els.overlay.hidden = !open;
  });
  if (els.overlay) els.overlay.addEventListener("click", closeDrawer);

  /* ---- 侧栏高亮（当前 URL 匹配） ---- */
  var path = location.pathname;
  var navItems = document.querySelectorAll(".sidebar .nav-item");
  navItems.forEach(function (a) {
    try {
      var u = new URL(a.href, location.href);
      if (u.pathname.replace(/\/$/, "") === path.replace(/\/$/, "")) a.classList.add("active");
    } catch (_) {}
  });

  /* ---- TOC：从正文 h2 生成 ---- */
  var blocks = document.querySelector(".blocks");
  var heads = blocks ? Array.prototype.slice.call(blocks.querySelectorAll("h2")) : [];
  if (els.toc && heads.length) {
    var html = '<div class="toc-caption">本页目录</div>';
    heads.forEach(function (h, i) {
      html += '<button type="button" class="toc-item' + (i === 0 ? " active" : "") + '" data-i="' + i + '">' + h.textContent + "</button>";
    });
    els.toc.innerHTML = html;
    els.toc.querySelectorAll("[data-i]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var t = heads[Number(btn.dataset.i)];
        if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 90, behavior: "smooth" });
      });
    });
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var active = 0;
        heads.forEach(function (h, i) { if (h.getBoundingClientRect().top <= 140) active = i; });
        els.toc.querySelectorAll("[data-i]").forEach(function (b) {
          b.classList.toggle("active", Number(b.dataset.i) === active);
        });
        ticking = false;
      });
    }, { passive: true });
  }

  /* ---- 搜索 ---- */
  var INDEX = [];
  function loadIndex() {
    var url = new URL("search-index.json", location.href).href;
    fetch(url).then(function (r) { return r.ok ? r.json() : []; }).then(function (d) { INDEX = d || []; })
      .catch(function () { INDEX = []; });
  }
  loadIndex();

  if (els.searchKbd) {
    var isMac = /Mac|iPhone|iPad/.test(navigator.platform);
    els.searchKbd.textContent = (isMac ? "⌘" : "Ctrl") + " K";
  }
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (els.searchInput) els.searchInput.focus();
    }
  });

  function renderResults() {
    if (!els.searchInput || !els.searchResults) return;
    var q = els.searchInput.value.trim().toLowerCase();
    if (!q) { els.searchResults.hidden = true; return; }
    var matches = INDEX.filter(function (a) {
      return (a.title + " " + (a.lede || "") + " " + (a.tags || []).join(" ")).toLowerCase().indexOf(q) !== -1;
    }).slice(0, 8);
    if (!matches.length) {
      els.searchResults.innerHTML = '<div class="search-empty">没有匹配的内容</div>';
    } else {
      els.searchResults.innerHTML = matches.map(function (a, i) {
        return '<a class="search-result-item' + (i === 0 ? " active" : "") + '" href="' + a.url + '">' +
          '<span class="sr-group">' + (a.section || "全景") + "</span>" + a.title + "</a>";
      }).join("");
    }
    els.searchResults.hidden = false;
  }
  if (els.searchInput) els.searchInput.addEventListener("input", renderResults);
  var cursor = 0;
  if (els.searchInput) els.searchInput.addEventListener("keydown", function (e) {
    var items = els.searchResults.querySelectorAll(".search-result-item");
    if (e.key === "ArrowDown") { e.preventDefault(); cursor = (cursor + 1) % items.length; setCursor(items); }
    else if (e.key === "ArrowUp") { e.preventDefault(); cursor = (cursor - 1 + items.length) % items.length; setCursor(items); }
    else if (e.key === "Enter" && items[cursor]) { e.preventDefault(); location.href = items[cursor].href; }
    else if (e.key === "Escape") { els.searchResults.hidden = true; els.searchInput.blur(); }
  });
  function setCursor(items) {
    items.forEach(function (el, i) { el.classList.toggle("active", i === cursor); });
  }
  document.addEventListener("click", function (e) {
    if (els.searchWrap && !els.searchWrap.contains(e.target) && els.searchResults) els.searchResults.hidden = true;
  });
})();
