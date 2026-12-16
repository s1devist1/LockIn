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
    var tagObj = task.tagId ? S.tagById(task.tagId) : null;
    var tagName = tagObj ? S.tagDisplayName(tagObj) : (task.tag || "");
    if (tagName) {
      var pill = document.createElement("span");
      pill.className = "tag-pill";
      var dot = document.createElement("span"); dot.className = "tag-dot";
      dot.style.background = S.tagColor(tagObj);
      pill.appendChild(dot); pill.appendChild(document.createTextNode(tagName));
      tools.appendChild(pill);
    } else {
      var spacer = document.createElement("span"); spacer.style.marginRight = "auto";
      tools.appendChild(spacer);
    }
    var editBtn = document.createElement("button");
    editBtn.type = "button"; editBtn.className = "move-btn"; editBtn.textContent = "✎";
    editBtn.title = "Edit task";
    editBtn.setAttribute("aria-label", "Edit task " + task.text);
    editBtn.addEventListener("click", function () { showEditor(); });
    tools.appendChild(editBtn);

    function showEditor() {
      card.innerHTML = "";
      card.draggable = false;
      var input = document.createElement("input");
      input.type = "text"; input.className = "task-edit-input"; input.value = task.text;
      input.setAttribute("aria-label", "Edit task text");
      var select = document.createElement("select");
      select.className = "input"; select.style.marginTop = "8px";
      select.setAttribute("aria-label", "Task tag");
      select.innerHTML = '<option value="">No tag</option>';
      S.flatTags().forEach(function (e) {
        var o = document.createElement("option");
        o.value = e.tag.id; o.textContent = (e.depth ? "  ".repeat(e.depth) : "") + e.label;
        o.selected = e.tag.id === task.tagId;
        select.appendChild(o);
      });
      var row = document.createElement("div"); row.className = "kcard-tools"; row.style.marginTop = "8px";
      var saveBtn = document.createElement("button");
      saveBtn.type = "button"; saveBtn.className = "btn btn-primary btn-sm"; saveBtn.textContent = "Save";
      var cancelBtn = document.createElement("button");
      cancelBtn.type = "button"; cancelBtn.className = "btn btn-ghost btn-sm"; cancelBtn.textContent = "Cancel";
      function doSave() {
        var text = input.value.trim();
        if (!text) { input.focus(); return; }
        task.text = text;
        task.tagId = select.value || null;
        task.tag = task.tagId ? S.tagDisplayName(S.tagById(task.tagId)) : "";
        save(); render();
      }
      saveBtn.addEventListener("click", doSave);
      cancelBtn.addEventListener("click", function () { render(); });
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") doSave();
        if (e.key === "Escape") render();
      });
      row.appendChild(saveBtn); row.appendChild(cancelBtn);
      card.appendChild(input); card.appendChild(select); card.appendChild(row);
      setTimeout(function () { input.focus(); input.select(); }, 0);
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
    del.addEventListener("click", function () {
      var done = function (ok) { if (ok) deleteTask(task); };
      if (window.KairuShell && window.KairuShell.confirmDialog) {
        window.KairuShell.confirmDialog("Delete this task?", "“" + task.text + "” will be deleted. This cannot be undone.", "Delete").then(done);
      } else if (window.confirm("Delete this task?")) done(true);
    });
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
