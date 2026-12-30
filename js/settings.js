window.MomentumSettings = (() => {
  let systemThemeListenerBound = false;
  const COLOR_THEMES = [
    { id:"peach", name:"Peach & Terracotta", colors:["#C57859","#F2B8A0","#FFF3E9","#794737","#E6B65D"] },
    { id:"ocean", name:"Ocean Blue", colors:["#4D85C5","#A9C9EF","#EFF5FC","#24476E","#F4C77B"] },
    { id:"lavender", name:"Lavender Dream", colors:["#8771B5","#C8B9E8","#F5F1FA","#51436D","#F4C77B"] },
    { id:"rose", name:"Rose & Blush", colors:["#B96D87","#E9B8C8","#FFF5F7","#684052","#C5A46D"] }
  ];

  function render(){
    const settings=MomentumState.getData().settings;
    document.getElementById("viewContainer").innerHTML=`
      <div class="settings-view">
        <section class="settings-section card"><h2>Color Theme</h2>
          <div class="color-theme-grid" role="group" aria-label="Color themes">
            ${COLOR_THEMES.map(theme=>`<button class="color-theme-option ${settings.colorTheme===theme.id?"selected":""}" type="button" data-color-theme-choice="${theme.id}" aria-pressed="${settings.colorTheme===theme.id}" aria-label="${theme.name}">
              <span class="color-theme-swatches" aria-hidden="true">${theme.colors.map(color=>`<i style="--swatch-color:${color}"></i>`).join("")}</span>
              <span class="color-theme-name">${MomentumUtils.escape(theme.name)}</span>
              <span class="color-theme-check" aria-hidden="true">&#10003;</span>
            </button>`).join("")}
          </div>
        </section>
        <section class="settings-section card"><h2>Appearance</h2>
          <div class="settings-grid">
            <div class="form-field"><label for="appearanceMode">Appearance mode</label><select id="appearanceMode">
              <option value="light" ${settings.theme==="light"?"selected":""}>Light</option>
              <option value="dark" ${settings.theme==="dark"?"selected":""}>Dark</option>
              <option value="system" ${settings.theme==="system"?"selected":""}>System</option>
            </select></div>
          </div>
        </section>
        <section class="settings-section card"><h2>Preferences</h2>
          <div class="settings-grid">
            <div class="form-field"><label for="startWeek">Start of week</label><select id="startWeek"><option value="monday" ${settings.startOfWeek==="monday"?"selected":""}>Monday</option><option value="sunday" ${settings.startOfWeek==="sunday"?"selected":""}>Sunday</option></select></div>
            <div class="form-field"><label for="defaultPriority">Default task priority</label><select id="defaultPriority">${["High","Medium","Low"].map(priority=>`<option ${settings.defaultPriority===priority?"selected":""}>${priority}</option>`).join("")}</select></div>
            <div class="form-field"><label for="defaultDomain">Default domain</label><select id="defaultDomain">${MomentumState.getData().domains.map(domain=>`<option value="${domain.id}" ${settings.defaultDomainId===domain.id?"selected":""}>${MomentumUtils.escape(domain.name)}</option>`).join("")}</select></div>
            <div class="form-field"><label for="sidebarPreference">Sidebar</label><select id="sidebarPreference"><option value="expanded" ${!settings.sidebarCollapsed?"selected":""}>Expanded</option><option value="collapsed" ${settings.sidebarCollapsed?"selected":""}>Collapsed</option></select></div>
          </div>
        </section>
        <section class="settings-section card"><h2>Manage Domains</h2>
          <p class="settings-description">Create, rename, and organize task domains. Existing task assignments stay with their domain unless you choose a new one when deleting it.</p>
          <div class="settings-domain-list">${MomentumState.getData().domains.map(domain=>`<span class="settings-domain"><i style="--domain-color:${MomentumUtils.escape(domain.color)}"></i>${MomentumUtils.escape(domain.name)}</span>`).join("")}</div>
          <button class="secondary-button" id="openDomainManager" type="button">Open domain manager</button>
        </section>
        <section class="settings-section card"><h2>Data management</h2><div class="data-actions">
          <button class="secondary-button" id="exportData" type="button">Export JSON</button>
          <button class="secondary-button" id="importData" type="button">Import JSON</button>
          <input type="file" id="importFile" accept="application/json,.json" hidden>
          <button class="danger-button" id="clearData" type="button">Clear all data</button>
        </div></section>
      </div>`;
    bind();
  }

  function bind(){
    document.getElementById("appearanceMode").addEventListener("change",event=>{
      MomentumState.getData().settings.theme=event.target.value;
      MomentumState.save();
      applyTheme();
    });
    document.getElementById("startWeek").addEventListener("change",event=>{MomentumState.getData().settings.startOfWeek=event.target.value;MomentumState.save();});
    document.getElementById("defaultPriority").addEventListener("change",event=>{MomentumState.getData().settings.defaultPriority=event.target.value;MomentumState.save();});
    document.getElementById("defaultDomain").addEventListener("change",event=>{MomentumState.getData().settings.defaultDomainId=event.target.value;MomentumState.save();});
    document.getElementById("sidebarPreference").addEventListener("change",event=>{
      const collapsed=event.target.value==="collapsed";MomentumState.getData().settings.sidebarCollapsed=collapsed;MomentumState.save();applySidebar(collapsed);
    });
    document.getElementById("openDomainManager").addEventListener("click",()=>{window.location.hash="#domains";});
    document.querySelectorAll("[data-color-theme-choice]").forEach(button=>button.addEventListener("click",()=>applyColorTheme(button.dataset.colorThemeChoice)));
    document.getElementById("exportData").addEventListener("click",()=>{
      const blob=new Blob([JSON.stringify(MomentumState.getData(),null,2)],{type:"application/json"});
      const url=URL.createObjectURL(blob), link=document.createElement("a");
      link.href=url;link.download=`momentum-data-${MomentumUtils.localDate()}.json`;link.click();URL.revokeObjectURL(url);
      MomentumNotifications.show("Data exported successfully.");
    });
    document.getElementById("importData").addEventListener("click",()=>document.getElementById("importFile").click());
    document.getElementById("importFile").addEventListener("change",async event=>{
      const file=event.target.files[0];if(!file)return;
      try{
        const parsed=JSON.parse(await file.text());
        if(!Array.isArray(parsed.tasks)||!Array.isArray(parsed.domains))throw new Error("Invalid Momentum data");
        const approved=await MomentumModals.confirm("Import data?","Imported JSON will replace all current tasks and domains.","Import",true);
        if(approved){MomentumState.replace(parsed);MomentumNotifications.show("Data imported successfully.");MomentumApp.render();}
      }catch(error){MomentumNotifications.show("Invalid JSON or Momentum data.","error");}
      event.target.value="";
    });
    document.getElementById("clearData").addEventListener("click",async()=>{
      const approved=await MomentumModals.confirm("Clear all data?","This removes tasks, domains, streak activity, and preferences.","Clear everything",true);
      if(approved){MomentumState.replace(MomentumStorage.defaults());applyTheme();applySidebar(false);MomentumApp.render();MomentumNotifications.show("All data cleared.");}
    });
  }

  function applyTheme(){
    const setting=MomentumState.getData().settings.theme;
    const dark=setting==="dark"||(setting==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme=dark?"dark":"light";
    document.documentElement.dataset.colorTheme=MomentumState.getData().settings.colorTheme;
    if(!systemThemeListenerBound){
      const systemThemeQuery=matchMedia("(prefers-color-scheme: dark)");
      const updateSystemTheme=()=>{if(MomentumState.getData().settings.theme==="system")applyTheme();};
      if(systemThemeQuery.addEventListener)systemThemeQuery.addEventListener("change",updateSystemTheme);
      else systemThemeQuery.addListener(updateSystemTheme);
      systemThemeListenerBound=true;
    }
  }
  function applyColorTheme(colorTheme){
    if(!COLOR_THEMES.some(theme=>theme.id===colorTheme)){
      console.error("Could not apply unknown Momentum color theme:",colorTheme);
      return;
    }
    MomentumState.getData().settings.colorTheme=colorTheme;
    MomentumState.save();
    document.documentElement.dataset.colorTheme=colorTheme;
    document.querySelectorAll("[data-color-theme-choice]").forEach(button=>{
      const selected=button.dataset.colorThemeChoice===colorTheme;
      button.classList.toggle("selected",selected);
      button.setAttribute("aria-pressed",String(selected));
    });
  }
  function applySidebar(collapsed){
    document.body.classList.toggle("sidebar-collapsed",collapsed);
  }
  return {render,applyTheme,applySidebar};
})();
