window.MomentumFilters = (() => {
  function matches(task) {
    const filters = MomentumState.getFilters();
    const today = MomentumUtils.localDate();
    const query = filters.search.toLowerCase();
    if (query) {
      const domain = MomentumTasks.getDomain(task.domainId).name.toLowerCase();
      if (![task.title, task.description, domain].some(value => String(value || "").toLowerCase().includes(query))) return false;
    }
    if (filters.priority !== "all" && task.priority !== filters.priority) return false;
    if (filters.domain !== "all" && task.domainId !== filters.domain) return false;
    if (filters.status !== "all") {
      if (filters.status === "completed" && !task.completed) return false;
      if (filters.status === "todo" && (task.completed || (task.deadline && task.deadline > today))) return false;
      if (filters.status === "upcoming" && (!task.deadline || task.completed || task.deadline <= today)) return false;
      if (filters.status === "overdue" && (task.completed || !task.deadline || task.deadline >= today)) return false;
    }
    if (filters.deadline !== "all") {
      if (filters.deadline === "today" && task.deadline !== today) return false;
      if (filters.deadline === "week") {
        const start = MomentumUtils.startOfWeek(new Date(), MomentumState.getData().settings.startOfWeek === "monday");
        const end = MomentumUtils.addDays(start, 7);
        const date = MomentumUtils.parseLocalDate(task.deadline);
        if (!date || date < start || date >= end) return false;
      }
      if (filters.deadline === "no" && task.deadline) return false;
      if (filters.deadline === "past" && (!task.deadline || task.deadline >= today)) return false;
    }
    return true;
  }

  function getFiltered() {
    const filters = MomentumState.getFilters();
    const tasks = MomentumState.getData().tasks.filter(matches);
    return tasks.sort((a, b) => {
      if (filters.sort === "deadlineAsc") return (a.deadline || "9999").localeCompare(b.deadline || "9999");
      if (filters.sort === "deadlineDesc") return (b.deadline || "").localeCompare(a.deadline || "");
      if (filters.sort === "priorityHigh") return MomentumTasks.priorityRank(a.priority) - MomentumTasks.priorityRank(b.priority);
      if (filters.sort === "priorityLow") return MomentumTasks.priorityRank(b.priority) - MomentumTasks.priorityRank(a.priority);
      if (filters.sort === "createdDesc") return String(b.createdAt).localeCompare(String(a.createdAt));
      if (filters.sort === "createdAsc") return String(a.createdAt).localeCompare(String(b.createdAt));
      if (filters.sort === "alphabetical") return a.title.localeCompare(b.title);
      return 0;
    });
  }

  function renderToolbar() {
    const filters = MomentumState.getFilters();
    const data = MomentumState.getData();
    return `
      <div class="tasks-toolbar">
        <div class="toolbar-search">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
          <input id="taskSearch" class="search-input" value="${MomentumUtils.escape(filters.search)}" placeholder="Search tasks...">
        </div>
        <select id="statusFilter" class="filter-select" aria-label="Status">
          ${["all","todo","completed","upcoming","overdue"].map(value => `<option value="${value}" ${filters.status === value ? "selected" : ""}>${value === "all" ? "All statuses" : value === "todo" ? "To Do" : value[0].toUpperCase()+value.slice(1)}</option>`).join("")}
        </select>
        <select id="priorityFilter" class="filter-select" aria-label="Priority">
          ${["all","High","Medium","Low"].map(value => `<option value="${value}" ${filters.priority === value ? "selected" : ""}>${value === "all" ? "All priorities" : value}</option>`).join("")}
        </select>
        <select id="domainFilter" class="filter-select" aria-label="Domain">
          <option value="all">All domains</option>
          ${data.domains.map(domain => `<option value="${domain.id}" ${filters.domain === domain.id ? "selected" : ""}>${MomentumUtils.escape(domain.name)}</option>`).join("")}
        </select>
        <select id="deadlineFilter" class="filter-select" aria-label="Deadline">
          ${[["all","Any deadline"],["today","Due today"],["week","This week"],["past","Past deadline"],["no","No deadline"]].map(([value,label]) => `<option value="${value}" ${filters.deadline === value ? "selected" : ""}>${label}</option>`).join("")}
        </select>
        <div class="view-mode-buttons" aria-label="View mode">
          ${["list","board","compact"].map(view => `<button class="icon-button ${filters.view === view ? "active" : ""}" type="button" data-view-mode="${view}" aria-label="${view} view">${viewIcon(view)}</button>`).join("")}
        </div>
      </div>
      <div class="tasks-secondary-toolbar">
        <div style="display:flex;gap:8px">
          <select id="groupFilter" class="filter-select" aria-label="Group by">
            ${["status","priority","domain"].map(value => `<option value="${value}" ${filters.group === value ? "selected" : ""}>Group: ${value[0].toUpperCase()+value.slice(1)}</option>`).join("")}
          </select>
          <select id="sortFilter" class="filter-select" aria-label="Sort by">
            ${[
              ["deadlineAsc","Deadline ascending"],["deadlineDesc","Deadline descending"],["priorityHigh","Highest priority"],["priorityLow","Lowest priority"],
              ["createdDesc","Recently created"],["createdAsc","Oldest created"],["alphabetical","Alphabetical"]
            ].map(([value,label]) => `<option value="${value}" ${filters.sort === value ? "selected" : ""}>${label}</option>`).join("")}
          </select>
          <button class="secondary-button" id="clearFilters" type="button">Clear Filters</button>
        </div>
      </div>`;
  }

  function viewIcon(view) {
    if (view === "board") return `<svg viewBox="0 0 24 24"><rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="16" rx="1"/><rect x="17" y="4" width="4" height="16" rx="1"/></svg>`;
    if (view === "compact") return `<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>`;
    return `<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="4" rx="1"/><rect x="4" y="10" width="16" height="4" rx="1"/><rect x="4" y="16" width="16" height="4" rx="1"/></svg>`;
  }

  function renderTasksView() {
    document.getElementById("viewContainer").innerHTML = `
      ${renderToolbar()}
      <div class="task-result-count" id="taskResultCount"></div>
      <div class="tasks-content ${MomentumState.getFilters().view}-view" id="tasksContent"></div>`;
    renderContent();
    bind();
  }

  function renderContent() {
    const tasks = getFiltered();
    document.getElementById("taskResultCount").textContent = `${tasks.length} task${tasks.length === 1 ? "" : "s"}`;
    const content = document.getElementById("tasksContent");
    if (!tasks.length) {
      content.innerHTML = `<div class="empty-state"><div><strong>No tasks match these filters</strong><span>Try clearing a filter or create a new task.</span></div></div>`;
      return;
    }
    const filters = MomentumState.getFilters();
    const boardView = filters.view === "board";
    content.innerHTML = groupTasks(tasks, boardView).map(group => {
      const cards = group.tasks.map(task => MomentumTasks.card(task)).join("");
      if (boardView) {
        return `<section class="board-column ${filters.group === "status" ? group.key + "-column" : ""}" style="--group-indicator:${group.indicator || "var(--medium)"}">
          <div class="board-column-header"><h2><span class="status-dot"></span>${MomentumUtils.escape(group.label)}</h2><span class="board-count">${group.tasks.length}</span></div>
          <div class="board-list">${cards}</div>
        </section>`;
      }
      return `<section class="tasks-group"><h2>${MomentumUtils.escape(group.label)} · ${group.tasks.length}</h2><div class="tasks-group-list">${cards}</div></section>`;
    }).join("");
  }

  function groupTasks(tasks, includeEmptyStatusGroups = false) {
    const grouping = MomentumState.getFilters().group;
    const groups = new Map();
    tasks.forEach(task => {
      let key, label, indicator = "";
      if (grouping === "priority") {
        key = task.priority.toLowerCase();
        label = task.priority;
        indicator = `var(--${key})`;
      } else if (grouping === "domain") {
        const domain = MomentumTasks.getDomain(task.domainId);
        key = String(task.domainId);
        label = domain.name;
        indicator = domain.color;
      } else if (task.completed) {
        key = "completed";
        label = "Completed";
        indicator = "var(--completed)";
      } else if (task.deadline && task.deadline > MomentumUtils.localDate()) {
        key = "upcoming";
        label = "Upcoming";
        indicator = "var(--upcoming)";
      } else {
        key = "todo";
        label = "To Do";
        indicator = "var(--medium)";
      }
      if (!groups.has(key)) groups.set(key, { key, label, indicator, tasks: [] });
      groups.get(key).tasks.push(task);
    });
    const order = grouping === "priority"
      ? ["high", "medium", "low"]
      : grouping === "domain"
        ? MomentumState.getData().domains.map(domain => String(domain.id))
        : ["todo", "completed", "upcoming"];
    const ordered = order.map(key => groups.get(key)).filter(Boolean);
    if (includeEmptyStatusGroups && grouping === "status") {
      ["todo", "completed", "upcoming"].forEach(key => {
        if (!groups.has(key)) {
          const label = key === "todo" ? "To Do" : key[0].toUpperCase() + key.slice(1);
          ordered.push({ key, label, indicator: key === "completed" ? "var(--completed)" : key === "upcoming" ? "var(--upcoming)" : "var(--medium)", tasks: [] });
        }
      });
      ordered.sort((a, b) => ["todo", "completed", "upcoming"].indexOf(a.key) - ["todo", "completed", "upcoming"].indexOf(b.key));
    }
    groups.forEach(group => {
      if (!order.includes(group.key)) ordered.push(group);
    });
    return ordered;
  }

  function bind() {
    const container = document.getElementById("viewContainer");
    container.querySelector("#taskSearch").addEventListener("input", event => { MomentumState.setFilters({ search: event.target.value }); renderContent(); });
    ["statusFilter","priorityFilter","domainFilter","deadlineFilter","groupFilter","sortFilter"].forEach(id => {
      container.querySelector("#"+id).addEventListener("change", event => {
        const key = id.replace("Filter","");
        MomentumState.setFilters({ [key]: event.target.value });
        if (key === "group") document.querySelector("#tasksContent").className = `tasks-content ${MomentumState.getFilters().view}-view`;
        renderContent();
      });
    });
    container.querySelectorAll("[data-view-mode]").forEach(button => button.addEventListener("click", () => {
      MomentumState.setFilters({ view: button.dataset.viewMode });
      renderTasksView();
    }));
    container.querySelector("#clearFilters").addEventListener("click", () => {
      MomentumState.setFilters({ search:"", status:"all", priority:"all", domain:"all", deadline:"all", sort:"deadlineAsc", group:"status", view:"list" });
      renderTasksView();
    });
  }

  return { renderTasksView };
})();
