/* LockIn local store — all data stays in this browser's localStorage. */
(function () {
  "use strict";
  var TASKS_KEY = "kairu-todo-tasks-v1";
  var THEME_KEY = "kairu-todo-theme-v1";
  var TAGS_KEY = "kairu-tags-v1";
  var SESSIONS_KEY = "kairu-focus-sessions-v1";
  var SETTINGS_KEY = "kairu-settings-v1";
  var FOCUS_CFG_KEY = "kairu-focus-settings-v1";
  var CHALLENGE_KEY = "kairu-challenges-v1";
  var PENDING_LOG_KEY = "kairu-focus-log-v1";

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("kairu-data-changed", { detail: { key: key } })); } catch (e) {}
  }
  function uid() { return Date.now() + "-" + Math.random().toString(36).slice(2, 8); }

  /* ---------- date helpers ---------- */
  function pad(n) { return String(n).padStart(2, "0"); }
  function dayKey(d) {
    var x = d instanceof Date ? d : new Date(d);
    return x.getFullYear() + "-" + pad(x.getMonth() + 1) + "-" + pad(x.getDate());
  }
  function parseDay(key) { var p = String(key).split("-").map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); }
  function addDays(key, n) { var d = parseDay(key); d.setDate(d.getDate() + n); return dayKey(d); }
  function todayKey() { return dayKey(new Date()); }
  function daysInMonth(y, m0) { return new Date(y, m0 + 1, 0).getDate(); }
  function monthKey(y, m0) { return y + "-" + pad(m0 + 1); }
  function fmtDuration(mins) {
    mins = Math.max(0, Math.round(mins || 0));
    if (mins < 60) return mins + "m";
    var h = Math.floor(mins / 60), m = mins % 60;
    return m ? h + "h " + m + "m" : h + "h";
  }
  function fmtHours(mins) { return ((mins || 0) / 60).toFixed(1) + "h"; }
  function fmtClock(date) {
    var d = date instanceof Date ? date : new Date(date);
    var h = d.getHours(), ampm = h >= 12 ? "PM" : "AM";
    h = h % 12; if (h === 0) h = 12;
    return h + ":" + pad(d.getMinutes()) + " " + ampm;
  }
  function fmtClockTime(date) {
    var d = date instanceof Date ? date : new Date(date);
    return pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
  function parseClockTime(s, baseDate) {
    var d = new Date(baseDate);
    var m = String(s || "").match(/^(\d{1,2}):(\d{2})/);
    if (!m) return d;
    d.setHours(parseInt(m[1], 10), parseInt(m[2], 10), 0, 0);
    return d;
  }

  /* ---------- tags ---------- */
  function loadTags() {
    var tags = read(TAGS_KEY, null);
    if (!Array.isArray(tags)) {
      tags = [
        { id: "tag-french", name: "French", parentId: null },
        { id: "tag-english", name: "English", parentId: null }
      ];
      // Preserve tag names already used by existing tasks (older builds).
      loadTasksRaw().forEach(function (t) {
        if (t.tag && !tags.some(function (x) { return x.name === t.tag; })) {
          tags.push({ id: uid(), name: t.tag, parentId: null });
        }
      });
      write(TAGS_KEY, tags);
    }
    return tags;
  }
  function saveTags(tags) { write(TAGS_KEY, tags); }
  function tagById(id) { return loadTags().find(function (t) { return t.id === id; }) || null; }
  var TAG_PALETTE = ["#89b4fa", "#a6e3a1", "#fab387", "#f38ba8", "#cba6f7", "#94e2d5", "#f9e2af", "#eba0ac", "#7fbbb3", "#dbbc7f"];
  function tagColor(tag) {
    if (!tag) return "#94a3b8";
    if (tag.color) return tag.color;
    var name = tag.name || "";
    var h = 0;
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return TAG_PALETTE[h % TAG_PALETTE.length];
  }
  function tagDisplayName(tag) {
    if (!tag) return "";
    var parts = [tag.name], cur = tag, guard = 0;
    while (cur && cur.parentId && guard++ < 10) {
      cur = tagById(cur.parentId);
      if (cur) parts.unshift(cur.name);
    }
    var label = parts.join(" · ");
    return tag.icon ? tag.icon + " " + label : label;
  }
  function flatTags() {
    var tags = loadTags(), out = [], byParent = {};
    tags.forEach(function (t) { var p = t.parentId || ""; (byParent[p] = byParent[p] || []).push(t); });
    (function walk(parentId, depth) {
      (byParent[parentId || ""] || []).forEach(function (t) { out.push({ tag: t, depth: depth, label: tagDisplayName(t) }); walk(t.id, depth + 1); });
    })("", 0);
    return out;
  }
  function childrenOf(id) { return loadTags().filter(function (t) { return (t.parentId || null) === (id || null); }); }
  function descendantIds(id) {
    var out = [id];
    childrenOf(id).forEach(function (c) { out = out.concat(descendantIds(c.id)); });
    return out;
  }
  function addTag(name, parentId) {
    name = (name || "").trim(); if (!name) return null;
    var tags = loadTags();
    var tag = { id: uid(), name: name, parentId: parentId || null };
    tags.push(tag); saveTags(tags); return tag;
  }
  function renameTag(id, name) {
    name = (name || "").trim(); if (!name) return;
    var tags = loadTags();
    var t = tags.find(function (x) { return x.id === id; });
    if (t) { t.name = name; saveTags(tags); }
  }
  function deleteTag(id) {
    var doomed = descendantIds(id);
    saveTags(loadTags().filter(function (t) { return doomed.indexOf(t.id) === -1; }));
    var tasks = loadTasks();
    var changed = false;
    tasks.forEach(function (t) { if (doomed.indexOf(t.tagId) !== -1) { t.tagId = null; t.tag = ""; changed = true; } });
    if (changed) saveTasks(tasks);
    var sessions = loadSessions();
    var schanged = false;
    sessions.forEach(function (s) { if (doomed.indexOf(s.tagId) !== -1) { s.tagId = null; schanged = true; } });
    if (schanged) saveSessions(sessions);
  }

  /* ---------- tasks ---------- */
  function loadTasksRaw() {
    var raw = read(TASKS_KEY, []);
    if (!Array.isArray(raw)) return [];
    return raw.filter(function (t) { return t && typeof t.text === "string"; });
  }
  function normalizeTask(t) {
    t.status = t.done ? "done" : (t.status === "in-progress" ? "in-progress" : "todo");
    t.done = t.status === "done";
    if (!t.tagId && t.tag) {
      var found = loadTags().find(function (x) { return tagDisplayName(x) === t.tag; });
      if (found) t.tagId = found.id;
    }
    if (t.tagId) { var tg = tagById(t.tagId); t.tag = tg ? tagDisplayName(tg) : (t.tag || ""); }
    return t;
  }
  function loadTasks() { return loadTasksRaw().map(normalizeTask); }
  function saveTasks(tasks) { write(TASKS_KEY, tasks); }

  /* ---------- sessions ---------- */
  function loadSessions() {
    var s = read(SESSIONS_KEY, []);
    return Array.isArray(s) ? s.filter(function (x) { return x && x.start; }) : [];
  }
  function saveSessions(sessions) { write(SESSIONS_KEY, sessions); }
  function sessionMinutes(s) {
    if (typeof s.minutes === "number") return s.minutes;
    return Math.max(0, Math.round((new Date(s.end) - new Date(s.start)) / 60000));
  }
  function isFocusSession(s) { return s.focus !== false; }
  function sessionsOnDay(key) {
    return loadSessions().filter(function (s) { return dayKey(s.start) === key; })
      .sort(function (a, b) { return new Date(a.start) - new Date(b.start); });
  }
  function focusMinutesOn(key, tagId) {
    return sessionsOnDay(key).reduce(function (sum, s) {
      if (!isFocusSession(s)) return sum;
      if (tagId && s.tagId !== tagId) return sum;
      return sum + sessionMinutes(s);
    }, 0);
  }
  function focusSessionsBetween(aKey, bKey, tagId) {
    return loadSessions().filter(function (s) {
      var k = dayKey(s.start);
      if (k < aKey || k > bKey) return false;
      if (!isFocusSession(s)) return false;
      if (tagId && s.tagId !== tagId) return false;
      return true;
    });
  }
  function sumMinutes(list) { return list.reduce(function (a, s) { return a + sessionMinutes(s); }, 0); }

  /* ---------- settings ---------- */
  function loadSettings() {
    var d = { displayName: "Guest User", primaryFocus: "", bio: "", sound: true };
    var s = read(SETTINGS_KEY, {});
    return Object.assign({}, d, s && typeof s === "object" ? s : {});
  }
  function saveSettings(patch) {
    var cur = loadSettings();
    write(SETTINGS_KEY, Object.assign({}, cur, patch || {}));
  }
  function loadFocusSettings() {
    var d = { mode: "timer", focusMinutes: 5, breakMinutes: 0, iterations: 1, longBreakMinutes: 15, longBreakEvery: 4 };
    var s = read(FOCUS_CFG_KEY, {});
    return Object.assign({}, d, s && typeof s === "object" ? s : {});
  }
  function saveFocusSettings(patch) {
    write(FOCUS_CFG_KEY, Object.assign({}, loadFocusSettings(), patch || {}));
  }
  function loadPendingLog() {
    var d = { title: "", description: "", tagId: null, taskId: null };
    var s = read(PENDING_LOG_KEY, {});
    return Object.assign({}, d, s && typeof s === "object" ? s : {});
  }
  function savePendingLog(v) { write(PENDING_LOG_KEY, v); }
  function loadChallenges() {
    var d = { enrolled: {}, goals: {} };
    var s = read(CHALLENGE_KEY, {});
    if (!s || typeof s !== "object") return d;
    return { enrolled: s.enrolled || {}, goals: s.goals || {} };
  }
  function saveChallenges(c) { write(CHALLENGE_KEY, c); }
  function challengeEnrolled(mk) { return !!loadChallenges().enrolled[mk]; }
  function challengeGoal(mk) {
    var g = loadChallenges().goals[mk];
    var n = parseInt(g, 10);
    return n > 0 ? n : 25;
  }

  /* ---------- streaks ---------- */
  function streaks(tagId) {
    var qualifies = function (key) { return focusMinutesOn(key, tagId) >= 5; };
    var today = todayKey();
    var current = 0, cursor = qualifies(today) ? today : addDays(today, -1);
    var guard = 0;
    while (qualifies(cursor) && guard++ < 3660) { current++; cursor = addDays(cursor, -1); }
    var sessions = loadSessions();
    var best = 0;
    if (sessions.length) {
      var first = dayKey(sessions.reduce(function (m, s) { return new Date(s.start) < new Date(m) ? s.start : m; }, sessions[0].start));
      var run = 0, k = first, end = today, g2 = 0;
      while (k <= end && g2++ < 3660) {
        if (qualifies(k)) { run++; if (run > best) best = run; } else run = 0;
        k = addDays(k, 1);
      }
    }
    return { current: current, best: best, todayMinutes: focusMinutesOn(today, tagId) };
  }

  /* ---------- theme ---------- */
  var THEMES = ["kairu-dark", "kairu-light", "catppuccin-mocha", "catppuccin-latte", "everforest-dark", "everforest-light"];
  var LIGHT_THEMES = ["kairu-light", "catppuccin-latte", "everforest-light"];
  function isLightTheme(t) { return LIGHT_THEMES.indexOf(t) !== -1; }
  function normalizeTheme(t) {
    if (t === "dark") return "kairu-dark";
    if (t === "light") return "kairu-light";
    return THEMES.indexOf(t) !== -1 ? t : "kairu-dark";
  }
  function loadTheme() {
    var raw = null;
    try { raw = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (typeof raw === "string" && raw) {
      try { var parsed = JSON.parse(raw); if (typeof parsed === "string") raw = parsed; } catch (e) { /* plain-text theme name */ }
    }
    return normalizeTheme(raw);
  }
  function saveTheme(t) { try { localStorage.setItem(THEME_KEY, normalizeTheme(t)); } catch (e) {} }

  /* ---------- export ---------- */
  function download(filename, content, type) {
    var blob = new Blob([content], { type: type || "text/plain" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function csvEscape(v) {
    var s = String(v == null ? "" : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function exportSessionsCSV(tagId) {
    var rows = loadSessions().filter(function (s) { return !tagId || s.tagId === tagId; })
      .sort(function (a, b) { return new Date(a.start) - new Date(b.start); });
    var lines = [["id", "title", "tag", "start", "end", "minutes", "focus", "manual", "task", "notes"].join(",")];
    rows.forEach(function (s) {
      var tg = s.tagId ? tagById(s.tagId) : null;
      lines.push([s.id, s.title || "", tg ? tagDisplayName(tg) : "", s.start, s.end || "", sessionMinutes(s), isFocusSession(s) ? "yes" : "no", s.manual ? "manual" : "timer", s.taskText || "", s.note || ""].map(csvEscape).join(","));
    });
    download("lockin-sessions.csv", lines.join("\n"), "text/csv");
    return rows.length;
  }
  function exportAllJSON() {
    var data = {
      exportedAt: new Date().toISOString(),
      tasks: loadTasks(), tags: loadTags(), sessions: loadSessions(),
      settings: loadSettings(), focusSettings: loadFocusSettings(),
      pendingLog: loadPendingLog(), challenges: loadChallenges(), theme: loadTheme()
    };
    download("lockin-local-data.json", JSON.stringify(data, null, 2), "application/json");
  }

  window.KairuStore = {
    TASKS_KEY: TASKS_KEY, THEME_KEY: THEME_KEY, TAGS_KEY: TAGS_KEY, SESSIONS_KEY: SESSIONS_KEY,
    SETTINGS_KEY: SETTINGS_KEY, FOCUS_CFG_KEY: FOCUS_CFG_KEY, CHALLENGE_KEY: CHALLENGE_KEY, PENDING_LOG_KEY: PENDING_LOG_KEY,
    read: read, write: write, uid: uid,
    dayKey: dayKey, parseDay: parseDay, addDays: addDays, todayKey: todayKey,
    daysInMonth: daysInMonth, monthKey: monthKey,
    fmtDuration: fmtDuration, fmtHours: fmtHours, fmtClock: fmtClock, fmtClockTime: fmtClockTime, parseClockTime: parseClockTime, pad: pad,
    loadTags: loadTags, saveTags: saveTags, tagById: tagById, tagDisplayName: tagDisplayName, flatTags: flatTags,
    TAG_PALETTE: TAG_PALETTE, tagColor: tagColor, THEMES: THEMES, LIGHT_THEMES: LIGHT_THEMES, isLightTheme: isLightTheme, normalizeTheme: normalizeTheme,
    childrenOf: childrenOf, descendantIds: descendantIds, addTag: addTag, renameTag: renameTag, deleteTag: deleteTag,
    loadTasks: loadTasks, saveTasks: saveTasks,
    loadSessions: loadSessions, saveSessions: saveSessions, sessionMinutes: sessionMinutes, isFocusSession: isFocusSession,
    sessionsOnDay: sessionsOnDay, focusMinutesOn: focusMinutesOn, focusSessionsBetween: focusSessionsBetween, sumMinutes: sumMinutes,
    loadSettings: loadSettings, saveSettings: saveSettings,
    loadFocusSettings: loadFocusSettings, saveFocusSettings: saveFocusSettings,
    loadPendingLog: loadPendingLog, savePendingLog: savePendingLog,
    loadChallenges: loadChallenges, saveChallenges: saveChallenges, challengeEnrolled: challengeEnrolled, challengeGoal: challengeGoal,
    streaks: streaks, loadTheme: loadTheme, saveTheme: saveTheme,
    download: download, exportSessionsCSV: exportSessionsCSV, exportAllJSON: exportAllJSON
  };
})();
