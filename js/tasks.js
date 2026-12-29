window.MomentumTasks = (() => {
  const data = () => MomentumState.getData();
  const escape = MomentumUtils.escape;
  const boundContainers = new WeakSet();
  const expandedSubtasks = new Set();

  function getDomain(id) {
    return data().domains.find(domain => domain.id === id) || { id: "", name: "Unassigned", color: "#68796F", icon: "folder" };
  }

  function status(task) {
    if (task.completed) return "completed";
    if (!task.deadline) return "todo";
    if (task.deadline < MomentumUtils.localDate()) return "todo";
    if (task.deadline === MomentumUtils.localDate()) return "todo";
    return "upcoming";
  }

  function priorityRank(priority) { return priority === "High" ? 0 : priority === "Medium" ? 1 : 2; }

  function openTaskModal(task = null, presetDate = "") {
    const settings = data().settings;
    const domainId = task ? task.domainId : settings.defaultDomainId;
    const subtasks = task ? task.subtasks : [];
    const subtaskRows = subtasks.map(subtask => `
      <div class="subtask-row" data-subtask-id="${escape(subtask.id)}">
        <input class="subtask-check" type="checkbox" name="subtaskCompleted" ${subtask.completed ? "checked" : ""} aria-label="Mark subtask complete">
        <input type="text" name="subtask" value="${escape(subtask.title)}" maxlength="200" placeholder="Subtask title">
        <button class="icon-button remove-subtask" type="button" aria-label="Remove subtask">×</button>
      </div>`).join("");

    MomentumModals.open(`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="taskModalTitle">
        <div class="modal-header">
          <h2 id="taskModalTitle">${task ? "Edit Task" : "Create Task"}</h2>
          ${MomentumModals.iconButton ? "" : ""}
          <button class="icon-button modal-close" type="button" aria-label="Close task dialog">
            <svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>
          </button>
        </div>
        <form id="taskForm" novalidate>
          <div class="modal-body">
            <div class="form-grid">
              <div class="form-field full">
                <label for="taskTitle">Task title *</label>
                <input id="taskTitle" name="title" value="${escape(task?.title || "")}" maxlength="200" required autocomplete="off">
                <span class="field-error" data-error-for="title"></span>
              </div>
              <div class="form-field full">
                <label for="taskDescription">Description</label>
                <textarea id="taskDescription" name="description" maxlength="2000">${escape(task?.description || "")}</textarea>
              </div>
              <div class="form-field">
                <label for="taskDomain">Domain *</label>
                <select id="taskDomain" name="domainId" required>
                  ${data().domains.map(domain => `<option value="${escape(domain.id)}" ${domain.id === domainId ? "selected" : ""}>${escape(domain.name)}</option>`).join("")}
                </select>
              </div>
              <div class="form-field">
                <label for="taskPriority">Priority</label>
                <select id="taskPriority" name="priority">
                  ${["High", "Medium", "Low"].map(priority => `<option ${priority === (task?.priority || settings.defaultPriority) ? "selected" : ""}>${priority}</option>`).join("")}
                </select>
              </div>
              <div class="form-field">
                <label for="taskDeadline">Deadline date</label>
                <input id="taskDeadline" type="date" name="deadline" value="${escape(task?.deadline || presetDate)}">
              </div>
              <div class="form-field">
                <label for="taskTime">Deadline time</label>
                <input id="taskTime" type="time" name="deadlineTime" value="${escape(task?.deadlineTime || "")}">
              </div>
              <div class="form-field full">
                <label>Subtasks</label>
                <div class="subtask-editor" id="subtaskEditor">${subtaskRows}</div>
                <button class="secondary-button" id="addSubtask" type="button">+ Add subtask</button>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="secondary-button modal-close" type="button">Cancel</button>
            <button class="primary-button" type="submit">${task ? "Update Task" : "Create Task"}</button>
          </div>
        </form>
      </div>`, { focusSelector: "#taskTitle" });

    const form = document.getElementById("taskForm");
    document.getElementById("addSubtask").addEventListener("click", () => {
      const row = document.createElement("div");
      row.className = "subtask-row";
      row.innerHTML = `<input class="subtask-check" type="checkbox" name="subtaskCompleted" aria-label="Mark subtask complete"><input type="text" name="subtask" maxlength="200" placeholder="Subtask title"><button class="icon-button remove-subtask" type="button" aria-label="Remove subtask">×</button>`;
      document.getElementById("subtaskEditor").appendChild(row);
      row.querySelector("input").focus();
    });
    document.getElementById("subtaskEditor").addEventListener("click", event => {
      if (event.target.closest(".remove-subtask")) event.target.closest(".subtask-row").remove();
    });

    form.addEventListener("submit", event => {
      event.preventDefault();
      const formData = new FormData(form);
      const title = String(formData.get("title") || "").trim();
      const titleInput = form.querySelector('[name="title"]');
      if (!title) {
        titleInput.classList.add("invalid");
        form.querySelector('[data-error-for="title"]').textContent = "Please enter a task title.";
        titleInput.focus();
        return;
      }
      titleInput.classList.remove("invalid");
      form.querySelector('[data-error-for="title"]').textContent = "";
      const subtasksNow = [...form.querySelectorAll(".subtask-row")]
        .map(row => {
          const input = row.querySelector('[name="subtask"]');
          const title = input.value.trim();
          if (!title) return null;
          return {
            id: row.dataset.subtaskId || MomentumUtils.uid("subtask"),
            title,
            completed: row.querySelector('[name="subtaskCompleted"]').checked
          };
        })
        .filter(Boolean);

      if (task) {
        Object.assign(task, {
          title,
          description: String(formData.get("description") || "").trim(),
          domainId: String(formData.get("domainId")),
          priority: String(formData.get("priority")),
          deadline: String(formData.get("deadline") || ""),
          deadlineTime: String(formData.get("deadlineTime") || ""),
          subtasks: subtasksNow,
          updatedAt: new Date().toISOString()
        });
        MomentumNotifications.show("Task updated successfully.");
      } else {
        data().tasks.unshift({
          id: MomentumUtils.uid(),
          title,
          description: String(formData.get("description") || "").trim(),
          domainId: String(formData.get("domainId")),
          priority: String(formData.get("priority")),
          deadline: String(formData.get("deadline") || ""),
          deadlineTime: String(formData.get("deadlineTime") || ""),
          completed: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          completedAt: null,
          activityRecordedOn: null,
          subtasks: subtasksNow
        });
        MomentumNotifications.show("Task created successfully.");
      }
      MomentumState.save();
      MomentumModals.close();
      MomentumApp.render();
    });
  }

  function recordActivity(dateKey) {
    const activity = data().activity;
    activity[dateKey] = (Number(activity[dateKey]) || 0) + 1;
  }

  function toggleComplete(task) {
    setCompleted(task, !task.completed);
  }

  function setCompleted(task, completed) {
    if (task.completed === completed) return false;
    task.completed = completed;
    task.updatedAt = new Date().toISOString();
    if (completed) {
      task.completedAt = new Date().toISOString();
      const today = MomentumUtils.localDate();
      if (task.activityRecordedOn !== today) {
        recordActivity(today);
        task.activityRecordedOn = today;
      }
      MomentumNotifications.show("Task completed!");
    } else {
      task.completedAt = null;
      MomentumNotifications.show("Task reopened.");
    }

    const today = MomentumUtils.localDate();
    const todayTasks = data().tasks.filter(item => item.deadline === today || !item.deadline);
    if (completed && todayTasks.length && todayTasks.every(item => item.completed)) {
      MomentumNotifications.celebrateConfetti();
    }

    if (completed) checkMilestones();
    MomentumState.save();
    MomentumApp.render();
    return true;
  }

  function checkMilestones() {
    const streak = currentStreak();
    if ([7, 14, 30, 100].includes(streak)) {
      const key = `streak-${streak}`;
      if (!data().achievements.includes(key)) {
        data().achievements.push(key);
        MomentumNotifications.showMilestone(streak);
      }
    }
  }

  function currentStreak() {
    const keys = new Set(Object.keys(data().activity));
    let streak = 0;
    let cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    if (!keys.has(MomentumUtils.localDate(cursor))) {
      cursor = MomentumUtils.addDays(cursor, -1);
    }
    while (keys.has(MomentumUtils.localDate(cursor))) {
      streak++;
      cursor = MomentumUtils.addDays(cursor, -1);
    }
    return streak;
  }

  function longestStreak() {
    const dates = Object.keys(data().activity).filter(date => data().activity[date] > 0).sort();
    if (!dates.length) return 0;
    let longest = 1;
    let run = 1;
    for (let i = 1; i < dates.length; i++) {
      const previous = MomentumUtils.parseLocalDate(dates[i - 1]);
      const current = MomentumUtils.parseLocalDate(dates[i]);
      const diff = Math.round((current - previous) / 86400000);
      run = diff === 1 ? run + 1 : 1;
      longest = Math.max(longest, run);
    }
    return longest;
  }

  async function deleteTask(task) {
    const approved = await MomentumModals.confirm("Delete task?", `“${task.title}” will be removed.`, "Delete", true);
    if (!approved) return;
    const index = data().tasks.findIndex(item => item.id === task.id);
    if (index >= 0) data().tasks.splice(index, 1);
    MomentumState.save();
    MomentumApp.render();
    MomentumNotifications.show("Task deleted.");
  }

  function toggleSubtask(task, subtaskId) {
    const subtask = task.subtasks.find(item => item.id === subtaskId);
    if (!subtask) return;
    subtask.completed = !subtask.completed;
    task.updatedAt = new Date().toISOString();
    if (task.subtasks.length && task.subtasks.every(item => item.completed)) {
      if (!task.completed) {
        setCompleted(task, true);
        return;
      }
    } else if (!subtask.completed && task.completed) {
      setCompleted(task, false);
      return;
    }
    MomentumState.save();
    MomentumApp.render();
  }

  function subtaskProgress(task) {
    if (!task.subtasks?.length) return null;
    const completed = task.subtasks.filter(subtask => subtask.completed).length;
    return { completed, total: task.subtasks.length, percent: Math.round(completed / task.subtasks.length * 100) };
  }

  function card(task) {
    const domain = getDomain(task.domainId);
    const progress = subtaskProgress(task);
    return `
      <article class="task-card ${task.completed ? "completed" : ""}" data-task-id="${escape(task.id)}">
        <div class="task-card-top">
          <button class="task-check ${task.completed ? "checked" : ""}" type="button" data-action="toggle-complete" title="${task.completed ? "Reopen task" : "Complete task"}" aria-pressed="${task.completed}" aria-label="${task.completed ? "Reopen" : "Complete"} ${escape(task.title)}">
            <span></span>
          </button>
          <h3>${escape(task.title)}</h3>
          <div class="task-card-actions">
            <button class="icon-button" type="button" data-action="edit-task" aria-label="Edit ${escape(task.title)}">
              <svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>
            </button>
            <button class="icon-button delete-icon" type="button" data-action="delete-task" aria-label="Delete ${escape(task.title)}">
              <svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V3h8v3M19 6l-1 15H6L5 6M10 10v7M14 10v7"/></svg>
            </button>
          </div>
        </div>
        ${task.description ? `<p class="task-description">${escape(task.description)}</p>` : ""}
        <div class="task-badges">
          <span class="domain-badge" style="--domain-color:${escape(domain.color)}"><i></i>${escape(domain.name)}</span>
          <span class="priority-badge priority-${task.priority.toLowerCase()}">${escape(task.priority)}</span>
        </div>
        ${progress ? `
          <details class="task-subtasks" data-subtasks-task="${escape(task.id)}" ${expandedSubtasks.has(task.id) ? "open" : ""}>
            <summary>
              <span class="subtask-disclosure">${progress.completed}/${progress.total} completed</span>
              <span class="subtask-card-progress" aria-label="${progress.percent}% complete"><span style="width:${progress.percent}%"></span></span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>
            </summary>
            <div class="task-subtask-list">
              ${task.subtasks.map(subtask => `
                <label class="task-subtask ${subtask.completed ? "completed" : ""}">
                  <input type="checkbox" data-action="toggle-subtask" data-subtask-id="${escape(subtask.id)}" ${subtask.completed ? "checked" : ""}>
                  <span>${escape(subtask.title)}</span>
                </label>`).join("")}
            </div>
          </details>` : ""}
        <div class="task-card-footer">
          <span class="deadline deadline-${MomentumUtils.deadlineKind(task)}">${MomentumUtils.deadlineLabel(task)}</span>
          ${task.deadlineTime ? `<span class="task-time">${escape(task.deadlineTime)}</span>` : ""}
        </div>
      </article>`;
  }

  function bindCardActions(container) {
    if (boundContainers.has(container)) return;
    boundContainers.add(container);
    container.addEventListener("click", event => {
      const action = event.target.closest("[data-action]");
      if (!action) return;
      const card = action.closest("[data-task-id]");
      const task = data().tasks.find(item => item.id === card?.dataset.taskId);
      if (!task) return;
      if (action.dataset.action === "toggle-complete") toggleComplete(task);
      if (action.dataset.action === "edit-task") openTaskModal(task);
      if (action.dataset.action === "delete-task") deleteTask(task);
    });
    container.addEventListener("change", event => {
      const input = event.target.closest('[data-action="toggle-subtask"]');
      if (!input) return;
      const card = input.closest("[data-task-id]");
      const task = data().tasks.find(item => item.id === card?.dataset.taskId);
      if (task) toggleSubtask(task, input.dataset.subtaskId);
    });
    container.addEventListener("toggle", event => {
      const details = event.target.closest("[data-subtasks-task]");
      if (!details) return;
      const taskId = details.dataset.subtasksTask;
      if (details.open) expandedSubtasks.add(taskId);
      else expandedSubtasks.delete(taskId);
    }, true);
  }

  return { openTaskModal, toggleComplete, deleteTask, toggleSubtask, subtaskProgress, card, bindCardActions, getDomain, status, priorityRank, currentStreak, longestStreak };
})();
