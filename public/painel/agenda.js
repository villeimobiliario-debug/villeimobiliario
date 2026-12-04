// Agenda: usa visitas e compromissos existentes do CRM, sem duplicar dados.
export const dateKey=value=>{
 const d=value instanceof Date?value:new Date(value);
 if(!Number.isFinite(d.getTime()))return '';
 return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
};
const atDay=key=>new Date(key+'T12:00:00');
export function addDays(key,n){const d=atDay(key);d.setDate(d.getDate()+n);return dateKey(d);}
export function weekStart(key){const d=atDay(key);return addDays(key,-d.getDay());}
export function monthDays(key){const d=atDay(key),first=dateKey(new Date(d.getFullYear(),d.getMonth(),1,12));return Array.from({length:42},(_,i)=>addDays(weekStart(first),i));}
export function shiftMonth(key,n){
 const d=atDay(key),next=new Date(d.getFullYear(),d.getMonth()+n,1,12);
 const last=new Date(next.getFullYear(),next.getMonth()+1,0,12).getDate();
 next.setDate(Math.min(d.getDate(),last));return dateKey(next);
}
const closedStages=new Set(['won','lost']);
export function agendaEvents(data,tenantId){
 const rows=k=>(data[k]||[]).filter(x=>x.tenant_id===tenantId);
 const leads=new Map(rows('leads').map(x=>[x.id,x]));
 const contacts=new Map(rows('contacts').map(x=>[x.id,x]));
 const props=new Map(rows('properties').map(x=>[x.id,x]));
 const events=[];
 const add=(kind,record,when,status,lead=record)=>{
  const day=dateKey(when);if(!day)return;
  const contact=contacts.get(lead.contact_id),property=props.get(lead.property_id);
  events.push({kind,id:record.id,record,lead,day,when,status,contact:contact?.full_name||'Cliente',phone:contact?.phone||'',property:property?.title||'Imóvel não informado',description:kind==='task'?record.description||'Tarefa de atendimento':''});
 };
 for(const v of rows('visits'))if(v.scheduled_at)add('visit',v,v.scheduled_at,v.status);
 for(const l of leads.values())if(!closedStages.has(l.stage)&&l.next_action_at)add('return',l,l.next_action_at,'scheduled');
 for(const t of rows('lead_activities')){const l=leads.get(t.lead_id);if(t.event_kind==='task'&&t.due_at&&l&&!closedStages.has(l.stage)&&['open','done'].includes(t.status))add('task',t,t.due_at,t.status==='done'?'completed':'scheduled',l);}
 return events.sort((a,b)=>Date.parse(a.when)-Date.parse(b.when)||a.id.localeCompare(b.id));
}
const kinds={visit:'Visita',return:'Retorno',task:'Tarefa'};
const states={scheduled:'Pendente',completed:'Concluída',cancelled:'Cancelada'};
const fmtTime=x=>new Date(x).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const fmtDate=key=>atDay(key).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
const monthLabel=key=>atDay(key).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
const fold=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function createAgendaScreen(ctx){
 const {appState,el,openForm,openWhatsApp,whatsappUrl,dateTime,openCrmHistory,crmContext}=ctx;
 const tenantId=appState.tenant.id,today=dateKey(new Date());
 const old=appState.agendaView?.tenantId===tenantId?appState.agendaView:null;
 let mode=old?.mode||'month',selected=old?.selected||today,kind=old?.kind||'',status=old?.status||'',query=old?.query||'';
 const active=()=>appState.tenant?.id===tenantId;
 const btn=(label,cls,fn,title)=>{const b=el('button',cls,label);b.type='button';if(title){b.title=title;b.setAttribute('aria-label',title);}b.addEventListener('click',fn);return b;};
 const newVisit=key=>{if(active())openForm('visits',null,{scheduled_at:key+'T09:00:00'});};
 const page=el('section','agenda-page'),head=el('div','agenda-heading');
 head.append(el('h1','','Agenda de visitas'),btn('+ Nova visita','primary',()=>newVisit(selected)));page.append(head);
 if(appState.feedback){page.append(el('div','notice',appState.feedback));appState.feedback='';}
 const toolbar=el('div','agenda-toolbar'),modes=el('div','agenda-modes');modes.setAttribute('role','group');modes.setAttribute('aria-label','Visualização da agenda');
 const modeButtons=new Map();for(const [key,label] of [['month','Mês'],['week','Semana'],['list','Lista']]){const b=btn(label,'agenda-mode',()=>{mode=key;draw();});modeButtons.set(key,b);modes.append(b);}
 const nav=el('div','agenda-nav'),period=el('strong','agenda-period');period.setAttribute('aria-live','polite');
 const jump=step=>{selected=mode==='week'?addDays(selected,7*step):shiftMonth(selected,step);draw();};
 nav.append(btn('‹','agenda-nav-btn',()=>jump(-1),'Período anterior'),period,btn('›','agenda-nav-btn',()=>jump(1),'Próximo período'),btn('Hoje','secondary',()=>{selected=today;draw();}));
 toolbar.append(nav,modes);page.append(toolbar);
 const filters=el('div','agenda-filters'),search=el('input','search');search.type='search';search.placeholder='Buscar cliente ou imóvel...';search.setAttribute('aria-label','Buscar compromissos');search.value=query;
 const select=(label,opts,value)=>{const n=el('select','agenda-select');n.setAttribute('aria-label',label);for(const [k,t] of opts){const o=el('option','',t);o.value=k;n.append(o);}n.value=value;return n;};
 const category=select('Tipo de compromisso',[['','Todos os compromissos'],['visit','Visitas'],['return','Retornos do CRM'],['task','Tarefas do CRM']],kind);
 const situation=select('Situação',[['','Todas as situações'],['scheduled','Pendentes'],['completed','Concluídos'],['cancelled','Cancelados']],status);
 filters.append(search,category,situation);page.append(filters);
 const metrics=el('div','agenda-metrics'),layout=el('div','agenda-layout'),calendar=el('div','agenda-calendar'),side=el('section','agenda-side');
 layout.append(calendar,side);page.append(metrics,layout);
 const legend=el('div','agenda-legend');for(const [key,label] of Object.entries(kinds)){const item=el('span','agenda-legend-item');item.append(el('i','agenda-dot '+key),el('span','',label));legend.append(item);}legend.append(el('span','helper','Calendário no horário local do dispositivo.'));page.append(legend);
 function openEvent(e){
  if(!active())return;
  if(e.kind==='visit')openForm('visits',e.record);
  else openCrmHistory(crmContext(),e.lead);
 }
 function eventRow(e){
  const row=el('article','agenda-event-row '+e.kind+' '+e.status),copy=el('div','agenda-event-copy');
  const title=btn(kinds[e.kind]+' · '+e.contact,'agenda-event-title',()=>openEvent(e));
  copy.append(title,el('span','',fmtTime(e.when)+' · '+e.property));
  if(e.description)copy.append(el('span','',e.description));
  const state=el('small','agenda-event-state',e.kind==='visit'?({scheduled:'Agendada',completed:'Realizada',cancelled:'Cancelada'})[e.status]||e.status:states[e.status]||e.status);
  copy.append(state);row.append(copy);
  const actions=el('div','agenda-row-actions');actions.append(btn(e.kind==='visit'?'Editar':'Abrir CRM','secondary',()=>openEvent(e)));
  if(e.kind==='visit'&&e.status==='scheduled'&&whatsappUrl(e.phone))actions.append(btn('WhatsApp','secondary agenda-wa',()=>openWhatsApp(e.phone,'Olá, '+e.contact+'! Gostaria de confirmar nossa visita ao imóvel '+e.property+' no dia '+dateTime(e.when)+'.')));
  row.append(actions);return row;
 }
 function draw(){
  if(!active())return;
  appState.agendaView={tenantId,mode,selected,kind,status,query};
  for(const [key,b] of modeButtons){b.classList.toggle('active',mode===key);b.setAttribute('aria-pressed',String(mode===key));}
  const all=agendaEvents(appState.data,tenantId),term=fold(query);
  const filtered=all.filter(e=>(!kind||e.kind===kind)&&(!status||e.status===status)&&(!term||fold([e.contact,e.property,e.description].join(' ')).includes(term)));
  const days=mode==='week'?Array.from({length:7},(_,i)=>addDays(weekStart(selected),i)):monthDays(selected);
  const inPeriod=e=>mode==='week'?days.includes(e.day):e.day.slice(0,7)===selected.slice(0,7);
  const periodEvents=filtered.filter(inPeriod),groups=new Map();
  for(const e of filtered){if(!groups.has(e.day))groups.set(e.day,[]);groups.get(e.day).push(e);}
  period.textContent=mode==='week'?days[0].split('-').slice(1).reverse().join('/')+' – '+days[6].split('-').reverse().join('/'):monthLabel(selected);
  metrics.replaceChildren();for(const [name,n] of [['Visitas',periodEvents.filter(e=>e.kind==='visit').length],['Retornos e tarefas',periodEvents.filter(e=>e.kind!=='visit').length],['Pendentes',periodEvents.filter(e=>e.status==='scheduled').length]]){const c=el('div','agenda-metric');c.append(el('span','',name),el('strong','',String(n)));metrics.append(c);}
  calendar.replaceChildren();side.replaceChildren();layout.classList.toggle('list-mode',mode==='list');side.hidden=mode==='list';
  if(mode==='list'){
   if(!periodEvents.length)calendar.append(el('p','agenda-empty','Nenhum compromisso encontrado neste mês.'));
   else for(const key of [...new Set(periodEvents.map(e=>e.day))]){const group=el('section','agenda-list-group');group.append(el('h3','',fmtDate(key)));for(const e of groups.get(key))group.append(eventRow(e));calendar.append(group);}
   return;
  }
  const grid=el('div','agenda-grid '+(mode==='week'?'agenda-week':'agenda-month'));
  if(mode==='month')for(const label of ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'])grid.append(el('div','agenda-weekday',label));
  for(const key of days){
   const cell=el('div','agenda-cell');
   if(mode==='month'&&key.slice(0,7)!==selected.slice(0,7))cell.classList.add('outside');
   if(key===today)cell.classList.add('today');
   if(key===selected)cell.classList.add('selected');
   const dateButton=btn(mode==='month'?String(atDay(key).getDate()):atDay(key).toLocaleDateString('pt-BR',{weekday:'short',day:'numeric'}),'agenda-date',()=>{selected=key;draw();},'Selecionar '+fmtDate(key));dateButton.setAttribute('aria-pressed',String(key===selected));
   const top=el('div','agenda-cell-head');top.append(dateButton,btn('+','agenda-cell-add',()=>newVisit(key),'Agendar visita em '+fmtDate(key)));cell.append(top);
   const events=groups.get(key)||[],limit=mode==='month'?2:8;
   for(const e of events.slice(0,limit)){
    const event=btn(fmtTime(e.when)+' '+e.contact,'agenda-chip '+e.kind+' '+e.status,()=>openEvent(e),kinds[e.kind]+' · '+e.contact+' · '+fmtTime(e.when));cell.append(event);
   }
   if(events.length>limit)cell.append(btn('+'+(events.length-limit)+' mais','agenda-overflow',()=>{selected=key;draw();}));
   grid.append(cell);
  }
  calendar.append(grid);
  const title=el('div','agenda-side-heading');title.append(el('h2','',fmtDate(selected)),btn('+ Agendar','secondary',()=>newVisit(selected)));side.append(title);
  const daily=groups.get(selected)||[];
  if(!daily.length)side.append(el('p','agenda-empty','Nenhum compromisso neste dia.'));
  else for(const e of daily)side.append(eventRow(e));
 }
 search.addEventListener('input',()=>{query=search.value;draw();});
 category.addEventListener('change',()=>{kind=category.value;draw();});situation.addEventListener('change',()=>{status=situation.value;draw();});
 draw();return page;
}
