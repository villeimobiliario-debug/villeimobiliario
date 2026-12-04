// VILLE: cruzamento determinístico entre a busca do cliente e a carteira de imóveis.
const fold=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
export function matchClientProperties(profile,properties){
 if(!profile)return [];
 const results=[];
 for(const p of properties){
  if(p.status!=='available')continue;
  if(profile.purpose==='sale'&&!['sale','both'].includes(p.purpose))continue;
  if(profile.purpose==='rent'&&!['rent','both'].includes(p.purpose))continue;
  const price=Number(profile.purpose==='rent'?p.rental_price_cents:p.sale_price_cents);
  if(!Number.isFinite(price)||price<=0)continue;
  if(profile.max_price_cents!=null&&price>Number(profile.max_price_cents))continue;
  if(profile.property_type&&p.property_type!==profile.property_type)continue;
  if(profile.city&&!fold(p.city).includes(fold(profile.city)))continue;
  if(profile.neighborhood&&!fold(p.neighborhood).includes(fold(profile.neighborhood)))continue;
  if(profile.bedrooms_min!=null&&Number(p.bedrooms)<Number(profile.bedrooms_min))continue;
  const budget=Number(profile.max_price_cents||0);
  // Valores mais próximos do orçamento, sem ultrapassá-lo, ficam primeiro.
  const score=budget>0?Math.round((price/budget)*100):0;
  results.push({property:p,price,score});
 }
 return results.sort((a,b)=>b.score-a.score||a.price-b.price||String(a.property.title).localeCompare(String(b.property.title),'pt-BR'));
}
const make=(ctx,tag,cls,text)=>ctx.el(tag,cls,text);
export function editContactProfile(ctx,contact){
 const {appState,dialogForm,mutate,toCents,moneyInput}=ctx;
 const current=appState.data.contact_search_profiles.find(x=>x.contact_id===contact.id);
 const types=[['','Qualquer tipo'],['house','Casa'],['apartment','Apartamento'],['land','Terreno'],
  ['commercial','Comercial'],['rural','Rural'],['other','Outro']];
 dialogForm('Preferências de busca — '+contact.full_name,[
  {key:'purpose',label:'O que procura?',kind:'select',options:[['sale','Comprar'],['rent','Alugar']],value:current?.purpose||'sale',wide:true},
  {key:'city',label:'Cidade desejada',value:current?.city||'',max:100},
  {key:'neighborhood',label:'Bairro desejado',value:current?.neighborhood||'',max:120},
  {key:'property_type',label:'Tipo de imóvel',kind:'select',options:types,value:current?.property_type||''},
  {key:'max_price',label:'Orçamento máximo (R$)',value:moneyInput(current?.max_price_cents),placeholder:'450000,00'},
  {key:'bedrooms_min',label:'Mínimo de quartos',kind:'number',value:current?.bedrooms_min??'',placeholder:'Ex.: 3'},
  {key:'notes',label:'Observações de preferência',kind:'textarea',value:current?.notes||'',wide:true,max:1000}
 ],'Salvar perfil de busca',async values=>{
  const rooms=values.bedrooms_min.trim()===''?null:Number(values.bedrooms_min);
  if(rooms!==null&&(!Number.isInteger(rooms)||rooms<0||rooms>30))throw Error('Informe um número válido de quartos.');
  const price=toCents(values.max_price,true);
  if(price===0)throw Error('O orçamento máximo deve ser maior que zero.');
  const payload={
   contact_id:contact.id,purpose:values.purpose,
   city:values.city.trim()||null,neighborhood:values.neighborhood.trim()||null,
   property_type:values.property_type||null,max_price_cents:price,
   bedrooms_min:rooms,notes:values.notes.trim()||null
  };
  await mutate('contact_search_profiles',payload,current?.id);
 },'As preferências são utilizadas apenas para encontrar imóveis compatíveis com o cliente, sem divulgar seus dados.');
}
export function showContactMatches(ctx,contact){
 const {el,appState,money,day}=ctx;
 const profile=appState.data.contact_search_profiles.find(x=>x.contact_id===contact.id);
 if(!profile){editContactProfile(ctx,contact);return;}
 const matches=matchClientProperties(profile,appState.data.properties);
 const overlay=el('div','overlay'),dialog=el('div','dialog matches-dialog');
 dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
 const head=el('header'),heading=el('div');
 const title=el('h2','','Imóveis para '+contact.full_name);
 title.id='matches-heading';dialog.setAttribute('aria-labelledby',title.id);
 heading.append(title,el('p','helper',matches.length+' imóvel(is) que atendem aos filtros cadastrados.'));
 const close=el('button','close','×');close.type='button';close.setAttribute('aria-label','Fechar');
 close.addEventListener('click',()=>overlay.remove());head.append(heading,close);dialog.append(head);
 const preferences=el('p','match-preferences',
  (profile.purpose==='rent'?'Alugar':'Comprar')+
  (profile.city?' · '+profile.city:'')+
  (profile.neighborhood?' · '+profile.neighborhood:'')+
  (profile.max_price_cents?' · até '+money(profile.max_price_cents):'')+
  (profile.bedrooms_min!=null?' · '+profile.bedrooms_min+'+ quartos':''));
 dialog.append(preferences);
 const list=el('div','matches-list');
 if(!matches.length)list.append(el('p','notice','Nenhum imóvel disponível atende a todos os filtros. Você pode ajustar o perfil de busca.'));
 for(const entry of matches.slice(0,50)){
  const p=entry.property,card=el('article','match-card');
  const left=el('div','match-info');
  left.append(el('strong','',p.title),el('span','',
   [p.neighborhood,p.city].filter(Boolean).join(', ')),
   el('small','','Código: '+(p.listing_code||p.id.slice(0,8).toUpperCase())+
    ' · '+Number(p.bedrooms||0)+' quartos'));
  const right=el('div','match-actions');
  right.append(el('strong','',money(entry.price)));
  const phone=String(contact.phone||'').replace(/\D/g,'');
  if(phone.length>=10&&phone.length<=15&&p.published&&appState.data.website?.is_published){
   const n=phone.length<=11?'55'+phone:phone;
   const message='Olá, '+contact.full_name+'! Separei este imóvel que pode combinar com o que você procura:\n'+
    p.title+' — '+money(entry.price)+'\n'+
    location.origin+'/vitrine/?imobiliaria='+encodeURIComponent(appState.tenant.slug)+
    '&imovel='+encodeURIComponent(p.id);
   const link=el('a','secondary match-whatsapp','Preparar WhatsApp');
   link.href='https://wa.me/'+n+'?text='+encodeURIComponent(message);
   link.target='_blank';link.rel='noopener noreferrer';right.append(link);
  }else right.append(el('small','match-unavailable',
   p.published&&appState.data.website?.is_published?'Cadastre o telefone para enviar':'Publique o imóvel e o site para compartilhar'));
  card.append(left,right);list.append(card);
 }
 dialog.append(list);
 const actions=el('div','dialog-footer');
 const edit=el('button','secondary','Editar perfil');edit.type='button';
 edit.addEventListener('click',()=>{overlay.remove();editContactProfile(ctx,contact);});
 actions.append(edit);dialog.append(actions);
 overlay.append(dialog);document.body.append(overlay);
 overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.remove();});
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape')overlay.remove();});
 close.focus();
}
