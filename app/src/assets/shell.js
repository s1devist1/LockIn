/* Shared sidebar shell + theme + Manage Tags modal for the local Kairu app. */
(function () {
  "use strict";
  var S = window.KairuStore;
  var NAV_KEY = "kairu-nav-v1";

  function icon(paths) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }
  var ICONS = {
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    plan: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    focus: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    review: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    analyze: '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
    challenges: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M7.1 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l2.2 2.2"/>',
    chevD: '<polyline points="6 9 12 15 18 9"/>',
    chevR: '<polyline points="9 18 15 12 9 6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>'
  };
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  function currentPath() { return window.location.pathname; }
  function isOn(prefix) { return currentPath().indexOf(prefix) === 0; }

  function loadNav() {
    var d = { plan: true, analyze: false, challenges: false };
    try { var s = JSON.parse(localStorage.getItem(NAV_KEY) || "null"); if (s && typeof s === "object") return Object.assign({}, d, s); } catch (e) {}
    return d;
  }
  function saveNav(n) { try { localStorage.setItem(NAV_KEY, JSON.stringify(n)); } catch (e) {} }

  function sectionHtml(key, label, iconPaths, expanded, subHtml, activeParent) {
    return '<button type="button" class="plan-btn nav-toggle' + (activeParent ? " nav-parent-active" : "") + '" data-nav-section="' + key + '" aria-expanded="' + expanded + '">' +
      icon(iconPaths) + '<span>' + label + '</span>' +
      '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS.chevD + '</svg></button>' +
      '<div class="plan-sub nav-sub' + (expanded ? "" : " collapsed") + '" data-nav-sub="' + key + '">' + subHtml + '</div>';
  }
  function linkHtml(href, label, active) {
    return '<a class="side-link' + (active ? " active" : "") + '" href="' + href + '"' + (active ? ' aria-current="page"' : "") + '>' + label + '</a>';
  }

  function renderSidebar() {
    var aside = document.getElementById("sidebar");
    if (!aside) return;
    var now = new Date();
    var mk = S.monthKey(now.getFullYear(), now.getMonth());
    var monthName = MONTHS[now.getMonth()];
    var nav = loadNav();
    var onPlan = isOn("/todo") || isOn("/plan");
    var onAnalyze = isOn("/analytics");
    var onChallenges = isOn("/challenges");
    if (onPlan) nav.plan = true;
    if (onAnalyze) nav.analyze = true;
    if (onChallenges) nav.challenges = true;
    var settings = S.loadSettings();
    var initial = (settings.displayName || "G").trim().charAt(0).toUpperCase() || "G";

    aside.innerHTML =
      '<div class="brand"><a class="brand-home" href="/focus/" aria-label="Kairu home">' +
        '<span class="brand-icon">' + icon(ICONS.clock) + '</span>' +
        '<span class="brand-text"><strong>Kairu</strong><small>Stay focused, achieve more</small></span></a></div>' +
      '<div class="side-rule"></div>' +
      '<nav class="side-nav" aria-label="Main">' +
        sectionHtml("plan", "Plan", ICONS.plan, nav.plan,
          linkHtml("/todo/", "Todo List", isOn("/todo")) + linkHtml("/plan/kanban/", "Kanban Board", isOn("/plan/kanban")), onPlan && !isOn("/todo") && !isOn("/plan/kanban")) +
        '<a class="side-item' + (isOn("/focus") ? " side-item-active" : "") + '" href="/focus/">' + icon(ICONS.focus) + '<span>Focus</span></a>' +
        '<a class="side-item' + (isOn("/track") ? " side-item-active" : "") + '" href="/track/">' + icon(ICONS.review) + '<span>Review</span></a>' +
        sectionHtml("analyze", "Analyze", ICONS.analyze, nav.analyze,
          linkHtml("/analytics/", "Overview", currentPath() === "/analytics/" || currentPath() === "/analytics") +
          linkHtml("/analytics-day/", "Day", isOn("/analytics-day")) +
          linkHtml("/analytics-week/", "Week", isOn("/analytics-week")) +
          linkHtml("/analytics-year/", "Year", isOn("/analytics-year")), onAnalyze) +
        sectionHtml("challenges", "Challenges", ICONS.challenges, nav.challenges,
          linkHtml("/challenges/?m=" + mk, monthName, onChallenges), onChallenges) +
      '</nav>' +
      '<div class="side-bottom">' +
        '<div class="welcome">Welcome</div>' +
        '<div class="user-row"><span class="avatar" aria-hidden="true">' + escapeHtml(initial) + '</span>' +
        '<span class="user-name">' + escapeHtml(settings.displayName || "Guest User") + '</span></div>' +
        '<a class="side-action" href="/settings/">' + icon(ICONS.gear) + 'Settings</a>' +
        '<div class="social-row local-row">' +
          '<span class="theme-icons" aria-hidden="false">' + icon(ICONS.sun) +
          '<button type="button" class="theme-toggle" id="themeToggle" role="switch" aria-checked="true" aria-label="Toggle light and dark theme"><span class="knob"></span></button>' +
          icon(ICONS.moon) + '</span>' +
          '<span class="local-note">Local app</span>' +
        '</div>' +
      '</div>';

    aside.querySelectorAll(".nav-toggle").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-nav-section");
        var expanded = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!expanded));
        var sub = aside.querySelector('[data-nav-sub="' + key + '"]');
        if (sub) sub.classList.toggle("collapsed", expanded);
        var n = loadNav(); n[key] = !expanded; saveNav(n);
      });
    });

    var toggle = document.getElementById("themeToggle");
    function applyTheme(t) {
      document.body.setAttribute("data-theme", t);
      if (toggle) toggle.setAttribute("aria-checked", String(t === "dark"));
      S.saveTheme(t);
    }
    applyTheme(S.loadTheme());
    if (toggle) toggle.addEventListener("click", function () {
      applyTheme(document.body.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });

    /* Mobile sidebar */
    var mainEl = document.querySelector(".main");
    if (mainEl && !mainEl.querySelector(".mobile-bar")) {
      var bar = document.createElement("div");
      bar.className = "mobile-bar";
      bar.innerHTML = '<button type="button" class="menu-btn" id="menuBtn" aria-label="Open menu" aria-expanded="false">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg></button>' +
        '<span class="mobile-brand"><span class="brand-icon" aria-hidden="true">' + icon(ICONS.clock) + '</span>Kairu</span>';
      mainEl.insertBefore(bar, mainEl.firstChild);
    }
    var scrim = document.getElementById("scrim");
    var menuBtn = document.getElementById("menuBtn");
    function closeSidebar() {
      aside.classList.remove("open");
      if (scrim) scrim.classList.remove("show");
      if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
    }
    if (menuBtn) menuBtn.addEventListener("click", function () {
      var open = aside.classList.toggle("open");
      if (scrim) scrim.classList.toggle("show", open);
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    if (scrim) scrim.addEventListener("click", closeSidebar);
    aside.querySelectorAll("a.side-link, a.side-item").forEach(function (a) {
      a.addEventListener("click", closeSidebar);
    });
    window.KairuShellCloseSidebar = closeSidebar;
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var toastTimer = null;
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2800);
  }

  /* ---------- Manage Tags modal ---------- */
  var tmCallbacks = [];
  var tmSelectedId = null;
  var tmSubParentId = null; // null means form hidden; "" means top-level form open

  function ensureTagManager() {
    if (document.getElementById("tagManagerOverlay")) return;
    var wrap = document.createElement("div");
    wrap.className = "overlay hidden-modal";
    wrap.id = "tagManagerOverlay";
    wrap.innerHTML =
      '<div class="modal-card tag-manager" role="dialog" aria-modal="true" aria-labelledby="tmTitle">' +
        '<div class="modal-head"><h2 id="tmTitle">🏷️ Manage Tags</h2>' +
        '<button type="button" class="icon-btn" id="tmClose" aria-label="Close">×</button></div>' +
        '<p class="modal-sub">Tags let you organize your focus sessions by subject, project, or whatever fits your workflow. On the Analytics pages, you\'ll see your time broken down by tag.</p>' +
        '<div class="tm-body">' +
          '<div class="tm-list-pane">' +
            '<div class="tm-new-row"><input id="tmNewName" type="text" placeholder="New tag name" aria-label="New tag name">' +
            '<button type="button" class="btn btn-primary btn-sm" id="tmAddTop">+ New tag</button></div>' +
            '<div id="tmSubForm" class="tm-sub-form hidden-modal"></div>' +
            '<div id="tmTagList" class="tm-tag-list"></div>' +
            '<p class="tm-hint">Press + next to a tag to add a sub tag inside it.</p>' +
          '</div>' +
          '<div class="tm-detail-pane" id="tmDetail"></div>' +
        '</div>' +
        '<div class="modal-foot"><button type="button" class="btn btn-primary" id="tmDone">Done</button></div>' +
      '</div>';
    document.body.appendChild(wrap);

    function close() { wrap.classList.add("hidden-modal"); }
    wrap.querySelector("#tmClose").addEventListener("click", close);
    wrap.querySelector("#tmDone").addEventListener("click", close);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !wrap.classList.contains("hidden-modal")) close();
    });
    wrap.querySelector("#tmAddTop").addEventListener("click", function () {
      var input = wrap.querySelector("#tmNewName");
      var created = S.addTag(input.value, null);
      if (!created) { input.focus(); return; }
      input.value = "";
      tmSelectedId = created.id;
      refreshTagManager();
    });
    wrap.querySelector("#tmNewName").addEventListener("keydown", function (e) {
      if (e.key === "Enter") wrap.querySelector("#tmAddTop").click();
    });
  }

  function refreshTagManager() {
    var overlay = document.getElementById("tagManagerOverlay");
    if (!overlay) return;
    var list = overlay.querySelector("#tmTagList");
    var detail = overlay.querySelector("#tmDetail");
    var subForm = overlay.querySelector("#tmSubForm");
    list.innerHTML = "";

    function rowFor(tag, depth) {
      var row = document.createElement("div");
      row.className = "tm-tag-row" + (tag.id === tmSelectedId ? " selected" : "");
      row.style.paddingLeft = (8 + depth * 18) + "px";
      var main = document.createElement("button");
      main.type = "button"; main.className = "tm-tag-name-btn";
      main.textContent = tag.name;
      main.addEventListener("click", function () { tmSelectedId = tag.id; refreshTagManager(); });
      var addSub = document.createElement("button");
      addSub.type = "button"; addSub.className = "tm-mini-btn"; addSub.textContent = "+";
      addSub.setAttribute("aria-label", "Add sub tag to " + tag.name);
      addSub.title = "Add sub tag";
      addSub.addEventListener("click", function () {
        tmSubParentId = tag.id;
        refreshTagManager();
        var inp = subForm.querySelector("input"); if (inp) inp.focus();
      });
      var del = document.createElement("button");
      del.type = "button"; del.className = "tm-mini-btn tm-del"; del.textContent = "🗑";
      del.setAttribute("aria-label", "Delete " + tag.name);
      del.addEventListener("click", function () {
        S.deleteTag(tag.id);
        if (tmSelectedId === tag.id) tmSelectedId = null;
        notifyTagChange();
        refreshTagManager();
      });
      row.appendChild(main); row.appendChild(addSub); row.appendChild(del);
      return row;
    }
    function walk(parentId, depth) {
      S.childrenOf(parentId).forEach(function (t) {
        list.appendChild(rowFor(t, depth));
        walk(t.id, depth + 1);
      });
    }
    walk(null, 0);
    if (!list.children.length) list.innerHTML = '<p class="tm-empty">No tags yet. Create your first tag above.</p>';

    /* sub-tag inline form */
    subForm.innerHTML = "";
    if (tmSubParentId) {
      var parent = S.tagById(tmSubParentId);
      var label = document.createElement("span");
      label.textContent = "Sub tag of " + (parent ? parent.name : "") + ":";
      var inp = document.createElement("input"); inp.type = "text"; inp.placeholder = "Sub tag name"; inp.setAttribute("aria-label", "Sub tag name");
      var addBtn = document.createElement("button"); addBtn.type = "button"; addBtn.className = "btn btn-primary btn-sm"; addBtn.textContent = "Add";
      var cancelBtn = document.createElement("button"); cancelBtn.type = "button"; cancelBtn.className = "btn btn-ghost btn-sm"; cancelBtn.textContent = "Cancel";
      function doAdd() {
        var created = S.addTag(inp.value, tmSubParentId);
        tmSubParentId = null;
        if (created) tmSelectedId = created.id;
        refreshTagManager(); notifyTagChange();
      }
      addBtn.addEventListener("click", doAdd);
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") doAdd(); });
      cancelBtn.addEventListener("click", function () { tmSubParentId = null; refreshTagManager(); });
      subForm.appendChild(label); subForm.appendChild(inp); subForm.appendChild(addBtn); subForm.appendChild(cancelBtn);
      subForm.classList.remove("hidden-modal");
    } else {
      subForm.classList.add("hidden-modal");
    }

    /* detail pane */
    detail.innerHTML = "";
    var selected = tmSelectedId ? S.tagById(tmSelectedId) : null;
    if (!selected) {
      detail.innerHTML = '<p class="tm-detail-empty">Select a tag to see it here.</p>';
      return;
    }
    var parentTag = selected.parentId ? S.tagById(selected.parentId) : null;
    var tasks = S.loadTasks().filter(function (t) { return t.tagId === selected.id; });
    var sessions = S.loadSessions().filter(function (s) { return s.tagId === selected.id; });
    var title = document.createElement("h3"); title.textContent = S.tagDisplayName(selected);
    var parentLine = document.createElement("p"); parentLine.className = "tm-detail-meta";
    parentLine.textContent = parentTag ? "Inside “" + S.tagDisplayName(parentTag) + "”" : "Top-level tag";
    var renameRow = document.createElement("div"); renameRow.className = "tm-rename-row";
    var renameInput = document.createElement("input");
    renameInput.type = "text"; renameInput.value = selected.name; renameInput.setAttribute("aria-label", "Rename tag");
    var saveBtn = document.createElement("button"); saveBtn.type = "button"; saveBtn.className = "btn btn-primary btn-sm"; saveBtn.textContent = "Save";
    saveBtn.addEventListener("click", function () {
      S.renameTag(selected.id, renameInput.value);
      refreshTagManager(); notifyTagChange();
    });
    renameRow.appendChild(renameInput); renameRow.appendChild(saveBtn);
    var counts = document.createElement("p"); counts.className = "tm-detail-meta";
    counts.textContent = tasks.length + " task(s) · " + sessions.length + " session(s)";
    var delBtn = document.createElement("button"); delBtn.type = "button"; delBtn.className = "btn btn-danger-ghost btn-sm";
    delBtn.textContent = "Delete tag";
    delBtn.addEventListener("click", function () {
      S.deleteTag(selected.id);
      tmSelectedId = null;
      refreshTagManager(); notifyTagChange();
      toast("Tag deleted. Tasks that used it are now untagged.");
    });
    detail.appendChild(title); detail.appendChild(parentLine); detail.appendChild(renameRow); detail.appendChild(counts); detail.appendChild(delBtn);
  }

  function notifyTagChange() {
    tmCallbacks.forEach(function (cb) { try { cb(); } catch (e) {} });
  }

  function openTagManager(onChange) {
    ensureTagManager();
    if (typeof onChange === "function") tmCallbacks.push(onChange);
    refreshTagManager();
    document.getElementById("tagManagerOverlay").classList.remove("hidden-modal");
  }

  /* expose a generic confirm helper used by pages */
  function confirmAction(message) { return window.confirm(message); }

  document.addEventListener("DOMContentLoaded", function () {
    renderSidebar();
  });
  /* If DOMContentLoaded already fired (script at end of body), render now too. */
  if (document.readyState !== "loading") renderSidebar();

  window.KairuShell = {
    renderSidebar: renderSidebar,
    toast: toast,
    openTagManager: openTagManager,
    escapeHtml: escapeHtml,
    confirmAction: confirmAction,
    MONTHS: MONTHS
  };
})();
