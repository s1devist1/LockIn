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
  var themeLightBtn = document.getElementById("themeLightBtn");
  var themeDarkBtn = document.getElementById("themeDarkBtn");
  function refreshThemeButtons() {
    var t = document.body.getAttribute("data-theme") || S.loadTheme();
    themeLightBtn.classList.toggle("active", t === "light");
    themeDarkBtn.classList.toggle("active", t === "dark");
    var toggle = document.getElementById("themeToggle");
    if (toggle) toggle.setAttribute("aria-checked", String(t === "dark"));
  }
  function setTheme(t) {
    document.body.setAttribute("data-theme", t);
    S.saveTheme(t);
    refreshThemeButtons();
  }
  themeLightBtn.addEventListener("click", function () { setTheme("light"); });
  themeDarkBtn.addEventListener("click", function () { setTheme("dark"); });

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
