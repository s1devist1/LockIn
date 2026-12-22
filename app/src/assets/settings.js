(function () {
  var S = window.KairuStore;
  function toast(msg) { if (window.KairuShell) window.KairuShell.toast(msg); }

  var setName = document.getElementById("setName");
  var setPrimary = document.getElementById("setPrimary");
  var setBio = document.getElementById("setBio");
  var primaryCount = document.getElementById("primaryCount");
  var bioCount = document.getElementById("bioCount");
  var soundSwitch = document.getElementById("soundSwitch");

  function load() {
    var s = S.loadSettings();
    setName.value = s.displayName === "Guest User" ? "" : (s.displayName || "");
    if (!setName.value) setName.placeholder = "Enter your display name";
    setPrimary.value = s.primaryFocus || "";
    setBio.value = s.bio || "";
    primaryCount.textContent = setPrimary.value.length;
    bioCount.textContent = setBio.value.length;
    soundSwitch.setAttribute("aria-checked", String(s.sound !== false));
    refreshThemeButtons();
  }
  setPrimary.addEventListener("input", function () { primaryCount.textContent = setPrimary.value.length; });
  setBio.addEventListener("input", function () { bioCount.textContent = setBio.value.length; });

  document.getElementById("saveNameBtn").addEventListener("click", function () {
    var name = setName.value.trim() || "Guest User";
    S.saveSettings({ displayName: name });
    if (window.KairuShell) window.KairuShell.renderSidebar();
    refreshThemeButtons();
    toast("Display name saved");
  });
  document.getElementById("savePrimaryBtn").addEventListener("click", function () {
    S.saveSettings({ primaryFocus: setPrimary.value.slice(0, 30) });
    toast("Primary focus saved");
  });
  document.getElementById("saveBioBtn").addEventListener("click", function () {
    S.saveSettings({ bio: setBio.value.slice(0, 300) });
    toast("Bio saved");
  });

  /* theme */
  var THEME_OPTIONS = [
    { id: "kairu-dark", name: "LockIn Dark", kind: "Dark", swatches: ["#101828", "#1e2939", "#2563eb"] },
    { id: "kairu-light", name: "LockIn Light", kind: "Light", swatches: ["#f9fafb", "#ffffff", "#2563eb"] },
    { id: "catppuccin-mocha", name: "Catppuccin Mocha", kind: "Dark", swatches: ["#1e1e2e", "#89b4fa", "#a6e3a1"] },
    { id: "catppuccin-latte", name: "Catppuccin Latte", kind: "Light", swatches: ["#eff1f5", "#1e66f5", "#40a02b"] },
    { id: "everforest-dark", name: "Everforest Dark", kind: "Dark", swatches: ["#2d353b", "#a7c080", "#7fbbb3"] },
    { id: "everforest-light", name: "Everforest Light", kind: "Light", swatches: ["#fdf6e3", "#35a77c", "#3a94c5"] }
  ];
  function setTheme(t) {
    if (window.KairuShell && window.KairuShell.setTheme) window.KairuShell.setTheme(t);
    else { document.body.setAttribute("data-theme", S.normalizeTheme(t)); S.saveTheme(t); }
    refreshThemeButtons();
  }
  function refreshThemeButtons() {
    var grid = document.getElementById("themeGrid");
    if (!grid) return;
    var current = S.normalizeTheme(document.body.getAttribute("data-theme") || S.loadTheme());
    grid.innerHTML = "";
    THEME_OPTIONS.forEach(function (opt) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-opt" + (opt.id === current ? " selected" : "");
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(opt.id === current));
      var swatches = opt.swatches.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join("");
      btn.innerHTML = "<span>" + opt.name + '<span class="theme-kind">' + opt.kind + "</span></span>" +
        '<span class="theme-swatches">' + swatches + "</span>";
      btn.addEventListener("click", function () { setTheme(opt.id); });
      grid.appendChild(btn);
    });
    var toggle = document.getElementById("themeToggle");
    if (toggle) toggle.setAttribute("aria-checked", String(!S.isLightTheme(current)));
  }
  window.addEventListener("kairu-theme-changed", refreshThemeButtons);

  soundSwitch.addEventListener("click", function () {
    var on = soundSwitch.getAttribute("aria-checked") === "true";
    S.saveSettings({ sound: !on });
    soundSwitch.setAttribute("aria-checked", String(!on));
    toast(!on ? "Notification sounds on" : "Notification sounds muted");
  });

  document.getElementById("exportSessionsBtn").addEventListener("click", function () {
    var n = S.exportSessionsCSV(null);
    toast("Exported " + n + " session(s)");
  });
  document.getElementById("exportAllBtn").addEventListener("click", function () {
    S.exportAllJSON();
    toast("Local data exported");
  });

  /* import all local data (the JSON file from Export all data) */
  var importBtn = document.getElementById("importBtn");
  var importFile = document.getElementById("importFile");
  var importPreview = document.getElementById("importPreview");
  var importSummary = document.getElementById("importSummary");
  var importModeWrap = document.getElementById("importModeWrap");
  var importActions = document.getElementById("importActions");
  var importConfirmBtn = document.getElementById("importConfirmBtn");
  var pendingImport = null;

  function isPlainObject(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
  function cloneEntry(entry) {
    var c = Object.assign({}, entry);
    if (typeof c.id !== "string" || !c.id) c.id = S.uid();
    return c;
  }
  function sanitizeList(data, key, validFn) {
    if (!(key in data)) return null;
    if (!Array.isArray(data[key])) throw new Error('"' + key + '" in the file is not a list.');
    var valid = [], skipped = 0;
    data[key].forEach(function (entry) {
      if (isPlainObject(entry) && validFn(entry)) valid.push(cloneEntry(entry));
      else skipped++;
    });
    return { items: valid, skipped: skipped };
  }
  function sanitizeImport(data) {
    if (!isPlainObject(data)) throw new Error("This is not a LockIn export file.");
    var out = { skipped: {} };
    var tasks = sanitizeList(data, "tasks", function (t) { return typeof t.text === "string" && t.text.trim() !== ""; });
    var tags = sanitizeList(data, "tags", function (t) { return typeof t.name === "string" && t.name.trim() !== ""; });
    var sessions = sanitizeList(data, "sessions", function (s) { return !!s.start && !isNaN(Date.parse(s.start)); });
    if (tasks) { out.tasks = tasks.items; out.skipped.tasks = tasks.skipped; }
    if (tags) { out.tags = tags.items; out.skipped.tags = tags.skipped; }
    if (sessions) { out.sessions = sessions.items; out.skipped.sessions = sessions.skipped; }
    ["settings", "focusSettings", "pendingLog", "challenges"].forEach(function (key) {
      if (key in data) {
        if (!isPlainObject(data[key])) throw new Error('"' + key + '" in the file is not valid.');
        out[key] = data[key];
      }
    });
    if ("theme" in data) {
      if (typeof data.theme !== "string") throw new Error('"theme" in the file is not valid.');
      out.theme = S.normalizeTheme(data.theme);
    }
    var hasAny = false;
    ["tasks", "tags", "sessions", "settings", "focusSettings", "pendingLog", "challenges", "theme"].forEach(function (key) {
      if (key in out) hasAny = true;
    });
    if (!hasAny) throw new Error("No LockIn data was found in this file. Use a file from Export all data.");
    return out;
  }
  function listPreview(label, current, incoming) {
    var ids = {};
    current.forEach(function (item) { if (item.id) ids[item.id] = true; });
    var updates = 0;
    incoming.forEach(function (item) { if (item.id && ids[item.id]) updates++; });
    return label + ": " + incoming.length + " in file (" + updates + " update existing, " + (incoming.length - updates) + " new) — you have " + current.length + " now";
  }
  function buildSummary(data, fileName) {
    var lines = ["File: " + fileName, ""];
    if (data.tasks) lines.push(listPreview("Tasks", S.loadTasks(), data.tasks));
    if (data.tags) lines.push(listPreview("Tags", S.loadTags(), data.tags));
    if (data.sessions) lines.push(listPreview("Sessions", S.loadSessions(), data.sessions));
    if (data.settings) lines.push("Settings: included");
    if (data.focusSettings) lines.push("Focus timer settings: included");
    if (data.pendingLog) lines.push("Unsaved focus log note: included");
    if (data.challenges) lines.push("Challenges: included");
    if (data.theme) lines.push("Theme: included");
    var skippedTotal = (data.skipped.tasks || 0) + (data.skipped.tags || 0) + (data.skipped.sessions || 0);
    if (skippedTotal > 0) lines.push("Skipped invalid entries: " + skippedTotal);
    lines.push("", "Nothing has changed yet. Choose Merge or Replace, then confirm.");
    return lines.join("\n");
  }
  function importMode() {
    var checked = document.querySelector('input[name="importMode"]:checked');
    return checked ? checked.value : "merge";
  }
  function refreshImportConfirm() {
    if (importMode() === "replace") {
      importConfirmBtn.textContent = "Replace my data";
      importConfirmBtn.className = "btn btn-danger btn-sm";
    } else {
      importConfirmBtn.textContent = "Import (merge)";
      importConfirmBtn.className = "btn btn-sm";
    }
  }
  function showImportPanel(summary, isError) {
    importSummary.textContent = summary;
    importModeWrap.style.display = isError ? "none" : "";
    importActions.style.display = isError ? "none" : "";
    importPreview.classList.remove("hidden-modal");
    if (!isError) refreshImportConfirm();
  }
  function hideImportPanel() {
    importPreview.classList.add("hidden-modal");
    pendingImport = null;
    importFile.value = "";
  }
  function mergeLists(current, incoming) {
    var result = [], pos = {};
    function put(item) {
      if (item.id && Object.prototype.hasOwnProperty.call(pos, item.id)) result[pos[item.id]] = item;
      else { if (item.id) pos[item.id] = result.length; result.push(item); }
    }
    current.forEach(put);
    incoming.forEach(put);
    return result;
  }
  function mergedOrReplace(current, incoming, mode) {
    return mergeLists(mode === "merge" ? current : [], incoming);
  }
  function applyImport(data, mode) {
    if (data.tags) S.saveTags(mergedOrReplace(S.loadTags(), data.tags, mode));
    if (data.tasks) S.saveTasks(mergedOrReplace(S.loadTasks(), data.tasks, mode));
    if (data.sessions) S.saveSessions(mergedOrReplace(S.loadSessions(), data.sessions, mode));
    if (data.settings) {
      if (mode === "merge") S.saveSettings(data.settings);
      else S.write(S.SETTINGS_KEY, data.settings);
    }
    if (data.focusSettings) {
      if (mode === "merge") S.saveFocusSettings(data.focusSettings);
      else S.write(S.FOCUS_CFG_KEY, data.focusSettings);
    }
    if (data.pendingLog) {
      if (mode === "merge") S.savePendingLog(Object.assign({}, S.loadPendingLog(), data.pendingLog));
      else S.savePendingLog(data.pendingLog);
    }
    if (data.challenges) {
      var inc = {
        enrolled: isPlainObject(data.challenges.enrolled) ? data.challenges.enrolled : {},
        goals: isPlainObject(data.challenges.goals) ? data.challenges.goals : {}
      };
      if (mode === "merge") {
        var cur = S.loadChallenges();
        var enrolled = Object.assign({}, cur.enrolled);
        Object.keys(inc.enrolled).forEach(function (k) { if (inc.enrolled[k]) enrolled[k] = inc.enrolled[k]; });
        S.saveChallenges({ enrolled: enrolled, goals: Object.assign({}, cur.goals, inc.goals) });
      } else {
        S.saveChallenges(inc);
      }
    }
    if (data.theme) {
      if (window.KairuShell && window.KairuShell.setTheme) window.KairuShell.setTheme(data.theme);
      else S.saveTheme(data.theme);
    }
  }

  importBtn.addEventListener("click", function () { importFile.click(); });
  document.querySelectorAll('input[name="importMode"]').forEach(function (radio) {
    radio.addEventListener("change", refreshImportConfirm);
  });
  document.getElementById("importCancelBtn").addEventListener("click", hideImportPanel);
  importConfirmBtn.addEventListener("click", function () {
    if (!pendingImport) return;
    var mode = importMode();
    var data = pendingImport;
    try {
      applyImport(data, mode);
    } catch (e) {
      showImportPanel("Import failed — nothing was applied.\n" + (e && e.message ? e.message : e), true);
      return;
    }
    hideImportPanel();
    load();
    if (window.KairuShell) window.KairuShell.renderSidebar();
    refreshThemeButtons();
    toast("Imported " + (data.tasks ? data.tasks.length + " task(s), " : "") + (data.tags ? data.tags.length + " tag(s), " : "") + (data.sessions ? data.sessions.length + " session(s) " : "") + "(" + (mode === "replace" ? "Replace" : "Merge") + ")");
  });
  importFile.addEventListener("change", function () {
    var file = importFile.files && importFile.files[0];
    if (!file) return;
    pendingImport = null;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ""));
        pendingImport = sanitizeImport(parsed);
        showImportPanel(buildSummary(pendingImport, file.name), false);
      } catch (e) {
        showImportPanel("This file could not be imported.\n" + (e && e.message ? e.message : e) + "\n\nNothing has changed.", true);
      }
    };
    reader.onerror = function () {
      showImportPanel("This file could not be read.\n\nNothing has changed.", true);
    };
    reader.readAsText(file);
  });

  /* reset focus data */
  var resetConfirm = document.getElementById("resetConfirm");
  document.getElementById("resetFocusBtn").addEventListener("click", function () { resetConfirm.classList.remove("hidden-modal"); });
  document.getElementById("resetCancelBtn").addEventListener("click", function () { resetConfirm.classList.add("hidden-modal"); });
  document.getElementById("resetConfirmBtn").addEventListener("click", function () {
    S.saveSessions([]);
    try { localStorage.removeItem("kairu-focus-running-v1"); } catch (e) {}
    resetConfirm.classList.add("hidden-modal");
    toast("Focus data reset");
  });

  /* clear everything */
  var clearConfirm = document.getElementById("clearConfirm");
  document.getElementById("clearAllBtn").addEventListener("click", function () { clearConfirm.classList.remove("hidden-modal"); });
  document.getElementById("clearCancelBtn").addEventListener("click", function () { clearConfirm.classList.add("hidden-modal"); });
  document.getElementById("clearConfirmBtn").addEventListener("click", function () {
    [S.TASKS_KEY, S.TAGS_KEY, S.SESSIONS_KEY, S.SETTINGS_KEY, S.FOCUS_CFG_KEY, S.CHALLENGE_KEY, S.PENDING_LOG_KEY, S.THEME_KEY,
     "kairu-focus-running-v1", "kairu-focus-task-v1", "kairu-focus-tag-v1", "kairu-nav-v1"].forEach(function (k) {
      try { localStorage.removeItem(k); } catch (e) {}
    });
    toast("All local data cleared");
    setTimeout(function () { location.reload(); }, 600);
  });

  load();
  /* shell renders the sidebar on DOMContentLoaded; refresh theme buttons after it */
  document.addEventListener("DOMContentLoaded", refreshThemeButtons);
})();
