// Documentos e compartilhamento usando somente registros autorizados da imobiliária atual.
const validCents=v=>v!==null&&v!==''&&v!==undefined&&Number.isSafeInteger(Number(v))&&Number(v)>=0;
const clean=v=>String(v??'').trim();
const manager=role=>['owner','manager'].includes(role);
export function propertyFields(p,money,types){
 const purpose=({sale:'Venda',rent:'Locação',both:'Venda e locação'})[p.purpose]||'—';
 const fields=[['Imóvel',p.title],['Tipo',types[p.property_type]||'Imóvel'],['Finalidade',purpose],['Localização',[p.neighborhood,p.city].filter(Boolean).join(' — ')],['Referência',p.listing_code]];
 if(['sale','both'].includes(p.purpose))fields.push(['Valor de venda',validCents(p.sale_price_cents)?money(p.sale_price_cents):'Sob consulta']);
 if(['rent','both'].includes(p.purpose))fields.push(['Aluguel mensal',validCents(p.rental_price_cents)?money(p.rental_price_cents):'Sob consulta']);
 for(const [k,label,suffix] of [['bedrooms','Quartos',''],['bathrooms','Banheiros',''],['parking_spaces','Vagas',''],['area_m2','Área',' m²']])if(Number(p[k])>0)fields.push([label,p[k]+suffix]);
 for(const [k,label] of [['condominium_fee_cents','Condomínio mensal'],['iptu_monthly_cents','IPTU mensal']])if(validCents(p[k])&&Number(p[k])>0)fields.push([label,money(p[k])]);
 return fields.filter(([,v])=>clean(v));
}
export function propertyShareText(p,agency,money,types,url=''){
 return [p.title,...propertyFields(p,money,types).filter(([k])=>k!=='Imóvel').map(([k,v])=>k+': '+v),'',agency,...(url?['Conheça o imóvel: '+url]:[]),'Informações sujeitas a atualização.'].join('\n');
}
export function receiptData(charge,contract,contact,property,day,money){
 if(charge?.status!=='paid'||!charge.paid_on||!validCents(charge.amount_cents)||Number(charge.amount_cents)<=0||contract?.id!==charge.contract_id||contact?.id!==contract.tenant_contact_id||property?.id!==contract.property_id)throw Error('Recibo disponível somente para aluguel recebido, com contrato, locatário e imóvel identificados.');
 return {title:'Recibo de aluguel',id:charge.id,fields:[['Locatário',contact.full_name],['Imóvel',property.title],['Localização',[property.neighborhood,property.city].filter(Boolean).join(' — ')],['Vencimento',day(charge.due_on)],['Recebimento em',day(charge.paid_on)],['Valor recebido',money(charge.amount_cents)]],note:'Recebimento registrado pela imobiliária referente à cobrança de aluguel identificada neste documento. Não implica quitação de outras parcelas.',signature:true};
}
export function payoutData(payout,charge,contract,owner,property,day,money){
 if(!['pending','paid'].includes(payout?.status)||!['gross_cents','administration_fee_cents','net_cents'].every(k=>validCents(payout[k]))||Number(payout.gross_cents)!==Number(payout.administration_fee_cents)+Number(payout.net_cents)||!charge||charge.id!==payout.charge_id||!contract||contract.id!==charge.contract_id||!owner||owner.id!==payout.owner_contact_id||!property||property.id!==contract.property_id|| (payout.status==='paid'&&!payout.paid_on))throw Error('Não foi possível confirmar os dados do repasse. Atualize os registros.');
 return {title:'Demonstrativo de repasse',id:payout.id,fields:[['Proprietário',owner.full_name],['Imóvel',property.title],['Vencimento do aluguel',day(charge.due_on)],['Valor bruto',money(payout.gross_cents)],['Taxa de administração',money(payout.administration_fee_cents)],['Valor líquido',money(payout.net_cents)],['Situação',payout.status==='paid'?'Pago':'Pendente'],...(payout.status==='paid'?[['Repasse em',day(payout.paid_on)]]:[])],note:payout.status==='paid'?'Repasse marcado como pago no sistema. Este demonstrativo não substitui comprovante bancário.':'Repasse pendente. Este demonstrativo não comprova pagamento.'};
}
export function createAgencyDocuments({appState,el,money,day,request,types,sitePath,whatsappUrl}){
 const tenantId=appState.tenant.id,slug=appState.tenant.slug,role=appState.member.role,data=appState.data;
 const brand=data.website?.site_name||appState.tenant.name;
 const active=()=>appState.tenant?.id===tenantId&&appState.member?.role===role;
 const belongs=(table,row)=>active()&&row&&data[table].some(x=>x.id===row.id&&(!x.tenant_id||x.tenant_id===tenantId));
 const fail=e=>window.alert(e?.message||'Não foi possível gerar o documento.');
 const publicHeader=async()=>{try{return await request('/rest/v1/rpc/website_header',{method:'POST',data:{p_slug:slug,p_preview:false}});}catch{return null;}};
 const button=(text,cls,fn)=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;};
 function dialog(title){
  const modal=el('dialog','agency-doc-dialog'),header=el('div','agency-doc-header'),body=el('div','agency-doc-body'),actions=el('div','agency-doc-actions');
  const previous=document.activeElement;
  const close=()=>modal.close();
  header.append(el('h2','',title),button('Fechar','secondary',close));modal.append(header,body,actions);
  modal.addEventListener('close',()=>{modal.remove();if(previous?.isConnected)previous.focus();},{once:true});
  document.body.append(modal);modal.showModal();return {modal,body,actions,close};
 }
 function shareProperty(p){
  if(!belongs('properties',p))return fail(Error('Imóvel não disponível.'));
  if(p.status!=='available')return fail(Error('Compartilhe apenas imóveis disponíveis.'));
  const {modal,body,actions}=dialog('Compartilhar imóvel');
  const field=el('textarea','agency-share-text');field.readOnly=true;field.rows=9;field.setAttribute('aria-label','Mensagem para compartilhar');
  const notice=el('p','helper','Verificando publicação do imóvel…');notice.setAttribute('role','status');
  const copy=button('Copiar mensagem','secondary',async()=>{try{await navigator.clipboard.writeText(field.value);notice.textContent='Mensagem copiada.';}catch{field.focus();field.select();notice.textContent='Selecione e copie a mensagem.';}});
  const wa=el('a','primary','Enviar pelo WhatsApp');wa.target='_blank';wa.rel='noopener noreferrer';
  const linkCopy=button('Copiar link do imóvel','secondary',async()=>{try{await navigator.clipboard.writeText(url);notice.textContent='Link copiado.';}catch{notice.textContent=url;}});
  let url='';
  function refresh(){field.value=propertyShareText(p,brand,money,types,url);wa.href='https://wa.me/?text='+encodeURIComponent(field.value);linkCopy.hidden=!url;}
  refresh();body.append(notice,field);actions.append(copy,linkCopy,wa);
  if(!p.published){notice.textContent='Imóvel oculto no site. A mensagem não inclui link público.';return;}
  publicHeader().then(site=>{if(!modal.isConnected||!active())return;if(site?.published){url=location.origin+sitePath(slug,p.id);notice.textContent='Link público incluído na mensagem.';}else notice.textContent='Site indisponível ou não publicado. Compartilhe apenas a ficha ou o texto.';refresh();});
 }
 async function printPreview(report,photos=[],site=null){
  if(!active())return;
  const {modal,body,actions}=dialog(report.title);modal.classList.add('agency-print-dialog');
  const page=el('article','agency-paper'),header=el('header','agency-paper-header'),name=el('div');
  name.append(el('strong','',site?.name||brand));
  const contact=site?.phone||site?.whatsapp||data.website?.public_phone||data.website?.whatsapp;
  if(contact)name.append(el('p','',contact));
  if(site?.address||data.website?.address_text)name.append(el('p','',site?.address||data.website.address_text));
  header.append(name);page.append(header,el('h1','',report.title),el('p','agency-paper-reference','Emissão: '+new Date().toLocaleDateString('pt-BR')+' · Ref. '+report.id));
  const fields=el('dl','agency-paper-fields');
  for(const [k,v] of report.fields.filter(([,v])=>clean(v))){const row=el('div');row.append(el('dt','',k),el('dd','',v));fields.append(row);}
  page.append(fields);
  if(report.description)page.append(el('h2','','Descrição'),el('p','agency-paper-description',report.description));
  const gallery=el('div','agency-paper-photos');page.append(gallery);
  if(report.note)page.append(el('p','agency-paper-note',report.note));
  if(report.signature){const sig=el('div','agency-paper-signature');sig.append(el('span','','Assinatura do responsável pela imobiliária'));page.append(sig);}
  body.append(page);
  const status=el('p','helper','Preparando imagens…');status.setAttribute('role','status');actions.append(status);
  const print=button('Salvar / imprimir PDF','primary',()=>{if(!active())return;document.body.classList.add('agency-doc-printing');try{window.print();}finally{document.body.classList.remove('agency-doc-printing');}});
  print.disabled=true;actions.append(print);
  const logo=site?.logo_path||data.website?.logo_path;
  const safePath=x=>typeof x==='string'&&x.startsWith(tenantId+'/');
  const paths=[...new Set([logo,...photos].filter(safePath))];
  let unavailable=0;
  try{
   if(paths.length){
    const media=await request('/functions/v1/website-media',{method:'POST',data:{slug,preview:manager(role),paths}});
    if(!modal.isConnected||!active())return;
    const tasks=paths.map(async path=>{
     const url=media?.urls?.[path];if(!url){unavailable++;return;}
     const pic=el('img');pic.alt=path===logo?'Logomarca da imobiliária':'Foto do imóvel';
     if(path===logo)header.prepend(pic);else gallery.append(pic);
     pic.src=url;
     try{await Promise.race([pic.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error('tempo limite')),6000))]);}catch{pic.remove();unavailable++;}
    });await Promise.all(tasks);
   }
  }catch{unavailable=paths.length;}
  if(!modal.isConnected||!active())return;
  if(!gallery.children.length)gallery.remove();
  status.textContent=unavailable?'Algumas imagens não puderam ser carregadas. Confira a prévia antes de salvar.':'Pronto. Escolha Salvar como PDF na janela de impressão.';
  print.disabled=false;
 }
 async function propertySheet(p){
  if(!belongs('properties',p))return fail(Error('Imóvel não disponível.'));
  try{
   const photos=data.property_images.filter(x=>x.property_id===p.id&&(!x.tenant_id||x.tenant_id===tenantId)).sort((a,b)=>Number(a.position)-Number(b.position)).slice(0,6).map(x=>x.storage_path);
   const site=manager(role)?null:await publicHeader();
   if(!active())return;
   await printPreview({title:'Ficha do imóvel',id:p.listing_code||p.id,fields:propertyFields(p,money,types),description:p.description||'',note:'Ficha comercial informativa. Valores e disponibilidade sujeitos a atualização.'},photos,site);
  }catch(e){fail(e);}
 }
 function rentReceipt(c){
  if(!manager(role)||!belongs('rent_charges',c))return fail(Error('Acesso não autorizado.'));
  try{
   const contract=data.rental_contracts.find(x=>x.id===c.contract_id);
   const contact=data.contacts.find(x=>x.id===contract?.tenant_contact_id),property=data.properties.find(x=>x.id===contract?.property_id);
   if(!belongs('rental_contracts',contract)||!belongs('contacts',contact)||!belongs('properties',property))throw Error('Registros vinculados não disponíveis.');
   printPreview(receiptData(c,contract,contact,property,day,money)).catch(fail);
  }catch(e){fail(e);}
 }
 function payoutStatement(p){
  if(!manager(role)||!belongs('owner_payouts',p))return fail(Error('Acesso não autorizado.'));
  try{
   const charge=data.rent_charges.find(x=>x.id===p.charge_id),contract=data.rental_contracts.find(x=>x.id===charge?.contract_id);
   const owner=data.contacts.find(x=>x.id===p.owner_contact_id),property=data.properties.find(x=>x.id===contract?.property_id);
   if(!belongs('rent_charges',charge)||!belongs('rental_contracts',contract)||!belongs('contacts',owner)||!belongs('properties',property))throw Error('Registros vinculados não disponíveis.');
   printPreview(payoutData(p,charge,contract,owner,property,day,money)).catch(fail);
  }catch(e){fail(e);}
 }
 return {shareProperty,propertySheet,rentReceipt,payoutStatement};
}
