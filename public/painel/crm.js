// CRM VILLE: funil, histórico e tarefas com isolamento por imobiliária.
const STAGES=[['new','Novo'],['contacted','Em contato'],['visit','Visita'],['proposal','Proposta'],['won','Concluído'],['lost','Perdido']];
const LABEL=Object.fromEntries(STAGES);
const when=date=>date?new Date(date).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'—';
const overdue=(lead,activities)=>!['won','lost'].includes(lead.stage)&&(
 (lead.next_action_at&&Date.parse(lead.next_action_at)<Date.now())||
 activities.some(a=>a.lead_id===lead.id&&a.event_kind==='task'&&a.status==='open'&&Date.parse(a.due_at)<Date.now()));
export function crmPending(data){
 const active=new Set(data.leads.filter(l=>!['won','lost'].includes(l.stage)).map(l=>l.id));
 return data.lead_activities.filter(a=>a.event_kind==='task'&&a.status==='open'&&active.has(a.lead_id));
}
const makeBtn=(ctx,label,onClick,style='secondary')=>{
 const b=ctx.el('button',style,label);b.type='button';b.addEventListener('click',onClick);return b;
};
const agentName=(ctx,id)=>id?
 (ctx.appState.data.staff.find(s=>s.user_id===id)?.email||
 (id===ctx.appState.user.id?ctx.appState.user.email:'Outro profissional')):'Não atribuído';
