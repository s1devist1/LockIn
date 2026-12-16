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
