import {config} from '../config.js';

// VILLE Frente 4: UI sem frameworks e autenticação pela API oficial Supabase Auth.
// Nunca armazenar senhas nem credenciais de serviço em storage, logs ou URLs.
document.documentElement.classList.add('js-ready');
const base=config.supabaseUrl;
const apiKey=config.supabasePublishableKey;
const tokenKey='ville_agency_session_v1';
const draftKey='ville_self_service_draft_v1';
const validUuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const slugify=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').replace(/-+/g,'-').slice(0,63).replace(/-$/,'');
const formatMoney=cents=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(cents||0)/100);
const $=(selector,parent=document)=>parent.querySelector(selector);
const $$=(selector,parent=document)=>[...parent.querySelectorAll(selector)];
function notice(target,message,kind=''){
 const node=$(target);
 if(!node)return;
 node.textContent=message;
 node.className='form-alert'+(kind?' '+kind:'');
}
function setBusy(button,busy,label){
 if(!button)return;
 if(!button.dataset.label)button.dataset.label=button.textContent.trim();
 button.disabled=busy;
 button.setAttribute('aria-busy',String(busy));
 button.textContent=busy?label:button.dataset.label;
}
function storeSession(raw){
 if(!raw?.access_token||!raw.refresh_token)throw Error('Sessão inválida.');
 const session={
  access_token:raw.access_token,
  refresh_token:raw.refresh_token,
  expires_at:Date.now()+Number(raw.expires_in||3600)*1000
 };
 sessionStorage.setItem(tokenKey,JSON.stringify(session));
 return session;
}
function storedSession(){
 try{
  const s=JSON.parse(sessionStorage.getItem(tokenKey)||'null');
  return s?.access_token&&s.refresh_token?s:null;
 }catch{return null;}
}
async function request(path,data,token){
 let response;
 try{
  response=await fetch(base+path,{
   method:data===undefined?'GET':'POST',
   headers:{apikey:apiKey,...(data!==undefined?{'Content-Type':'application/json'}:{}),
    ...(token?{Authorization:'Bearer '+token}:{})},
   ...(data===undefined?{}:{body:JSON.stringify(data)}),
   cache:'no-store'
  });
 }catch{throw Error('Não foi possível conectar. Verifique sua internet.');}
 const raw=await response.text();
 let result=null;
 try{result=raw?JSON.parse(raw):null;}catch{}
 if(!response.ok){
  const error=new Error(result?.msg||result?.message||result?.error_description||result?.error||'Serviço indisponível. Tente novamente.');
  error.status=response.status;error.code=result?.code;throw error;
 }
 return result;
}
async function accessToken(){
 let s=storedSession();
 if(!s)throw Error('Faça login para continuar.');
 if(Number(s.expires_at||0)<Date.now()+60000){
  const renewed=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:s.refresh_token});
  s=storeSession(renewed);
 }
 return s.access_token;
}
async function currentUser(){
 const token=await accessToken();
 return request('/auth/v1/user',undefined,token);
}
function recoverCallback(){
 const hash=new URLSearchParams(location.hash.slice(1));
 const msg=hash.get('error_description')||hash.get('error');
 if(hash.has('access_token')&&hash.has('refresh_token')){
  storeSession({
   access_token:hash.get('access_token'),
   refresh_token:hash.get('refresh_token'),
   expires_in:Number(hash.get('expires_in')||3600)
  });
  history.replaceState({},'',location.pathname+location.search);
  return true;
 }
 if(msg){
  history.replaceState({},'',location.pathname+location.search);
  const selector=location.pathname.startsWith('/cadastro')?'#signup-message':'#login-message';
  notice(selector,decodeURIComponent(msg.replace(/\+/g,' ')),'error');
 }
 return false;
}
function saveDraft(form){
 const fd=new FormData(form);
 const draft={
  name:String(fd.get('name')||'').trim(),contact_name:String(fd.get('contact_name')||'').trim(),
  email:String(fd.get('email')||'').trim().toLowerCase(),phone:String(fd.get('phone')||'').trim(),
  slug:String(fd.get('slug')||'').trim(),plan_id:String(fd.get('plan_id')||'')
 };
 try{localStorage.setItem(draftKey,JSON.stringify(draft));}catch{}
}
function loadDraft(){
 try{return JSON.parse(localStorage.getItem(draftKey)||'null');}catch{return null;}
}
function clearDraft(){try{localStorage.removeItem(draftKey);}catch{}}
let catalogPromise=null;
async function catalog(){
 if(!catalogPromise)catalogPromise=request('/rest/v1/rpc/signup_catalog',{}).catch(err=>{catalogPromise=null;throw err;});
 const data=await catalogPromise;
 if(!data||!Array.isArray(data.plans))throw Error('Não foi possível consultar os planos da plataforma.');
 return data;
}
function planCard(plan,trial,mode){
 const card=document.createElement('article');card.className='plan-card featured-plan';
 const tag=document.createElement('span');tag.className='plan-flag';tag.textContent='PLANO DISPONÍVEL';
 const kicker=document.createElement('span');kicker.className='plan-category';kicker.textContent='VILLE IMOBILIÁRIO';
 const name=document.createElement('h3');name.className='plan-name';name.textContent=String(plan.name);
 const price=document.createElement('div');price.className='plan-price';
 const number=document.createElement('strong');number.textContent=formatMoney(plan.monthly_price_cents);
 const suffix=document.createElement('span');suffix.textContent='/mês';price.append(number,suffix);
 const desc=document.createElement('p');desc.textContent='Um espaço integrado para organizar sua operação imobiliária.';
 const line=document.createElement('div');line.className='plan-divider';
 const list=document.createElement('ul');list.className='plan-points';
 for(const item of ['Gestão de imóveis e clientes','CRM e agenda de visitas','Vitrine digital personalizada','Controles de acesso','Período de avaliação de '+trial+' dias']){
  const li=document.createElement('li');li.textContent=item;list.append(li);
 }
 const link=document.createElement('a');link.className='btn btn-primary';
 link.href='/cadastro/?plano='+encodeURIComponent(plan.id);
 link.textContent=mode==='compact'?'Começar agora':'Começar gratuitamente';
 card.append(tag,kicker,name,price,desc,line,list,link);
 return card;
}
function populatePlans(container,plans,trial,mode){
 container.replaceChildren();
 if(!plans.length){
  const empty=document.createElement('p');empty.className='plans-loading';
  empty.textContent='Nenhum plano disponível no momento. Entre em contato com a VILLE.';
  container.append(empty);return;
 }
 const grid=document.createElement('div');grid.className='plans-grid';
 plans.forEach(p=>{if(validUuid.test(p.id))grid.append(planCard(p,trial,mode));});
 container.append(grid);
}
async function renderPlans(){
 const containers=$$('[data-plans]');
 if(!containers.length)return;
 try{
  const data=await catalog();
  for(const node of containers)populatePlans(node,data.plans,Number(data.trial_days||0),node.dataset.mode);
 }catch{
  containers.forEach(node=>{
   node.replaceChildren();
   const p=document.createElement('p');p.className='plans-loading';p.textContent='Os planos não puderam ser carregados. Atualize a página para tentar novamente.';node.append(p);
  });
 }
}
function renderSignupOptions(plans,trial,selected){
 const node=$('#signup-plans');if(!node)return;
 node.replaceChildren();
 if(!plans.length){node.textContent='Não há planos disponíveis para cadastro neste momento.';return;}
 for(const [index,plan] of plans.entries()){
  if(!validUuid.test(plan.id))continue;
  const option=document.createElement('label');option.className='signup-plan-option';
  const left=document.createElement('span'),input=document.createElement('input');
  input.type='radio';input.name='plan_id';input.value=plan.id;input.required=true;
  input.checked=selected?selected===plan.id:index===0;
  const title=document.createElement('strong');title.textContent=plan.name;
  const right=document.createElement('small');right.textContent=formatMoney(plan.monthly_price_cents)+'/mês · '+trial+' dias grátis';
  left.append(input,title);option.append(left,right);node.append(option);
 }
}
function signupStage(user){
 const form=$('#signup-form');if(!form)return;
 const password=$('[data-password-field]'),email=form.elements.namedItem('email');
 if(password){
  password.hidden=true;
  const passwordInput=password.querySelector('input[name="password"]');
  if(passwordInput){passwordInput.required=false;passwordInput.disabled=true;passwordInput.value='';}
 }
 if(email){email.value=user.email||email.value;email.readOnly=true;}
 $('[data-auth-stage]').textContent='Passo 2 de 2';
 $('[data-signup-title]').textContent='Finalize sua imobiliária.';
 $('[data-signup-subtitle]').textContent='E-mail confirmado. Revise os dados e ative seu espaço exclusivo.';
 const submit=$('#signup-submit');if(submit)submit.textContent='Ativar minha imobiliária';
}
async function initSignup(){
 const form=$('#signup-form');if(!form)return;
 const name=form.elements.namedItem('name'),slug=form.elements.namedItem('slug');
 const email=form.elements.namedItem('email'),password=form.elements.namedItem('password');
 const draft=loadDraft(),pref=new URLSearchParams(location.search).get('plano');
 if(draft&&typeof draft==='object'){
  for(const field of ['name','contact_name','email','phone','slug']){
   const el=form.elements.namedItem(field);
   if(el&&typeof draft[field]==='string')el.value=draft[field];
  }
 }
 let slugAutogenerated=!slug.value;
 name?.addEventListener('input',()=>{
  if(slugAutogenerated)slug.value=slugify(name.value);
  saveDraft(form);
 });
 slug?.addEventListener('input',()=>{slugAutogenerated=!slug.value;saveDraft(form);});
 form.addEventListener('input',()=>saveDraft(form));
 form.addEventListener('change',()=>saveDraft(form));
 let plans=[];
 try{
  const data=await catalog();plans=data.plans.filter(p=>validUuid.test(p.id));
  renderSignupOptions(plans,Number(data.trial_days||0),pref||draft?.plan_id);
  saveDraft(form);
 }catch{notice('#signup-message','Não foi possível consultar os planos. Atualize a página para continuar.','error');}
 let authenticated=null;
 try{
  const user=await currentUser();
  if(user?.id&&user.email_confirmed_at){authenticated=user;signupStage(user);}
 }catch{ /* Ainda não há sessão confirmada. */ }
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const button=$('#signup-submit');
  if(button?.disabled)return;
  notice('#signup-message','');
  const fd=new FormData(form);
  const plan_id=String(fd.get('plan_id')||'');
  if(!plans.some(p=>p.id===plan_id)){
   notice('#signup-message','Selecione um plano disponível para continuar.','error');return;
  }
  const company=String(fd.get('name')||'').trim();
  const contact=String(fd.get('contact_name')||'').trim();
  const companySlug=String(fd.get('slug')||'').trim().toLowerCase();
  const phone=String(fd.get('phone')||'').replace(/\D/g,'');
  const address=String(fd.get('email')||'').trim().toLowerCase();
  if(!company||contact.length<2||!/^([a-z0-9]+)(-[a-z0-9]+)*$/.test(companySlug)||companySlug.length<3){
   notice('#signup-message','Revise o nome, o responsável e o identificador da imobiliária.','error');return;
  }
  if(phone&&(phone.length<10||phone.length>15)){
   notice('#signup-message','Informe um telefone com DDD válido ou deixe o campo em branco.','error');return;
  }
  saveDraft(form);
  setBusy(button,true,'Processando cadastro…');
  try{
   if(!authenticated){
    const pass=String(password?.value||'');
    if(pass.length<12)throw Error('Escolha uma senha de pelo menos 12 caracteres.');
    const signup=await request('/auth/v1/signup?redirect_to='+encodeURIComponent(location.origin+'/cadastro/'),{email:address,password:pass});
    if(signup?.access_token&&signup.refresh_token){
     storeSession(signup);
     const me=await currentUser();
     if(me?.email_confirmed_at){authenticated=me;signupStage(me);}
    }
    if(!authenticated){
     if(password)password.value='';
     notice('#signup-message','Solicitação recebida. Confirme seu e-mail pelo link enviado e volte para concluir a criação da imobiliária. Se já possui uma conta, entre primeiro.','success');
     $('[data-auth-stage]').textContent='Confirmação de e-mail';
     return;
    }
   }
   if(authenticated.email?.toLowerCase()!==address)throw Error('O e-mail confirmado não corresponde ao cadastro. Utilize sua conta atual ou entre com o endereço correto.');
   const token=await accessToken();
   const tenant=await request('/rest/v1/rpc/self_service_provision',{
    p_name:company,p_contact_name:contact,p_phone:phone,p_slug:companySlug,p_plan_id:plan_id
   },token);
   if(typeof tenant!=='string'||!validUuid.test(tenant))throw Error('Não foi possível confirmar o novo ambiente.');
   clearDraft();
   notice('#signup-message','Imobiliária criada com sucesso! Abrindo seu painel…','success');
   location.assign('/painel/');
  }catch(err){
   const msg=String(err.message||'Falha no cadastro.');
   const safe=err.status===429?'Muitas solicitações. Aguarde um momento e tente novamente.':
    msg.includes('duplicate key')?'Este identificador já está em uso. Escolha outro.':msg;
   notice('#signup-message',safe,'error');
  }finally{setBusy(button,false,'');}
 });
 if(authenticated)notice('#signup-message','Conta confirmada. Confira os dados e conclua a ativação.','success');
}
async function initLogin(){
 const form=$('#login-form');if(!form)return;
 const button=$('#login-submit');
 form.addEventListener('submit',async ev=>{
  ev.preventDefault();if(button?.disabled)return;
  notice('#login-message','');
  const fd=new FormData(form);
  setBusy(button,true,'Entrando…');
  try{
   const data=await request('/auth/v1/token?grant_type=password',{
    email:String(fd.get('email')||'').trim().toLowerCase(),
    password:String(fd.get('password')||'')
   });
   storeSession(data);
   const user=await currentUser();
   if(!user?.email_confirmed_at)throw Error('Confirme seu e-mail para entrar.');
   const token=await accessToken();
   const members=await request('/rest/v1/tenant_members?select=tenant_id,role&user_id=eq.'+encodeURIComponent(user.id)+'&limit=1',undefined,token);
   notice('#login-message',members?.length?'Bem-vindo! Abrindo o seu painel…':'Conta confirmada. Vamos concluir o cadastro da sua imobiliária.','success');
   location.assign(members?.length?'/painel/':'/cadastro/');
  }catch(e){notice('#login-message',e.message||'Não foi possível entrar.','error');}
  finally{setBusy(button,false,'');}
 });
 $('[data-reset-password]')?.addEventListener('click',async()=>{
  const email=String(form.elements.namedItem('email')?.value||'').trim().toLowerCase();
  if(!email){notice('#login-message','Informe seu e-mail para receber o link de recuperação.','error');form.elements.namedItem('email')?.focus();return;}
  try{
   await request('/auth/v1/recover?redirect_to='+encodeURIComponent(location.origin+'/painel/'),{email});
   notice('#login-message','Se o e-mail estiver cadastrado, você receberá instruções para recuperar sua senha.','success');
  }catch{notice('#login-message','Não foi possível enviar a solicitação agora. Tente novamente.','error');}
 });
}
function initUi(){
 $$('[data-year]').forEach(n=>{n.textContent=String(new Date().getFullYear());});
 const menu=$('.menu-toggle'),nav=$('#mobile-nav');
 menu?.addEventListener('click',()=>{
  const expanded=menu.getAttribute('aria-expanded')==='true';
  menu.setAttribute('aria-expanded',String(!expanded));
  menu.setAttribute('aria-label',expanded?'Abrir menu':'Fechar menu');
  nav.hidden=expanded;
 });
 $$('a',nav||document).forEach(a=>a.addEventListener('click',()=>{
  if(menu){menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Abrir menu');}
  if(nav)nav.hidden=true;
 }));
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav&&!nav.hidden){nav.hidden=true;menu?.setAttribute('aria-expanded','false');menu?.focus();}
 });
 const header=$('#site-header');
 const onScroll=()=>header?.classList.toggle('scrolled',window.scrollY>12);
 window.addEventListener('scroll',onScroll,{passive:true});onScroll();
 $$('[data-show-password]').forEach(btn=>btn.addEventListener('click',()=>{
  const input=btn.parentElement?.querySelector('input');
  if(!input)return;
  const shown=input.type==='password';input.type=shown?'text':'password';
  btn.textContent=shown?'Ocultar':'Mostrar';
  btn.setAttribute('aria-label',shown?'Ocultar senha':'Mostrar senha');
 }));
 const tabs=$$('[data-showcase-tab]');
 const selectTab=key=>{
  for(const tab of tabs){
   const selected=tab.dataset.showcaseTab===key;
   tab.classList.toggle('active',selected);
   tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;
  }
  $$('[data-showcase-panel]').forEach(panel=>{
   const selected=panel.dataset.showcasePanel===key;
   panel.classList.toggle('active',selected);panel.hidden=!selected;
  });
 };
 tabs.forEach((tab,index)=>{
  tab.addEventListener('click',()=>selectTab(tab.dataset.showcaseTab));
  tab.addEventListener('keydown',event=>{
   if(event.key==='ArrowDown'||event.key==='ArrowRight'||event.key==='ArrowUp'||event.key==='ArrowLeft'){
    event.preventDefault();
    const next=tabs[(index+(event.key==='ArrowDown'||event.key==='ArrowRight'?1:tabs.length-1))%tabs.length];
    selectTab(next.dataset.showcaseTab);next.focus();
   }
  });
 });
 const reveals=$$('[data-reveal]');
 if(!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches)reveals.forEach(n=>n.classList.add('is-visible'));
 else{
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}
  },{threshold:0.09,rootMargin:'0px 0px 45px 0px'});
  reveals.forEach(n=>observer.observe(n));
 }
}
initUi();
recoverCallback();
if($('[data-plans]'))renderPlans();
if($('#signup-form'))initSignup();
if($('#login-form'))initLogin();
