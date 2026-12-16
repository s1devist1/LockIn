(function () {
  var S = window.KairuStore;
  var mode = document.body.getAttribute("data-analytics-mode") || "overview";
  var params = new URLSearchParams(location.search);
  var tagId = params.get("tag") || null;

  var els = {};
  ["tagFilterBtn", "tagFilterBtnLabel", "tagFilterPop", "tagFilterList", "exportBtn"].forEach(function (id) {
    els[id] = document.getElementById(id);
  });

  function toast(msg) { if (window.KairuShell) window.KairuShell.toast(msg); }
  function esc(s) { return window.KairuShell ? window.KairuShell.escapeHtml(s) : String(s == null ? "" : s); }
  function setParam(key, value) {
    var url = new URL(location.href);
    if (value === null || value === "") url.searchParams.delete(key);
    else url.searchParams.set(key, value);
    history.replaceState(null, "", url.toString());
  }

  /* ---------- filtered focus sessions + by-day aggregation ---------- */
  function focusSessions() {
    return S.loadSessions().filter(function (s) {
      if (!S.isFocusSession(s)) return false;
      if (tagId && s.tagId !== tagId) return false;
      return true;
    });
  }
  function byDay() {
    var map = {};
    focusSessions().forEach(function (s) {
      var k = S.dayKey(s.start);
      if (!map[k]) map[k] = { minutes: 0, sessions: [] };
      map[k].minutes += S.sessionMinutes(s);
      map[k].sessions.push(s);
    });
    return map;
  }
  function tagLabel(id) {
    if (!id) return "No tag";
    var t = S.tagById(id);
    return t ? S.tagDisplayName(t) : "No tag";
  }

  /* ---------- tag filter ---------- */
  function refreshTagButton() {
    if (els.tagFilterBtnLabel) els.tagFilterBtnLabel.textContent = tagId ? tagLabel(tagId) : "All tags";
  }
  function renderTagFilterList() {
    var list = els.tagFilterList;
    if (!list) return;
    list.innerHTML = "";
    var all = document.createElement("button");
    all.type = "button";
    all.textContent = (!tagId ? "✓ " : "") + "All tags";
    all.addEventListener("click", function () { chooseTag(null); });
    list.appendChild(all);
    S.flatTags().forEach(function (e) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = (tagId === e.tag.id ? "✓ " : "") + e.label;
      b.addEventListener("click", function () { chooseTag(e.tag.id); });
      list.appendChild(b);
    });
  }
  function chooseTag(id) {
    tagId = id || null;
    setParam("tag", tagId);
    els.tagFilterPop.classList.add("hidden-modal");
    refreshTagButton();
    renderAll();
  }
  if (els.tagFilterBtn) {
    els.tagFilterBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = els.tagFilterPop.classList.toggle("hidden-modal") === false;
      if (open) renderTagFilterList();
    });
    document.addEventListener("click", function (e) {
      if (els.tagFilterPop && !e.target.closest(".tag-pop-wrap")) els.tagFilterPop.classList.add("hidden-modal");
    });
  }
  if (els.exportBtn) els.exportBtn.addEventListener("click", function () {
    var n = S.exportSessionsCSV(tagId);
    toast("Exported " + n + " session(s) to CSV");
  });

  /* ---------- shared renderers ---------- */
  function sessionRow(s) {
    var row = document.createElement("div");
    row.className = "session-row";
    var main = document.createElement("div"); main.className = "s-main";
    var title = document.createElement("div"); title.className = "session-title";
    title.textContent = s.title || "Focus session";
    var meta = document.createElement("div"); meta.className = "session-meta";
    meta.textContent = S.fmtClock(s.start) + " – " + S.fmtClock(s.end) + " · " + S.fmtDuration(S.sessionMinutes(s)) + " · " + tagLabel(s.tagId);
    main.appendChild(title); main.appendChild(meta);
    if (s.note) {
      var note = document.createElement("div"); note.className = "session-note"; note.textContent = s.note;
      main.appendChild(note);
    }
    row.appendChild(main);
    if (s.manual) {
      var b = document.createElement("span"); b.className = "badge manual"; b.textContent = "Manual";
      row.appendChild(b);
    }
    return row;
  }
  function byTagRows(container) {
    container.innerHTML = "";
    var agg = {};
    focusSessions().forEach(function (s) {
      var k = s.tagId || "";
      agg[k] = (agg[k] || 0) + S.sessionMinutes(s);
    });
    var keys = Object.keys(agg).sort(function (a, b) { return agg[b] - agg[a]; });
    if (!keys.length) {
      container.innerHTML = '<p class="muted">No focus sessions yet.</p>';
      return;
    }
    var max = agg[keys[0]];
    keys.forEach(function (k) {
      var row = document.createElement("div");
      row.className = "bar-row";
      row.innerHTML = '<span class="bar-label">' + esc(tagLabel(k || null)) + '</span>' +
        '<span class="bar-track"><span class="bar-fill" style="display:block;width:' + Math.max(2, Math.round((agg[k] / max) * 100)) + '%"></span></span>' +
        '<span class="bar-val">' + S.fmtDuration(agg[k]) + '</span>';
      container.appendChild(row);
    });
  }
  function mondayOf(key) {
    var d = S.parseDay(key);
    var shift = (d.getDay() + 6) % 7;
    return S.addDays(key, -shift);
  }
  function monthRange(y, m0) {
    var first = y + "-" + S.pad(m0 + 1) + "-01";
    var last = S.addDays(first, S.daysInMonth(y, m0) - 1);
    return { first: first, last: last };
  }

  /* ================= OVERVIEW ================= */
  var calCursor = (function () {
    var now = new Date();
    return { y: now.getFullYear(), m: now.getMonth() };
  })();

  function renderCalendar() {
    var grid = document.getElementById("calGrid");
    var title = document.getElementById("calTitle");
    if (!grid) return;
    var y = calCursor.y, m = calCursor.m;
    title.textContent = new Date(y, m, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
    var days = byDay();
    var firstDow = new Date(y, m, 1).getDay();
    var totalDays = S.daysInMonth(y, m);
    var today = S.todayKey();
    var html = "";
    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach(function (d) { html += '<div class="cal-dow">' + d + "</div>"; });
    for (var i = 0; i < firstDow; i++) html += '<div class="cal-day empty-cell"></div>';
    for (var day = 1; day <= totalDays; day++) {
      var key = y + "-" + S.pad(m + 1) + "-" + S.pad(day);
      var mins = days[key] ? days[key].minutes : 0;
      var bg = mins > 0 ? "background:rgba(34,197,94," + Math.min(0.75, 0.16 + mins / 240) + ")" : "";
      var cls = "cal-day" + (key === today ? " today" : "") + (key > today ? " future" : "");
      html += '<button type="button" class="' + cls + '" data-date="' + key + '" style="' + bg + '" aria-label="' + key + ": " + S.fmtDuration(mins) + '">' + day + "</button>";
    }
    grid.innerHTML = html;
    grid.querySelectorAll("[data-date]").forEach(function (btn) {
      btn.addEventListener("click", function () { location.href = "/analytics-day/?date=" + btn.getAttribute("data-date"); });
    });
    /* month summary tiles */
    var range = monthRange(y, m);
    var inMonth = focusSessions().filter(function (s) { var k = S.dayKey(s.start); return k >= range.first && k <= range.last; });
    var total = S.sumMinutes(inMonth);
    var focusedDays = {};
    inMonth.forEach(function (s) { focusedDays[S.dayKey(s.start)] = true; });
    var focusedCount = Object.keys(focusedDays).length;
    var now = new Date();
    var elapsed = now.getFullYear() === y && now.getMonth() === m ? now.getDate() : (range.last < today ? totalDays : 0);
    document.getElementById("calDaysFocused").textContent = focusedCount + " of " + elapsed;
    document.getElementById("calAvg").textContent = S.fmtDuration(focusedCount ? Math.round(total / focusedCount) : 0);
    document.getElementById("calTotal").textContent = S.fmtDuration(total);
  }

  function renderOverview() {
    var today = S.todayKey();
    var now = new Date();
    document.getElementById("todayTitleDate").textContent = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    document.getElementById("todayFocus").textContent = S.fmtDuration(S.focusMinutesOn(today, tagId));
    document.getElementById("todaySessions").textContent = (byDay()[today] ? byDay()[today].sessions.length : 0);
    var st = S.streaks(tagId);
    var msg = document.getElementById("streakMsg");
    if (st.todayMinutes >= 5) msg.textContent = "Today's focus logged — streak secured for today.";
    else msg.textContent = (5 - st.todayMinutes) + " more minutes needed today to maintain your streak.";
    document.getElementById("streakCurrent").textContent = st.current + (st.current === 1 ? " day" : " days");
    document.getElementById("streakBest").textContent = st.best + (st.best === 1 ? " day" : " days");
    renderCalendar();
    var all = focusSessions();
    document.getElementById("lifeTotal").textContent = S.fmtDuration(S.sumMinutes(all));
    document.getElementById("lifeSessions").textContent = all.length;
    var daySet = {};
    all.forEach(function (s) { daySet[S.dayKey(s.start)] = true; });
    document.getElementById("lifeDays").textContent = Object.keys(daySet).length;
  }

  /* ================= DAY ================= */
  var daySelected = params.get("date") && /^\d{4}-\d{2}-\d{2}$/.test(params.get("date")) ? params.get("date") : S.todayKey();
  function aggregateByTag(sessions) {
    var agg = {};
    sessions.forEach(function (s) {
      var k = s.tagId || "";
      agg[k] = (agg[k] || 0) + S.sessionMinutes(s);
    });
    return Object.keys(agg).sort(function (a, b) { return agg[b] - agg[a]; }).map(function (k) {
      var tag = k ? S.tagById(k) : null;
      return { key: k, label: tagLabel(k || null), color: tag ? S.tagColor(tag) : "#64748b", minutes: agg[k] };
    });
  }
  function donutInner(segments, total) {
    var C = 2 * Math.PI * 78;
    var html = '<g transform="rotate(-90 110 110)">';
    if (!segments.length || !total) {
      html += '<circle cx="110" cy="110" r="78" fill="none" stroke="#4b5563" stroke-width="36"/>';
      return html + "</g>";
    }
    var offset = 0;
    segments.forEach(function (seg) {
      var len = (seg.minutes / total) * C;
      html += '<circle cx="110" cy="110" r="78" fill="none" stroke="' + seg.color + '" stroke-width="36" stroke-dasharray="' + len + " " + (C - len) + '" stroke-dashoffset="' + (-offset) + '"/>';
      offset += len;
    });
    return html + "</g>";
  }
  function renderDonut(svgId, legendId, sessions, formatFn) {
    var agg = aggregateByTag(sessions);
    var total = agg.reduce(function (a, s) { return a + s.minutes; }, 0);
    var svg = document.getElementById(svgId);
    if (svg) svg.innerHTML = donutInner(agg, total);
    var legend = document.getElementById(legendId);
    if (legend) {
      legend.innerHTML = "";
      agg.forEach(function (seg) {
        var row = document.createElement("div");
        row.className = "legend-row";
        var pct = total ? Math.round((seg.minutes / total) * 100) : 0;
        row.innerHTML = '<span class="legend-dot" style="background:' + seg.color + '"></span>' +
          "<span>" + esc(seg.label) + '</span><span class="legend-hours">' + formatFn(seg.minutes) + '</span><span class="legend-pct">' + pct + "%</span>";
        legend.appendChild(row);
      });
    }
    return agg;
  }
  function fmtHoursShort(mins) {
    var h = Math.round((mins / 60) * 10) / 10;
    return (h % 1 === 0 ? String(Math.round(h)) : String(h)) + "h";
  }

  function renderDay() {
    var d = S.parseDay(daySelected);
    document.getElementById("dayTitle").textContent = d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    var sessions = byDay()[daySelected] ? byDay()[daySelected].sessions : [];
    document.getElementById("dayFocus").textContent = S.fmtDuration(S.sumMinutes(sessions));
    document.getElementById("daySessions").textContent = sessions.length;
    var picker = document.getElementById("dayPicker");
    if (picker) picker.value = daySelected;
    var arcTrack = document.getElementById("arcTrack");
    if (arcTrack) {
      arcTrack.innerHTML = "";
      var sortedDay = sessions.slice().sort(function (a, b) { return new Date(a.start) - new Date(b.start); });
      sortedDay.forEach(function (s) {
        var start = new Date(s.start), end = new Date(s.end || s.start);
        var startMin = start.getHours() * 60 + start.getMinutes();
        var dur = Math.max(1, Math.round((end - start) / 60000));
        var tag = s.tagId ? S.tagById(s.tagId) : null;
        var block = document.createElement("div");
        block.className = "arc-block" + (s.manual ? " manual" : "");
        block.style.left = (startMin / 1440 * 100) + "%";
        block.style.width = (dur / 1440 * 100) + "%";
        block.style.backgroundColor = tag ? S.tagColor(tag) : "#3b82f6";
        block.title = (s.title || "Focus session") + " · " + S.fmtClock(start) + " – " + S.fmtClock(end) + " · " + S.fmtDuration(dur);
        if (dur / 1440 * 100 >= 6) block.textContent = s.title || "Focus";
        arcTrack.appendChild(block);
      });
      var arcLegend = document.getElementById("arcLegend");
      if (arcLegend) {
        arcLegend.innerHTML = "";
        if (!sortedDay.length) arcLegend.innerHTML = '<span class="muted small">Nothing logged yet today — your arc will appear here.</span>';
        sortedDay.forEach(function (s) {
          var tag2 = s.tagId ? S.tagById(s.tagId) : null;
          var chip = document.createElement("span");
          chip.className = "tag-pill";
          var dot2 = document.createElement("span");
          dot2.className = "tag-dot";
          dot2.style.background = tag2 ? S.tagColor(tag2) : "#3b82f6";
          chip.appendChild(dot2);
          chip.appendChild(document.createTextNode(S.fmtClock(s.start) + " · " + S.fmtDuration(S.sessionMinutes(s)) + " · " + (s.title || "Focus session")));
          arcLegend.appendChild(chip);
        });
      }
      var arcNow = document.getElementById("arcNow");
      if (arcNow) {
        if (daySelected === S.todayKey()) {
          var nowDate = new Date();
          arcNow.classList.remove("hidden-modal");
          arcNow.style.left = (((nowDate.getHours() * 60 + nowDate.getMinutes()) / 1440) * 100) + "%";
        } else arcNow.classList.add("hidden-modal");
      }
    }
    var byTagEl = document.getElementById("byTag");
    if (byTagEl) {
      var dayAgg = {};
      sessions.forEach(function (s) { var k = s.tagId || ""; dayAgg[k] = (dayAgg[k] || 0) + S.sessionMinutes(s); });
      var keys = Object.keys(dayAgg).sort(function (a, b) { return dayAgg[b] - dayAgg[a]; });
      byTagEl.innerHTML = "";
      if (!keys.length) byTagEl.innerHTML = '<p class="muted">No focus sessions for this day.</p><p class="mt8"><a class="btn btn-ghost btn-sm" href="/focus/">Go here to start one →</a></p>';
      else {
        var max = dayAgg[keys[0]];
        keys.forEach(function (k) {
          var row = document.createElement("div"); row.className = "bar-row";
          row.innerHTML = '<span class="bar-label">' + esc(tagLabel(k || null)) + '</span><span class="bar-track"><span class="bar-fill" style="display:block;width:' + Math.max(2, Math.round((dayAgg[k] / max) * 100)) + '%"></span></span><span class="bar-val">' + S.fmtDuration(dayAgg[k]) + "</span>";
          byTagEl.appendChild(row);
        });
      }
    }
    var timeline = document.getElementById("dayTimeline");
    timeline.innerHTML = "";
    if (!sessions.length) {
      timeline.innerHTML = '<p class="muted">No focus sessions for this day.</p><p class="mt8"><a class="btn btn-ghost btn-sm" href="/focus/">Go here to start one →</a></p>';
    } else {
      sessions.slice().sort(function (a, b) { return new Date(a.start) - new Date(b.start); }).forEach(function (s) { timeline.appendChild(sessionRow(s)); });
    }
  }

  /* ================= WEEK ================= */
  var weekAnchor = params.get("date") && /^\d{4}-\d{2}-\d{2}$/.test(params.get("date")) ? params.get("date") : S.todayKey();
  function renderWeek() {
    var monday = mondayOf(weekAnchor);
    var sunday = S.addDays(monday, 6);
    var fmt = function (key) { return S.parseDay(key).toLocaleDateString("en-US", { month: "short", day: "numeric" }); };
    document.getElementById("weekTitle").textContent = "Week of " + fmt(monday) + " - " + fmt(sunday) + ", " + S.parseDay(monday).getFullYear();
    var days = byDay();
    var total = 0, count = 0, maxMins = 0;
    var dayKeys = [];
    for (var i = 0; i < 7; i++) {
      var k = S.addDays(monday, i);
      dayKeys.push(k);
      var mins = days[k] ? days[k].minutes : 0;
      total += mins; count += days[k] ? days[k].sessions.length : 0;
      if (mins > maxMins) maxMins = mins;
    }
    document.getElementById("weekFocus").textContent = S.fmtDuration(total);
    document.getElementById("weekSessions").textContent = count;
    var prevTotal = 0;
    for (var j = 0; j < 7; j++) {
      var pk = S.addDays(monday, -7 + j);
      prevTotal += days[pk] ? days[pk].minutes : 0;
    }
    document.getElementById("weekPrevTotal").textContent = "Previous week: " + S.fmtDuration(prevTotal);
    var weekSessionsList = focusSessions().filter(function (s) { var kk = S.dayKey(s.start); return kk >= monday && kk <= sunday; });
    var weekAgg = renderDonut("weekDonut", "weekLegend", weekSessionsList, function (m) { return S.fmtDuration(m); });
    var donutText = document.getElementById("weekDonutText");
    if (donutText) {
      donutText.innerHTML = weekAgg.length ? "" :
        '<p class="muted" style="font-size:15px">No data — go to <a href="/focus/" style="color:var(--accent)">Focus page</a> to start a session</p>';
    }
    var grid = document.getElementById("weekGrid");
    grid.innerHTML = "";
    var today = S.todayKey();
    var dowNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    dayKeys.forEach(function (k, idx) {
      var mins = days[k] ? days[k].minutes : 0;
      var card = document.createElement("button");
      card.type = "button";
      card.className = "week-col" + (k === today ? " today" : "");
      card.title = fmt(k) + ": " + S.fmtDuration(mins);
      var h = maxMins > 0 ? Math.max(3, Math.round((mins / maxMins) * 104)) : 3;
      card.innerHTML = '<div class="week-col-val">' + S.fmtDuration(mins) + "</div>" +
        '<div class="week-col-barwrap"><div class="week-col-bar" style="height:' + h + "px;" + (mins ? "" : "background:var(--bar-track)") + '"></div></div>' +
        '<div class="week-col-name">' + dowNames[idx] + '</div><div class="week-col-date">' + fmt(k) + "</div>";
      card.addEventListener("click", function () { location.href = "/analytics-day/?date=" + k; });
      grid.appendChild(card);
    });
  }

  /* ================= YEAR ================= */
  var yearSelected = parseInt(params.get("year") || "", 10) || new Date().getFullYear();
  function renderYear() {
    var input = document.getElementById("yearInput");
    if (input) input.value = yearSelected;
    var days = byDay();
    var yearSessions = focusSessions().filter(function (s) { return S.parseDay(S.dayKey(s.start)).getFullYear() === yearSelected; });
    var total = S.sumMinutes(yearSessions);
    document.getElementById("yearFocus").textContent = S.fmtHours(total);
    document.getElementById("yearSessions").textContent = yearSessions.length;
    var daySet = {};
    yearSessions.forEach(function (s) { daySet[S.dayKey(s.start)] = true; });
    var focusDays = Object.keys(daySet).length;
    document.getElementById("yearDays").textContent = focusDays;
    document.getElementById("yearAvg").textContent = S.fmtHours(yearSessions.length ? Math.round(total / yearSessions.length) : 0);

    function bestTile(id, compute) {
      var el = document.getElementById(id);
      var r = compute();
      el.innerHTML = r ? r : '<span class="muted">No data</span>';
    }
    bestTile("bestDay", function () {
      var bestKey = null, bestMins = 0;
      Object.keys(daySet).forEach(function (k) { if (days[k].minutes > bestMins) { bestMins = days[k].minutes; bestKey = k; } });
      if (!bestKey) return null;
      return S.fmtDuration(bestMins) + '<div class="small muted">' + S.parseDay(bestKey).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) + "</div>";
    });
    bestTile("bestWeek", function () {
      var weeks = {};
      yearSessions.forEach(function (s) { var mk = mondayOf(S.dayKey(s.start)); weeks[mk] = (weeks[mk] || 0) + S.sessionMinutes(s); });
      var bestKey = null, bestMins = 0;
      Object.keys(weeks).forEach(function (k) { if (weeks[k] > bestMins) { bestMins = weeks[k]; bestKey = k; } });
      if (!bestKey) return null;
      return S.fmtDuration(bestMins) + '<div class="small muted">Week of ' + S.parseDay(bestKey).toLocaleDateString("en-US", { month: "short", day: "numeric" }) + "</div>";
    });
    bestTile("bestMonth", function () {
      var months = {};
      yearSessions.forEach(function (s) { var d = S.parseDay(S.dayKey(s.start)); var k = d.getMonth(); months[k] = (months[k] || 0) + S.sessionMinutes(s); });
      var bestM = null, bestMins = 0;
      Object.keys(months).forEach(function (k) { if (months[k] > bestMins) { bestMins = months[k]; bestM = parseInt(k, 10); } });
      if (bestM === null) return null;
      return S.fmtDuration(bestMins) + '<div class="small muted">' + ["January","February","March","April","May","June","July","August","September","October","November","December"][bestM] + "</div>";
    });
    bestTile("bestStreak", function () {
      var run = 0, best = 0, k = yearSelected + "-01-01", end = yearSelected + "-12-31", guard = 0;
      while (k <= end && guard++ < 400) {
        if (days[k] && days[k].minutes >= 5) { run++; if (run > best) best = run; } else run = 0;
        k = S.addDays(k, 1);
      }
      return best ? best + (best === 1 ? " day" : " days") : null;
    });

    var yearAgg = renderDonut("yearDonut", "yearLegend", yearSessions, function (m) { return S.fmtHours(m); });
    var yearLegendEl = document.getElementById("yearLegend");
    if (yearLegendEl && !yearAgg.length) {
      yearLegendEl.innerHTML = '<p class="muted">No focus sessions for ' + yearSelected + "</p><p class=\"muted small\">Start focusing to see your category breakdown</p>";
    }
    var monthDotsEl = document.getElementById("monthDots");
    if (monthDotsEl) {
      monthDotsEl.innerHTML = "";
      var monthShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      var todayKeyNow = S.todayKey();
      for (var mi2 = 0; mi2 < 12; mi2++) {
        var totalDays2 = S.daysInMonth(yearSelected, mi2);
        var monthTotal = 0;
        var dotsHtml = "";
        for (var dd = 1; dd <= totalDays2; dd++) {
          var key2 = yearSelected + "-" + S.pad(mi2 + 1) + "-" + S.pad(dd);
          var mins2 = days[key2] ? days[key2].minutes : 0;
          monthTotal += mins2;
          var alpha = mins2 ? Math.min(0.95, 0.3 + mins2 / 180) : 0;
          var style2 = mins2 ? "background:rgba(74,222,128," + alpha + ")" : "";
          var fut2 = key2 > todayKeyNow ? " future" : "";
          dotsHtml += '<button type="button" class="mdot' + fut2 + '" data-date="' + key2 + '" style="' + style2 + '" title="' + key2 + ": " + S.fmtDuration(mins2) + '" aria-label="' + key2 + " " + S.fmtDuration(mins2) + '"></button>';
        }
        var block2 = document.createElement("div");
        block2.className = "month-dot-block";
        block2.innerHTML = '<div class="dots-grid">' + dotsHtml + '</div><div class="month-dot-label">' + monthShort[mi2] + '</div><div class="month-dot-total">' + fmtHoursShort(monthTotal) + "</div>";
        monthDotsEl.appendChild(block2);
      }
      monthDotsEl.querySelectorAll("[data-date]").forEach(function (btn) {
        btn.addEventListener("click", function () { location.href = "/analytics-day/?date=" + btn.getAttribute("data-date"); });
      });
    }

    var breakdown = document.getElementById("yearBreakdown");
    if (breakdown) {
      if (!yearSessions.length) {
        breakdown.innerHTML = '<p class="muted">No focus sessions for ' + yearSelected + "</p><p class=\"muted small\">Start focusing to see your category breakdown</p>";
      } else {
        breakdown.innerHTML = "";
        var agg = {};
        yearSessions.forEach(function (s) { var k2 = s.tagId || ""; agg[k2] = (agg[k2] || 0) + S.sessionMinutes(s); });
        var keys = Object.keys(agg).sort(function (a, b) { return agg[b] - agg[a]; });
        var max = agg[keys[0]];
        keys.forEach(function (k2) {
          var row = document.createElement("div"); row.className = "bar-row";
          row.innerHTML = '<span class="bar-label">' + esc(tagLabel(k2 || null)) + '</span><span class="bar-track"><span class="bar-fill" style="display:block;width:' + Math.max(2, Math.round((agg[k2] / max) * 100)) + '%"></span></span><span class="bar-val">' + S.fmtDuration(agg[k2]) + "</span>";
          breakdown.appendChild(row);
        });
      }
    }
    var monthBars = document.getElementById("monthBars");
    if (monthBars) {
      monthBars.innerHTML = "";
      var byMonth = [];
      yearSessions.forEach(function (s) { var mm = S.parseDay(S.dayKey(s.start)).getMonth(); byMonth[mm] = (byMonth[mm] || 0) + S.sessionMinutes(s); });
      var maxMonth = Math.max.apply(null, [0].concat(byMonth.map(function (v) { return v || 0; })));
      var names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      for (var mi = 0; mi < 12; mi++) {
        var mins = byMonth[mi] || 0;
        var h = maxMonth > 0 ? Math.max(2, Math.round((mins / maxMonth) * 104)) : 2;
        var col = document.createElement("div");
        col.className = "month-bar";
        col.innerHTML = '<div class="mb-val">' + S.fmtHours(mins) + '</div><div class="mb-track"><div class="mb-fill" style="height:' + h + 'px"></div></div><div class="mb-label">' + names[mi] + "</div>";
        monthBars.appendChild(col);
      }
    }
  }

  /* ---------- wiring per mode ---------- */
  function renderAll() {
    refreshTagButton();
    if (mode === "overview") renderOverview();
    else if (mode === "day") renderDay();
    else if (mode === "week") renderWeek();
    else if (mode === "year") renderYear();
  }

  if (mode === "overview") {
    document.getElementById("calPrev").addEventListener("click", function () {
      calCursor.m--; if (calCursor.m < 0) { calCursor.m = 11; calCursor.y--; } renderCalendar();
    });
    document.getElementById("calNext").addEventListener("click", function () {
      calCursor.m++; if (calCursor.m > 11) { calCursor.m = 0; calCursor.y++; } renderCalendar();
    });
  }
  if (mode === "day") {
    document.getElementById("dayPrev").addEventListener("click", function () { daySelected = S.addDays(daySelected, -1); setParam("date", daySelected); renderDay(); });
    document.getElementById("dayNext").addEventListener("click", function () { daySelected = S.addDays(daySelected, 1); setParam("date", daySelected); renderDay(); });
    var dp = document.getElementById("dayPicker");
    if (dp) dp.addEventListener("change", function () { if (dp.value) { daySelected = dp.value; setParam("date", daySelected); renderDay(); } });
  }
  if (mode === "week") {
    document.getElementById("weekPrev").addEventListener("click", function () { weekAnchor = S.addDays(weekAnchor, -7); setParam("date", weekAnchor); renderWeek(); });
    document.getElementById("weekNext").addEventListener("click", function () { weekAnchor = S.addDays(weekAnchor, 7); setParam("date", weekAnchor); renderWeek(); });
    var wp = document.getElementById("weekPicker");
    if (wp) wp.addEventListener("change", function () { if (wp.value) { weekAnchor = wp.value; setParam("date", weekAnchor); renderWeek(); } });
  }
  if (mode === "year") {
    document.getElementById("yearPrev").addEventListener("click", function () { yearSelected--; setParam("year", String(yearSelected)); renderYear(); });
    document.getElementById("yearNext").addEventListener("click", function () { yearSelected++; setParam("year", String(yearSelected)); renderYear(); });
    var yi = document.getElementById("yearInput");
    if (yi) yi.addEventListener("change", function () {
      var v = parseInt(yi.value, 10);
      if (v >= 1970 && v <= 2100) { yearSelected = v; setParam("year", String(v)); renderYear(); }
    });
  }

  refreshTagButton();
  renderAll();
})();
