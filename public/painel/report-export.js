// Exportação local de relatórios: não envia registros a serviços externos.
const labels={sale:'Venda',rent:'Aluguel',both:'Venda e aluguel',available:'Disponível',reserved:'Reservado',rented:'Alugado',sold:'Vendido',inactive:'Inativo',new:'Novo',contacted:'Em contato',visit:'Visita',proposal:'Proposta',won:'Concluído',lost:'Perdido',site:'Site',whatsapp:'WhatsApp',manual:'Manual',other:'Outros',scheduled:'Agendada',completed:'Realizada',cancelled:'Cancelado',draft:'Rascunho',active:'Ativo',ended:'Finalizado',open:'A receber',paid:'Pago',pending:'Pendente',income:'Receita',expense:'Despesa'};
const label=x=>labels[x]||x||'';
const dateFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Fortaleza',year:'numeric',month:'2-digit',day:'2-digit'});
export function reportDate(v){
 if(!v)return '';
 if(/^\d{4}-\d{2}-\d{2}$/.test(v))return v;
 const d=new Date(v);if(!Number.isFinite(d.getTime()))return '';
 const parts=Object.fromEntries(dateFormat.formatToParts(d).map(x=>[x.type,x.value]));return parts.year+'-'+parts.month+'-'+parts.day;
}
export function inPeriod(value,from='',to=''){
 if(!from&&!to)return true;const d=reportDate(value);return Boolean(d&&(!from||d>=from)&&(!to||d<=to));
}
const displayDate=v=>reportDate(v).split('-').reverse().join('/');
const reais=v=>v==null||v===''?'':(Number(v)/100).toFixed(2).replace('.',',');
export function csvCell(value){
 let s=String(value??'');
 // Impede execução de fórmulas ao abrir campos controlados por usuários no Excel.
 if(/^[\s\u0000-\u001f]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s)){
  if(!/^-?\d+(?:,\d{1,2})?$/.test(s))s="'"+s;
 }
 return '"'+s.replace(/"/g,'""')+'"';
}
export function reportCsv(headers,rows){return '\uFEFF'+[headers,...rows].map(row=>row.map(csvCell).join(';')).join('\r\n')+'\r\n';}
export const reportOptions=[
 ['properties','Imóveis','Data de cadastro'],['sales','Vendas e comissões','Data da venda'],['rentals','Contratos de locação','Início do contrato'],['charges','Cobranças de aluguel','Vencimento'],['finance','Lançamentos financeiros','Data do lançamento'],['payouts','Repasses aos proprietários','Vencimento do aluguel'],['leads','CRM de interessados','Data de cadastro'],['visits','Agenda de visitas','Data da visita']
];
export function buildReport({data,tenantId,role,types={},statuses={},kind,from='',to=''}){
 if(!['owner','manager'].includes(role)||!tenantId)throw Error('Exportação restrita aos gestores da imobiliária.');
 if(from&&to&&from>to)throw Error('A data inicial deve ser anterior ou igual à final.');
 const rows=t=>(data[t]||[]).filter(x=>x.tenant_id===tenantId);
 const index=t=>new Map(rows(t).map(x=>[x.id,x]));
 const props=index('properties'),contacts=index('contacts'),contracts=index('rental_contracts'),charges=index('rent_charges');
 const property=id=>props.get(id)?.title||'',contact=id=>contacts.get(id)?.full_name||'';
 const contract=id=>contracts.get(id)||{},charge=id=>charges.get(id)||{};
 const select=(table,when,headers,fn)=>({table,headers,rows:rows(table).filter(x=>inPeriod(when(x),from,to)).map(fn)});
 switch(kind){
 case 'properties':return select('properties',x=>x.created_at,['Referência','Imóvel','Tipo','Finalidade','Cidade','Bairro','Venda (R$)','Aluguel mensal (R$)','Situação','Publicado','Destaque','Cadastro'],x=>[x.listing_code,x.title,types[x.property_type]||x.property_type,label(x.purpose),x.city,x.neighborhood,reais(x.sale_price_cents),reais(x.rental_price_cents),statuses[x.status]||label(x.status),x.published?'Sim':'Não',x.featured&&x.published&&x.status==='available'?'Sim':'Não',displayDate(x.created_at)]);
 case 'sales':return select('property_sales',x=>x.sold_on,['Data','Imóvel','Comprador','Venda (R$)','Comissão (%)','Comissão calculada (R$)'],x=>[displayDate(x.sold_on),property(x.property_id),contact(x.buyer_contact_id),reais(x.sale_price_cents),String(x.commission_percent??'').replace('.',','),reais(x.commission_cents)]);
 case 'rentals':return select('rental_contracts',x=>x.start_on,['Imóvel','Locatário','Proprietário','Início','Fim','Aluguel mensal (R$)','Situação'],x=>[property(x.property_id),contact(x.tenant_contact_id),contact(x.owner_contact_id),displayDate(x.start_on),displayDate(x.end_on),reais(x.monthly_rent_cents),label(x.status)]);
 case 'charges':return select('rent_charges',x=>x.due_on,['Imóvel','Locatário','Vencimento','Valor (R$)','Situação','Recebido em'],x=>[property(contract(x.contract_id).property_id),contact(contract(x.contract_id).tenant_contact_id),displayDate(x.due_on),reais(x.amount_cents),x.status==='paid'?'Recebido':label(x.status),displayDate(x.paid_on)]);
 case 'finance':return select('finance_entries',x=>x.occurred_on,['Data','Tipo','Categoria','Descrição','Valor (R$)'],x=>[displayDate(x.occurred_on),label(x.direction),x.category,x.description,reais(x.amount_cents)]);
 case 'payouts':return select('owner_payouts',x=>charge(x.charge_id).due_on,['Proprietário','Imóvel','Vencimento','Bruto (R$)','Administração (R$)','Líquido (R$)','Situação','Pago em'],x=>[contact(x.owner_contact_id),property(contract(charge(x.charge_id).contract_id).property_id),displayDate(charge(x.charge_id).due_on),reais(x.gross_cents),reais(x.administration_fee_cents),reais(x.net_cents),label(x.status),displayDate(x.paid_on)]);
 case 'leads':return select('leads',x=>x.created_at,['Interessado','Imóvel','Etapa','Origem','Cadastro'],x=>[contact(x.contact_id),property(x.property_id),label(x.stage),label(x.source),displayDate(x.created_at)]);
 case 'visits':return select('visits',x=>x.scheduled_at,['Data','Imóvel','Cliente','Situação'],x=>[displayDate(x.scheduled_at),property(x.property_id),contact(x.contact_id),label(x.status)]);
 default:throw Error('Selecione um relatório válido.');
 }
}
export function createReportExport({appState,el,types,statuses}){
 const tenantId=appState.tenant.id,role=appState.member.role;
 const section=el('section','report-export'),head=el('div','report-export-head'),copy=el('div');
 copy.append(el('h2','','Exportar relatórios'),el('p','helper','Escolha o relatório e o período. Arquivo CSV compatível com Excel.'));head.append(copy);section.append(head);
 const controls=el('div','report-export-controls'),type=el('select'),from=el('input'),to=el('input');from.type=to.type='date';
 for(const [key,name] of reportOptions){const o=el('option','',name);o.value=key;type.append(o);}
 const field=(label,input)=>{const f=el('label','field');f.append(el('span','',label),input);return f;};
 const download=el('button','primary','Baixar planilha CSV');download.type='button';
 controls.append(field('Relatório',type),field('De (opcional)',from),field('Até (opcional)',to),download);section.append(controls);
 const status=el('p','report-export-feedback');status.setAttribute('role','status');section.append(status);
 const active=()=>appState.tenant?.id===tenantId&&appState.member?.role===role;
 function prepare(){
  if(!active())throw Error('Sessão alterada. Reabra os relatórios.');
  const result=buildReport({data:appState.data,tenantId,role,types,statuses,kind:type.value,from:from.value,to:to.value});
  if(appState.dataTruncated?.length)throw Error('Há dados incompletos no painel. Atualize ou solicite a exportação completa ao suporte.');
  return result;
 }
 function refresh(){try{const r=prepare();status.classList.remove('is-error');status.textContent=r.rows.length+' registro(s) · Período pela '+(reportOptions.find(x=>x[0]===type.value)?.[2]||'data').toLowerCase()+'.'+(type.value==='finance'?' Somente lançamentos manuais. Aluguéis e repasses têm relatórios próprios.':'');download.disabled=!r.rows.length;}catch(e){status.textContent=e.message;status.classList.add('is-error');download.disabled=true;}}
 for(const f of [type,from,to])f.addEventListener('change',refresh);
 download.addEventListener('click',()=>{try{
  const r=prepare();if(!r.rows.length)return;
  const blob=new Blob([reportCsv(r.headers,r.rows)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=el('a');
  link.href=url;link.download='ville-'+type.value+'-'+(from.value||'inicio')+'-'+(to.value||'todos')+'.csv';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  status.textContent='Planilha gerada: '+r.rows.length+' registro(s).';
 }catch(e){status.textContent=e.message;status.classList.add('is-error');}});
 refresh();return section;
}
