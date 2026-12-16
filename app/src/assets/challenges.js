(function () {
  var S = window.KairuStore;
  var MONTHS = window.KairuShell ? window.KairuShell.MONTHS : ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var TAGLINES = {
    0: "Start the year strong - build consistent focus habits!",
    11: "End the year strong - maintain your focus through December!"
  };

  var params = new URLSearchParams(location.search);
  var now = new Date();
  var cur = { y: now.getFullYear(), m: now.getMonth() };
  var mParam = (params.get("m") || "").match(/^(\d{4})-(\d{2})$/);
  if (mParam) { cur.y = parseInt(mParam[1], 10); cur.m = Math.min(11, Math.max(0, parseInt(mParam[2], 10) - 1)); }
  function monthKey() { return S.monthKey(cur.y, cur.m); }
  function toast(msg) { if (window.KairuShell) window.KairuShell.toast(msg); }

  var tabOverview = document.getElementById("tabOverview");
  var tabProgress = document.getElementById("tabProgress");
  var tabSettings = document.getElementById("tabSettings");
  var panes = {
    overview: document.getElementById("paneOverview"),
    progress: document.getElementById("paneProgress"),
    settings: document.getElementById("paneSettings")
  };
  var tabs = { overview: tabOverview, progress: tabProgress, settings: tabSettings };
  function setTab(name) {
    Object.keys(panes).forEach(function (k) {
      panes[k].classList.toggle("hidden-modal", k !== name);
      tabs[k].setAttribute("aria-selected", String(k === name));
      tabs[k].classList.toggle("active", k === name);
    });
    if (name === "progress") renderProgress();
    if (name === "settings") renderSettings();
  }
  tabOverview.classList.add("active");
  tabOverview.addEventListener("click", function () { setTab("overview"); });
  tabProgress.addEventListener("click", function () { setTab("progress"); });
  tabSettings.addEventListener("click", function () { setTab("settings"); });

  function setEnrolled(v) {
    var c = S.loadChallenges();
    c.enrolled[monthKey()] = !!v;
    S.saveChallenges(c);
    renderAll();
  }
  document.getElementById("enrollBtn").addEventListener("click", function () {
    var nowEnrolled = !S.challengeEnrolled(monthKey());
    setEnrolled(nowEnrolled);
    toast(nowEnrolled ? "Enrolled — good luck! 🏆" : "Unenrolled from this challenge");
  });
  document.getElementById("enrollNowBtn").addEventListener("click", function () {
    setEnrolled(true);
    toast("Enrolled — good luck! 🏆");
  });
  document.getElementById("enrollSwitch").addEventListener("click", function () {
    setEnrolled(!S.challengeEnrolled(monthKey()));
  });
  document.getElementById("goalSaveBtn").addEventListener("click", function () {
    var v = parseInt(document.getElementById("goalInput").value, 10);
    if (!(v >= 1 && v <= 1440)) { toast("Enter a goal between 1 and 1440 minutes"); return; }
    var c = S.loadChallenges();
    c.goals[monthKey()] = v;
    S.saveChallenges(c);
    renderAll();
    toast("Daily goal saved — " + v + " minutes");
  });

  document.getElementById("chPrev").addEventListener("click", function () {
    cur.m--; if (cur.m < 0) { cur.m = 11; cur.y--; }
    setParam(); renderAll();
  });
  document.getElementById("chNext").addEventListener("click", function () {
    cur.m++; if (cur.m > 11) { cur.m = 0; cur.y++; }
    setParam(); renderAll();
  });
  function setParam() {
    var url = new URL(location.href);
    url.searchParams.set("m", monthKey());
    history.replaceState(null, "", url.toString());
  }

  function renderOverview() {
    var enrolled = S.challengeEnrolled(monthKey());
    var goal = S.challengeGoal(monthKey());
    document.getElementById("enrollTitle").textContent = enrolled ? "You're in! 🎉" : "Join the Challenge";
    var btn = document.getElementById("enrollBtn");
    btn.textContent = enrolled ? "Unenroll" : "🏆 Enroll in Challenge";
    btn.className = enrolled ? "btn btn-danger-ghost" : "btn btn-primary";
    var first = monthKey() + "-01";
    var today = S.todayKey();
    document.getElementById("enrollNote").textContent =
      today < first ? "Enrollment opens any time — the challenge starts on the 1st." :
      today <= S.addDays(first, S.daysInMonth(cur.y, cur.m) - 1) ? "The challenge has already started, but you can still enroll" :
      "This month has ended — enroll to see your final progress.";
    document.getElementById("goalText").textContent = "Focus for at least " + goal + " minutes on as many days as possible in " + MONTHS[cur.m];
    document.getElementById("durationText").textContent =
      MONTHS[cur.m] + " 1 - " + MONTHS[cur.m] + " " + S.daysInMonth(cur.y, cur.m) + ", " + cur.y;
    document.getElementById("enrollSwitch").setAttribute("aria-checked", String(enrolled));
  }

  function renderProgress() {
    var enrolled = S.challengeEnrolled(monthKey());
    document.getElementById("notEnrolled").classList.toggle("hidden-modal", enrolled);
    document.getElementById("enrolledView").classList.toggle("hidden-modal", !enrolled);
    if (!enrolled) return;
    var goal = S.challengeGoal(monthKey());
    var first = monthKey() + "-01";
    var totalDays = S.daysInMonth(cur.y, cur.m);
    var last = S.addDays(first, totalDays - 1);
    var today = S.todayKey();
    var elapsed = today < first ? 0 : today > last ? totalDays : S.parseDay(today).getDate();
    var qualifying = 0, totalMins = 0;
    var cal = document.getElementById("progCal");
    var html = "";
    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach(function (d) { html += '<div class="cal-dow">' + d + "</div>"; });
    var firstDow = new Date(cur.y, cur.m, 1).getDay();
    for (var i = 0; i < firstDow; i++) html += '<div class="cal-day empty-cell"></div>';
    for (var day = 1; day <= totalDays; day++) {
      var key = monthKey() + "-" + S.pad(day);
      var mins = S.focusMinutesOn(key, null);
      totalMins += mins;
      var qual = mins >= goal;
      if (qual) qualifying++;
      var bg = qual ? "background:rgba(34,197,94,.8);color:#fff" : mins > 0 ? "background:rgba(34,197,94,.22)" : "";
      html += '<div class="cal-day' + (key === today ? " today" : "") + (key > last ? "" : "") + '" style="' + bg + '" title="' + key + ": " + S.fmtDuration(mins) + (qual ? " ✓" : "") + '">' + day + "</div>";
    }
    cal.innerHTML = html;
    document.getElementById("progDays").textContent = qualifying;
    document.getElementById("progTotal").textContent = S.fmtDuration(totalMins);
    document.getElementById("progToday").textContent = S.fmtDuration(S.focusMinutesOn(today, null));
    document.getElementById("progBarLabel").textContent = qualifying + " of " + elapsed + " days so far";
    document.getElementById("progFill").style.width = elapsed ? Math.round((qualifying / elapsed) * 100) + "%" : "0%";
    /* qualifying-day streak ending today/yesterday */
    var streak = 0, cursor = today;
    if (S.focusMinutesOn(cursor, null) < goal) cursor = S.addDays(cursor, -1);
    var guard = 0;
    while (cursor >= first && S.focusMinutesOn(cursor, null) >= goal && guard++ < 62) { streak++; cursor = S.addDays(cursor, -1); }
    document.getElementById("progStreak").textContent = streak ? "🔥 " + streak + "-day qualifying streak" : "";
    var todayMins = today >= first && today <= last ? S.focusMinutesOn(today, null) : 0;
    var msg = document.getElementById("progMsg");
    if (today < first) msg.textContent = "This challenge hasn't started yet.";
    else if (today > last) msg.textContent = "You finished with " + qualifying + " qualifying day(s) out of " + totalDays + ".";
    else if (todayMins >= goal) msg.textContent = "Today counts ✓ — at least " + goal + " minutes logged.";
    else msg.textContent = "Focus for " + (goal - todayMins) + " more minute(s) today to count today (" + S.fmtDuration(todayMins) + " / " + goal + "m).";
  }

  function renderSettings() {
    document.getElementById("goalInput").value = S.challengeGoal(monthKey());
    document.getElementById("enrollSwitch").setAttribute("aria-checked", String(S.challengeEnrolled(monthKey())));
  }

  function renderAll() {
    document.getElementById("chMonthName").textContent = MONTHS[cur.m];
    document.getElementById("chMonthLabel").textContent = MONTHS[cur.m] + " " + cur.y;
    document.getElementById("chTagline").textContent = TAGLINES[cur.m] || ("Focus consistently through " + MONTHS[cur.m] + " - consistency over quantity.");
    document.title = MONTHS[cur.m] + " Challenge — LockIn";
    renderOverview();
    if (!document.getElementById("paneProgress").classList.contains("hidden-modal")) renderProgress();
    if (!document.getElementById("paneSettings").classList.contains("hidden-modal")) renderSettings();
  }

  renderAll();
})();
