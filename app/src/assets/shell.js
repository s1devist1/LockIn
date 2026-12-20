/* Shared sidebar shell + theme + Manage Tags modal for the local LockIn app. */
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
      '<div class="brand"><a class="brand-home" href="/focus/" aria-label="LockIn home">' +
        '<span class="brand-icon">' + icon(ICONS.clock) + '</span>' +
        '<span class="brand-text"><strong>LockIn</strong><small>Stay focused, achieve more</small></span></a></div>' +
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
    applyTheme(S.loadTheme());
    if (toggle) toggle.addEventListener("click", function () {
      var current = S.normalizeTheme(document.body.getAttribute("data-theme"));
      var lastDark = "kairu-dark", lastLight = "kairu-light";
      try {
        lastDark = localStorage.getItem("kairu-theme-last-dark-v1") || lastDark;
        lastLight = localStorage.getItem("kairu-theme-last-light-v1") || lastLight;
      } catch (e) {}
      setTheme(S.isLightTheme(current) ? lastDark : lastLight);
    });

    /* Mobile sidebar */
    var mainEl = document.querySelector(".main");
    if (mainEl && !mainEl.querySelector(".mobile-bar")) {
      var bar = document.createElement("div");
      bar.className = "mobile-bar";
      bar.innerHTML = '<button type="button" class="menu-btn" id="menuBtn" aria-label="Open menu" aria-expanded="false">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg></button>' +
        '<span class="mobile-brand"><span class="brand-icon" aria-hidden="true">' + icon(ICONS.clock) + '</span>LockIn</span>';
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

  function setTheme(name) {
    var t = S.normalizeTheme(name);
    document.body.setAttribute("data-theme", t);
    S.saveTheme(t);
    try {
      localStorage.setItem(S.isLightTheme(t) ? "kairu-theme-last-light-v1" : "kairu-theme-last-dark-v1", t);
    } catch (e) {}
    var toggle = document.getElementById("themeToggle");
    if (toggle) toggle.setAttribute("aria-checked", String(!S.isLightTheme(t)));
    window.dispatchEvent(new CustomEvent("kairu-theme-changed", { detail: { theme: t } }));
    return t;
  }
  function applyTheme(t) { return setTheme(t); }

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

  /* ---------- generic confirmation dialog ---------- */
  var confirmResolve = null;
  function ensureConfirm() {
    if (document.getElementById("confirmOverlay")) return;
    var wrap = document.createElement("div");
    wrap.className = "overlay hidden-modal";
    wrap.id = "confirmOverlay";
    wrap.innerHTML =
      '<div class="modal-card confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="confirmTitle">' +
        '<h2 id="confirmTitle">Are you sure?</h2>' +
        '<p class="modal-sub" id="confirmMsg"></p>' +
        '<div class="modal-foot">' +
          '<button type="button" class="btn" id="confirmCancel">Cancel</button>' +
          '<button type="button" class="btn btn-danger" id="confirmOk">Delete</button>' +
        '</div></div>';
    document.body.appendChild(wrap);
    function done(v) {
      wrap.classList.add("hidden-modal");
      if (confirmResolve) { var r = confirmResolve; confirmResolve = null; r(v); }
    }
    wrap.querySelector("#confirmCancel").addEventListener("click", function () { done(false); });
    wrap.querySelector("#confirmOk").addEventListener("click", function () { done(true); });
    wrap.addEventListener("click", function (e) { if (e.target === wrap) done(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !wrap.classList.contains("hidden-modal")) done(false);
    });
  }
  function confirmDialog(title, message, confirmLabel) {
    ensureConfirm();
    return new Promise(function (resolve) {
      confirmResolve = resolve;
      var wrap = document.getElementById("confirmOverlay");
      wrap.querySelector("#confirmTitle").textContent = title || "Are you sure?";
      wrap.querySelector("#confirmMsg").textContent = message || "";
      wrap.querySelector("#confirmOk").textContent = confirmLabel || "Delete";
      wrap.classList.remove("hidden-modal");
      wrap.querySelector("#confirmCancel").focus();
    });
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
      var dot = document.createElement("span");
      dot.className = "tm-tag-dot";
      dot.style.background = S.tagColor(tag);
      var main = document.createElement("button");
      main.type = "button"; main.className = "tm-tag-name-btn";
      main.textContent = (tag.icon ? tag.icon + " " : "") + tag.name;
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
      row.appendChild(dot); row.appendChild(main); row.appendChild(addSub); row.appendChild(del);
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
    var iconInput = document.createElement("input");
    iconInput.type = "text"; iconInput.value = selected.icon || ""; iconInput.placeholder = "Emoji (optional)";
    iconInput.setAttribute("aria-label", "Tag emoji or symbol"); iconInput.id = "tmIconInput";
    iconInput.style.cssText = "width:110px;background:var(--input-bg);border:1px solid var(--input-border);border-radius:8px;color:var(--text);padding:7px 10px;font-size:13px;font-family:inherit";
    saveBtn.addEventListener("click", function () {
      S.renameTag(selected.id, renameInput.value);
      var tags = S.loadTags();
      var t = tags.find(function (x) { return x.id === selected.id; });
      if (t) { t.icon = iconInput.value.trim().slice(0, 8) || null; S.saveTags(tags); }
      refreshTagManager(); notifyTagChange();
    });
    renameRow.appendChild(renameInput); renameRow.appendChild(iconInput); renameRow.appendChild(saveBtn);
    var colorLabel = document.createElement("p"); colorLabel.className = "tm-detail-meta"; colorLabel.textContent = "Color";
    var swatches = document.createElement("div"); swatches.className = "tm-swatches";
    S.TAG_PALETTE.forEach(function (color) {
      var sw = document.createElement("button");
      sw.type = "button"; sw.className = "tm-swatch"; sw.style.background = color;
      sw.setAttribute("aria-label", "Set tag color " + color);
      if (S.tagColor(selected) === color) sw.classList.add("selected");
      sw.addEventListener("click", function () {
        var tags = S.loadTags();
        var t = tags.find(function (x) { return x.id === selected.id; });
        if (t) {
          t.color = color;
          t.icon = iconInput.value.trim().slice(0, 8) || null;
          if (renameInput.value.trim()) t.name = renameInput.value.trim();
          S.saveTags(tags);
        }
        refreshTagManager(); notifyTagChange();
      });
      swatches.appendChild(sw);
    });
    var counts = document.createElement("p"); counts.className = "tm-detail-meta";
    counts.textContent = tasks.length + " task(s) · " + sessions.length + " session(s)";
    var delBtn = document.createElement("button"); delBtn.type = "button"; delBtn.className = "btn btn-danger-ghost btn-sm";
    delBtn.textContent = "Delete tag";
    delBtn.addEventListener("click", function () {
      confirmDialog("Delete this tag?", "“" + S.tagDisplayName(selected) + "” and its sub-tags will be removed. Tasks and sessions using it will become untagged.", "Delete tag").then(function (ok) {
        if (!ok) return;
        S.deleteTag(selected.id);
        tmSelectedId = null;
        refreshTagManager(); notifyTagChange();
        toast("Tag deleted. Tasks that used it are now untagged.");
      });
    });
    detail.appendChild(title); detail.appendChild(parentLine); detail.appendChild(renameRow);
    detail.appendChild(colorLabel); detail.appendChild(swatches);
    detail.appendChild(counts); detail.appendChild(delBtn);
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

  /* Material You custom dropdown menus for .select-wrap / .pill-select selects.
     The native <select> stays in the DOM (hidden) as the value holder, so page
     scripts that read .value or listen for "change" keep working unchanged. */
  function initMaterialSelects() {
    var selects = document.querySelectorAll(".select-wrap select, .pill-select select");
    Array.prototype.forEach.call(selects, function (select) {
      var wrap = select.closest(".select-wrap, .pill-select");
      if (!wrap || wrap.getAttribute("data-md-select") === "1") return;
      wrap.setAttribute("data-md-select", "1");
      wrap.classList.add("md-menu-select");

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "md-select-btn";
      btn.setAttribute("aria-haspopup", "listbox");
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-label", select.getAttribute("aria-label") || "");
      var label = document.createElement("span");
      label.className = "md-select-label";
      btn.appendChild(label);
      btn.insertAdjacentHTML("beforeend", '<svg class="md-select-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>');

      var menu = document.createElement("div");
      menu.className = "md-menu";
      menu.setAttribute("role", "listbox");
      menu.hidden = true;
      wrap.appendChild(btn);
      wrap.appendChild(menu);

      select.setAttribute("aria-hidden", "true");
      select.setAttribute("tabindex", "-1");

      function tagColorForValue(v) {
        if (!v || !S || typeof S.tagById !== "function") return null;
        try {
          var t = S.tagById(v);
          return t ? S.tagColor(t) : null;
        } catch (e) { return null; }
      }
      function syncLabel() {
        var opt = select.options[select.selectedIndex];
        label.innerHTML = "";
        var color = tagColorForValue(opt ? opt.value : "");
        if (color) {
          var d = document.createElement("span");
          d.className = "md-menu-dot";
          d.style.background = color;
          label.appendChild(d);
        }
        label.appendChild(document.createTextNode(opt ? opt.text : ""));
      }
      function closeMenu() {
        menu.hidden = true;
        wrap.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      }
      function closeOtherMenus() {
        document.querySelectorAll(".md-menu-select.open").forEach(function (w) {
          if (w === wrap) return;
          w.classList.remove("open");
          var m = w.querySelector(".md-menu"); if (m) m.hidden = true;
          var b = w.querySelector(".md-select-btn"); if (b) b.setAttribute("aria-expanded", "false");
        });
      }
      function buildMenu() {
        menu.innerHTML = "";
        var colors = [];
        var hasAnyColor = false;
        Array.prototype.forEach.call(select.options, function (o) {
          var c = tagColorForValue(o.value);
          colors.push(c);
          if (c) hasAnyColor = true;
        });
        Array.prototype.forEach.call(select.options, function (opt, idx) {
          var item = document.createElement("button");
          item.type = "button";
          item.className = "md-menu-item";
          item.setAttribute("role", "option");
          item.setAttribute("aria-selected", opt.value === select.value ? "true" : "false");
          item.disabled = !!opt.disabled;
          if (colors[idx]) {
            var dot = document.createElement("span");
            dot.className = "md-menu-dot";
            dot.style.background = colors[idx];
            item.appendChild(dot);
          }
          var txt = document.createElement("span");
          txt.textContent = opt.text;
          item.appendChild(txt);
          if (opt.value === select.value) {
            var check = document.createElement("span");
            check.className = "md-menu-check";
            check.setAttribute("aria-hidden", "true");
            check.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 12.5 9.5 18 20 6.5"/></svg>';
            item.appendChild(check);
          }
          item.addEventListener("click", function (e) {
            e.preventDefault();
            if (opt.disabled) return;
            select.value = opt.value;
            select.dispatchEvent(new Event("input", { bubbles: true }));
            select.dispatchEvent(new Event("change", { bubbles: true }));
            syncLabel();
            closeMenu();
            btn.focus();
          });
          menu.appendChild(item);
        });
      }
      function openMenu() {
        closeOtherMenus();
        syncLabel();
        buildMenu();
        menu.hidden = false;
        wrap.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
        var chosen = menu.querySelector('[aria-selected="true"]') || menu.querySelector(".md-menu-item:not([disabled])");
        if (chosen) chosen.focus();
      }
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        if (menu.hidden) openMenu(); else closeMenu();
      });
      btn.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); openMenu(); }
      });
      menu.addEventListener("keydown", function (e) {
        if (e.key === "Escape") { e.preventDefault(); closeMenu(); btn.focus(); }
      });
      document.addEventListener("pointerdown", function (e) {
        if (wrap.classList.contains("open") && !wrap.contains(e.target)) closeMenu();
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && wrap.classList.contains("open")) closeMenu();
      });
      select.addEventListener("change", syncLabel);
      select.addEventListener("input", syncLabel);
      if (window.MutationObserver) {
        var mo = new MutationObserver(function () { syncLabel(); if (!menu.hidden) buildMenu(); });
        mo.observe(select, { childList: true });
      }
      /* Page scripts sometimes reset the value with select.value = "" (no event fires). */
      try {
        var desc = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(select), "value");
        if (desc && desc.get && desc.set) {
          Object.defineProperty(select, "value", {
            configurable: true, enumerable: true,
            get: function () { return desc.get.call(this); },
            set: function (v) { desc.set.call(this, v); syncLabel(); }
          });
        }
      } catch (e) {}
      syncLabel();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderSidebar();
    initMaterialSelects();
  });
  /* If DOMContentLoaded already fired (script at end of body), render now too. */
  if (document.readyState !== "loading") { renderSidebar(); initMaterialSelects(); }

  window.KairuShell = {
    renderSidebar: renderSidebar,
    toast: toast,
    openTagManager: openTagManager,
    escapeHtml: escapeHtml,
    confirmAction: confirmAction,
    confirmDialog: confirmDialog,
    setTheme: setTheme,
    MONTHS: MONTHS
  };
})();
