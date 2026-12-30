window.MomentumDashboard = (() => {
  function getSections() {
    const today = MomentumUtils.localDate();
    const tasks = MomentumState.getData().tasks;
    return {
      todo: tasks.filter(task => !task.completed && (!task.deadline || task.deadline <= today)),
      completed: tasks.filter(task => task.completed),
      upcoming: tasks.filter(task => !task.completed && task.deadline && task.deadline > today)
    };
  }

  function render() {
    const data = MomentumState.getData();
    const today = MomentumUtils.localDate();
    const sections = getSections();
    const showCompleted = data.settings.showCompletedTasks !== false;
    const overdue = sections.todo.filter(task => task.deadline && task.deadline < today).length;
    const streak = MomentumTasks.currentStreak();
    document.getElementById("viewContainer").innerHTML = `
      <div class="dashboard-view">
        <section class="welcome-banner">
          <span class="floating-leaf one"></span><span class="floating-leaf two"></span>
          <div class="welcome-copy">
            <h2>${MomentumUtils.greeting()}</h2>
            <p>Let’s make today count.</p>
            <div class="welcome-streak"><span>🔥</span>${streak} day streak</div>
          </div>
          <div class="botanical-illustration" aria-hidden="true">
            <svg viewBox="0 0 210 180">
              <path d="M55 175c20-44 48-76 91-118" stroke-width="3"/>
              <path d="M86 120c-25-2-39-14-43-35 24-2 40 8 43 35ZM103 96c-7-25 1-42 21-55 12 23 4 42-21 55ZM132 74c20-8 37-3 48 14-20 9-36 4-48-14ZM68 145c-21 3-38-4-48-21 22-7 38 0 48 21ZM105 104c20-7 38 0 49 17-20 10-38 4-49-17Z" fill="var(--sage)" stroke-width="1.5"/>
              <circle cx="151" cy="45" r="5" fill="var(--accent-gold)" stroke="none"/>
            </svg>
          </div>
        </section>

        <div class="overview-grid">
          ${overviewCard("todo", "To Do", sections.todo.length, "todo", `<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><path d="m3 6 1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/></svg>`)}
          ${overviewCard("upcoming", "Upcoming", sections.upcoming.length, "upcoming", `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`)}
          ${showCompleted ? overviewCard("completed", "Completed", sections.completed.length, "completed", `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16.5 9"/></svg>`) : ""}
          ${overviewCard("overdue", "Overdue", overdue, "todo", `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01"/></svg>`)}
        </div>

        <label class="dashboard-completed-toggle"><input id="showCompletedTasks" type="checkbox" ${showCompleted ? "checked" : ""}><span>Show completed tasks</span></label>
        <section class="task-board">
          ${boardColumn("todo", "To Do", sections.todo)}
          ${boardColumn("upcoming", "Upcoming", sections.upcoming)}
          ${showCompleted ? boardColumn("completed", "Completed", sections.completed) : ""}
        </section>
      </div>`;

    document.getElementById("showCompletedTasks").addEventListener("change", event => {
      data.settings.showCompletedTasks = event.target.checked;
      MomentumState.save();
      render();
    });
    document.querySelectorAll(".stat-card").forEach(card => {
      card.addEventListener("click", () => {
        MomentumState.setFilters({ status: card.dataset.filter });
        window.location.hash = "#tasks";
      });
    });
  }

  function overviewCard(type, label, count, filter, icon) {
    return `<article class="stat-card card ${type}" data-filter="${filter}" tabindex="0" role="button" aria-label="${label}: ${count}">
      <div class="stat-icon">${icon}</div><div><strong data-counter-value="${count}">${count}</strong><span>${label}</span></div>
    </article>`;
  }

  function boardColumn(type, title, tasks) {
    return `<div class="board-column ${type}-column">
      <div class="board-column-header"><h2><span class="status-dot"></span>${title}</h2><span class="board-count">${tasks.length}</span></div>
      <div class="board-list">${tasks.length ? tasks.map(task => MomentumTasks.card(task)).join("") : `<div class="empty-state"><div><strong>No ${title.toLowerCase()} tasks</strong><span>Everything is clear here.</span></div></div>`}</div>
    </div>`;
  }

  return { render };
})();
