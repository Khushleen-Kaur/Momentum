window.MomentumNavigation = (() => {
  const titles={dashboard:"Dashboard",tasks:"All Tasks",calendar:"Calendar",analytics:"Analytics",streaks:"Streaks",domains:"Domains",settings:"Settings"};

  function init(){
    window.addEventListener("hashchange",routeFromHash);
    document.querySelectorAll("[data-route]").forEach(link=>link.addEventListener("click",()=>setActive(link.dataset.route)));
  }
  function routeFromHash(){
    const route=(location.hash||"#dashboard").slice(1);
    navigate(titles[route]?route:"dashboard");
  }
  function navigate(route){
    MomentumState.setRoute(route);
    setActive(route);
    document.getElementById("pageTitle").textContent=titles[route];
    if(route==="dashboard") MomentumDashboard.render();
    if(route==="tasks") MomentumFilters.renderTasksView();
    if(route==="calendar") MomentumCalendar.render();
    if(route==="analytics") MomentumAnalytics.render();
    if(route==="streaks") MomentumStreaks.render();
    if(route==="domains") MomentumDomains.render();
    if(route==="settings") MomentumSettings.render();
    const container=document.getElementById("viewContainer");
    container.classList.remove("view-enter");void container.offsetWidth;container.classList.add("view-enter");
  }
  function setActive(route){
    document.querySelectorAll("[data-route]").forEach(link=>link.classList.toggle("active",link.dataset.route===route));
  }
  return {init,navigate,routeFromHash};
})();
