(function () {
  /* Tabs on the sign-in page */
  var tabs = document.querySelectorAll(".tab-btn");
  var panels = document.querySelectorAll(".tabpanel");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) { t.setAttribute("aria-selected", t === tab ? "true" : "false"); });
      var target = tab.getAttribute("data-panel");
      panels.forEach(function (p) {
        p.classList.toggle("hidden", p.id !== target);
      });
    });
  });

  /* Human check + submit behaviour (local demo: no account is created) */
  document.querySelectorAll(".captcha").forEach(function (widget) {
    var box = widget.querySelector(".captcha-box");
    var form = widget.closest("form");
    var submit = form ? form.querySelector(".submit-btn") : null;
    function refresh() {
      if (submit) submit.classList.toggle("enabled", widget.classList.contains("verified"));
    }
    if (box) {
      box.addEventListener("click", function () {
        widget.classList.toggle("verified");
        box.setAttribute("aria-checked", widget.classList.contains("verified") ? "true" : "false");
        refresh();
      });
    }
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var note = form.parentElement.querySelector(".form-note") || document.querySelector(".form-note");
        var isReset = form.getAttribute("data-kind") === "reset";
        var isSignup = form.getAttribute("data-kind") === "signup";
        if (!widget.classList.contains("verified")) {
          if (note) {
            note.textContent = "Please tick the box to verify you are human.";
            note.classList.add("show");
          }
          return;
        }
        if (note) {
          note.textContent = isReset
            ? "If an account exists for that email, a reset link is on its way."
            : isSignup
              ? "Account created for this demo — head to your Todo List to start adding tasks."
              : "Signed in for this demo — opening your Todo List.";
          note.classList.add("show");
        }
        if (!isReset) {
          setTimeout(function () { window.location.href = form.getAttribute("data-success") || "../"; }, 900);
        }
      });
    }
    refresh();
  });
})();
