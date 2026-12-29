window.MomentumAnalytics = (() => {
  function rangeStart(range) {
    const now = new Date();
    now.setHours(0,0,0,0);
    if (range === "today") return now;
    if (range === "week") return MomentumUtils.startOfWeek(now, MomentumState.getData().settings.startOfWeek === "monday");
    if (range === "month") return new Date(now.getFullYear(), now.getMonth(), 1);
    if (range === "year") return new Date(now.getFullYear(), 0, 1);
    return null;
  }

  function inRange(task, range) {
    if (range === "all") return true;
    const start = rangeStart(range);
    const date = task.completedAt ? new Date(task.completedAt) : null;
    const now = new Date();
    if (!date) return false;
    date.setHours(0,0,0,0);
    now.setHours(0,0,0,0);
    if (range === "today") return MomentumUtils.localDate(date) === MomentumUtils.localDate(now);
    return date >= start && date <= now;
  }

  function render() {
    const data = MomentumState.getData();
    document.getElementById("viewContainer").innerHTML = `
      <div class="analytics-view">
        <div class="analytics-toolbar">
          <span>Time range</span>
          <div class="range-buttons">
            ${["today","week","month","year","all"].map(range => `<button class="range-button ${range==="week"?"active":""}" type="button" data-range="${range}">${range==="week"?"This week":range[0].toUpperCase()+range.slice(1)}</button>`).join("")}
          </div>
        </div>
        <div id="analyticsContent"></div>
      </div>`;
    document.querySelectorAll(".range-button").forEach(button => button.addEventListener("click", () => {
      document.querySelectorAll(".range-button").forEach(item => item.classList.remove("active"));
      button.classList.add("active");
      renderRange(button.dataset.range);
    }));
    renderRange("week");
  }

  function renderRange(range) {
    const data = MomentumState.getData();
    const scoped = range === "all" ? data.tasks : data.tasks.filter(task => inRange(task, range));
    const completed = scoped.filter(task => task.completed).length;
    const pending = scoped.filter(task => !task.completed).length;
    const total = scoped.length;
    const rate = total ? Math.round(completed/total*100) : 0;
    const streak = MomentumTasks.currentStreak();
    const longest = MomentumTasks.longestStreak();
    const overdueHigh = data.tasks.filter(task => !task.completed && task.priority === "High" && task.deadline && task.deadline < MomentumUtils.localDate()).length;

    document.getElementById("analyticsContent").innerHTML = `
      <div class="analytics-stats">
        ${stat("Total tasks", total)}
        ${stat("Completed", completed)}
        ${stat("Pending", pending)}
        ${stat("Completion rate", `${rate}%`)}
        ${stat("Current streak", `${streak} days`)}
        ${stat("Longest streak", `${longest} days`)}
      </div>
      <div class="analytics-grid">
        <section class="analytics-card card"><div class="analytics-card-header"><h2>Weekly productivity</h2></div><div id="weeklyChart"></div></section>
        <section class="analytics-card card"><div class="analytics-card-header"><h2>Domain distribution</h2></div><div id="domainChart"></div></section>
        <section class="analytics-card card"><div class="analytics-card-header"><h2>Priority distribution</h2></div><div id="priorityChart" class="priority-chart"></div></section>
        <section class="analytics-card card"><div class="analytics-card-header"><h2>Completion trend</h2></div><div id="trendChart"></div></section>
        <section class="analytics-card insights-card card"><div class="analytics-card-header"><h2>Productivity insights</h2></div><div id="insights">${renderInsights(overdueHigh, streak)}</div></section>
      </div>`;

    const start = MomentumUtils.startOfWeek(new Date(), data.settings.startOfWeek === "monday");
    const dayLabels = [];
    const dayValues = [];
    for (let i=0;i<7;i++) {
      const date = MomentumUtils.addDays(start,i);
      const key = MomentumUtils.localDate(date);
      dayLabels.push(new Intl.DateTimeFormat(undefined,{weekday:"short"}).format(date));
      dayValues.push(data.tasks.filter(task => task.completedAt && MomentumUtils.localDate(new Date(task.completedAt)) === key).length);
    }
    MomentumCharts.barChart(document.getElementById("weeklyChart"), dayValues, dayLabels);

    const segments = data.domains.map(domain => ({
      label: domain.name,
      color: domain.color,
      value: scoped.filter(task => task.domainId === domain.id).length
    })).filter(segment => segment.value > 0);
    if (!segments.length) segments.push({ label:"No tasks", color:"#A8C9B5", value:0 });
    MomentumCharts.donutChart(document.getElementById("domainChart"), segments);

    const priorities = ["High","Medium","Low"];
    document.getElementById("priorityChart").innerHTML = priorities.map(priority => {
      const count = scoped.filter(task => task.priority === priority).length;
      const max = Math.max(scoped.length,1);
      return `<div class="priority-row"><div><span class="priority-label priority-${priority.toLowerCase()}">${priority}</span><strong>${count}</strong></div><div class="priority-track" role="meter" aria-label="${priority} priority tasks" aria-valuemin="0" aria-valuemax="${scoped.length}" aria-valuenow="${count}"><span class="priority-${priority.toLowerCase()}" style="width:${count/max*100}%"></span></div></div>`;
    }).join("");

    const trendLabels=[], trendValues=[];
    for (let i=6;i>=0;i--) {
      const date = MomentumUtils.addDays(new Date(), -i);
      const key = MomentumUtils.localDate(date);
      trendLabels.push(new Intl.DateTimeFormat(undefined,{weekday:"narrow"}).format(date));
      trendValues.push(data.tasks.filter(task => task.completedAt && MomentumUtils.localDate(new Date(task.completedAt)) === key).length);
    }
    MomentumCharts.lineChart(document.getElementById("trendChart"), trendValues, trendLabels);

    document.querySelectorAll("[data-counter]").forEach(element => MomentumUtils.animateCounter(element, Number(element.dataset.counter)));
  }

  function stat(label, value) {
    return `<article class="analytics-stat card"><strong>${MomentumUtils.escape(String(value))}</strong><span>${MomentumUtils.escape(label)}</span></article>`;
  }

  function renderInsights(overdueHigh, streak) {
    const data = MomentumState.getData();
    const counts = data.domains.map(domain => ({ domain, count: data.tasks.filter(task => task.completed && task.domainId === domain.id).length }));
    const top = counts.sort((a,b)=>b.count-a.count)[0];
    const insights=[];
    if (top && top.count > 0) insights.push(`Your most productive domain is ${top.domain.name}.`);
    if (overdueHigh) insights.push(`You have ${overdueHigh} overdue high-priority task${overdueHigh===1?"":"s"}.`);
    if (streak) insights.push(`Your current streak is ${streak} day${streak===1?"":"s"}.`);
    if (streak === 6) insights.push("You are one day away from a 7-day streak.");
    if (!insights.length) insights.push("Complete a task to start building your productivity insights.");
    return `<ul>${insights.map(insight=>`<li>${MomentumUtils.escape(insight)}</li>`).join("")}</ul>`;
  }

  return { render };
})();
