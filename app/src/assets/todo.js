(function () {
  var S = window.KairuStore;
  var taskInput = document.getElementById("taskInput");
  var tagSelect = document.getElementById("tagSelect");
  var addForm = document.getElementById("addForm");
  var statusFilter = document.getElementById("statusFilter");
  var tagFilter = document.getElementById("tagFilter");
  var taskList = document.getElementById("taskList");
  var emptyState = document.getElementById("emptyState");
  var countEl = document.getElementById("count");
  var tasks = S.loadTasks();
  var editingId = null;
  var dragId = null;

  function save() { S.saveTasks(tasks); }
  function toast(msg) { if (window.KairuShell) window.KairuShell.toast(msg); }
  function confirmDialog(title, message, label) {
    if (window.KairuShell && window.KairuShell.confirmDialog) return window.KairuShell.confirmDialog(title, message, label);
    return Promise.resolve(window.confirm(message));
  }

  function fillTagOptions(preserveSelect) {
    var currentSelect = preserveSelect ? tagSelect.value : "";
    var currentFilter = tagFilter.value;
    tagSelect.innerHTML = "";
    var placeholder = document.createElement("option");
    placeholder.value = ""; placeholder.textContent = "Select tag";
    tagSelect.appendChild(placeholder);
    tagFilter.innerHTML = "";
    var all = document.createElement("option");
    all.value = ""; all.textContent = "All tags";
    tagFilter.appendChild(all);
    S.flatTags().forEach(function (entry) {
      var label = (entry.depth ? "  ".repeat(entry.depth) : "") + entry.label;
      var o1 = document.createElement("option");
      o1.value = entry.tag.id; o1.textContent = label;
      tagSelect.appendChild(o1);
      var o2 = document.createElement("option");
      o2.value = entry.tag.id; o2.textContent = entry.label;
      tagFilter.appendChild(o2);
    });
    tagSelect.value = currentSelect || "";
    tagFilter.value = currentFilter || "";
  }

  function filteredTasks() {
    var status = statusFilter.value;
    var tag = tagFilter.value;
    return tasks.filter(function (t) {
      if (status === "active" && t.status === "done") return false;
      if (status === "completed" && t.status !== "done") return false;
      if (tag && t.tagId !== tag) return false;
      return true;
    });
  }

  var checkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  var trashSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
  var STATUS_LABELS = { todo: "Todo", "in-progress": "In Progress", done: "Done" };

  function tagOptionsHtml(selectedId) {
    var html = '<option value="">No tag</option>';
    S.flatTags().forEach(function (e) {
      html += '<option value="' + e.tag.id + '"' + (e.tag.id === selectedId ? " selected" : "") + '>' +
        (e.depth ? "  ".repeat(e.depth) : "") + window.KairuShell.escapeHtml(e.label) + "</option>";
    });
    return html;
  }

  function renderEditRow(li, task) {
    var input = document.createElement("input");
    input.type = "text"; input.className = "task-edit-input";
    input.value = task.text; input.setAttribute("aria-label", "Edit task text");
    var select = document.createElement("select");
    select.className = "input task-edit-select";
    select.setAttribute("aria-label", "Task tag");
    select.innerHTML = tagOptionsHtml(task.tagId || "");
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
      editingId = null;
      save(); render();
      toast("Task updated");
    }
    saveBtn.addEventListener("click", doSave);
    cancelBtn.addEventListener("click", function () { editingId = null; render(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") doSave();
      if (e.key === "Escape") { editingId = null; render(); }
    });
    li.appendChild(input); li.appendChild(select); li.appendChild(saveBtn); li.appendChild(cancelBtn);
    setTimeout(function () { input.focus(); input.select(); }, 0);
  }

  function render() {
    fillTagOptions(false);
    tasks = S.loadTasks();
    var list = filteredTasks();
    taskList.innerHTML = "";
    list.forEach(function (task) {
      var li = document.createElement("li");
      li.className = "task" + (task.status === "done" ? " done" : "");
      li.setAttribute("data-task-id", task.id);

      if (editingId === task.id) {
        renderEditRow(li, task);
        taskList.appendChild(li);
        return;
      }

      var handle = document.createElement("span");
      handle.className = "drag-handle";
      handle.textContent = "⠿";
      handle.title = "Drag to reorder";
      handle.setAttribute("aria-label", "Drag to reorder task " + task.text);
      handle.addEventListener("mousedown", function () { li.draggable = true; });
      li.addEventListener("dragstart", function (e) {
        dragId = task.id;
        li.classList.add("dragging");
        if (e.dataTransfer) { e.dataTransfer.setData("text/plain", task.id); e.dataTransfer.effectAllowed = "move"; }
      });
      li.addEventListener("dragover", function (e) {
        if (!dragId || dragId === task.id) return;
        e.preventDefault();
        li.classList.add("drag-over");
      });
      li.addEventListener("dragleave", function () { li.classList.remove("drag-over"); });
      li.addEventListener("drop", function (e) {
        e.preventDefault();
        li.classList.remove("drag-over");
        var from = tasks.findIndex(function (t) { return t.id === dragId; });
        var to = tasks.findIndex(function (t) { return t.id === task.id; });
        if (from !== -1 && to !== -1 && from !== to) {
          var moved = tasks.splice(from, 1)[0];
          tasks.splice(to, 0, moved);
          save();
        }
        dragId = null;
        render();
      });
      li.addEventListener("dragend", function () {
        li.draggable = false;
        li.classList.remove("dragging");
        dragId = null;
      });

      var check = document.createElement("button");
      check.type = "button"; check.className = "check-btn"; check.innerHTML = checkSvg;
      check.setAttribute("aria-label", task.status === "done" ? "Mark task as active" : "Mark task as complete");
      check.addEventListener("click", function () {
        task.status = task.status === "done" ? "todo" : "done";
        task.done = task.status === "done";
        save(); render();
      });

      var text = document.createElement("span");
      text.className = "task-text";
      text.textContent = task.text;
      text.title = "Double-click to edit";
      text.addEventListener("dblclick", function () { editingId = task.id; render(); });

      var statusBtn = document.createElement("button");
      statusBtn.type = "button"; statusBtn.className = "badge status-badge";
      statusBtn.textContent = STATUS_LABELS[task.status] || "Todo";
      statusBtn.title = "Change status (Todo / In Progress)";
      statusBtn.setAttribute("aria-label", "Task status: " + (STATUS_LABELS[task.status] || "Todo") + ". Activate to change status.");
      statusBtn.addEventListener("click", function () {
        if (task.status === "todo") task.status = "in-progress";
        else if (task.status === "in-progress") task.status = "todo";
        else task.status = "in-progress";
        task.done = task.status === "done";
        save(); render();
      });

      var editBtn = document.createElement("button");
      editBtn.type = "button"; editBtn.className = "edit-btn"; editBtn.textContent = "✎";
      editBtn.title = "Edit task";
      editBtn.setAttribute("aria-label", "Edit task " + task.text);
      editBtn.addEventListener("click", function () { editingId = task.id; render(); });

      li.appendChild(handle);
      li.appendChild(check);
      li.appendChild(text);
      li.appendChild(statusBtn);

      var tagObj = task.tagId ? S.tagById(task.tagId) : null;
      var tagName = tagObj ? S.tagDisplayName(tagObj) : (task.tag || "");
      if (tagName) {
        var pill = document.createElement("span");
        pill.className = "tag-pill";
        var dot = document.createElement("span");
        dot.className = "tag-dot";
        dot.style.background = S.tagColor(tagObj);
        pill.appendChild(dot);
        pill.appendChild(document.createTextNode(tagName));
        li.appendChild(pill);
      }

      li.appendChild(editBtn);

      var del = document.createElement("button");
      del.type = "button"; del.className = "delete-btn"; del.innerHTML = trashSvg;
      del.setAttribute("aria-label", "Delete task " + task.text);
      del.addEventListener("click", function () {
        confirmDialog("Delete this todo?", "“" + task.text + "” will be deleted. This cannot be undone.", "Delete").then(function (ok) {
          if (!ok) return;
          tasks = tasks.filter(function (t) { return t.id !== task.id; });
          save(); render();
        });
      });
      li.appendChild(del);
      taskList.appendChild(li);
    });

    emptyState.classList.toggle("hidden", list.length > 0);
    taskList.classList.toggle("hidden", list.length === 0);
    countEl.textContent = "Count: " + list.length;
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

  statusFilter.addEventListener("change", render);
  tagFilter.addEventListener("change", render);

  var manageBtn = document.getElementById("manageTagsBtn");
  if (manageBtn) manageBtn.addEventListener("click", function () {
    if (window.KairuShell) window.KairuShell.openTagManager(function () { tasks = S.loadTasks(); render(); });
  });

  render();
})();
