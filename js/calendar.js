window.MomentumCalendar = (() => {
  const productivityLabels = [
    { id: "highly-productive", name: "Highly Productive", emoji: "🟢" },
    { id: "productive", name: "Productive", emoji: "🟩" },
    { id: "average", name: "Average", emoji: "🟡" },
    { id: "less-productive", name: "Less Productive", emoji: "🟠" },
    { id: "not-productive", name: "Not Productive", emoji: "🔴" },
    { id: "rest-day", name: "Rest Day", emoji: "⚪" }
  ];
  let selectedDate = "";

  function render() {
    const date = MomentumState.getCalendarDate();
    document.getElementById("viewContainer").innerHTML = `
      <div class="calendar-view card">
        <div class="calendar-toolbar">
          <h2 id="calendarTitle"></h2>
          <div class="calendar-controls">
            <button class="secondary-button" id="calendarToday" type="button">Today</button>
            <button class="icon-button" id="calendarPrev" type="button" aria-label="Previous month"><svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg></button>
            <button class="icon-button" id="calendarNext" type="button" aria-label="Next month"><svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg></button>
          </div>
        </div>
        <div class="calendar-grid" id="calendarGrid"></div>
      </div>
      <div class="calendar-selected card" id="calendarSelected"></div>`;
    bind();
    renderMonth();
  }

  function bind() {
    document.getElementById("calendarPrev").addEventListener("click", () => {
      const date=MomentumState.getCalendarDate(); MomentumState.setCalendarDate(new Date(date.getFullYear(),date.getMonth()-1,1)); renderMonth();
    });
    document.getElementById("calendarNext").addEventListener("click", () => {
      const date=MomentumState.getCalendarDate(); MomentumState.setCalendarDate(new Date(date.getFullYear(),date.getMonth()+1,1)); renderMonth();
    });
    document.getElementById("calendarToday").addEventListener("click", () => {
      MomentumState.setCalendarDate(new Date()); renderMonth();
    });
  }

  function renderMonth() {
    const date = MomentumState.getCalendarDate();
    const year=date.getFullYear(), month=date.getMonth();
    document.getElementById("calendarTitle").textContent = new Intl.DateTimeFormat(undefined,{month:"long",year:"numeric"}).format(date);
    const monday = MomentumState.getData().settings.startOfWeek==="monday";
    const labels=monday?["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    const first=new Date(year,month,1);
    const offset=monday?(first.getDay()+6)%7:first.getDay();
    const days=new Date(year,month+1,0).getDate();
    let html=`<div class="calendar-weekdays">${labels.map(label=>`<span>${label}</span>`).join("")}</div><div class="calendar-days">`;
    const cells=Math.ceil((offset+days)/7)*7;
    for(let i=0;i<cells;i++){
      let cellDate, currentMonth=true;
      if(i<offset){cellDate=new Date(year,month,-offset+i+1);currentMonth=false;}
      else if(i>=offset+days){cellDate=new Date(year,month+1,i-offset-days+1);currentMonth=false;}
      else cellDate=new Date(year,month,i-offset+1);
      const key=MomentumUtils.localDate(cellDate);
      const tasks=MomentumState.getData().tasks.filter(task=>task.deadline===key);
      const dailyLabel=productivityLabels.find(label=>label.id===MomentumState.getData().calendarLabels?.[key]);
      const today=key===MomentumUtils.localDate();
      html+=`<button class="calendar-day ${currentMonth?"":"outside"} ${dailyLabel?`labelled-${dailyLabel.id}`:""} ${today?"today":""} ${selectedDate===key?"selected":""}" type="button" data-date="${key}" aria-label="${MomentumUtils.formatDate(key,{month:"long",day:"numeric",year:"numeric"})}${tasks.length?`, ${tasks.length} tasks`:""}">
        <span class="calendar-day-heading">
          <span class="day-number">${cellDate.getDate()}</span>
          ${dailyLabel?`<span class="calendar-label-indicator label-${dailyLabel.id}" title="${dailyLabel.emoji} ${dailyLabel.name}">${dailyLabel.emoji}<span>${MomentumUtils.escape(dailyLabel.name)}</span></span>`:""}
        </span>
        <span class="calendar-tasks">${tasks.slice(0,3).map(task=>`
          <span class="calendar-task-name" title="${MomentumUtils.escape(task.title)}">
            <i style="--task-domain-color:${MomentumUtils.escape(MomentumTasks.getDomain(task.domainId).color)}"></i>
            <span>${MomentumUtils.escape(task.title)}</span>
          </span>`).join("")}${tasks.length>3?`<span class="calendar-more">+${tasks.length-3} more</span>`:""}</span>
      </button>`;
    }
    html+="</div>";
    document.getElementById("calendarGrid").innerHTML=html;
    document.querySelectorAll(".calendar-day").forEach(day=>day.addEventListener("click",()=>renderSelected(day.dataset.date)));
    renderSelected(MomentumUtils.localDate());
  }

  function renderSelected(key) {
    selectedDate=key;
    document.querySelectorAll(".calendar-day").forEach(day=>day.classList.toggle("selected",day.dataset.date===key));
    const date=MomentumUtils.parseLocalDate(key);
    const tasks=MomentumState.getData().tasks.filter(task=>task.deadline===key);
    const dailyLabel=productivityLabels.find(label=>label.id===MomentumState.getData().calendarLabels?.[key]);
    document.getElementById("calendarSelected").innerHTML=`
      <div class="selected-date-header"><div><span>${new Intl.DateTimeFormat(undefined,{weekday:"long"}).format(date)}</span><h3>${MomentumUtils.formatDate(key,{month:"long",day:"numeric",year:"numeric"})}${dailyLabel?`<span class="calendar-label-display label-${dailyLabel.id}">${dailyLabel.emoji} ${MomentumUtils.escape(dailyLabel.name)}</span>`:""}</h3></div>
      <button class="primary-button" id="calendarAddTask" type="button"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>Add Task</button></div>
      <div class="calendar-productivity">
        <label for="productivityLabel">Daily productivity</label>
        <div class="calendar-label-controls">
          <select id="productivityLabel" class="filter-select" aria-label="Daily productivity label">
            <option value="">No label</option>
            ${productivityLabels.map(label=>`<option value="${label.id}" ${dailyLabel?.id===label.id?"selected":""}>${label.emoji} ${label.name}</option>`).join("")}
          </select>
          <button class="secondary-button" id="saveProductivityLabel" type="button">${dailyLabel?"Update label":"Add label"}</button>
          ${dailyLabel?`<button class="icon-button" id="removeProductivityLabel" type="button" aria-label="Remove productivity label" title="Remove label"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>`:""}
        </div>
      </div>
      <div class="selected-task-list">${tasks.length?tasks.map(task=>`<button class="calendar-task-item" type="button" data-task-id="${task.id}"><i style="background:${MomentumTasks.getDomain(task.domainId).color}"></i><span>${MomentumUtils.escape(task.title)}</span><small>${task.priority}</small></button>`).join(""):`<div class="empty-state"><div><strong>No tasks on this date</strong><span>Create a task or choose another day.</span></div></div>`}</div>`;
    document.getElementById("calendarAddTask").addEventListener("click",()=>MomentumTasks.openTaskModal(null,key));
    document.getElementById("saveProductivityLabel").addEventListener("click",()=>{
      const labelId=document.getElementById("productivityLabel").value;
      if(labelId) MomentumState.getData().calendarLabels[key]=labelId;
      else delete MomentumState.getData().calendarLabels[key];
      MomentumState.save();
      renderMonth();
      renderSelected(key);
    });
    document.getElementById("removeProductivityLabel")?.addEventListener("click",()=>{
      delete MomentumState.getData().calendarLabels[key];
      MomentumState.save();
      renderMonth();
      renderSelected(key);
    });
    document.querySelectorAll(".calendar-task-item").forEach(item=>item.addEventListener("click",()=>{
      const task=MomentumState.getData().tasks.find(task=>task.id===item.dataset.taskId);
      if(task) MomentumTasks.openTaskModal(task);
    }));
  }

  return { render };
})();
