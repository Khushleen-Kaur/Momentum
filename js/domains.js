window.MomentumDomains = (() => {
  function render(){
    const data=MomentumState.getData();
    document.getElementById("viewContainer").innerHTML=`
      <div class="domains-toolbar"><div><p>Organize work by area</p></div><button class="primary-button" id="createDomain" type="button"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>Create Domain</button></div>
      <div class="domain-grid">${data.domains.map(domainCard).join("")}</div>`;
    document.getElementById("createDomain").addEventListener("click",()=>openDomainModal());
    document.querySelectorAll(".domain-card").forEach(card=>{
      card.querySelector("[data-action='edit-domain']").addEventListener("click",()=>{
        const domain=data.domains.find(item=>item.id===card.dataset.domainId);
        if(domain) openDomainModal(domain);
      });
      card.querySelector("[data-action='delete-domain']").addEventListener("click",()=>{
        const domain=data.domains.find(item=>item.id===card.dataset.domainId);
        if(domain) deleteDomain(domain);
      });
      card.querySelector("[data-action='view-domain']").addEventListener("click",()=>{
        MomentumState.setFilters({domain:card.dataset.domainId,status:"all",priority:"all",deadline:"all",search:""});
        window.location.hash="#tasks";
      });
    });
  }

  function domainCard(domain){
    const tasks=MomentumState.getData().tasks.filter(task=>task.domainId===domain.id);
    const completed=tasks.filter(task=>task.completed).length;
    const percent=tasks.length?Math.round(completed/tasks.length*100):0;
    return `<article class="domain-card card" data-domain-id="${domain.id}">
      <div class="domain-card-top"><span class="domain-icon" style="--domain-color:${domain.color}">${domainIcon(domain.icon)}</span><div class="domain-actions"><button class="icon-button" type="button" data-action="edit-domain" aria-label="Edit ${MomentumUtils.escape(domain.name)}"><svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button><button class="icon-button" type="button" data-action="delete-domain" aria-label="Delete ${MomentumUtils.escape(domain.name)}"><svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V3h8v3M19 6l-1 15H6L5 6"/></svg></button></div></div>
      <h2>${MomentumUtils.escape(domain.name)}</h2>
      <div class="domain-counts"><span><strong>${tasks.length}</strong> total</span><span><strong>${completed}</strong> completed</span></div>
      <div class="domain-progress"><div class="progress-track"><span style="width:${percent}%"></span></div><strong>${percent}%</strong></div>
      <button class="secondary-button domain-view-button" type="button" data-action="view-domain">View tasks</button>
    </article>`;
  }

  function domainIcon(icon){
    const paths={
      code:"<path d='m8 9-3 3 3 3M16 9l3 3-3 3M14 5l-4 14'/>",
      brackets:"<path d='M8 4H5v16h3M16 4h3v16h-3'/>",
      rocket:"<path d='M14 5c3-2 5-2 5-2s0 2-2 5l-7 7-4-1 1-4Z'/><circle cx='14' cy='8' r='1'/><path d='m6 15-3 3 5-1M11 18l-1 4-3-3'/>",
      school:"<path d='m3 9 9-5 9 5-9 5Z'/><path d='M6 12v5c4 3 8 3 12 0v-5'/>",
      brain:"<path d='M9 4a3 3 0 0 0-3 3v1a3 3 0 0 0-2 5 3 3 0 0 0 3 4 3 3 0 0 0 5-2V7a3 3 0 0 0-3-3ZM15 4a3 3 0 0 1 3 3v1a3 3 0 0 1 2 5 3 3 0 0 1-3 4 3 3 0 0 1-5-2V7a3 3 0 0 1 3-3Z'/>",
      folder:"<path d='M3 7h6l2 2h10v10H3Z'/>",
      person:"<circle cx='12' cy='8' r='4'/><path d='M4 21c1-5 4-7 8-7s7 2 8 7'/>"
    };
    return `<svg viewBox="0 0 24 24">${paths[icon]||paths.folder}</svg>`;
  }

  function openDomainModal(domain=null){
    const icons=["code","brackets","rocket","school","brain","folder","person"];
    MomentumModals.open(`<div class="modal" role="dialog" aria-modal="true" aria-labelledby="domainModalTitle">
      <div class="modal-header"><h2 id="domainModalTitle">${domain?"Edit Domain":"Create Domain"}</h2><button class="icon-button modal-close" type="button" aria-label="Close"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
      <form id="domainForm"><div class="modal-body"><div class="form-grid">
        <div class="form-field full"><label for="domainName">Domain name *</label><input id="domainName" name="name" value="${domain?MomentumUtils.escape(domain.name):""}" maxlength="60" required></div>
        <div class="form-field"><label for="domainColor">Color</label><input id="domainColor" type="color" name="color" value="${domain?.color||"#397D65"}"></div>
        <div class="form-field"><label for="domainIcon">Icon</label><select id="domainIcon" name="icon">${icons.map(icon=>`<option value="${icon}" ${domain?.icon===icon?"selected":""}>${icon}</option>`).join("")}</select></div>
      </div></div><div class="modal-footer"><button class="secondary-button modal-close" type="button">Cancel</button><button class="primary-button" type="submit">${domain?"Update Domain":"Create Domain"}</button></div></form>
    </div>`,{focusSelector:"#domainName"});
    document.getElementById("domainForm").addEventListener("submit",event=>{
      event.preventDefault();
      const form=new FormData(event.currentTarget);
      const name=String(form.get("name")||"").trim();
      if(!name){document.getElementById("domainName").classList.add("invalid");return;}
      if(domain){
        Object.assign(domain,{name,color:String(form.get("color")),icon:String(form.get("icon"))});
        MomentumNotifications.show("Domain updated.");
      }else{
        MomentumState.getData().domains.push({id:MomentumUtils.uid("domain"),name,color:String(form.get("color")),icon:String(form.get("icon"))});
        MomentumNotifications.show("Domain created.");
      }
      MomentumState.save();MomentumModals.close();MomentumApp.render();
    });
  }

  async function deleteDomain(domain){
    const tasks=MomentumState.getData().tasks.filter(task=>task.domainId===domain.id);
    if(tasks.length){
      const choices=MomentumState.getData().domains.filter(item=>item.id!==domain.id);
      if(!choices.length){MomentumNotifications.show("Create another domain before deleting this one.","error");return;}
      const options=choices.map(item=>`<option value="${item.id}">${MomentumUtils.escape(item.name)}</option>`).join("");
      MomentumModals.open(`<div class="modal" role="dialog" aria-modal="true"><div class="modal-header"><h2>Reassign domain tasks</h2><button class="icon-button modal-close" type="button" aria-label="Close"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><div class="modal-body"><p>Deleting “${MomentumUtils.escape(domain.name)}” will move its ${tasks.length} assigned task${tasks.length===1?"":"s"} to the domain you select below.</p><div class="form-field"><label for="reassignDomain">Move tasks to</label><select id="reassignDomain">${options}</select></div></div><div class="modal-footer"><button class="secondary-button modal-close" type="button">Cancel</button><button class="primary-button" id="confirmReassign" type="button">Reassign & Delete</button></div></div>`);
      document.getElementById("confirmReassign").addEventListener("click",()=>{
        const target=document.getElementById("reassignDomain").value;
        tasks.forEach(task=>task.domainId=target);
        deleteDomainRecord(domain);
        MomentumModals.close();MomentumApp.render();
      });
      return;
    }
    const approved=await MomentumModals.confirm("Delete domain?",`“${domain.name}” will be removed.`,"Delete",true);
    if(approved){deleteDomainRecord(domain);MomentumApp.render();}
  }

  function deleteDomainRecord(domain){
    const data=MomentumState.getData();
    data.domains=data.domains.filter(item=>item.id!==domain.id);
    if(data.settings.defaultDomainId===domain.id) data.settings.defaultDomainId=data.domains[0]?.id||"";
    MomentumState.save();MomentumNotifications.show("Domain deleted.");
  }
  return {render};
})();
