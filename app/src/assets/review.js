(function () {
  var S = window.KairuStore;
  var reviewDate = document.getElementById("reviewDate");
  var revFocus = document.getElementById("revFocus");
  var revSessions = document.getElementById("revSessions");
  var sessionList = document.getElementById("sessionList");
  var emptyBox = document.getElementById("emptyBox");
  var sessionModal = document.getElementById("sessionModal");
  var editingId = null;

  var params = new URLSearchParams(location.search);
  var selected = params.get("date") && /^\d{4}-\d{2}-\d{2}$/.test(params.get("date")) ? params.get("date") : S.todayKey();

  function toast(msg) { if (window.KairuShell) window.KairuShell.toast(msg); }
  function esc(s) { return window.KairuShell ? window.KairuShell.escapeHtml(s) : String(s == null ? "" : s); }

  function fmtHeaderDate(key) {
    return S.parseDay(key).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  }
  function renderNote(text) {
    if (!text) return "";
    var lines = String(text).split(/\n+/);
    var html = '<div class="session-note">';
    var inUl = false, inOl = false;
    function closeLists() { if (inUl) { html += "</ul>"; inUl = false; } if (inOl) { html += "</ol>"; inOl = false; } }
    function inline(s) {
      s = esc(s);
      s = s.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
      s = s.replace(/\\s\*([^*]+)\*/g, " <i>$1</i>");
      s = s.replace(/\*([^*]+)\*/g, "<i>$1</i>");
      return s;
    }
    lines.forEach(function (line) {
      var t = line.trim();
      if (/^[-•]\s+/.test(t)) {
        if (!inUl) { html += "<ul>"; inUl = true; }
        html += "<li>" + inline(t.replace(/^[-•]\s+/, "")) + "</li>";
      } else if (/^\d+[.)]\s+/.test(t)) {
        if (!inOl) { html += "<ol>"; inOl = true; }
        html += "<li>" + inline(t.replace(/^\d+[.)]\s+/, "")) + "</li>";
      } else {
        closeLists();
        if (t) html += "<div>" + inline(t) + "</div>";
      }
    });
    closeLists();
    html += "</div>";
    return html;
  }

  function render() {
    reviewDate.textContent = fmtHeaderDate(selected);
    document.getElementById("todayBtn").disabled = selected === S.todayKey();
    var sessions = S.sessionsOnDay(selected);
    var focusSessions = sessions.filter(S.isFocusSession);
    revFocus.textContent = S.fmtDuration(S.sumMinutes(focusSessions));
    revSessions.textContent = focusSessions.length;
    sessionList.innerHTML = "";
    sessions.forEach(function (s) {
      var row = document.createElement("div");
      row.className = "session-row";
      var main = document.createElement("div"); main.className = "s-main";
      var title = document.createElement("div"); title.className = "session-title";
      title.textContent = s.title || (S.isFocusSession(s) ? "Focus session" : "Timed session");
      var meta = document.createElement("div"); meta.className = "session-meta";
      var tag = s.tagId ? S.tagById(s.tagId) : null;
      meta.textContent = S.fmtClock(s.start) + " – " + S.fmtClock(s.end) + " · " + S.fmtDuration(S.sessionMinutes(s)) +
        (tag ? " · " + S.tagDisplayName(tag) : "") + (s.taskText ? " · " + s.taskText : "");
      main.appendChild(title); main.appendChild(meta);
      if (s.note) {
        var noteWrap = document.createElement("div");
        noteWrap.innerHTML = renderNote(s.note);
        main.appendChild(noteWrap.firstChild);
      }
      row.appendChild(main);
      if (S.isFocusSession(s)) {
        var fb = document.createElement("span"); fb.className = "badge focus"; fb.textContent = "Focus";
        row.appendChild(fb);
      }
      if (s.manual) {
        var mb = document.createElement("span"); mb.className = "badge manual"; mb.textContent = "Manual";
        row.appendChild(mb);
      }
      var editBtn = document.createElement("button");
      editBtn.type = "button"; editBtn.className = "icon-btn"; editBtn.textContent = "✎";
      editBtn.setAttribute("aria-label", "Edit session");
      editBtn.addEventListener("click", function () { openEdit(s); });
      var delBtn = document.createElement("button");
      delBtn.type = "button"; delBtn.className = "icon-btn"; delBtn.textContent = "🗑";
      delBtn.setAttribute("aria-label", "Delete session");
      delBtn.addEventListener("click", function () {
        if (!window.confirm("Delete this session? This cannot be undone.")) return;
        S.saveSessions(S.loadSessions().filter(function (x) { return x.id !== s.id; }));
        render(); toast("Session deleted");
      });
      row.appendChild(editBtn); row.appendChild(delBtn);
      sessionList.appendChild(row);
    });
    emptyBox.classList.toggle("hidden-modal", sessions.length > 0);
  }

  /* ---------- date navigation ---------- */
  document.getElementById("prevDay").addEventListener("click", function () { selected = S.addDays(selected, -1); render(); });
  document.getElementById("nextDay").addEventListener("click", function () { selected = S.addDays(selected, 1); render(); });
  document.getElementById("todayBtn").addEventListener("click", function () { selected = S.todayKey(); render(); });
  var pickerWrap = document.getElementById("datePickerWrap");
  var datePicker = document.getElementById("datePicker");
  document.getElementById("pickDateBtn").addEventListener("click", function () {
    pickerWrap.classList.toggle("hidden-modal");
    datePicker.value = selected;
    datePicker.focus();
  });
  datePicker.addEventListener("change", function () {
    if (datePicker.value) { selected = datePicker.value; render(); }
  });

  /* ---------- add / edit modal ---------- */
  var fTitle = document.getElementById("sTitle");
  var fTag = document.getElementById("sTag");
  var fStartDate = document.getElementById("sStartDate");
  var fStartTime = document.getElementById("sStartTime");
  var fEndDate = document.getElementById("sEndDate");
  var fEndTime = document.getElementById("sEndTime");
  var fNotes = document.getElementById("sNotes");
  var fFocus = document.getElementById("sFocus");
  var fDuration = document.getElementById("sDuration");
  var submitBtn = document.getElementById("sessionSubmit");
  var modalTitle = document.getElementById("sessionModalTitle");

  function fillTags() {
    var cur = fTag.value;
    fTag.innerHTML = '<option value="">Add a tag</option>';
    S.flatTags().forEach(function (e) {
      var o = document.createElement("option");
      o.value = e.tag.id;
      o.textContent = (e.depth ? "  ".repeat(e.depth) : "") + e.label;
      fTag.appendChild(o);
    });
    fTag.value = cur || "";
  }
  function parseTime(text, base) {
    var s = String(text || "").trim().toUpperCase();
    var m = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/);
    var d = new Date(base);
    if (!m) return d;
    var h = parseInt(m[1], 10), min = parseInt(m[2], 10), sec = m[3] ? parseInt(m[3], 10) : 0;
    if (m[4] === "PM" && h < 12) h += 12;
    if (m[4] === "AM" && h === 12) h = 0;
    d.setHours(h, min, sec, 0);
    return d;
  }
  function fmtFormTime(date) {
    var d = new Date(date);
    var base = S.fmtClock(d);
    if (d.getSeconds()) {
      var parts = base.split(" ");
      return parts[0] + ":" + S.pad(d.getSeconds()) + " " + parts[1];
    }
    return base;
  }
  function combine(dateVal, timeVal, fallback) {
    var base = fallback ? new Date(fallback) : new Date();
    if (dateVal) {
      var p = dateVal.split("-").map(Number);
      base = new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
    }
    return parseTime(timeVal, base);
  }
  function currentRange() {
    var start = combine(fStartDate.value, fStartTime.value, new Date());
    var end = combine(fEndDate.value, fEndTime.value, new Date());
    return { start: start, end: end };
  }
  function refreshDuration() {
    var r = currentRange();
    var mins = Math.round((r.end - r.start) / 60000);
    fDuration.textContent = mins > 0 ? S.fmtDuration(mins) : "—";
  }
  [fStartDate, fStartTime, fEndDate, fEndTime].forEach(function (el) {
    el.addEventListener("input", refreshDuration);
    el.addEventListener("change", refreshDuration);
  });

  function setFormTimes(startISO, endISO) {
    var s = new Date(startISO), e = new Date(endISO);
    fStartDate.value = S.dayKey(s);
    fStartTime.value = fmtFormTime(s);
    fEndDate.value = S.dayKey(e);
    fEndTime.value = fmtFormTime(e);
    refreshDuration();
  }
  function openAdd() {
    editingId = null;
    modalTitle.textContent = "Add session";
    submitBtn.textContent = "Add session";
    fillTags();
    fTitle.value = ""; fTag.value = ""; fNotes.value = ""; fFocus.checked = true;
    var end = new Date();
    var start = new Date(end.getTime() - 60 * 60000);
    setFormTimes(start.toISOString(), end.toISOString());
    sessionModal.classList.remove("hidden-modal");
    fTitle.focus();
  }
  function openEdit(s) {
    editingId = s.id;
    modalTitle.textContent = "Edit session";
    submitBtn.textContent = "Save changes";
    fillTags();
    fTitle.value = s.title || "";
    fTag.value = s.tagId || "";
    fNotes.value = s.note || "";
    fFocus.checked = S.isFocusSession(s);
    setFormTimes(s.start, s.end || s.start);
    sessionModal.classList.remove("hidden-modal");
    fTitle.focus();
  }
  document.getElementById("addSessionBtn").addEventListener("click", openAdd);
  document.getElementById("manageTagsBtn").addEventListener("click", function () {
    if (window.KairuShell) window.KairuShell.openTagManager(function () { fillTags(); });
  });
  document.querySelectorAll("[data-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { sessionModal.classList.add("hidden-modal"); });
  });
  sessionModal.addEventListener("click", function (e) { if (e.target === sessionModal) sessionModal.classList.add("hidden-modal"); });
  document.getElementById("whatCountsBtn").addEventListener("click", function () {
    document.getElementById("whatCountsBox").classList.toggle("hidden-modal");
  });

  /* markdown toolbar */
  document.querySelectorAll("[data-md]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var kind = btn.getAttribute("data-md");
      var start = fNotes.selectionStart || 0, end = fNotes.selectionEnd || 0;
      var value = fNotes.value;
      var selectedText = value.slice(start, end) || "text";
      var replacement;
      if (kind === "bold") replacement = "**" + selectedText + "**";
      else if (kind === "italic") replacement = "*" + selectedText + "*";
      else if (kind === "bullet") replacement = selectedText.split("\n").map(function (l) { return "- " + l.replace(/^- /, ""); }).join("\n");
      else replacement = selectedText.split("\n").map(function (l, i) { return (i + 1) + ". " + l.replace(/^\d+[.)]\s+/, ""); }).join("\n");
      fNotes.value = value.slice(0, start) + replacement + value.slice(end);
      fNotes.focus();
      fNotes.selectionStart = start;
      fNotes.selectionEnd = start + replacement.length;
    });
  });

  document.getElementById("sessionForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var range = currentRange();
    if (!(range.end > range.start)) {
      toast("End must be after start");
      fEndTime.focus();
      return;
    }
    var minutes = Math.max(1, Math.round((range.end - range.start) / 60000));
    var sessions = S.loadSessions();
    var session;
    if (editingId) {
      session = sessions.find(function (x) { return x.id === editingId; });
      if (!session) { sessionModal.classList.add("hidden-modal"); return; }
      session.title = fTitle.value.trim();
      session.tagId = fTag.value || null;
      session.start = range.start.toISOString();
      session.end = range.end.toISOString();
      session.minutes = minutes;
      session.note = fNotes.value;
      session.focus = fFocus.checked;
      session.manual = true;
    } else {
      session = {
        id: S.uid(),
        title: fTitle.value.trim(),
        tagId: fTag.value || null,
        start: range.start.toISOString(),
        end: range.end.toISOString(),
        minutes: minutes,
        note: fNotes.value,
        focus: fFocus.checked,
        manual: true,
        taskId: null,
        taskText: ""
      };
      sessions.push(session);
    }
    S.saveSessions(sessions);
    sessionModal.classList.add("hidden-modal");
    selected = S.dayKey(session.start);
    render();
    toast(editingId ? "Session updated" : "Session added");
  });

  render();
})();
