(function () {
  var S = window.KairuStore;
  var RUNNING_KEY = "kairu-focus-running-v1";
  var LINKED_KEY = "kairu-focus-task-v1";
  var SELECTED_TAG_KEY = "kairu-focus-tag-v1";

  var timeDisplay = document.getElementById("timeDisplay");
  var phaseLabel = document.getElementById("phaseLabel");
  var iterLabel = document.getElementById("iterLabel");
  var startBtn = document.getElementById("startBtn");
  var pauseBtn = document.getElementById("pauseBtn");
  var stopBtn = document.getElementById("stopBtn");
  var soundBtn = document.getElementById("soundBtn");
  var tagBtn = document.getElementById("tagBtn");
  var tagBtnLabel = document.getElementById("tagBtnLabel");
  var tagPop = document.getElementById("tagPop");
  var tagSearch = document.getElementById("tagSearch");
  var tagPopList = document.getElementById("tagPopList");
  var linkedLine = document.getElementById("linkedTaskLine");

  function toast(msg) { if (window.KairuShell) window.KairuShell.toast(msg); }
  function cfg() { return S.loadFocusSettings(); }
  function selectedTagId() { try { return localStorage.getItem(SELECTED_TAG_KEY) || null; } catch (e) { return null; } }
  function setSelectedTagId(id) { try { id ? localStorage.setItem(SELECTED_TAG_KEY, id) : localStorage.removeItem(SELECTED_TAG_KEY); } catch (e) {} }
  function linkedTaskId() { try { return localStorage.getItem(LINKED_KEY) || null; } catch (e) { return null; } }
  function setLinkedTaskId(id) { try { id ? localStorage.setItem(LINKED_KEY, id) : localStorage.removeItem(LINKED_KEY); } catch (e) {} }
  function linkedTask() {
    var id = linkedTaskId();
    if (!id) return null;
    return S.loadTasks().find(function (t) { return t.id === id; }) || null;
  }

  /* ---------- stats header ---------- */
  function refreshStats() {
    var st = S.streaks();
    document.getElementById("statStreak").textContent = st.current;
    document.getElementById("statToday").textContent = S.fmtDuration(S.focusMinutesOn(S.todayKey(), null));
    document.getElementById("statSessions").textContent = S.sessionsOnDay(S.todayKey()).filter(S.isFocusSession).length;
  }

  /* ---------- tag popover ---------- */
  function refreshTagButton() {
    var id = selectedTagId();
    var tag = id ? S.tagById(id) : null;
    tagBtnLabel.textContent = tag ? S.tagDisplayName(tag) : "Add a tag";
  }
  function renderTagPop() {
    var q = (tagSearch.value || "").toLowerCase();
    tagPopList.innerHTML = "";
    S.flatTags().forEach(function (e) {
      if (q && e.label.toLowerCase().indexOf(q) === -1) return;
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = (selectedTagId() === e.tag.id ? "✓ " : "") + e.label;
      b.addEventListener("click", function () {
        setSelectedTagId(selectedTagId() === e.tag.id ? null : e.tag.id);
        refreshTagButton(); renderTagPop(); closeTagPop();
        persistRunning();
      });
      tagPopList.appendChild(b);
    });
    if (!tagPopList.children.length) {
      var empty = document.createElement("div");
      empty.className = "muted small"; empty.style.padding = "8px 10px";
      empty.textContent = "No tags found";
      tagPopList.appendChild(empty);
    }
  }
  function closeTagPop() { tagPop.classList.add("hidden-modal"); tagBtn.setAttribute("aria-expanded", "false"); }
  tagBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    var open = tagPop.classList.toggle("hidden-modal") === false;
    tagBtn.setAttribute("aria-expanded", String(open));
    if (open) { renderTagPop(); tagSearch.focus(); }
  });
  tagSearch.addEventListener("input", renderTagPop);
  document.addEventListener("click", function (e) {
    if (!tagPop.classList.contains("hidden-modal") && !e.target.closest(".tag-pop-wrap")) closeTagPop();
  });
  document.getElementById("manageTagsBtn").addEventListener("click", function () {
    closeTagPop();
    if (window.KairuShell) window.KairuShell.openTagManager(function () { refreshTagButton(); renderTagPop(); });
  });
  function refreshLinkedLine() {
    var t = linkedTask();
    if (!t) { linkedLine.classList.add("hidden-modal"); return; }
    linkedLine.classList.remove("hidden-modal");
    linkedLine.innerHTML = "";
    var txt = document.createElement("span");
    txt.textContent = "Focusing on: " + t.text + " ";
    var clear = document.createElement("button");
    clear.type = "button"; clear.className = "btn btn-ghost btn-sm"; clear.textContent = "Clear";
    clear.addEventListener("click", function () { setLinkedTaskId(null); refreshLinkedLine(); persistRunning(); });
    linkedLine.appendChild(txt); linkedLine.appendChild(clear);
  }

  /* ---------- sound ---------- */
  function refreshSoundBtn() {
    var on = S.loadSettings().sound !== false;
    soundBtn.textContent = on ? "🔊" : "🔇";
    soundBtn.setAttribute("aria-pressed", String(on));
    soundBtn.setAttribute("aria-label", on ? "Mute sound" : "Unmute sound");
  }
  soundBtn.addEventListener("click", function () {
    var on = S.loadSettings().sound !== false;
    S.saveSettings({ sound: !on });
    refreshSoundBtn();
    toast(!on ? "Notification sounds on" : "Notification sounds muted");
  });
  function beep() {
    if (S.loadSettings().sound === false) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = beep._ctx || (beep._ctx = new Ctx());
      [0, 0.22].forEach(function (offset) {
        var osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.12, ctx.currentTime + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.18);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(ctx.currentTime + offset); osc.stop(ctx.currentTime + offset + 0.2);
      });
    } catch (e) {}
  }

  /* ---------- timer state ---------- */
  var state = {
    running: false, paused: false,
    phase: "focus", iteration: 1,
    endAt: null, startedAt: null, accumulatedMs: 0, remainingMs: null,
    segmentStartWall: null
  };
  var tickTimer = null;

  function segmentMinutes(phase) {
    var c = cfg();
    if (phase === "long-break") return c.longBreakMinutes;
    if (phase === "break") return c.breakMinutes;
    return c.focusMinutes;
  }
  function phaseName(phase) {
    return phase === "focus" ? "Focus" : (phase === "long-break" ? "Long Break" : "Break");
  }
  function plannedSegments(c) {
    var segs = [];
    for (var i = 1; i <= c.iterations; i++) {
      segs.push({ phase: "focus", iteration: i, minutes: c.focusMinutes });
      if (i < c.iterations) {
        if (c.longBreakEvery > 0 && i % c.longBreakEvery === 0 && c.longBreakMinutes > 0) {
          segs.push({ phase: "long-break", iteration: i, minutes: c.longBreakMinutes });
        } else if (c.breakMinutes > 0) {
          segs.push({ phase: "break", iteration: i, minutes: c.breakMinutes });
        }
      }
    }
    return segs;
  }
  function fmtMMSS(ms) {
    var totalSec = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(totalSec / 60), s = totalSec % 60;
    return S.pad(m) + ":" + S.pad(s);
  }
  function currentDisplayMs() {
    var c = cfg();
    if (c.mode === "stopwatch") {
      var elapsed = state.accumulatedMs + (state.running && !state.paused ? Date.now() - state.startedAt : 0);
      return elapsed;
    }
    if (state.running && !state.paused && state.endAt) return Math.max(0, state.endAt - Date.now());
    if (state.remainingMs !== null) return state.remainingMs;
    return segmentMinutes(state.phase) * 60000 || cfg().focusMinutes * 60000;
  }
  function renderTimer() {
    var c = cfg();
    var ms = currentDisplayMs();
    timeDisplay.textContent = fmtMMSS(ms);
    var label = phaseName(state.phase);
    phaseLabel.textContent = c.mode === "stopwatch" && state.phase === "focus" ? "Focus" : label;
    phaseLabel.className = "timer-phase" + (state.phase === "focus" ? "" : " break");
    iterLabel.textContent = label + " " + state.iteration + " (" + segmentMinutes(state.phase) + " min)";
    document.title = (state.running ? fmtMMSS(ms) + " · " + label + " — " : "") + "Kairu - Track your time like it matters";
    /* controls */
    var active = state.running || state.paused;
    startBtn.classList.toggle("hidden-modal", active);
    pauseBtn.classList.toggle("hidden-modal", !active);
    stopBtn.classList.toggle("hidden-modal", !active);
    pauseBtn.textContent = state.paused ? "Resume" : "Pause";
  }
  function persistRunning() {
    try {
      if (!state.startedAt && !state.running && !state.paused) { localStorage.removeItem(RUNNING_KEY); return; }
      localStorage.setItem(RUNNING_KEY, JSON.stringify({
        phase: state.phase, iteration: state.iteration,
        endAt: state.endAt, startedAt: state.startedAt,
        accumulatedMs: state.accumulatedMs, remainingMs: state.remainingMs,
        running: state.running, paused: state.paused, segmentStartWall: state.segmentStartWall,
        savedAt: Date.now()
      }));
    } catch (e) {}
  }
  function logFocusSession(minutes, startDate, endDate) {
    if (!minutes || minutes < 1) return null;
    var pending = S.loadPendingLog();
    var task = linkedTask();
    var session = {
      id: S.uid(),
      title: pending.title || (task ? task.text : "") || "Focus session",
      note: pending.description || "",
      taskId: task ? task.id : null,
      taskText: task ? task.text : "",
      tagId: selectedTagId(),
      start: startDate.toISOString(),
      end: endDate.toISOString(),
      minutes: minutes,
      focus: true,
      manual: false
    };
    var sessions = S.loadSessions();
    sessions.push(session);
    S.saveSessions(sessions);
    return session;
  }
  function finishAll() {
    beep();
    state.running = false; state.paused = false;
    state.phase = "focus"; state.iteration = 1;
    state.endAt = null; state.startedAt = null; state.accumulatedMs = 0; state.remainingMs = null; state.segmentStartWall = null;
    stopTicking(); persistRunning(); renderTimer(); refreshStats();
    toast("Session complete — nice work! 🎉");
  }
  function startSegment(phase, iteration) {
    var c = cfg();
    state.phase = phase;
    state.iteration = iteration;
    state.accumulatedMs = 0;
    state.segmentStartWall = Date.now();
    state.startedAt = Date.now();
    state.running = true; state.paused = false;
    if (c.mode === "timer") {
      state.endAt = Date.now() + segmentMinutes(phase) * 60000;
      state.remainingMs = null;
    } else {
      state.endAt = null; state.remainingMs = null;
    }
    persistRunning(); renderTimer(); startTicking();
  }
  function segmentDone() {
    var c = cfg();
    if (state.phase === "focus") {
      var end = new Date();
      var start = new Date(state.segmentStartWall || (state.endAt - segmentMinutes("focus") * 60000));
      var mins = c.mode === "timer" ? c.focusMinutes : Math.max(1, Math.round(state.accumulatedMs / 60000));
      logFocusSession(mins, start, end);
      beep();
      toast("Focus segment complete — " + mins + " min logged");
      refreshStats();
      if (c.mode === "stopwatch") { finishAll(); return; }
      if (state.iteration >= c.iterations) { finishAll(); return; }
      var nextPhase = "focus", nextIter = state.iteration + 1;
      if (c.longBreakEvery > 0 && state.iteration % c.longBreakEvery === 0 && c.longBreakMinutes > 0) nextPhase = "long-break";
      else if (c.breakMinutes > 0) nextPhase = "break";
      if (nextPhase === "focus") { startSegment("focus", nextIter); }
      else { startSegment(nextPhase, state.iteration); }
      return;
    }
    /* break finished -> next focus */
    startSegment("focus", state.iteration + 1);
  }
  function tick() {
    var c = cfg();
    if (c.mode === "timer" && state.running && !state.paused && state.endAt && Date.now() >= state.endAt) {
      segmentDone();
      return;
    }
    renderTimer();
  }
  function startTicking() { if (!tickTimer) tickTimer = setInterval(tick, 250); }
  function stopTicking() { if (tickTimer) { clearInterval(tickTimer); tickTimer = null; } }

  startBtn.addEventListener("click", function () {
    setLinkedTaskId(linkedTaskId());
    startSegment("focus", 1);
  });
  pauseBtn.addEventListener("click", function () {
    var c = cfg();
    if (!state.paused) {
      state.accumulatedMs += Date.now() - state.startedAt;
      if (c.mode === "timer" && state.endAt) state.remainingMs = Math.max(0, state.endAt - Date.now());
      state.paused = true;
    } else {
      state.startedAt = Date.now();
      if (c.mode === "timer" && state.remainingMs !== null) state.endAt = Date.now() + state.remainingMs;
      state.paused = false;
    }
    persistRunning(); renderTimer();
  });
  stopBtn.addEventListener("click", function () {
    var c = cfg();
    var elapsedMs = state.accumulatedMs + (!state.paused && state.startedAt ? Date.now() - state.startedAt : 0);
    var wasFocus = state.phase === "focus";
    var planned = segmentMinutes("focus") * 60000;
    if (wasFocus && elapsedMs >= 15000) {
      var mins = c.mode === "timer" && state.endAt && Date.now() >= state.endAt - 1000
        ? c.focusMinutes
        : Math.max(1, Math.round(elapsedMs / 60000));
      if (c.mode === "timer" && elapsedMs < planned) mins = Math.max(1, Math.round(elapsedMs / 60000));
      var end = new Date();
      var start = new Date(state.segmentStartWall || end.getTime() - elapsedMs);
      logFocusSession(mins, start, end);
      toast("Session logged — " + mins + " min");
    } else if (wasFocus) {
      toast("Session discarded (too short)");
    }
    finishAll();
  });

  /* ---------- Configure modal ---------- */
  var cfgFocus = document.getElementById("cfgFocus");
  var cfgBreak = document.getElementById("cfgBreak");
  var cfgIterations = document.getElementById("cfgIterations");
  var cfgLongBreak = document.getElementById("cfgLongBreak");
  var cfgTotal = document.getElementById("cfgTotal");
  var cfgEnds = document.getElementById("cfgEnds");
  var cfgPreview = document.getElementById("cfgPreview");
  var modeTimerBtn = document.getElementById("modeTimer");
  var modeStopwatchBtn = document.getElementById("modeStopwatch");

  function clampNum(v, min, max, fallback) {
    var n = parseInt(v, 10);
    if (isNaN(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }
  function refreshConfigure() {
    var c = cfg();
    cfgFocus.value = c.focusMinutes;
    cfgBreak.value = c.breakMinutes;
    cfgIterations.value = c.iterations;
    cfgLongBreak.value = c.longBreakMinutes;
    modeTimerBtn.classList.toggle("active", c.mode === "timer");
    modeStopwatchBtn.classList.toggle("active", c.mode === "stopwatch");
    cfgPreview.innerHTML = "";
    if (c.mode === "stopwatch") {
      cfgTotal.textContent = "counts up";
      cfgEnds.textContent = "when you stop it";
      var seg = document.createElement("span");
      seg.className = "preview-seg";
      seg.innerHTML = "<b>1</b>Stopwatch (counts up)";
      cfgPreview.appendChild(seg);
      return;
    }
    var segs = plannedSegments(c);
    var total = segs.reduce(function (a, s) { return a + s.minutes; }, 0);
    cfgTotal.textContent = total >= 60 ? S.fmtDuration(total) : total + " min";
    cfgEnds.textContent = S.fmtClock(new Date(Date.now() + total * 60000));
    segs.forEach(function (s, i) {
      var el = document.createElement("span");
      el.className = "preview-seg";
      el.innerHTML = "<b>" + (i + 1) + "</b>" + phaseName(s.phase) + " " + s.minutes + "m";
      cfgPreview.appendChild(el);
    });
  }
  function saveConfigureFromInputs() {
    S.saveFocusSettings({
      focusMinutes: clampNum(cfgFocus.value, 1, 180, 5),
      breakMinutes: clampNum(cfgBreak.value, 0, 60, 0),
      iterations: clampNum(cfgIterations.value, 1, 12, 1),
      longBreakMinutes: clampNum(cfgLongBreak.value, 0, 60, 15)
    });
    refreshConfigure(); renderTimer();
  }
  [cfgFocus, cfgBreak, cfgIterations, cfgLongBreak].forEach(function (inp) {
    inp.addEventListener("change", saveConfigureFromInputs);
  });
  document.querySelectorAll("[data-step]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var parts = btn.getAttribute("data-step").split(":");
      var field = parts[0], delta = parseInt(parts[1], 10);
      var c = cfg();
      var next = (c[field] || 0) + delta;
      var patch = {};
      patch[field] = next;
      S.saveFocusSettings(patch);
      refreshConfigure(); renderTimer();
    });
  });
  modeTimerBtn.addEventListener("click", function () { S.saveFocusSettings({ mode: "timer" }); refreshConfigure(); renderTimer(); });
  modeStopwatchBtn.addEventListener("click", function () { S.saveFocusSettings({ mode: "stopwatch" }); refreshConfigure(); renderTimer(); });

  /* ---------- modal helpers ---------- */
  function openModal(id) { document.getElementById(id).classList.remove("hidden-modal"); }
  function closeModal(id) { document.getElementById(id).classList.add("hidden-modal"); }
  document.querySelectorAll("[data-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { closeModal(btn.getAttribute("data-close")); });
  });
  ["configureModal", "logModal", "todoModal"].forEach(function (id) {
    var el = document.getElementById(id);
    el.addEventListener("click", function (e) { if (e.target === el) closeModal(id); });
  });
  document.getElementById("configureBtn").addEventListener("click", function () { refreshConfigure(); openModal("configureModal"); });

  /* ---------- Log modal ---------- */
  var logTitleInput = document.getElementById("logTitleInput");
  var logDescInput = document.getElementById("logDescInput");
  var logSaveBtn = document.getElementById("logSaveBtn");
  var logStatus = document.getElementById("logStatus");
  document.getElementById("logBtn").addEventListener("click", function () {
    var pending = S.loadPendingLog();
    var task = linkedTask();
    logTitleInput.value = pending.title || (task ? task.text : "");
    logDescInput.value = pending.description || "";
    refreshLogState();
    openModal("logModal");
  });
  function refreshLogState() {
    var pending = S.loadPendingLog();
    var dirty = logTitleInput.value !== (pending.title || (linkedTask() ? linkedTask().text : "")) || logDescInput.value !== (pending.description || "");
    /* dirty if different from last saved pending (title fallback aside handled on open) */
    var saved = pending;
    dirty = logTitleInput.value !== (saved.title || "") || logDescInput.value !== (saved.description || "");
    if (!dirty && linkedTask() && !saved.title) dirty = logTitleInput.value !== linkedTask().text && logTitleInput.value !== "";
    logSaveBtn.disabled = !dirty;
    logSaveBtn.textContent = dirty ? "Save changes" : "Up to Date";
    logStatus.textContent = dirty ? "Pending changes" : "No pending changes";
  }
  [logTitleInput, logDescInput].forEach(function (inp) { inp.addEventListener("input", refreshLogState); });
  document.getElementById("logForm").addEventListener("submit", function (e) {
    e.preventDefault();
    S.savePendingLog({ title: logTitleInput.value.trim(), description: logDescInput.value });
    refreshLogState();
    toast("Log saved for your sessions");
  });

  /* ---------- Todo modal ---------- */
  var miniTodoTab = document.getElementById("miniTodoTab");
  var miniKanbanTab = document.getElementById("miniKanbanTab");
  var miniTodoPane = document.getElementById("miniTodoPane");
  var miniKanbanPane = document.getElementById("miniKanbanPane");
  function setMiniTab(todo) {
    miniTodoTab.setAttribute("aria-selected", String(todo));
    miniKanbanTab.setAttribute("aria-selected", String(!todo));
    miniTodoPane.classList.toggle("hidden-modal", !todo);
    miniKanbanPane.classList.toggle("hidden-modal", todo);
    if (todo) renderMiniTodo(); else renderMiniKanban();
  }
  miniTodoTab.addEventListener("click", function () { setMiniTab(true); });
  miniKanbanTab.addEventListener("click", function () { setMiniTab(false); });
  document.getElementById("todoBtn").addEventListener("click", function () {
    setMiniTab(true);
    openModal("todoModal");
  });
  function fillMiniTags() {
    var sel = document.getElementById("miniTagSelect");
    var cur = sel.value;
    sel.innerHTML = '<option value="">Select tag</option>';
    S.flatTags().forEach(function (e) {
      var o = document.createElement("option");
      o.value = e.tag.id; o.textContent = (e.depth ? "  ".repeat(e.depth) : "") + e.label;
      sel.appendChild(o);
    });
    sel.value = cur || "";
  }
  function renderMiniTodo() {
    fillMiniTags();
    var list = document.getElementById("miniTaskList");
    list.innerHTML = "";
    var tasks = S.loadTasks();
    if (!tasks.length) { list.innerHTML = '<p class="muted">No tasks yet. Add one above, or open the Todo List page.</p>'; return; }
    tasks.forEach(function (task) {
      var row = document.createElement("div");
      row.className = "session-row";
      if (linkedTaskId() === task.id) row.style.outline = "2px solid #22c55e";
      var chk = document.createElement("input");
      chk.type = "checkbox"; chk.checked = task.status === "done";
      chk.setAttribute("aria-label", "Mark task as complete");
      chk.addEventListener("change", function () {
        task.status = chk.checked ? "done" : "todo";
        task.done = chk.checked;
        var all = S.loadTasks().map(function (t) { return t.id === task.id ? task : t; });
        S.saveTasks(all); renderMiniTodo();
      });
      var main = document.createElement("div"); main.className = "s-main";
      var title = document.createElement("div"); title.className = "session-title"; title.textContent = task.text;
      var meta = document.createElement("div"); meta.className = "session-meta";
      meta.textContent = (task.status === "done" ? "Completed" : task.status === "in-progress" ? "In Progress" : "Todo") +
        (task.tagId && S.tagById(task.tagId) ? " · " + S.tagDisplayName(S.tagById(task.tagId)) : "");
      main.appendChild(title); main.appendChild(meta);
      var focusBtn = document.createElement("button");
      focusBtn.type = "button"; focusBtn.className = "btn btn-ghost btn-sm";
      focusBtn.textContent = linkedTaskId() === task.id ? "Focusing ✓" : "Focus on this";
      focusBtn.addEventListener("click", function () {
        setLinkedTaskId(linkedTaskId() === task.id ? null : task.id);
        refreshLinkedLine(); renderMiniTodo(); persistRunning();
        if (linkedTaskId()) toast("Linked task for your focus sessions");
      });
      var del = document.createElement("button");
      del.type = "button"; del.className = "icon-btn"; del.textContent = "×";
      del.setAttribute("aria-label", "Delete task");
      del.addEventListener("click", function () {
        if (linkedTaskId() === task.id) setLinkedTaskId(null);
        S.saveTasks(S.loadTasks().filter(function (t) { return t.id !== task.id; }));
        refreshLinkedLine(); renderMiniTodo();
      });
      row.appendChild(chk); row.appendChild(main); row.appendChild(focusBtn); row.appendChild(del);
      list.appendChild(row);
    });
  }
  function renderMiniKanban() {
    var board = document.getElementById("miniBoard");
    board.innerHTML = "";
    var cols = [
      { status: "todo", label: "Todo" },
      { status: "in-progress", label: "In Progress" },
      { status: "done", label: "Done" }
    ];
    var tasks = S.loadTasks();
    cols.forEach(function (col) {
      var section = document.createElement("div"); section.className = "kcol3";
      var items = tasks.filter(function (t) { return t.status === col.status; });
      section.innerHTML = '<div class="kcol-head"><span>' + col.label + '</span><span class="kcol-count">' + items.length + '</span></div>';
      items.forEach(function (task) {
        var card = document.createElement("div");
        card.className = "kcard" + (task.status === "done" ? " done" : "");
        var txt = document.createElement("div"); txt.className = "kcard-text"; txt.textContent = task.text;
        card.appendChild(txt);
        var sel = document.createElement("select");
        sel.className = "input"; sel.style.marginTop = "8px"; sel.setAttribute("aria-label", "Move task");
        cols.forEach(function (c) {
          var o = document.createElement("option");
          o.value = c.status; o.textContent = c.label; o.selected = c.status === task.status;
          sel.appendChild(o);
        });
        sel.addEventListener("change", function () {
          var all = S.loadTasks().map(function (t) {
            if (t.id === task.id) { t.status = sel.value; t.done = sel.value === "done"; }
            return t;
          });
          S.saveTasks(all); renderMiniKanban();
        });
        card.appendChild(sel);
        section.appendChild(card);
      });
      if (!items.length) section.innerHTML += '<div class="kempty">No tasks here yet</div>';
      board.appendChild(section);
    });
  }
  document.getElementById("miniAddForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var input = document.getElementById("miniTaskInput");
    var sel = document.getElementById("miniTagSelect");
    var text = input.value.trim();
    if (!text) return;
    var tasks = S.loadTasks();
    var tagId = sel.value || null;
    tasks.unshift({ id: S.uid(), text: text, tagId: tagId, tag: tagId ? S.tagDisplayName(S.tagById(tagId)) : "", status: "todo", done: false, createdAt: new Date().toISOString() });
    S.saveTasks(tasks);
    input.value = ""; sel.value = "";
    renderMiniTodo();
  });

  /* ---------- restore ---------- */
  function restoreRunning() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(RUNNING_KEY) || "null"); } catch (e) {}
    if (!saved) return;
    var c = cfg();
    if (c.mode === "timer" && saved.running && !saved.paused && saved.endAt && Date.now() >= saved.endAt && saved.phase === "focus") {
      /* segment finished while away: log it once */
      var start = new Date(saved.segmentStartWall || saved.endAt - c.focusMinutes * 60000);
      logFocusSession(c.focusMinutes, start, new Date(saved.endAt));
      try { localStorage.removeItem(RUNNING_KEY); } catch (e) {}
      toast("A focus session finished while you were away — logged " + c.focusMinutes + " min");
      return;
    }
    state.phase = saved.phase || "focus";
    state.iteration = saved.iteration || 1;
    state.endAt = saved.endAt; state.startedAt = saved.startedAt;
    state.accumulatedMs = saved.accumulatedMs || 0;
    state.remainingMs = saved.remainingMs;
    state.segmentStartWall = saved.segmentStartWall;
    state.running = !!saved.running; state.paused = !!saved.paused;
    if (state.running || state.paused) startTicking();
  }

  refreshStats();
  refreshTagButton();
  refreshLinkedLine();
  refreshSoundBtn();
  refreshConfigure();
  restoreRunning();
  renderTimer();
})();
