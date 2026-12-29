window.MomentumApp = (() => {
  function init(){
    const data=MomentumState.getData();
    document.getElementById("headerDate").textContent=new Intl.DateTimeFormat(undefined,{weekday:"long",month:"long",day:"numeric"}).format(new Date());
    MomentumSettings.applyTheme();
    MomentumSettings.applySidebar(Boolean(data.settings.sidebarCollapsed));
    renderSidebarStreak();
    MomentumNavigation.init();
    MomentumTasks.bindCardActions(document.getElementById("viewContainer"));

    document.getElementById("addTaskButton").addEventListener("click",()=>MomentumTasks.openTaskModal());
    document.getElementById("sidebarCollapse").addEventListener("click",()=>{
      const collapsed=!document.body.classList.contains("sidebar-collapsed");
      MomentumSettings.applySidebar(collapsed);
      data.settings.sidebarCollapsed=collapsed;
      MomentumState.save();
    });
    document.getElementById("menuButton").addEventListener("click",()=>document.body.classList.add("mobile-nav-open"));
    document.getElementById("sidebarBackdrop").addEventListener("click",()=>document.body.classList.remove("mobile-nav-open"));
    document.querySelectorAll("[data-theme-toggle],#themeToggle").forEach(button=>button.addEventListener("click",toggleTheme));
    document.addEventListener("keydown",event=>{
      if(["INPUT","TEXTAREA","SELECT"].includes(document.activeElement?.tagName))return;
      if(event.key.toLowerCase()==="n"){event.preventDefault();MomentumTasks.openTaskModal();}
      if(event.key==="/"){event.preventDefault();const search=document.getElementById("taskSearch");if(search){search.focus();}else{window.location.hash="#tasks";setTimeout(()=>document.getElementById("taskSearch")?.focus(),60);}}
    });
    MomentumNavigation.routeFromHash();
  }
  function render(){
    renderSidebarStreak();
    MomentumNavigation.navigate(MomentumState.getRoute());
  }
  function renderSidebarStreak(){
    const streak=MomentumTasks.currentStreak();
    document.getElementById("sidebarStreak").innerHTML=`<div class="streak-mini"><span class="streak-mini-icon">🔥</span><div><strong>${streak} Day Streak</strong><span>${streak?"Keep the momentum going!":"Start your first streak!"}</span></div></div>`;
  }
  function toggleTheme(){
    const data=MomentumState.getData();
    const current=data.settings.theme==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):data.settings.theme;
    data.settings.theme=current==="dark"?"light":"dark";
    MomentumState.save();MomentumSettings.applyTheme();
  }
  return {init,render};
})();

document.addEventListener("DOMContentLoaded", MomentumApp.init);
