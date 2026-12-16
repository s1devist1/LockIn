(function () {
  var S = window.KairuStore;
  var board = document.getElementById("board");
  var taskInput = document.getElementById("taskInput");
  var tagSelect = document.getElementById("tagSelect");
  var addForm = document.getElementById("addForm");

  var COLUMNS = [
    { status: "todo", label: "Todo", icon: '<circle cx="12" cy="12" r="9"/>' },
    { status: "in-progress", label: "In Progress", icon: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>' },
    { status: "done", label: "Done", icon: '<circle cx="12" cy="12" r="9"/><polyline points="16.5 8.5 10.2 14.8 7.5 12.1"/>' }
  ];
  var tasks = S.loadTasks();

  function fillTags() {
    var cur = tagSelect.value;
    tagSelect.innerHTML = "";
    var ph = document.createElement("option");
    ph.value = ""; ph.textContent = "Select tag";
    tagSelect.appendChild(ph);
    S.flatTags().forEach(function (e) {
      var o = document.createElement("option");
      o.value = e.tag.id;
      o.textContent = (e.depth ? "  ".repeat(e.depth) : "") + e.label;
      tagSelect.appendChild(o);
    });
    tagSelect.value = cur || "";
  }

  function save() { S.saveTasks(tasks); }
  function moveTask(task, status) {
    task.status = status;
    task.done = status === "done";
    save(); render();
  }
  function deleteTask(task) {
    tasks = tasks.filter(function (t) { return t.id !== task.id; });
    save(); render();
  }

  function cardFor(task, colIndex) {
    var card = document.createElement("div");
    card.className = "kcard" + (task.status === "done" ? " done" : "");
    card.draggable = true;
    card.setAttribute("data-task-id", task.id);
    card.addEventListener("dragstart", function (e) {
      card.classList.add("dragging");
      if (e.dataTransfer) {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
      }
    });
    card.addEventListener("dragend", function () { card.classList.remove("dragging"); });

    var text = document.createElement("div");
    text.className = "kcard-text";
    text.textContent = task.text;
    card.appendChild(text);

    var tools = document.createElement("div");
    tools.className = "kcard-tools";
    var tagName = task.tagId ? S.tagDisplayName(S.tagById(task.tagId)) : (task.tag || "");
    if (tagName) {
      var pill = document.createElement("span");
      pill.className = "tag-pill";
      var dot = document.createElement("span"); dot.className = "tag-dot";
      pill.appendChild(dot); pill.appendChild(document.createTextNode(tagName));
      tools.appendChild(pill);
    } else {
      var spacer = document.createElement("span"); spacer.style.marginRight = "auto";
      tools.appendChild(spacer);
    }
    if (colIndex > 0) {
      var left = document.createElement("button");
      left.type = "button"; left.className = "move-btn"; left.textContent = "‹";
      left.setAttribute("aria-label", "Move task " + task.text + " to " + COLUMNS[colIndex - 1].label);
      left.addEventListener("click", function () { moveTask(task, COLUMNS[colIndex - 1].status); });
      tools.appendChild(left);
    }
    if (colIndex < COLUMNS.length - 1) {
      var right = document.createElement("button");
      right.type = "button"; right.className = "move-btn"; right.textContent = "›";
      right.setAttribute("aria-label", "Move task " + task.text + " to " + COLUMNS[colIndex + 1].label);
      right.addEventListener("click", function () { moveTask(task, COLUMNS[colIndex + 1].status); });
      tools.appendChild(right);
    }
    var del = document.createElement("button");
    del.type = "button"; del.className = "move-btn"; del.textContent = "×";
    del.setAttribute("aria-label", "Delete task " + task.text);
    del.addEventListener("click", function () { deleteTask(task); });
    tools.appendChild(del);
    card.appendChild(tools);
    return card;
  }

  function render() {
    fillTags();
    tasks = S.loadTasks();
    board.innerHTML = "";
    COLUMNS.forEach(function (col, colIndex) {
      var section = document.createElement("section");
      section.className = "kcol3";
      section.setAttribute("aria-label", col.label);
      section.setAttribute("data-status", col.status);

      var head = document.createElement("div");
      head.className = "kcol-head";
      head.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + col.icon + '</svg>';
      var title = document.createElement("span");
      title.textContent = col.label;
      var items = tasks.filter(function (t) { return t.status === col.status; });
      var count = document.createElement("span");
      count.className = "kcol-count";
      count.textContent = items.length;
      head.appendChild(title); head.appendChild(count);
      section.appendChild(head);

      items.forEach(function (t) { section.appendChild(cardFor(t, colIndex)); });
      if (!items.length) {
        var empty = document.createElement("div");
        empty.className = "kempty";
        empty.textContent = "No tasks here yet";
        section.appendChild(empty);
      }

      section.addEventListener("dragover", function (e) {
        e.preventDefault();
        section.classList.add("drop-hover");
      });
      section.addEventListener("dragleave", function () { section.classList.remove("drop-hover"); });
      section.addEventListener("drop", function (e) {
        e.preventDefault();
        section.classList.remove("drop-hover");
        var id = e.dataTransfer ? e.dataTransfer.getData("text/plain") : "";
        var task = tasks.find(function (t) { return t.id === id; });
        if (task && task.status !== col.status) moveTask(task, col.status);
      });

      board.appendChild(section);
    });
  }

  addForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = taskInput.value.trim();
    if (!text) { taskInput.focus(); return; }
    var tagId = tagSelect.value || null;
    tasks.unshift({
      id: S.uid(), text: text, tagId: tagId,
      tag: tagId ? S.tagDisplayName(S.tagById(tagId)) : "",
      status: "todo", done: false, createdAt: new Date().toISOString()
    });
    taskInput.value = ""; tagSelect.value = "";
    save(); render(); taskInput.focus();
  });

  var manageBtn = document.getElementById("manageTagsBtn");
  if (manageBtn) manageBtn.addEventListener("click", function () {
    if (window.KairuShell) window.KairuShell.openTagManager(function () { tasks = S.loadTasks(); render(); });
  });

  render();
})();
