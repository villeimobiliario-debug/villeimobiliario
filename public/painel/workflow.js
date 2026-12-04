// VILLE • Central diária e WhatsApp sem envio automático ou provedor pago.
const localDay=date=>{
 const d=new Date(date);
 return Number.isNaN(d.getTime())?'':d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
};
const shortDate=timestamp=>new Date(timestamp).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
export function whatsappUrl(phone,message=''){
 const number=String(phone||'').replace(/\D/g,'');
 if(!/^\d{10,15}$/.test(number))return '';
 const to=(number.length===10||number.length===11)?'55'+number:number;
 if(!/^\d{12,15}$/.test(to))return '';
 return 'https://wa.me/'+to+'?text='+encodeURIComponent(message);
}
export function openWhatsApp(phone,message=''){
 const url=whatsappUrl(phone,message);if(!url)return false;
 window.open(url,'_blank','noopener,noreferrer');return true;
}
export function dailySummary(data,now=new Date(),isManager=true){
 const day=localDay(now),end=new Date(now);end.setHours(23,59,59,999);
 const limit=new Date(now);limit.setHours(0,0,0,0);limit.setDate(limit.getDate()+7);
 const todayLeads=data.leads.filter(x=>localDay(x.created_at)===day);
 const active=data.leads.filter(x=>!['won','lost'].includes(x.stage));
 const nextActions=active.filter(x=>x.next_action_at&&Date.parse(x.next_action_at)<=end.getTime());
 const activeIds=new Set(active.map(x=>x.id));
 const tasks=(data.lead_activities||[]).filter(a=>a.event_kind==='task'&&a.status==='open'&&
  activeIds.has(a.lead_id)&&a.due_at&&Date.parse(a.due_at)<=end.getTime());
 const visitsToday=data.visits.filter(v=>v.status==='scheduled'&&localDay(v.scheduled_at)===day);
 const charges=isManager?data.rent_charges.filter(c=>c.status==='open'&&c.due_on<=localDay(limit)):[];
 return {todayLeads,nextActions,tasks,visitsToday,charges};
}
const button=(ctx,text,fn)=>{
 const b=ctx.el('button','day-action',text);
 b.type='button';b.addEventListener('click',fn);return b;
};
export function createDayCenter(ctx){
 const {el,appState,contactName,propertyName}=ctx;
 const manager=['owner','manager'].includes(appState.member.role);
 const summary=dailySummary(appState.data,new Date(),manager);
 const section=el('section','day-center');
 const head=el('div','day-center-title');
 head.append(el('span','eyebrow','MINHA ROTINA'),
  el('h2','','O que precisa da sua atenção hoje'),
  el('p','','Ações rápidas a partir dos registros reais da imobiliária.'));
 section.append(head);
 const metrics=el('div','day-metrics');
 const entries=[
  ['Novos interessados',summary.todayLeads.length,()=>ctx.switchTo('leads')],
  ['Retornos e tarefas até hoje',summary.nextActions.length+summary.tasks.length,()=>ctx.switchTo('leads')],
  ['Visitas de hoje',summary.visitsToday.length,()=>ctx.switchTo('visits')]
 ];
 if(manager)entries.push(['Aluguéis pendentes até 7 dias',summary.charges.length,()=>ctx.switchTo('rentals')]);
 for(const [label,count,open] of entries){
  const card=button(ctx,'',open);card.classList.add('day-metric');
  card.append(el('strong','',String(count)),el('span','',label));metrics.append(card);
 }
 section.append(metrics);
 const tasks=el('div','day-action-list');
 tasks.append(el('h3','','Próximas ações'));
 const items=[];
 for(const task of summary.tasks){
  const lead=appState.data.leads.find(l=>l.id===task.lead_id);
  if(!lead)continue;
  items.push({priority:Date.parse(task.due_at),sort:0,
   title:'Tarefa: '+contactName(lead.contact_id),subtitle:task.description+' · '+shortDate(task.due_at),
   label:'Abrir atendimento',fn:()=>ctx.openCrmHistory(ctx.crmContext(),lead)});
 }
 for(const lead of summary.nextActions)items.push({
  priority:Date.parse(lead.next_action_at),sort:1,
  title:'Retorno: '+contactName(lead.contact_id),
  subtitle:propertyName(lead.property_id)+' · '+shortDate(lead.next_action_at),
  label:'Abrir atendimento',fn:()=>ctx.openCrmHistory(ctx.crmContext(),lead)
 });
 for(const visit of summary.visitsToday)items.push({
  priority:Date.parse(visit.scheduled_at),sort:2,
  title:'Visita: '+contactName(visit.contact_id),
  subtitle:propertyName(visit.property_id)+' · '+shortDate(visit.scheduled_at),
  label:'Ver visita',fn:()=>ctx.openForm('visits',visit)
 });
 for(const lead of summary.todayLeads.filter(x=>x.stage==='new'))items.push({
  priority:Date.parse(lead.created_at),sort:3,
  title:'Novo interessado: '+contactName(lead.contact_id),
  subtitle:propertyName(lead.property_id)+' · '+(lead.assigned_to?'Responsável definido':'Ainda sem responsável'),
  label:'Atender',fn:()=>ctx.openCrmHistory(ctx.crmContext(),lead)
 });
 if(manager)for(const charge of summary.charges){
  const contract=appState.data.rental_contracts.find(x=>x.id===charge.contract_id);
  items.push({priority:Date.parse(charge.due_on+'T12:00:00'),sort:4,
   title:'Aluguel: '+propertyName(contract?.property_id),
   subtitle:'Vencimento em '+charge.due_on.split('-').reverse().join('/')+
     ' · '+new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(charge.amount_cents||0)/100),
   label:'Ver cobranças',fn:()=>ctx.switchTo('rentals')
  });
 }
 items.sort((a,b)=>a.sort-b.sort||a.priority-b.priority);
 if(!items.length)tasks.append(el('p','day-empty','Nenhuma ação urgente. Novos atendimentos e visitas aparecerão aqui.'));
 else for(const item of items.slice(0,8)){
  const row=el('div','day-task'),copy=el('div','day-task-text');
  copy.append(el('strong','',item.title),el('small','',item.subtitle));
  row.append(copy,button(ctx,item.label,item.fn));tasks.append(row);
 }
 section.append(tasks);
 return section;
}
