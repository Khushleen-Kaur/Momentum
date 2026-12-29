window.MomentumStreaks = (() => {
  function render() {
    const streak=MomentumTasks.currentStreak();
    const longest=MomentumTasks.longestStreak();
    const data=MomentumState.getData();
    const activeDays=Object.keys(data.activity).filter(key=>data.activity[key]>0).length;
    const total=data.tasks.filter(task=>task.completed).length;
    document.getElementById("viewContainer").innerHTML=`
      <div class="streaks-view">
        <div class="streak-stats">
          ${streakStat("🔥","Current streak",`${streak} days`)}
          ${streakStat("🏆","Longest streak",`${longest} days`)}
          ${streakStat("✓","Active days",activeDays)}
          ${streakStat("✓","Tasks completed",total)}
        </div>
        <section class="heatmap-card card">
          <div class="section-header"><div><h2>Activity</h2><p>Daily completions over the last year</p></div></div>
          <div class="heatmap-scroll"><div class="heatmap" id="activityHeatmap"></div></div>
          <div class="heatmap-legend"><span>Less</span><i class="level-0"></i><i class="level-1"></i><i class="level-2"></i><i class="level-3"></i><i class="level-4"></i><span>More</span></div>
        </section>
        <section class="achievements-card card">
          <div class="section-header"><div><h2>Achievements</h2><p>Milestones earned through consistency</p></div></div>
          <div class="achievement-grid">${renderAchievements(activeDays,longest)}</div>
        </section>
      </div>`;
    renderHeatmap();
  }

  function streakStat(icon,label,value){
    return `<article class="streak-stat card"><span class="streak-stat-icon">${icon}</span><div><strong>${MomentumUtils.escape(String(value))}</strong><span>${label}</span></div></article>`;
  }

  function renderHeatmap(){
    const activity=MomentumState.getData().activity;
    const heatmap=document.getElementById("activityHeatmap");
    const today=new Date();
    const start=MomentumUtils.addDays(today,-364);
    const cells=[];
    for(let i=0;i<365;i++){
      const date=MomentumUtils.addDays(start,i);
      const key=MomentumUtils.localDate(date);
      const count=Number(activity[key])||0;
      const level=count===0?0:count===1?1:count<=2?2:count<=4?3:4;
      cells.push(`<button class="heat-cell level-${level}" type="button" title="${MomentumUtils.formatDate(key,{month:"short",day:"numeric",year:"numeric"})}: ${count} task${count===1?"":"s"}" aria-label="${MomentumUtils.formatDate(key)}: ${count} completed"><span>${count}</span></button>`);
    }
    heatmap.innerHTML=cells.join("");
  }

  function renderAchievements(activeDays,longest){
    const achievements=[
      ["First Step",1,1,"First active day"],
      ["Getting Started",3,3,"Reach a 3-day streak"],
      ["On Fire",7,7,"Reach a 7-day streak"],
      ["Consistent",14,14,"Reach a 14-day streak"],
      ["Productivity Master",30,30,"Reach a 30-day streak"],
      ["Legend",100,100,"Reach a 100-day streak"]
    ];
    return achievements.map(([name,requirement,day,description])=>{
      const unlocked=day===1?activeDays>=requirement:longest>=requirement;
      return `<article class="achievement ${unlocked?"unlocked":""}">
        <div class="achievement-icon">${unlocked?"✓":`<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>`}</div>
        <h3>${name}</h3><p>${description}</p>
      </article>`;
    }).join("");
  }
  return {render};
})();
