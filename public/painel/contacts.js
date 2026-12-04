// Contatos: lista contextual e ficha vinculada aos registros já autorizados pela RLS.
export const contactKinds={lead:'Interessado',owner:'Proprietário',tenant:'Locatário',buyer:'Comprador',other:'Outro'};
const fold=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const digits=x=>String(x??'').replace(/\D/g,'');
export function filterContacts(rows,{query='',kind='',archived=false}={}){
 const q=fold(query),phone=digits(query);
 return rows.filter(c=>Boolean(c.archived)===archived&&(!kind||c.kind===kind)&&(!q||[c.full_name,c.phone,c.email].some(v=>fold(v).includes(q))||(phone.length>=3&&digits(c.phone).includes(phone)))).sort((a,b)=>String(a.full_name).localeCompare(String(b.full_name),'pt-BR'));
}
export function contactRelations(data,contact,tenantId,role){
 const rows=key=>(data[key]||[]).filter(x=>x.tenant_id===tenantId);
 const manager=['owner','manager'].includes(role),id=contact.id;
 const leads=rows('leads').filter(x=>x.contact_id===id),visits=rows('visits').filter(x=>x.contact_id===id),sales=rows('property_sales').filter(x=>x.buyer_contact_id===id);
 const contracts=manager?rows('rental_contracts').filter(x=>x.tenant_contact_id===id||x.owner_contact_id===id):[];
 const ownerContracts=contracts.filter(x=>x.owner_contact_id===id);
 const direct=rows('properties').filter(x=>x.owner_contact_id===id);
 const ownerIds=new Set([...direct.map(x=>x.id),...ownerContracts.map(x=>x.property_id)]);
 const properties=rows('properties').filter(x=>ownerIds.has(x.id));
 const contractIds=new Set(contracts.map(x=>x.id)),leadIds=new Set(leads.map(x=>x.id));
 const charges=manager?rows('rent_charges').filter(x=>contractIds.has(x.contract_id)):[];
 const payouts=manager?rows('owner_payouts').filter(x=>x.owner_contact_id===id):[];
 const docs=manager?rows('documents').filter(x=>x.contact_id===id):[];
 const activities=rows('lead_activities').filter(x=>leadIds.has(x.lead_id));
 const profile=rows('contact_search_profiles').find(x=>x.contact_id===id);
 return {leads,visits,sales,contracts,properties,direct,charges,payouts,docs,activities,profile};
}
export function createContactsScreen(ctx){
 const {appState,el,day,dateTime,money,types,statuses,openForm,openImportWizard,mutate,reloadData,renderSection,profileContext,editContactProfile,showContactMatches,whatsappUrl,openWhatsApp,openDocument}=ctx;
 const tenantId=appState.tenant.id,role=appState.member.role,manager=['owner','manager'].includes(role);
 const active=()=>appState.tenant?.id===tenantId&&appState.member?.role===role;
 const contacts=()=>appState.data.contacts.filter(c=>c.tenant_id===tenantId);
 const relation=c=>contactRelations(appState.data,c,tenantId,role);
 const propName=id=>appState.data.properties.find(x=>x.id===id&&x.tenant_id===tenantId)?.title||'Imóvel';
 const btn=(label,cls,fn,title)=>{const b=el('button',cls,label);b.type='button';if(title){b.title=title;b.setAttribute('aria-label',title);}b.addEventListener('click',fn);return b;};
 const icons={edit:'<path d="m14 5 5 5M4 20l4-1L20 7l-4-4L4 15z"/>',chat:'<path d="M20 11a8 8 0 0 1-12 7l-5 2 1.5-5A8 8 0 1 1 20 11z"/><path d="M8 7c-.8.7.2 3.8 2.5 5.5S15 15 16 13l-2-1-1 1c-1.5-.5-2.5-1.5-3-3l1-1-1-2z"/>'};
 function iconButton(key,label,action){const b=btn('','contact-icon '+key,action,label);b.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>';return b;}
 const page=el('section','contacts-page'),header=el('div','contacts-heading');
 header.append(el('h1','','Clientes e proprietários'),btn('+ Novo cliente','primary',()=>openForm('contacts')));page.append(header);
 if(appState.feedback){page.append(el('div','notice',appState.feedback));appState.feedback='';}
 const metrics=el('div','contact-metrics');page.append(metrics);
 const tools=el('div','contacts-tools'),search=el('input','search');search.type='search';search.placeholder='Buscar nome, telefone ou e-mail...';search.setAttribute('aria-label','Buscar contatos');
 const more=el('details','contact-menu'),summary=el('summary','secondary','Mais opções');more.append(summary);
 const menuItems=el('div','contact-menu-items');
 menuItems.append(btn('Importar planilha','',()=>{more.open=false;openImportWizard({el,appState,mutate,reloadData,renderSection},'contacts');}),btn('Atualizar lista','',async()=>{more.open=false;try{await reloadData();renderSection();}catch(e){window.alert(e.message);}}));
 more.append(menuItems);tools.append(search,more);page.append(tools);
 const filters=el('div','contact-filters'),list=el('div','contact-list'),count=el('p','contact-count'),pager=el('div','contact-pager');
 page.append(filters,count,list,pager);
 let kind='',archived=false,number=0;
 const choice=(key,archive=false)=>{kind=key;archived=archive;number=0;draw();};
 const chat=c=>openWhatsApp(c.phone,'Olá, '+c.full_name+'! Tudo bem?');
 function actionsFor(c,rel){
  if(c.kind==='lead')return ['Encontrar imóveis',()=>showContactMatches(profileContext(),c)];
  if(c.kind==='owner')return ['Seus imóveis',()=>profile(c,'linked')];
  if(c.kind==='tenant')return [manager?'Locações e pagamentos':'Ver ficha',()=>profile(c,manager?'linked':'data')];
  if(c.kind==='buyer')return ['Histórico de compras',()=>profile(c,'linked')];
  return ['Ver ficha',()=>profile(c,'data')];
 }
 async function archive(c){
  if(!active()||!manager)return;
  if(!window.confirm(c.archived?'Restaurar este contato para a lista ativa?':'Arquivar '+c.full_name+'? Contratos, vendas e histórico serão preservados.'))return;
  try{const saved=await mutate('contacts',{archived:!c.archived},c.id);if(saved.archived!==!c.archived)throw Error('Não foi possível confirmar a alteração.');
   await reloadData();draw();
  }catch(e){window.alert(e.message);}
 }
 function menuFor(c){
  const menu=el('details','contact-menu contact-row-menu'),s=el('summary','contact-icon','⋯');s.title='Mais ações';s.setAttribute('aria-label','Mais ações de '+c.full_name);
  const items=el('div','contact-menu-items');
  const add=(label,fn)=>items.append(btn(label,'',()=>{menu.open=false;fn();}));
  add('Ver ficha completa',()=>profile(c));
  add('Editar cadastro',()=>openForm('contacts',c));
  if(!c.archived&&(c.kind==='lead'||c.kind==='buyer'||c.kind==='tenant')){
   add('Preferências de busca',()=>editContactProfile(profileContext(),c));
   add('Encontrar imóveis',()=>showContactMatches(profileContext(),c));
  }
  if(manager)add(c.archived?'Restaurar contato':'Arquivar contato',()=>archive(c));
  menu.append(s,items);menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;s.focus();}});return menu;
 }
 function draw(){
  if(!active())return;
  const all=contacts(),enabled=all.filter(x=>!x.archived);
  metrics.replaceChildren();for(const [key,label,n] of [['','Contatos ativos',enabled.length],['lead','Interessados',enabled.filter(x=>x.kind==='lead').length],['owner','Proprietários',enabled.filter(x=>x.kind==='owner').length],['tenant','Locatários',enabled.filter(x=>x.kind==='tenant').length]]){
   const card=btn('','contact-metric',()=>choice(key));card.append(el('span','',label),el('strong','',String(n)));metrics.append(card);}
  filters.replaceChildren();for(const [key,label] of [['','Todos'],['lead','Interessados'],['owner','Proprietários'],['tenant','Locatários'],['buyer','Compradores'],['other','Outros'],['archived','Arquivados']]){
   const selected=key==='archived'?archived:!archived&&key===kind;
   const b=btn(label,'contact-filter'+(selected?' active':''),()=>choice(key==='archived'?'':key,key==='archived'));b.setAttribute('aria-pressed',String(selected));filters.append(b);}
  const rows=filterContacts(all,{query:search.value,kind,archived}),size=20,pages=Math.max(1,Math.ceil(rows.length/size));
  number=Math.min(number,pages-1);count.textContent=rows.length+' contato(s)'+(archived?' arquivado(s)':'');
  list.replaceChildren();pager.replaceChildren();
  if(!rows.length){const empty=el('div','contact-empty');empty.append(el('strong','',search.value||kind?'Nenhum resultado encontrado':archived?'Nenhum contato arquivado':'Nenhum contato cadastrado'),el('p','helper',search.value||kind?'Altere a busca ou o filtro.':archived?'Os contatos arquivados aparecerão aqui.':'Cadastre seu primeiro cliente.'));if(!archived&&!search.value&&!kind)empty.append(btn('+ Novo cliente','primary',()=>openForm('contacts')));list.append(empty);return;}
  for(const c of rows.slice(number*size,(number+1)*size)){
   const row=el('article','contact-row'),initial=el('span','contact-avatar '+(c.kind||'other'),String(c.full_name||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase());
   initial.setAttribute('aria-hidden','true');
   const identity=el('div','contact-identity'),name=btn(c.full_name,'contact-name',()=>profile(c));identity.append(name,el('span','contact-detail',[c.phone,c.email].filter(Boolean).join(' · ')||'Sem contato informado'));
   const badge=el('span','contact-kind '+(c.kind||'other'),contactKinds[c.kind]||'Outro');
   const date=el('span','contact-date',day(c.created_at));
   const actions=el('div','contact-actions'),[label,fn]=actionsFor(c);
   if(!archived)actions.append(btn(label,'secondary contact-primary-action',fn));
   if(!archived&&whatsappUrl(c.phone))actions.append(iconButton('chat','WhatsApp de '+c.full_name,()=>chat(c)));
   actions.append(iconButton('edit','Editar '+c.full_name,()=>openForm('contacts',c)),menuFor(c));
   row.append(initial,identity,badge,date,actions);list.append(row);
  }
  if(pages>1){const prev=btn('Anterior','secondary',()=>{number--;draw();}),next=btn('Próxima','secondary',()=>{number++;draw();});prev.disabled=number===0;next.disabled=number>=pages-1;pager.append(prev,el('span','',('Página '+(number+1)+' de '+pages)),next);}
 }
 function profile(c,start='data'){
  if(!active())return;
  c=contacts().find(x=>x.id===c.id);if(!c)return;
  const rel=relation(c),dialog=el('dialog','contact-profile-dialog'),head=el('header','contact-profile-head'),title=el('div'),close=btn('×','contact-close',()=>dialog.close(),'Fechar ficha');
  const previous=document.activeElement;
  title.append(el('h2','',c.full_name),el('p','helper',(contactKinds[c.kind]||'Outro')+' · Cadastro '+day(c.created_at)+(c.archived?' · Arquivado':'')));
  head.append(title,close);dialog.append(head);
  const quick=el('div','contact-profile-quick');quick.append(btn('Editar cadastro','secondary',()=>{dialog.close();openForm('contacts',c);}));
  if(!c.archived&&whatsappUrl(c.phone))quick.append(btn('WhatsApp','secondary contact-wa',()=>chat(c)));
  dialog.append(quick);
  const tabs=el('div','contact-profile-tabs'),body=el('div','contact-profile-body');dialog.append(tabs,body);
  const items=[['data','Dados'],['preferences','Preferências'],['linked','Vínculos'],['history','Histórico']];
  if(!['lead','buyer','tenant'].includes(c.kind)&&!rel.profile)items.splice(1,1);
  function field(k,v){const n=el('div','contact-field');n.append(el('small','',k),el('strong','',v||'Não informado'));return n;}
  function block(title,rows,make){const n=el('section','contact-profile-block');n.append(el('h3','',title+' ('+rows.length+')'));if(!rows.length)n.append(el('p','helper','Nenhum registro vinculado.'));else rows.forEach(x=>n.append(make(x)));return n;}
  function line(title,desc){const n=el('div','contact-profile-line');n.append(el('strong','',title),el('span','',desc));return n;}
  function render(key){
   tabs.replaceChildren();for(const [k,l] of items){const b=btn(l,'contact-filter'+(k===key?' active':''),()=>render(k));b.setAttribute('aria-pressed',String(k===key));tabs.append(b);}
   body.replaceChildren();
   if(key==='data'){const fields=el('div','contact-fields');fields.append(field('Telefone',c.phone),field('E-mail',c.email),field('Perfil',contactKinds[c.kind]),field('Cadastro',day(c.created_at)));body.append(fields,field('Observações',c.notes));}
   if(key==='preferences'){
    const p=rel.profile;if(p){const fields=el('div','contact-fields');fields.append(field('Finalidade',p.purpose==='rent'?'Alugar':'Comprar'),field('Tipo',types[p.property_type]||'Qualquer tipo'),field('Cidade',p.city),field('Bairro',p.neighborhood),field('Orçamento máximo',p.max_price_cents==null?'Sem limite informado':money(p.max_price_cents)),field('Mínimo de quartos',p.bedrooms_min==null?'Qualquer':String(p.bedrooms_min)));body.append(fields,field('Observações',p.notes));}else body.append(el('p','helper','Nenhuma preferência cadastrada.'));
    if(!c.archived){body.append(btn(p?'Editar preferências':'Cadastrar preferências','secondary',()=>{dialog.close();editContactProfile(profileContext(),c);}),btn('Encontrar imóveis','primary',()=>{dialog.close();showContactMatches(profileContext(),c);}));}
   }
   if(key==='linked'){
    if(c.kind==='owner'||rel.properties.length){body.append(block('Imóveis do proprietário',rel.properties,p=>line(p.title,(statuses[p.status]||p.status)+' · '+(rel.direct.some(x=>x.id===p.id)?'Vínculo cadastral':'Vínculo por contrato'))));if(manager)body.append(el('p','helper','Vincule outros imóveis pelo campo Proprietário no cadastro do imóvel.'));}
    body.append(block('Oportunidades',rel.leads,l=>line(propName(l.property_id),statuses[l.stage]||l.stage)),block('Visitas',rel.visits,v=>line(propName(v.property_id),dateTime(v.scheduled_at)+' · '+(statuses[v.status]||v.status))),block('Compras',rel.sales,s=>line(propName(s.property_id),day(s.sold_on)+' · '+money(s.sale_price_cents))));
    if(manager){
     body.append(block('Contratos de locação',rel.contracts,r=>line(propName(r.property_id),day(r.start_on)+' a '+day(r.end_on)+' · '+money(r.monthly_rent_cents)+' · '+({active:'Ativo',draft:'Rascunho',ended:'Finalizado',cancelled:'Cancelado'}[r.status]||r.status))),
      block('Cobranças de aluguel',rel.charges,r=>line(day(r.due_on),money(r.amount_cents)+' · '+({paid:'Recebido',open:'A receber',cancelled:'Cancelado'}[r.status]||r.status))),
      block('Repasses',rel.payouts,r=>line(money(r.net_cents),r.status==='paid'?'Pago em '+day(r.paid_on):'Pendente')),
      block('Documentos',rel.docs,d=>{const n=line(d.title,day(d.created_at));n.append(btn('Abrir','secondary',()=>openDocument(d)));return n;}));
    }
   }
   if(key==='history'){
    const events=[{date:c.created_at,text:'Contato cadastrado'}];
    if(rel.profile)events.push({date:rel.profile.created_at,text:'Preferências cadastradas'});
    rel.leads.forEach(x=>events.push({date:x.created_at,text:'Oportunidade cadastrada — '+propName(x.property_id)}));
    rel.activities.forEach(x=>events.push({date:x.created_at,text:x.description||'Atividade de atendimento registrada'}));
    rel.visits.forEach(x=>events.push({date:x.created_at,text:'Visita cadastrada — '+propName(x.property_id)}));
    rel.sales.forEach(x=>events.push({date:x.sold_on,text:'Venda registrada — '+propName(x.property_id)}));
    rel.contracts.forEach(x=>events.push({date:x.created_at,text:'Contrato cadastrado — '+propName(x.property_id)}));
    rel.charges.filter(x=>x.status==='paid').forEach(x=>events.push({date:x.paid_on,text:'Aluguel recebido — '+money(x.amount_cents)}));
    rel.payouts.filter(x=>x.status==='paid').forEach(x=>events.push({date:x.paid_on,text:'Repasse registrado — '+money(x.net_cents)}));
    events.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
    body.append(block('Histórico registrado',events,x=>line(x.text,day(x.date))));
   }
  }
  dialog.addEventListener('close',()=>{dialog.remove();if(previous?.isConnected)previous.focus();},{once:true});
  document.body.append(dialog);render(items.some(x=>x[0]===start)?start:'data');dialog.showModal();close.focus();
 }
 search.addEventListener('input',()=>{number=0;draw();});draw();return page;
}