function history(ctx,lead){
 const {el,appState,mutate,reloadData,renderSection}=ctx;
 const overlay=el('div','overlay'),dialog=el('div','dialog crm-detail');
 dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
 const header=el('header');const title=el('div');
 const heading=el('h2','','Atendimento: '+ctx.contactName(lead.contact_id));
 heading.id='crm-history-title';dialog.setAttribute('aria-labelledby',heading.id);
 title.append(heading,el('p','helper',agentName(ctx,lead.assigned_to)));
 const close=makeBtn(ctx,'×',()=>overlay.remove(),'close');close.setAttribute('aria-label','Fechar');
 header.append(title,close);dialog.append(header);
 const edit=makeBtn(ctx,'Editar oportunidade',()=>{overlay.remove();ctx.openForm('leads',lead);});
 dialog.append(edit);
 const timeline=el('section','crm-timeline');
 timeline.append(el('h3','','Histórico e tarefas'));
 const entries=appState.data.lead_activities.filter(x=>x.lead_id===lead.id)
  .sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
 if(!entries.length)timeline.append(el('p','helper','Nenhum evento registrado desde a ativação do histórico.'));
 for(const a of entries){
  const item=el('article','crm-event');
  const row=el('div','crm-event-heading');
  const labels={created:'Criação',stage:'Mudança de etapa',assigned:'Atribuição',note:'Anotação',task:'Tarefa'};
  row.append(el('strong','',labels[a.event_kind]||'Atividade'),el('small','',when(a.created_at)));
  item.append(row,el('p','',a.description));
  if(a.event_kind==='task'){
   const pending=a.status==='open',actions=el('div','crm-event-actions');
   actions.append(el('span',pending&&Date.parse(a.due_at)<Date.now()?'crm-overdue':'',
    (pending?'Pendente':'Concluída')+' · '+when(a.due_at)));
   if(pending)actions.append(makeBtn(ctx,'Concluir',async()=>{
    try{
     await mutate('lead_activities',{status:'done'},a.id);
     await reloadData();overlay.remove();renderSection();history(ctx,lead);
    }catch(error){window.alert(error.message);}
   }));
   item.append(actions);
  }
  timeline.append(item);
 }
 dialog.append(timeline);
 const form=el('form','crm-log-form');
 form.append(el('h3','','Registrar atendimento'));
 const kind=el('select');
 for(const [val,name] of [['note','Anotação'],['task','Tarefa com prazo']]){
  const option=el('option','',name);option.value=val;kind.append(option);
 }
 kind.setAttribute('aria-label','Tipo de registro');
 const description=el('textarea');description.placeholder='Descreva o contato ou a tarefa';description.required=true;description.maxLength=2000;description.rows=3;
 const due=el('input');due.type='datetime-local';
 const dueRow=el('label','crm-due-field');dueRow.append(el('span','','Prazo da tarefa'),due);dueRow.hidden=true;
 kind.addEventListener('change',()=>{dueRow.hidden=kind.value!=='task';due.required=kind.value==='task';});
 const status=el('p','crm-form-status');status.setAttribute('role','status');
 const save=el('button','primary','Registrar');save.type='submit';
 form.append(kind,description,dueRow,status,save);
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(save.disabled)return;
  save.disabled=true;
  try{
   await mutate('lead_activities',{
    lead_id:lead.id,event_kind:kind.value,
    description:description.value.trim(),created_by:appState.user.id,
    due_at:kind.value==='task'?new Date(due.value).toISOString():null
   });
   await reloadData();overlay.remove();renderSection();history(ctx,lead);
  }catch(error){status.textContent=error.message;save.disabled=false;}
 });
 dialog.append(form);overlay.append(dialog);document.body.append(overlay);
 overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.remove();});
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape')overlay.remove();});
 close.focus();
}
export function createCrmScreen(ctx){
 const {el,appState,sectionHeading,contactName,propertyName}=ctx;
 const data=appState.data,content=el('div','crm-page');
 content.append(sectionHeading('CRM de interessados','Funil de atendimento e tarefas de acompanhamento.',()=>ctx.openForm('leads')));
 if(appState.feedback){content.append(el('div','notice',appState.feedback));appState.feedback='';}
 const active=data.leads.filter(l=>!['won','lost'].includes(l.stage));
 const cards=el('div','crm-stats');
 for(const [label,value] of [
  ['Oportunidades ativas',active.length],
  ['Retornos atrasados',active.filter(l=>overdue(l,data.lead_activities)).length],
  ['Tarefas abertas',crmPending(data).length]
 ]){
  const box=el('div','crm-stat');box.append(el('small','',label),el('strong','',String(value)));cards.append(box);
 }
 content.append(cards);
 const toolbar=el('div','crm-toolbar');
 const search=el('input','search');search.type='search';search.placeholder='Pesquisar cliente ou imóvel...';search.setAttribute('aria-label','Pesquisar interessados');
 const filter=el('select');filter.setAttribute('aria-label','Filtrar funil');
 for(const [key,label] of [['all','Todas'],['mine','Minhas'],['overdue','Atrasadas'],['unassigned','Sem responsável']]){
  const option=el('option','',label);option.value=key;filter.append(option);
 }
 toolbar.append(search,filter,makeBtn(ctx,'Atualizar',async()=>{
  try{await ctx.reloadData();ctx.renderSection();}catch(error){appState.feedback=error.message;ctx.renderSection();}
 }));
 if(['owner','manager'].includes(appState.member.role)){
  const routing=el('label','crm-routing'),toggle=el('input');toggle.type='checkbox';
  toggle.checked=Boolean(data.lead_routing?.enabled);
  routing.append(toggle,el('span','','Distribuir leads do site entre corretores'));
  toggle.addEventListener('change',async()=>{
   toggle.disabled=true;
   try{
    const saved=await ctx.request('/rest/v1/lead_routing_settings?on_conflict=tenant_id',{
     method:'POST',prefer:'resolution=merge-duplicates,return=representation',
     data:{tenant_id:appState.tenant.id,enabled:toggle.checked,updated_at:new Date().toISOString(),updated_by:appState.user.id}
    });
    if(!Array.isArray(saved)||saved.length!==1)throw Error('A configuração não foi salva.');
    data.lead_routing=saved[0];
    appState.feedback=toggle.checked?'Distribuição automática ativada para novos leads do site.':'Distribuição automática desativada.';
    ctx.renderSection();
   }catch(error){toggle.checked=!toggle.checked;window.alert(error.message);}
   finally{toggle.disabled=false;}
  });
  toolbar.append(routing);
 }
 content.append(toolbar);
 const board=el('div','crm-kanban');board.setAttribute('aria-label','Funil CRM');
 const move=(lead,stage)=>{
  if(lead.stage===stage)return;
  ctx.asyncOperation(()=>ctx.mutate('leads',{stage},lead.id),'Oportunidade movida para '+LABEL[stage]+'.');
 };
 const draw=()=>{
  board.replaceChildren();
  const term=search.value.trim().toLocaleLowerCase('pt-BR');
  const matched=data.leads.filter(lead=>{
   const hay=(contactName(lead.contact_id)+' '+propertyName(lead.property_id)+' '+(lead.notes||'')).toLocaleLowerCase('pt-BR');
   return (!term||hay.includes(term))&&
    (filter.value!=='mine'||lead.assigned_to===appState.user.id)&&
    (filter.value!=='overdue'||overdue(lead,data.lead_activities))&&
    (filter.value!=='unassigned'||!lead.assigned_to);
  });
  for(const [stage,title] of STAGES){
   const column=el('section','crm-column');
   const entries=matched.filter(l=>l.stage===stage);
   const head=el('header','crm-column-heading');
   head.append(el('h3','',title),el('span','',String(entries.length)));column.append(head);
   if(!entries.length)column.append(el('p','crm-column-empty','Nenhum interessado nesta etapa.'));
   for(const lead of entries){
    const card=el('article','crm-card');
    card.draggable=true;
    const info=el('div','crm-card-heading');
    info.append(el('strong','',contactName(lead.contact_id)));
    if(lead.priority==='high')info.append(el('small','crm-priority','Alta'));
    card.append(info,el('p','',propertyName(lead.property_id)),el('small','crm-agent',agentName(ctx,lead.assigned_to)));
    if(lead.next_action_at)card.append(el('small',overdue(lead,data.lead_activities)?'crm-overdue':'crm-followup',
     'Retorno: '+when(lead.next_action_at)));
    const actions=el('div','crm-card-actions'),stageSelect=el('select');
    stageSelect.setAttribute('aria-label','Alterar etapa do cliente '+contactName(lead.contact_id));
    for(const [value,name] of STAGES){
     const option=el('option','',name);option.value=value;option.selected=value===stage;stageSelect.append(option);
    }
    stageSelect.addEventListener('change',()=>move(lead,stageSelect.value));
    actions.append(makeBtn(ctx,'Histórico',()=>history(ctx,lead)),stageSelect);
    card.append(actions);
    card.addEventListener('dragstart',e=>{e.dataTransfer?.setData('text/plain',lead.id);});
    column.append(card);
   }
   column.addEventListener('dragover',e=>{e.preventDefault();column.classList.add('over');});
   column.addEventListener('dragleave',()=>column.classList.remove('over'));
   column.addEventListener('drop',e=>{
    e.preventDefault();column.classList.remove('over');
    const id=e.dataTransfer?.getData('text/plain'),lead=data.leads.find(l=>l.id===id);
    if(lead)move(lead,stage);
   });
   board.append(column);
  }
 };
 search.addEventListener('input',draw);filter.addEventListener('change',draw);draw();
 content.append(board,el('p','helper','Arraste entre as etapas ou utilize o seletor em cada cartão, inclusive no celular.'));
 return content;
}

export {history as openCrmHistory};
