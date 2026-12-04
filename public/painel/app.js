import {config} from '../config.js';
import {sitePath,seoMeta} from '../seo.js';
import {createAgencyDocuments} from './agency-documents.js';
import {createReportExport} from './report-export.js';
import {createContactsScreen} from './contacts.js';
import {createAgendaScreen} from './agenda.js';
import {youtubeId,filterTutorials} from '../tutorials.js';
import {createFinancingScreen} from './financing.js';
import {createCrmScreen,openCrmHistory} from './crm.js';
import {createDayCenter,whatsappUrl,openWhatsApp} from './workflow.js';
import {attachPropertyAssist,findPropertyDuplicates} from './property-assist.js';
import {openImportWizard} from './importer.js';
import {editContactProfile,showContactMatches} from './matching.js';
const root=document.querySelector('#app');
const tokenKey='ville_agency_session_v1';
const appState={session:null,user:null,member:null,tenant:null,subscription:null,section:'dashboard',dataTruncated:[],data:{properties:[],contacts:[],leads:[],visits:[],rental_contracts:[],rent_charges:[],owner_payouts:[],finance_entries:[],property_events:[],documents:[],property_sales:[],staff:[],website:null,property_images:[],lead_activities:[],contact_search_profiles:[],lead_routing:null},feedback:''};
const navigation=[
 ['dashboard','Visão geral'],['properties','Imóveis'],['contacts','Clientes e proprietários'],
 ['leads','CRM de interessados'],['visits','Agenda de visitas'],['sales','Vendas e comissões'],['financing','Simulador de financiamento'],['rentals','Locações e contratos'],
 ['finance','Financeiro e repasses'],['agents','Corretores'],['documents','Documentos'],['website','Meu Site'],
 ['reports','Relatórios'],['settings','Configurações'],['subscription','Assinatura'],['tutorials','Tutoriais']
];
const statuses={available:'Disponível',reserved:'Reservado',rented:'Alugado',sold:'Vendido',inactive:'Inativo',
 new:'Novo',contacted:'Em contato',visit:'Visita',proposal:'Proposta',won:'Concluído',lost:'Perdido',
 scheduled:'Agendada',completed:'Realizada',cancelled:'Cancelada'};
const types={house:'Casa',apartment:'Apartamento',land:'Terreno',commercial:'Comercial',rural:'Rural',other:'Outro'};
// Ícones vetoriais locais: sem dependências externas, fontes ou novas permissões.
const iconPaths={
 support:'<path d="M20.5 11.5a8.5 8.5 0 0 1-12.8 7.4L3 20l1.3-4.5a8.5 8.5 0 1 1 16.2-4z"/><path d="M8 7.5c1-1 1.8.9 2.1 1.7l-.7 1.1c.7 1.5 1.8 2.6 3.3 3.3l1.1-.8c.9.4 2.7 1.2 1.8 2.2-1.6 1.8-5.1-.4-6.7-2-1.5-1.5-2.5-4-.9-5.5z"/>',
 financing:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h1m6 0h1M8 15h1m6 0h1M8 19h1m6 0h1"/>',
 tutorials:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
 subscription:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-14 5h4"/>',
 dashboard:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 website:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.5 3 3.5 15 0 18M12 3c-3.5 3-3.5 15 0 18"/>',
 properties:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7H9v7H4a1 1 0 0 1-1-1z"/>',
 contacts:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5.5a3 3 0 0 1 0 5M17 15a5 5 0 0 1 4 5"/>',
 leads:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 visits:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18m6 5h2m3 0h2"/>',
 sales:'<path d="m3 17 6-6 4 4 8-8M16 7h5v5"/>',
 rentals:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3M3 5l9-3 9 3"/>',
 finance:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18m-14 7h4"/>',
 agents:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 documents:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8"/>',
 reports:'<path d="M4 20V11m5 9V4m5 16v-7m5 7V8M2 21h20"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.5 1.1-1.5 2.6-1.8-.7a8 8 0 0 1-1.9 1.1l-.3 2h-3l-.3-2a8 8 0 0 1-1.9-1.1l-1.8.7L7 16.2 8.5 15a9 9 0 0 1 0-2l-1.5-1.2L8.5 9l1.8.7a8 8 0 0 1 1.9-1.1l.3-2h3l.3 2a8 8 0 0 1 1.9 1.1l1.8-.7L21 11.8 19.5 13a8 8 0 0 1-.1 2z" transform="translate(-1 -2)"/>',
 logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 chevron:'<path d="m9 18 6-6-6-6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 arrow:'<path d="M7 17 17 7M8 7h9v9"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
 shield:'<path d="m12 2 9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6z"/><path d="m9 12 2 2 4-4"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 sparkle:'<path d="m12 3 1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8L12 3zM19 17l.7 2.3L22 20l-2.3.7L19 23l-.7-2.3L16 20l2.3-.7L19 17z"/>'
};
function uiIcon(key,size=20){
 const body=iconPaths[key]||iconPaths.dashboard;
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
}
function iconElement(key,cls=''){
 const node=document.createElement('span');node.className=cls;node.innerHTML=uiIcon(key);return node;
}
function switchTo(section){
 appState.section=section;renderSection();
 root.querySelector('.shell')?.classList.remove('menu-open');
 root.querySelector('#mobile-menu')?.setAttribute('aria-expanded','false');
}
const esc=(v)=>String(v??'');
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=esc(text);return e;};
const money=c=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(c||0)/100);
const moneyInput=c=>c==null?'':(Number(c)/100).toFixed(2).replace('.',',');
const day=x=>{
 if(!x)return '—';
 const match=String(x).match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(match)return match[3]+'/'+match[2]+'/'+match[1];
 return new Date(x).toLocaleDateString('pt-BR');
};
const localDate=()=>{
 const d=new Date(),pad=n=>String(n).padStart(2,'0');
 return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
};
const localDateTimeValue=x=>{
 if(!x)return '';
 const d=new Date(x),pad=n=>String(n).padStart(2,'0');
 return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes());
};
const dateTime=x=>x?new Date(x).toLocaleString('pt-BR'):'—';
const toCents=(v,optional=false)=>{
 const t=String(v??'').trim();
 if(optional&&!t)return null;
 if(!/^\d+([,.]\d{1,2})?$/.test(t))throw Error('Use o formato 1500,00 para os valores.');
 const [units,dec='']=t.replace(',','.').split('.');
 const n=Number(units)*100+Number(dec.padEnd(2,'0'));
 if(!Number.isSafeInteger(n)||n<0||n>100000000000)throw Error('Valor fora do limite permitido.');
 return n;
};
function saveSession(v){appState.session=v;if(v)sessionStorage.setItem(tokenKey,JSON.stringify(v));else sessionStorage.removeItem(tokenKey);}
try{appState.session=JSON.parse(sessionStorage.getItem(tokenKey)||'null');}catch{saveSession(null);}

// Apenas uma renovação de token por vez: evita invalidação de refresh tokens
// quando muitos módulos carregam simultaneamente.
let sessionRefreshPromise=null;
function refreshAgencySession(){
 if(!sessionRefreshPromise){
  const refreshToken=appState.session?.refresh_token;
  if(!refreshToken){saveSession(null);return Promise.reject(Error('Sua sessão expirou. Entre novamente.'));}
  sessionRefreshPromise=request('/auth/v1/token?grant_type=refresh_token',{
   method:'POST',data:{refresh_token:refreshToken},auth:false
  }).then(result=>{
   if(!result?.access_token||!result?.refresh_token)throw Error('Sessão não renovada.');
   saveSession({access_token:result.access_token,refresh_token:result.refresh_token,
    expires_at:Date.now()+Number(result.expires_in||3600)*1000});
  }).catch(()=>{
   saveSession(null);
   throw Error('Sua sessão expirou. Entre novamente.');
  }).finally(()=>{sessionRefreshPromise=null;});
 }
 return sessionRefreshPromise;
}
async function agencyAccessToken(){
 if(!appState.session?.access_token)throw Error('Entre com seu e-mail e senha.');
 if(Date.now()>=(appState.session.expires_at||0)-60000)await refreshAgencySession();
 return appState.session.access_token;
}
async function request(url,{method='GET',data,auth=true,prefer,retried=false}={}){
 const h={'apikey':config.supabasePublishableKey};
 if(data!==undefined)h['Content-Type']='application/json';
 let usedToken='';
 if(auth){
  usedToken=await agencyAccessToken();
  h.Authorization='Bearer '+usedToken;
 }
 if(prefer)h.Prefer=prefer;
 const res=await fetch(config.supabaseUrl+url,{
  method,headers:h,body:data===undefined?undefined:JSON.stringify(data),cache:'no-store'
 });
 let result;const raw=await res.text();
 try{result=raw?JSON.parse(raw):null;}catch{result=null;}
 if(res.status===401&&auth&&!retried){
  if(appState.session?.access_token===usedToken)await refreshAgencySession();
  return request(url,{method,data,auth,prefer,retried:true});
 }
 if(!res.ok){
  if(res.status===401&&auth)saveSession(null);
  const err=new Error(result?.message||result?.error_description||result?.error||'Falha na solicitação ('+res.status+').');
  err.status=res.status;throw err;
 }
 return result;
}
const qs=v=>encodeURIComponent(String(v));
async function list(table,columns='*',more=''){
 const id=appState.tenant.id;
 return request('/rest/v1/'+table+'?select='+columns+'&tenant_id=eq.'+qs(id)+(more?'&'+more:''));
}
async function mutate(table,values,id){
 const p='/rest/v1/'+table+(id?'?id=eq.'+qs(id)+'&tenant_id=eq.'+qs(appState.tenant.id):'');
 const response=await request(p,{method:id?'PATCH':'POST',data:id?values:{...values,tenant_id:appState.tenant.id},prefer:'return=representation'});
 if(!Array.isArray(response)||response.length!==1)throw Error('Não foi possível confirmar o registro. Atualize os dados antes de tentar novamente.');
 return response[0];
}
function loginScreen(mode='login',info=''){
 const registration=mode==='signup',claim=mode==='claim',recover=mode==='recover';
 root.innerHTML=`<div class="login-wrap"><aside class="login-side"><div class="logo">VILLE<i>.</i><small>IMOBILIÁRIO</small></div>
 <div><h1>Sua imobiliária.<br>Seu próximo nível.</h1><p>Imóveis, clientes, oportunidades e visitas organizados em um único lugar.</p></div>
 <small>Gestão inteligente para o mercado imobiliário</small></aside>
 <main class="login-main"><section class="login-card"><span class="eyebrow">VILLE • ÁREA DA IMOBILIÁRIA</span>
 <h2 id="auth-title"></h2><p class="subtext" id="auth-subtitle"></p><div id="auth-note"></div>
 <form id="auth-form" class="form-grid">
 <label class="field wide" id="auth-email-field">E-mail<input type="email" name="email" autocomplete="email" required></label>
 <label class="field wide" id="auth-password-field">Senha<input type="password" name="password" autocomplete="current-password" minlength="6" required></label>
 <label class="field wide" id="auth-slug-field" hidden>Identificador da imobiliária<input type="text" name="slug" placeholder="Ex.: costa-imoveis" autocomplete="off"></label>
 <div class="wide" style="grid-column:1/-1"><button class="primary" type="submit" id="submit-auth">Entrar</button></div>
 </form><div style="margin-top:20px;display:flex;gap:16px;flex-wrap:wrap" id="auth-links"></div>
 <p class="helper" style="margin-top:23px">Acesso com autenticação e dados exclusivos da sua imobiliária.</p>
 </section></main></div>`;
 const title={login:'Acessar minha imobiliária',signup:'Criar minha senha',claim:'Vincular imobiliária',recover:'Recuperar senha'};
 const desc={login:'Entre com seu e-mail e senha para acessar sua área de gestão.',
 signup:'Use o mesmo e-mail informado no cadastro da imobiliária e confirme-o na sua caixa de entrada.',
 claim:'Sua conta está autenticada. Informe o identificador da imobiliária cadastrada com este e-mail.',
 recover:'Enviaremos um link para redefinir sua senha.'};
 root.querySelector('#auth-title').textContent=title[mode];
 root.querySelector('#auth-subtitle').textContent=desc[mode];
 const slugField=root.querySelector('#auth-slug-field');slugField.hidden=!claim;
 const emailField=root.querySelector('#auth-email-field'),passField=root.querySelector('#auth-password-field');
 emailField.hidden=claim;passField.hidden=claim||recover;
 emailField.querySelector('input').required=!claim;
 passField.querySelector('input').required=!claim&&!recover;
 slugField.querySelector('input').required=claim;
 if(registration)passField.querySelector('input').minLength=12;
 const actions={login:'Entrar no painel',signup:'Criar acesso',claim:'Vincular e entrar',recover:'Enviar recuperação'};
 root.querySelector('#submit-auth').textContent=actions[mode];
 const links=root.querySelector('#auth-links');
 const addLink=(name,label)=>{const b=el('button','mini-link',label);b.type='button';b.addEventListener('click',()=>loginScreen(name));links.append(b);};
 if(mode!=='login')addLink('login','Voltar ao login');
 if(mode==='login'){addLink('signup','Primeiro acesso');addLink('recover','Esqueci minha senha');}
 if(mode==='claim')addLink('signup','Criar outra conta');
 if(info)showAuthNote(info,false);
 root.querySelector('#auth-form').addEventListener('submit',async e=>{
  e.preventDefault();const submit=root.querySelector('#submit-auth');submit.disabled=true;
  const f=new FormData(e.currentTarget);
  try{
   const email=esc(f.get('email')).trim().toLowerCase(),password=esc(f.get('password'));
   if(mode==='login'){
    const s=await request('/auth/v1/token?grant_type=password',{method:'POST',data:{email,password},auth:false});
    saveSession({access_token:s.access_token,refresh_token:s.refresh_token,expires_at:Date.now()+s.expires_in*1000});
    await bootstrap();
   }else if(mode==='signup'){
    if(password.length<12)throw Error('Escolha uma senha de pelo menos 12 caracteres.');
    await request('/auth/v1/signup?redirect_to='+qs(location.origin+'/painel/'),{method:'POST',data:{email,password},auth:false});
    loginScreen('login','Solicitação enviada. Confirme seu e-mail para ativar a conta antes de entrar.');
   }else if(mode==='recover'){
    await request('/auth/v1/recover?redirect_to='+qs(location.origin+'/painel/'),{method:'POST',data:{email},auth:false});
    loginScreen('login','Se o e-mail estiver cadastrado, você receberá um link de recuperação.');
   }else{
    const slug=esc(f.get('slug')).trim().toLowerCase();
    await request('/rest/v1/rpc/claim_tenant_owner',{method:'POST',data:{p_slug:slug}});
    await bootstrap();
   }
  }catch(err){showAuthNote(err.message,true);}finally{submit.disabled=false;}
 });
}
function showAuthNote(v,isError){const parent=root.querySelector('#auth-note');if(!parent)return;parent.replaceChildren(el('div','notice'+(isError?' error':''),v));}
async function bootstrap(){
 root.innerHTML='<div class="loading-screen">Validando acesso à imobiliária...</div>';
 try{
  const me=await request('/auth/v1/user');
  if(!me?.email_confirmed_at)throw Error('Confirme seu e-mail antes de continuar.');
  appState.user=me;
  const members=await request('/rest/v1/tenant_members?select=tenant_id,role&user_id=eq.'+qs(me.id)+'&limit=20');
  if(!members.length){loginScreen('claim');return;}
  const tenantIds=members.map(x=>x.tenant_id);
  const tenants=await request('/rest/v1/tenants?select=id,name,slug,state,contact_email&id=in.('+tenantIds.map(qs).join(',')+')');
  const enabled=tenants.find(t=>t.state==='enabled'&&members.some(m=>m.tenant_id===t.id))||tenants.find(t=>members.some(m=>m.tenant_id===t.id&&['owner','manager'].includes(m.role)));
  if(!enabled){showAccessDenied('Sua imobiliária está suspensa. Fale com o suporte VILLE.');return;}
  appState.tenant=enabled;
  appState.member=members.find(m=>m.tenant_id===enabled.id);
  const subs=await request('/rest/v1/subscriptions?select=status,trial_ends_at,next_due_on,paid_until,grace_days&tenant_id=eq.'+qs(enabled.id)+'&limit=1');
  appState.subscription=subs[0]||null;
  if(enabled.state!=='enabled'||!allowedBySubscription(appState.subscription)){
   if(['owner','manager'].includes(appState.member.role)){renderRestrictedSubscription();return;}
   showAccessDenied('O acesso está restrito por vencimento ou suspensão da assinatura. Fale com a VILLE.');return;}
  await reloadData();renderShell();
 }catch(e){if(e.status===401){saveSession(null);loginScreen('login','Sua sessão expirou. Entre novamente.');}
 else{loginScreen('login');showAuthNote(e.message,true);}}
}
function allowedBySubscription(s){
 if(!s||s.status==='suspended'||s.status==='cancelled')return false;
 const today=new Date(), grace=Number(s.grace_days||0);
 const dateLimit=x=>{if(!x)return false;const d=new Date(x);d.setUTCDate(d.getUTCDate()+grace);return today<=d;};
 if(s.status==='trial')return dateLimit(s.trial_ends_at);
 if(s.status==='active'||s.status==='past_due')return (s.paid_until&&new Date(s.paid_until+'T23:59:59Z')>=today)||dateLimit(s.next_due_on+'T23:59:59Z');
 return false;
}
function showAccessDenied(text){
 root.replaceChildren();
 const box=el('div','login-main');box.style.minHeight='100vh';
 const card=el('section','login-card');
 card.append(el('span','eyebrow','VILLE • ACESSO RESTRITO'),el('h2','','Acesso temporariamente indisponível'),el('p','subtext',text));
 const b=el('button','secondary','Sair');b.addEventListener('click',logout);card.append(b);box.append(card);root.append(box);
}
// Paginação evita que dashboards e relatórios usem totais falsos após 500 registros.
// Ao atingir o teto de segurança, o painel mostra um aviso explícito.
async function listComplete(table){
 const size=500,limit=10000,rows=[];
 for(let offset=0;offset<limit;offset+=size){
  const page=await list(table,'*','order=created_at.desc&limit='+size+'&offset='+offset);
  if(!Array.isArray(page))throw Error('Não foi possível consultar '+table+'.');
  rows.push(...page);
  if(page.length<size)return {rows,truncated:false};
 }
 const extra=await list(table,'id','order=created_at.desc&limit=1&offset='+limit);
 return {rows,truncated:extra.length>0};
}
async function reloadData(){
 const tables=['properties','contacts','leads','visits','rental_contracts','rent_charges','owner_payouts','finance_entries','property_events','documents','property_sales','property_images','lead_activities','contact_search_profiles'];
 const [entries,websiteRows,staff,routingRows]=await Promise.all([
  Promise.all(tables.map(listComplete)),
  list('tenant_websites','*','limit=1'),
  ['owner','manager'].includes(appState.member.role)?
   request('/rest/v1/rpc/agency_staff_list',{method:'POST',data:{p_tenant_id:appState.tenant.id}}):Promise.resolve([]),
  list('lead_routing_settings','*','limit=1')
 ]);
 tables.forEach((name,i)=>{appState.data[name]=entries[i].rows;});
 appState.dataTruncated=tables.filter((name,i)=>entries[i].truncated);
 appState.data.website=websiteRows[0]||null;
 appState.data.staff=staff;
 appState.data.lead_routing=routingRows[0]||null;
}
async function logout(){
 const token=appState.session?.access_token;
 saveSession(null);appState.tenant=null;appState.user=null;appState.member=null;appState.subscription=null;
 loginScreen();
 if(token){
  try{await fetch(config.supabaseUrl+'/auth/v1/logout',{
   method:'POST',headers:{apikey:config.supabasePublishableKey,Authorization:'Bearer '+token}
  });}catch{/* A sessão local foi encerrada mesmo sem conexão. */}
 }
}
function renderShell(){
 root.innerHTML=`<div class="shell">
 <aside class="sidebar" id="agency-sidebar">
  <div class="brand-block"><span class="brand-mark">V</span><div class="brand-words"><strong>VILLE<span>.</span></strong><small>IMOBILIÁRIO</small></div></div>
  <nav class="nav" id="nav" aria-label="Módulos da imobiliária"></nav>
  <div class="side-bottom">
   <a id="ville-support" class="ville-support" target="_blank" rel="noopener noreferrer">${uiIcon('support',19)}<span>Suporte pelo WhatsApp</span></a>
   <button type="button" id="logout" class="logout-button">${uiIcon('logout',18)}<span>Sair da plataforma</span></button>
  </div>
 </aside>
 <div class="sidebar-overlay" id="sidebar-overlay"></div>
 <div class="main">
  <div class="mobile-navigation"><button class="mobile-menu" id="mobile-menu" aria-label="Abrir menu de navegação" aria-controls="agency-sidebar" aria-expanded="false" type="button">${uiIcon('menu',21)}</button></div>
  <main class="content" id="content" tabindex="-1"></main>
 </div></div>`;
 const nav=root.querySelector('#nav');
 const groups={dashboard:'PAINEL',properties:'GESTÃO DE IMÓVEIS',contacts:'GESTÃO DE IMÓVEIS',leads:'GESTÃO DE IMÓVEIS',visits:'GESTÃO DE IMÓVEIS',sales:'NEGÓCIOS E FINANÇAS',financing:'NEGÓCIOS E FINANÇAS',rentals:'NEGÓCIOS E FINANÇAS',finance:'NEGÓCIOS E FINANÇAS',agents:'ADMINISTRAÇÃO',documents:'ADMINISTRAÇÃO',website:'ADMINISTRAÇÃO',reports:'ADMINISTRAÇÃO',settings:'ADMINISTRAÇÃO',subscription:'ADMINISTRAÇÃO',tutorials:'ADMINISTRAÇÃO'};
 let last='';
 navigation.forEach(([key,label])=>{
  if(key==='subscription'&&!['owner','manager'].includes(appState.member.role))return;
  if(appState.member.role==='agent'&&['rentals','finance','agents','documents','website'].includes(key))return;
  if(groups[key]!==last){if(last)nav.append(el('div','nav-group-label',groups[key]));last=groups[key];}
  const btn=el('button','nav-item');btn.type='button';btn.dataset.section=key;
  btn.append(iconElement(key,'nav-icon'),el('span','nav-label',label));
  btn.addEventListener('click',()=>switchTo(key));nav.append(btn);
 });
 const support=root.querySelector('#ville-support');
 support.href=whatsappUrl(config.supportWhatsApp,'Olá! Preciso de suporte no VILLE Imobiliário.');
 root.querySelector('#logout').addEventListener('click',logout);
 const menu=root.querySelector('#mobile-menu');
 const closeMenu=()=>{root.querySelector('.shell').classList.remove('menu-open');menu.setAttribute('aria-expanded','false');};
 menu.addEventListener('click',()=>{const opened=root.querySelector('.shell').classList.toggle('menu-open');menu.setAttribute('aria-expanded',String(opened));});
 root.querySelector('#sidebar-overlay').addEventListener('click',closeMenu);
 renderSection();
}
function sectionHeading(title,subtitle,onAdd){
 const head=el('div','page-title'),titles=el('div','page-title-copy');
 titles.append(el('span','eyebrow','PAINEL DA IMOBILIÁRIA'),el('h1','',title),el('p','',subtitle));head.append(titles);
 if(onAdd){const b=el('button','primary');b.append(iconElement('plus','button-icon'),document.createTextNode(' Novo registro'));b.addEventListener('click',onAdd);head.append(b);}
 return head;
}
function panel(title,sub){
 const p=el('section','panel'),heading=el('div','panel-heading');
 const text=el('div','panel-heading-copy');text.append(el('h2','',title));
 if(sub)text.append(el('p','',sub));
 heading.append(text);p.append(heading);return p;
}
function rowsTable(headers,rows,renderCells,emptyKey='default'){
 const wrap=el('div','table-wrap'),table=el('table','data-table'),thead=el('thead'),hrow=el('tr'),tbody=el('tbody');
 for(const h of headers)hrow.append(el('th','',h));
 thead.append(hrow);table.append(thead);
 if(headers.length<=3)wrap.classList.add('compact-table');
 if(!rows.length){
  // Um contexto explícito por tabela evita mensagens incorretas baseadas
  // em nomes de colunas (ex.: "Data" em lançamentos financeiros).
  const emptyMessages={
   default:['Nenhum registro por enquanto','Novas informações aparecerão nesta lista quando forem cadastradas.','dashboard'],
   search:['Nenhum resultado encontrado','Tente outra palavra ou limpe a busca para visualizar os registros.','dashboard'],
   recentProperties:['Nenhum imóvel recente','Os imóveis cadastrados aparecerão aqui.','properties'],
   upcomingVisits:['Nenhuma visita agendada','Os próximos compromissos aparecerão aqui quando forem marcados.','visits'],
   properties:['Nenhum imóvel cadastrado','Os imóveis da imobiliária aparecerão aqui assim que forem cadastrados.','properties'],
   contacts:['Nenhum contato cadastrado','Cadastre clientes e proprietários para organizar seus relacionamentos.','contacts'],
   leads:['Nenhuma oportunidade cadastrada','As oportunidades criadas no CRM ou recebidas pelo site aparecerão aqui.','leads'],
   visits:['Nenhuma visita cadastrada','Agende uma visita para acompanhar os compromissos com clientes.','visits'],
   rentalContracts:['Nenhum contrato de locação','Crie um contrato para acompanhar os aluguéis da imobiliária.','rentals'],
   rentCharges:['Nenhuma cobrança de aluguel','As cobranças aparecerão aqui após a ativação dos contratos de locação.','rentals'],
   propertySales:['Nenhuma venda registrada','As vendas concluídas e comissões calculadas aparecerão aqui.','sales'],
   financeEntries:['Nenhum lançamento financeiro','Registre uma receita ou despesa para começar o histórico financeiro.','finance'],
   ownerPayouts:['Nenhum repasse gerado','Os repasses aparecerão após a confirmação do recebimento dos aluguéis.','finance'],
   staff:['Nenhum profissional vinculado','Os usuários autorizados da imobiliária aparecerão aqui.','agents'],
   documents:['Nenhum documento cadastrado','Envie um arquivo e vincule-o a um imóvel ou cliente.','documents'],
   teamActivity:['Sem atividade da equipe','Os indicadores dos profissionais aparecerão quando houver registros.','agents'],
   websiteProperties:['Nenhum imóvel para exibir','Cadastre imóveis e escolha quais estarão visíveis na vitrine pública.','website']
  };
  const [title,description,iconName]=emptyMessages[emptyKey]||emptyMessages.default;
  const tr=el('tr'),td=el('td','empty');
  td.colSpan=headers.length;
  const state=el('div','empty-state');
  state.append(iconElement(iconName,'empty-state-icon'),
   el('strong','',title),el('span','',description));
  td.append(state);tr.append(td);tbody.append(tr);
 }
 for(const r of rows){
  const tr=el('tr');for(const entry of renderCells(r)){
   const td=el('td');if(entry&&typeof entry==='object'&&entry.status){td.append(el('span','status'+(entry.ok?' ok':entry.warn?' warn':''),entry.status));}
   else if(entry&&typeof entry==='object'&&entry.actions){const box=el('div','table-actions');for(const [label,fn] of entry.actions){const b=el('button','tiny',label);b.addEventListener('click',fn);box.append(b);}td.append(box);}
   else td.textContent=esc(entry);
   tr.append(td);
  }
  tbody.append(tr);
 }
 table.append(tbody);wrap.append(table);return wrap;
}
function currentSummary(){
 const {properties,contacts,leads,visits}=appState.data;
 const available=properties.filter(p=>p.status==='available').length;
 const active=leads.filter(l=>!['won','lost'].includes(l.stage)).length;
 const upcoming=visits.filter(v=>v.status==='scheduled'&&new Date(v.scheduled_at)>=new Date()).length;
 return {available,active,upcoming};
}

function dashboardTrafficWidget(){
 const card=el('section','dashboard-traffic-card');
 const side=el('div','dashboard-traffic-side');
 const icon=iconElement('website','dashboard-traffic-icon');
 const text=el('div','dashboard-traffic-copy');
 text.append(el('span','eyebrow','DESEMPENHO DO SITE'),el('h3','','Visitantes da sua imobiliária'),
  el('p','','Visitantes estimados da vitrine nos últimos 30 dias.'));
 side.append(icon,text);
 const detail=el('div','dashboard-traffic-value');
 const number=el('strong','','—'),legend=el('small','','Carregando estatísticas...');
 detail.append(number,legend);
 const go=el('button','secondary dashboard-traffic-action','Ver estatísticas');
 go.type='button';go.addEventListener('click',()=>switchTo('website'));
 card.append(side,detail,go);
 queueMicrotask(async()=>{
  try{
   const summary=await request('/rest/v1/rpc/website_analytics_summary',{
    method:'POST',data:{p_tenant_id:appState.tenant.id,p_period:'30d'}
   });
   if(!card.isConnected)return;
   if(!summary||!Number.isFinite(Number(summary.unique_visitors)))throw Error('Sem dados');
   number.textContent=new Intl.NumberFormat('pt-BR').format(Number(summary.unique_visitors));
   legend.textContent='Visitantes estimados • últimos 30 dias';
  }catch{
   if(!card.isConnected)return;
   number.textContent='—';
   legend.textContent='Estatísticas temporariamente indisponíveis';
   const retry=el('button','dashboard-traffic-retry','Tentar novamente');
   retry.type='button';retry.addEventListener('click',()=>{card.replaceWith(dashboardTrafficWidget());});
   detail.append(retry);
  }
 });
 return card;
}

function firstAccessGuide(){
 if(appState.data.properties.length||appState.data.website?.is_published)return null;
 const section=el('section','welcome-guide');
 const intro=el('div','welcome-guide-intro');
 intro.append(el('span','eyebrow','SEU PRIMEIRO ACESSO'),el('h3','','Sua imobiliária já tem um espaço no VILLE.'),
  el('p','','Comece com três ações simples para preparar sua operação.'));
 section.append(intro);
 const actions=el('div','welcome-guide-actions');
 for(const [step,title,description,action] of [
  ['01','Cadastrar primeiro imóvel','Adicione as características e fotos do imóvel.',()=>openForm('properties')],
  ['02','Personalizar seu site','Escolha a marca, as cores e prepare sua vitrine.',()=>switchTo('website')],
  ['03','Cadastrar um cliente','Organize seus primeiros contatos.',()=>openForm('contacts')]
 ]){
  const button=el('button','welcome-guide-step');
  button.type='button';
  button.append(el('span','welcome-guide-number',step));
  const copy=el('span','welcome-guide-step-copy');
  copy.append(el('strong','',title),el('small','',description));
  button.append(copy,iconElement('arrow','welcome-guide-arrow'));
  button.addEventListener('click',action);
  actions.append(button);
 }
 section.append(actions);
 return section;
}

function dashboard(){
 const content=el('div','dashboard-page');
 const summary=currentSummary(),canManage=['owner','manager'].includes(appState.member.role);
 const hero=el('section','dashboard-hero');
 const heroCopy=el('div','hero-copy'),chip=el('span','hero-chip');
 chip.append(iconElement('sparkle'),document.createTextNode(' SUA CENTRAL DE GESTÃO'));
 heroCopy.append(chip,el('h2','','Tudo o que sua imobiliária precisa, em um só lugar.'));
 heroCopy.append(el('p','','Acompanhe seus imóveis, organize oportunidades e mantenha o dia a dia sob controle.'));
 const heroActions=el('div','hero-actions');
 const newProperty=el('button','hero-primary');
 newProperty.append(iconElement(canManage?'plus':'properties'),document.createTextNode(canManage?' Cadastrar imóvel':'Ver meus imóveis'));
 newProperty.addEventListener('click',()=>canManage?openForm('properties'):switchTo('properties'));
 const agenda=el('button','hero-secondary');agenda.append(iconElement('visits'),document.createTextNode(' Ver agenda'));
 agenda.addEventListener('click',()=>switchTo('visits'));
 heroActions.append(newProperty,agenda);heroCopy.append(heroActions);
 const artwork=el('div','hero-artwork');
 artwork.setAttribute('aria-hidden','true');
 const heroTile=el('div','hero-tile');
 const tileIcon=iconElement('properties','hero-tile-icon');
 const tileMain=el('div','hero-tile-text');
 tileMain.append(el('small','','PORTFÓLIO ATUAL'),el('strong','',appState.data.properties.length),el('span','','imóveis cadastrados'));
 heroTile.append(tileIcon,tileMain);
 const orbit=el('div','hero-orbit');
 orbit.append(el('span','hero-orbit-dot'),iconElement('sales','hero-orbit-icon'));
 artwork.append(orbit,heroTile);
 hero.append(heroCopy,artwork);content.append(hero);
 if(canManage){const guide=firstAccessGuide();if(guide)content.append(guide);}
 const stats=[
  {label:'Imóveis cadastrados',value:appState.data.properties.length,foot:'Total no seu portfólio',icon:'properties',color:'blue'},
  {label:'Imóveis disponíveis',value:summary.available,foot:'Prontos para negociar',icon:'check',color:'teal'},
  {label:'Oportunidades abertas',value:summary.active,foot:'Clientes em atendimento',icon:'leads',color:'coral'},
  {label:'Visitas agendadas',value:summary.upcoming,foot:'Próximos compromissos',icon:'visits',color:'violet'}
 ];
 const cards=el('div','grid4');
 for(const stat of stats){
  const card=el('section','stat stat-'+stat.color);
  const top=el('div','stat-head');
  top.append(el('span','stat-label',stat.label),iconElement(stat.icon,'stat-icon'));
  card.append(top,el('strong','stat-value',stat.value));
  const bottom=el('div','stat-bottom');
  bottom.append(el('span','stat-indicator'),el('small','stat-foot',stat.foot));
  card.append(bottom);cards.append(card);
 }
 content.append(cards);
 content.append(createDayCenter({appState,el,contactName,propertyName,openForm,switchTo,crmContext,openCrmHistory}));
 if(canManage)content.append(dashboardTrafficWidget());
 const quick=el('div','quick-section');
 const quickHead=el('div','quick-heading');quickHead.append(el('h2','','Acesso rápido'),el('p','','O que você deseja fazer agora?'));quick.append(quickHead);
 const actions=el('div','quick-grid');
 const entries=[
  ['properties','Imóveis','Gerencie seu portfólio de propriedades.'],
  ['contacts','Clientes','Organize novos clientes e proprietários.'],
  ['visits','Agenda','Acompanhe e organize suas visitas.']
 ];
 for(const [key,label,description] of entries){
  const button=el('button','quick-card');
  button.append(iconElement(key,'quick-icon'));
  const body=el('div','quick-copy');body.append(el('strong','',label),el('small','',description));
  button.append(body,iconElement('arrow','quick-arrow'));
  button.addEventListener('click',()=>switchTo(key));actions.append(button);
 }
 quick.append(actions);content.append(quick);
 const two=el('div','two dashboard-lists'),recent=panel('Imóveis recentes','Últimos imóveis adicionados ao seu portfólio'),
       upcomingPanel=panel('Próximas visitas','Compromissos organizados por data');
 const recentRows=appState.data.properties.slice(0,6);
 recent.append(rowsTable(['Imóvel','Cidade','Situação'],recentRows,p=>[p.title,p.city,{status:statuses[p.status]||p.status,ok:p.status==='available'}],"recentProperties"));
 const visits=appState.data.visits.filter(v=>v.status==='scheduled'&&new Date(v.scheduled_at)>=new Date()).sort((a,b)=>new Date(a.scheduled_at)-new Date(b.scheduled_at)).slice(0,6);
 upcomingPanel.append(rowsTable(['Data','Imóvel','Cliente'],visits,v=>[dateTime(v.scheduled_at),propertyName(v.property_id),contactName(v.contact_id)],"upcomingVisits"));
 const recentFooter=el('button','panel-link');recentFooter.append(document.createTextNode('Ver todos os imóveis '),iconElement('arrow'));
 recentFooter.addEventListener('click',()=>switchTo('properties'));recent.append(recentFooter);
 const visitFooter=el('button','panel-link');visitFooter.append(document.createTextNode('Abrir agenda '),iconElement('arrow'));
 visitFooter.addEventListener('click',()=>switchTo('visits'));upcomingPanel.append(visitFooter);
 two.append(recent,upcomingPanel);content.append(two);
 const alerts=buildAlerts(),alertPanel=panel('Central de alertas','Avisos sobre vencimentos, contratos e visitas.');
 alertPanel.classList.add('dashboard-alerts');
 const alertTitle=alertPanel.querySelector('h2');if(alertTitle)alertTitle.prepend(iconElement('bell','panel-title-icon'));
 if(alerts.length)alerts.slice(0,8).forEach(message=>{const item=el('div','alert-banner');item.append(iconElement('bell'),el('span','',message));alertPanel.append(item);});
 else {const allGood=el('div','all-clear');allGood.append(iconElement('check','all-clear-icon'));
  const clearText=el('div');clearText.append(el('strong','','Nenhum alerta pendente'),el('span','','Quando houver prazos ou compromissos próximos, eles aparecerão aqui.'));
  allGood.append(clearText);alertPanel.append(allGood);}
 content.append(alertPanel);
 return content;
}
function propertyName(id){return appState.data.properties.find(x=>x.id===id)?.title||'—';}
function contactName(id){return appState.data.contacts.find(x=>x.id===id)?.full_name||'—';}
function crmContext(){
 return {appState,el,sectionHeading,contactName,propertyName,openForm,mutate,request,
  reloadData,renderSection,asyncOperation,dialogForm,toCents,moneyInput,money,day};
}
function crmScreen(){return createCrmScreen(crmContext());}
function profileContext(){return {appState,el,dialogForm,mutate,toCents,moneyInput,money,day};}


function filterPropertyCatalog(rows,filters){
 const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
 const term=normalize(filters.term).trim(), location=normalize(filters.location).trim();
 const price=p=>p.purpose==='rent'||filters.purpose==='rent'?p.rental_price_cents:p.sale_price_cents;
 const results=rows.filter(p=>{
  if(term&&!Object.values(p).some(v=>typeof v==='string'&&normalize(v).includes(term)))return false;
  if(filters.purpose&&p.purpose!==filters.purpose&&p.purpose!=='both')return false;
  if(filters.type&&p.property_type!==filters.type)return false;
  if(filters.status&&p.status!==filters.status)return false;
  if(filters.site&&Boolean(p.published)!==(filters.site==='published'))return false;
  if(location&&!normalize([p.city,p.neighborhood].filter(Boolean).join(' ')).includes(location))return false;
  if(filters.maxPrice!==''&&filters.maxPrice!=null){
   const value=price(p);if(value==null||Number(value)>Number(filters.maxPrice)*100)return false;
  }
  return true;
 });
 if(filters.order==='name')results.sort((a,b)=>String(a.title??'').localeCompare(String(b.title??''),'pt-BR'));
 if(filters.order==='priceAsc'||filters.order==='priceDesc')results.sort((a,b)=>{
  const av=price(a),bv=price(b);if(av==null)return bv==null?0:1;if(bv==null)return -1;
  return (Number(av)-Number(bv))*(filters.order==='priceAsc'?1:-1);
 });
 return results;
}
function agencyDocuments(){return createAgencyDocuments({appState,el,money,day,request,types,sitePath,whatsappUrl});}
function propertyCatalogScreen(){
 const content=el('div','property-catalog'),writable=['owner','manager'].includes(appState.member.role);
 const heading=el('div','page-title catalog-heading'),title=el('h1','','Imóveis');
 heading.append(title);
 const button=(label,cls,fn)=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;};
 if(writable)heading.append(button('+ Novo imóvel','primary',()=>openForm('properties')));
 content.append(heading);
 if(appState.feedback){content.append(el('div','notice',appState.feedback));appState.feedback='';}
 const toolbar=el('div','catalog-toolbar'),search=el('input','search');
 search.type='search';search.placeholder='Buscar imóvel...';search.setAttribute('aria-label','Buscar imóvel');
 const select=(label,options)=>{const s=el('select','catalog-select');s.setAttribute('aria-label',label);
  for(const [value,text] of options){const o=el('option','',text);o.value=value;s.append(o);}return s;};
 const order=select('Ordenar imóveis',[['','Mais recentes'],['name','Nome (A–Z)'],['priceAsc','Menor preço'],['priceDesc','Maior preço']]);
 const filterButton=button('Filtros','secondary',()=>{filterPanel.hidden=!filterPanel.hidden;filterButton.setAttribute('aria-expanded',String(!filterPanel.hidden));});
 filterButton.setAttribute('aria-expanded','false');filterButton.setAttribute('aria-controls','catalog-filters');
 const modes=el('div','catalog-modes');modes.setAttribute('role','group');modes.setAttribute('aria-label','Modo de visualização');
 let mode=appState.propertyCatalogMode||'cards',page=0;
 const cardsButton=button('Cartões','secondary',()=>{mode='cards';appState.propertyCatalogMode=mode;page=0;draw();});
 const listButton=button('Lista','secondary',()=>{mode='list';appState.propertyCatalogMode=mode;page=0;draw();});
 modes.append(cardsButton,listButton);
 const menu=(label,actions)=>{const d=el('details','catalog-menu'),s=el('summary','secondary','•••');s.setAttribute('aria-label',label);s.title=label;
  const items=el('div','catalog-menu-items');for(const [name,fn] of actions)items.append(button(name,'catalog-menu-action',()=>{d.open=false;fn();}));
  d.addEventListener('keydown',e=>{if(e.key==='Escape'){d.open=false;s.focus();}});
  d.addEventListener('focusout',e=>{if(!d.contains(e.relatedTarget))d.open=false;});
  d.append(s,items);return d;};
 const refresh=async()=>{try{await reloadData();renderSection();}catch(e){appState.feedback=e.message;renderSection();}};
 const moreActions=[['Atualizar',refresh]];
 if(writable)moreActions.push(['Importar planilha',()=>openImportWizard({el,appState,mutate,reloadData,renderSection},'properties')]);
 toolbar.append(search,filterButton,order,modes,menu('Mais opções de imóveis',moreActions));content.append(toolbar);
 const filterPanel=el('div','catalog-filters');filterPanel.id='catalog-filters';filterPanel.hidden=true;
 const purpose=select('Finalidade',[['','Todas as finalidades'],['sale','Venda'],['rent','Aluguel']]);
 const type=select('Tipo de imóvel',[['','Todos os tipos'],...Object.entries(types)]);
 const status=select('Situação',[['','Todas as situações'],...Object.entries(statuses).filter(([key])=>['available','reserved','rented','sold','inactive'].includes(key))]);
 const site=select('Publicação no site',[['','Site: todos'],['published','Publicado'],['hidden','Oculto']]);
 const location=el('input','search');location.placeholder='Cidade ou bairro';location.setAttribute('aria-label','Cidade ou bairro');
 const maxPrice=el('input','search');maxPrice.type='number';maxPrice.min='0';maxPrice.step='0.01';maxPrice.placeholder='Preço máximo (R$)';maxPrice.setAttribute('aria-label','Preço máximo em reais');
 const fields=[purpose,type,status,site,location,maxPrice];
 const clear=button('Limpar filtros','secondary',()=>{fields.forEach(f=>f.value='');search.value='';page=0;draw();});
 filterPanel.append(...fields,clear);content.append(filterPanel);
 const count=el('p','catalog-count');count.setAttribute('aria-live','polite');
 const holder=el('div','catalog-results'),pager=el('div','catalog-pager');content.append(count,holder,pager);
 const purposeLabel=p=>p.purpose==='both'?'Venda e aluguel':p.purpose==='rent'?'Aluguel':'Venda';
 const priceText=(value,suffix='')=>value==null?'Sob consulta':money(value)+suffix;
 const prices=p=>p.purpose==='both'?[['Venda',priceText(p.sale_price_cents)],['Aluguel',priceText(p.rental_price_cents,'/mês')]]:p.purpose==='rent'?[['',priceText(p.rental_price_cents,'/mês')]]:[['',priceText(p.sale_price_cents)]];
 const documents=agencyDocuments();
 const sharing=p=>[['Compartilhar imóvel',()=>documents.shareProperty(p)],['Ficha do imóvel (PDF)',()=>documents.propertySheet(p)]];
 const toggleFeatured=async(p)=>{
  if(!writable||(!p.featured&&(!p.published||p.status!=='available')))return;
  await asyncOperation(async()=>{const row=await mutate('properties',{featured:!p.featured},p.id);if(row.featured!==!p.featured)throw Error('O imóvel precisa estar publicado e disponível.');},p.featured?'Imóvel retirado dos destaques.':'Imóvel destacado no site.');
 };
 const featureAction=p=>p.featured||p.published&&p.status==='available'?[[p.featured?'Retirar destaque':'Destacar no site',()=>toggleFeatured(p)]]:[];
 const actions=p=>writable?[['Editar',()=>openForm('properties',p)],['Fotos',()=>propertyGallery(p)],['Histórico',()=>showHistory(p)],[p.published?'Ocultar do site':'Publicar no site',()=>togglePropertyPublish(p)],...featureAction(p),...sharing(p)]:sharing(p);
 function draw(){
  const term=search.value.trim();
  const filtered=filterPropertyCatalog(appState.data.properties,{term,purpose:purpose.value,type:type.value,status:status.value,site:site.value,location:location.value,maxPrice:maxPrice.value,order:order.value});
  const hasFilters=Boolean(term||fields.some(f=>f.value!==''));
  filterButton.textContent=fields.some(f=>f.value!=='')?'Filtros •':'Filtros';
  count.textContent=filtered.length+' '+(filtered.length===1?'imóvel':'imóveis')+(filtered.length!==appState.data.properties.length?' de '+appState.data.properties.length:'');
  cardsButton.setAttribute('aria-pressed',String(mode==='cards'));listButton.setAttribute('aria-pressed',String(mode==='list'));
  const pageSize=24,totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
  page=Math.max(0,Math.min(page,totalPages-1));const rows=filtered.slice(page*pageSize,(page+1)*pageSize);
  pager.replaceChildren();
  if(totalPages>1){const prev=button('Anterior','secondary',()=>{page--;draw();holder.scrollIntoView({block:'start'});});
   const next=button('Próxima','secondary',()=>{page++;draw();holder.scrollIntoView({block:'start'});});
   prev.disabled=page===0;next.disabled=page===totalPages-1;pager.append(prev,el('span','','Página '+(page+1)+' de '+totalPages),next);}
  if(mode==='list'){
   holder.replaceChildren(rowsTable(['Imóvel','Tipo','Finalidade','Localização','Preço','Situação','Site','Ações'],rows,p=>[
    p.title,types[p.property_type],purposeLabel(p),[p.neighborhood,p.city].filter(Boolean).join(' · '),
    prices(p).map(([label,value])=>[label,value].filter(Boolean).join(': ')).join(' / '),
    {status:statuses[p.status]||p.status,ok:p.status==='available'},{status:p.featured&&p.published&&p.status==='available'?'★ Destaque':p.published?'Publicado':'Oculto',ok:p.published},{actions:actions(p)}],term ? 'search' : 'properties'));
   if(!rows.length&&hasFilters&&!term)holder.replaceChildren(rowsTable(['Imóvel'],[],()=>[],'search'));
   return;
  }
  if(!rows.length){const empty=el('div','catalog-empty');empty.append(iconElement('properties','catalog-empty-icon'),el('strong','',hasFilters?'Nenhum resultado encontrado':'Nenhum imóvel cadastrado'));
   empty.append(el('span','',hasFilters?'Altere a busca ou os filtros.':'Cadastre seu primeiro imóvel.'));
   if(hasFilters)empty.append(button('Limpar filtros','secondary',()=>clear.click()));
   else if(writable)empty.append(button('+ Novo imóvel','primary',()=>openForm('properties')));
   holder.replaceChildren(empty);return;}
  const grid=el('div','catalog-grid'),photos=new Map(),pending=[];
  for(const item of appState.data.property_images){
   const previous=photos.get(item.property_id);
   if(!previous||Number(item.position)<Number(previous.position))photos.set(item.property_id,item);
  }
  for(const p of rows){
   const card=el('article','catalog-card'),cover=el('div','catalog-cover'),fallback=el('div','catalog-photo-fallback');
   fallback.append(iconElement('properties','catalog-photo-icon'),el('span','','Sem foto'));cover.append(fallback);
   const photo=photos.get(p.id);
   if(photo?.storage_path&&String(photo.storage_path).startsWith(appState.tenant.id+'/')){
    const image=el('img','catalog-photo');image.alt='Foto de '+p.title;image.hidden=true;image.decoding='async';
    fallback.lastChild.textContent='Carregando foto…';
    image.addEventListener('load',()=>{image.hidden=false;fallback.hidden=true;},{once:true});
    image.addEventListener('error',()=>{fallback.lastChild.textContent='Foto indisponível';},{once:true});
    cover.append(image);pending.push({image,path:photo.storage_path,fallback});
   }
   const tags=el('div','catalog-tags'),state=el('span','catalog-state',statuses[p.status]||p.status||'—');
   state.dataset.available=String(p.status==='available');tags.append(state,el('span','catalog-site',p.published?'Publicado':'Oculto'));cover.append(tags);
   if(writable||p.featured){const star=button(p.featured?'★':'☆','catalog-feature-star'+(p.featured?' is-featured':''),()=>toggleFeatured(p));star.disabled=!writable||(!p.featured&&(!p.published||p.status!=='available'));star.title=star.disabled?(p.featured?'Imóvel em destaque':'Publique um imóvel disponível para destacá-lo'):(p.featured?'Retirar destaque':'Destacar no site');star.setAttribute('aria-label',star.title);star.setAttribute('aria-pressed',String(Boolean(p.featured)));cover.append(star);}
   const body=el('div','catalog-body'),name=el('h2','',p.title||'Imóvel');name.title=p.title||'';
   body.append(name,el('p','catalog-location',[p.neighborhood,p.city].filter(Boolean).join(' · ')||'Localização não informada'),el('p','catalog-type',[types[p.property_type],purposeLabel(p)].filter(Boolean).join(' · ')));
   const priceBox=el('div','catalog-prices');for(const [label,value] of prices(p)){const line=el('div','catalog-price');if(label)line.append(el('small','',label));line.append(el('strong','',value));priceBox.append(line);}body.append(priceBox);
   const metrics=[[p.bedrooms,'quarto','quartos'],[p.bathrooms,'banheiro','banheiros'],[p.parking_spaces,'vaga','vagas']].filter(([v])=>Number(v)>0).map(([v,singular,plural])=>v+' '+(Number(v)===1?singular:plural));
   if(Number(p.area_m2)>0)metrics.push(p.area_m2+' m²');
   if(metrics.length)body.append(el('p','catalog-metrics',metrics.join(' · ')));
   card.append(cover,body);
   {const footer=el('div','catalog-card-actions'),all=actions(p);
    if(writable)footer.append(button('Editar','secondary',all[0][1]),button('Fotos','secondary',all[1][1]));
    footer.append(button('Compartilhar','secondary catalog-share',()=>documents.shareProperty(p)),menu('Mais ações: '+p.title,writable?all.slice(2):all.slice(1)));card.append(footer);}
   grid.append(card);
  }
  holder.replaceChildren(grid);
  if(pending.length)queueMicrotask(async()=>{
   try{
    const response=await request('/functions/v1/website-media',{method:'POST',data:{slug:appState.tenant.slug,preview:true,paths:[...new Set(pending.map(x=>x.path))]}});
    for(const {image,path,fallback} of pending){if(!image.isConnected)continue;const url=response?.urls?.[path];if(url)image.src=url;else fallback.lastChild.textContent='Foto indisponível';}
   }catch{for(const {fallback} of pending)if(fallback.isConnected)fallback.lastChild.textContent='Foto indisponível';}
  });
 }
 for(const field of [search,...fields,order])field.addEventListener(field.tagName==='SELECT'?'change':'input',()=>{page=0;draw();});
 draw();return content;
}

function listScreen(kind){
 if(kind==='properties')return propertyCatalogScreen();
 if(kind==='leads')return crmScreen();
 if(kind==='visits')return createAgendaScreen({appState,el,openForm,contactName,propertyName,statuses,openWhatsApp,whatsappUrl,dateTime,openCrmHistory,crmContext});
 if(kind==='contacts')return createContactsScreen({appState,el,day,dateTime,money,types,statuses,openForm,openImportWizard,mutate,reloadData,renderSection,profileContext,editContactProfile,showContactMatches,whatsappUrl,openWhatsApp,openDocument});
 const meta={
  properties:['Imóveis','Cadastre e organize propriedades para venda e locação.'],
  contacts:['Clientes e proprietários','Centralize seus contatos e relacionamentos.'],
  leads:['CRM de interessados','Acompanhe cada oportunidade até a conclusão.'],
  visits:['Agenda de visitas','Organize visitas de clientes aos imóveis.']
 };
 const [title,sub]=meta[kind],content=el('div');
 const writable=kind!=='properties'||['owner','manager'].includes(appState.member.role);
 content.append(sectionHeading(title,sub,writable?()=>openForm(kind):null));
 if(appState.feedback){content.append(el('div','notice',appState.feedback));appState.feedback='';}
 const bar=el('div','toolbar'),search=el('input','search');search.placeholder='Pesquisar registros...';search.type='search';bar.append(search);
 const refresh=el('button','secondary','Atualizar');refresh.addEventListener('click',async()=>{refresh.disabled=true;try{await reloadData();renderSection();}catch(e){appState.feedback=e.message;renderSection();}});
 bar.append(refresh);
 if((kind==='contacts'||kind==='properties')&&writable){
  const importer=el('button','secondary','Importar planilha');
  importer.type='button';
  importer.addEventListener('click',()=>openImportWizard({el,appState,mutate,reloadData,renderSection},kind));
  bar.append(importer);
 }
 content.append(bar);
 const p=panel('Registros cadastrados','Os dados são exclusivos da sua imobiliária.'),holder=el('div');
 p.append(holder);content.append(p);
 function draw(){
  const term=search.value.trim().toLocaleLowerCase('pt-BR');
  const data=appState.data[kind].filter(r=>Object.values(r).some(v=>typeof v==='string'&&v.toLocaleLowerCase('pt-BR').includes(term)));
  const action=r=>({actions:
   kind==='properties'?[['Editar',()=>openForm(kind,r)],['Histórico',()=>showHistory(r)]]:
   kind==='contacts'?[['Editar',()=>openForm(kind,r)],
    ...(whatsappUrl(r.phone)?[['WhatsApp',()=>openWhatsApp(r.phone,'Olá, '+r.full_name+'! Tudo bem?')]]:[]),
    ['Perfil de busca',()=>editContactProfile(profileContext(),r)],
    ['Imóveis compatíveis',()=>showContactMatches(profileContext(),r)]]:
   kind==='visits'?[['Editar',()=>openForm(kind,r)],
    ...(whatsappUrl(appState.data.contacts.find(c=>c.id===r.contact_id)?.phone)?[[
     'Confirmar pelo WhatsApp',()=>{
      const contact=appState.data.contacts.find(c=>c.id===r.contact_id);
      openWhatsApp(contact?.phone,'Olá, '+contactName(r.contact_id)+'! Gostaria de confirmar nossa visita ao imóvel '+propertyName(r.property_id)+' no dia '+dateTime(r.scheduled_at)+'.');
     }
    ]]:[])]:
   [['Editar',()=>openForm(kind,r)]]});
  if(kind==='properties')holder.replaceChildren(rowsTable(['Imóvel','Tipo','Finalidade','Localização','Preço','Situação','Site','Ações'],data,r=>[
   r.title,types[r.property_type],r.purpose==='both'?'Venda e aluguel':r.purpose==='rent'?'Aluguel':'Venda',r.city,
   r.purpose==='rent'?money(r.rental_price_cents):money(r.sale_price_cents),{status:statuses[r.status],ok:r.status==='available'},{status:r.published?'Publicado':'Oculto',ok:r.published},writable?{actions:[['Editar',()=>openForm(kind,r)],['Fotos',()=>propertyGallery(r)],['Histórico',()=>showHistory(r)],[r.published?'Ocultar do site':'Publicar no site',()=>togglePropertyPublish(r)]]}:'—'],term ? 'search' : 'properties'));
  if(kind==='contacts')holder.replaceChildren(rowsTable(['Nome','Perfil','Contato','Cadastro','Ações'],data,r=>[
   r.full_name,({lead:'Interessado',buyer:'Comprador',tenant:'Locatário',owner:'Proprietário',other:'Outro'})[r.kind]||r.kind,
   r.phone||r.email||'—',day(r.created_at),action(r)],term ? 'search' : 'contacts'));
  if(kind==='leads')holder.replaceChildren(rowsTable(['Cliente','Imóvel','Etapa','Origem','Cadastro','Ações'],data,r=>[
   contactName(r.contact_id),propertyName(r.property_id),{status:statuses[r.stage],ok:r.stage==='won'},r.source,day(r.created_at),action(r)],term ? 'search' : 'leads'));
  if(kind==='visits')holder.replaceChildren(rowsTable(['Data','Cliente','Imóvel','Situação','Ações'],data,r=>[
   dateTime(r.scheduled_at),contactName(r.contact_id),propertyName(r.property_id),
   {status:statuses[r.status],ok:r.status==='completed',warn:r.status==='cancelled'},action(r)],term ? 'search' : 'visits'));
 }
 search.addEventListener('input',draw);draw();return content;
}
function inputField(f,value){
 const label=el('label','field'+(f.wide?' wide':''));
 label.append(el('span','',f.label));
 const input=document.createElement(f.kind==='select'?'select':f.kind==='textarea'?'textarea':'input');
 input.name=f.key;
 if(f.kind==='select'){for(const [v,t] of f.options){const option=el('option','',t);option.value=v;input.append(option);}}
 else if(f.kind==='textarea'){input.rows=3;if(f.max)input.maxLength=f.max;}
 else {input.type=f.kind||'text';input.maxLength=f.max||250;}
 input.required=Boolean(f.required);
 if(f.placeholder)input.placeholder=f.placeholder;
 if(f.readonly)input.disabled=true;
 input.value=value==null?'':String(value);
 label.append(input);
 return label;
}
function schema(kind,row){
 const contactOptions=[['','Selecione um contato'],...appState.data.contacts.filter(x=>!x.archived||x.id===row?.contact_id).map(x=>[x.id,x.full_name+(x.archived?' (arquivado)':'')])];
 const propertyOptions=[['','Selecione um imóvel'],...appState.data.properties.map(x=>[x.id,x.title])];
 if(kind==='properties')return [
  {key:'title',label:'Título do imóvel',required:true,wide:true},
  {key:'property_type',label:'Tipo do imóvel',kind:'select',options:Object.entries(types)},
  {key:'purpose',label:'Finalidade',kind:'select',options:[['sale','Venda'],['rent','Aluguel'],['both','Venda e aluguel']]},
  {key:'owner_contact_id',label:'Proprietário (opcional)',kind:'select',wide:true,options:[['','Não vinculado'],...appState.data.contacts.filter(x=>(x.kind==='owner'&&!x.archived)||x.id===row?.owner_contact_id).map(x=>[x.id,x.full_name+(x.archived?' (arquivado)':'')])]},
  {key:'listing_code',label:'Código de referência',placeholder:'EX.: AP-001',max:30},
  {key:'postal_code',label:'CEP',placeholder:'Somente números',max:9},
  {key:'city',label:'Cidade',required:true},
  {key:'neighborhood',label:'Bairro'},
  {key:'address_note',label:'Endereço complementar (não publicado)',wide:true,max:250},
  {key:'sale_price',label:'Valor de venda (R$)',placeholder:'Ex.: 250000,00'},
  {key:'rental_price',label:'Aluguel mensal (R$)',placeholder:'Ex.: 1500,00'},
  {key:'condominium_fee',label:'Condomínio mensal (R$)',placeholder:'Ex.: 550,00'},
  {key:'iptu_monthly',label:'IPTU mensal (R$)',placeholder:'Ex.: 125,00'},
  {key:'bedrooms',label:'Quartos',kind:'number'},
  {key:'bathrooms',label:'Banheiros',kind:'number'},
  {key:'parking_spaces',label:'Vagas',kind:'number'},
  {key:'area_m2',label:'Área (m²)',kind:'number'},
  {key:'status',label:'Situação',kind:'select',options:Object.entries(statuses).filter(([k])=>['available','reserved','rented','sold','inactive'].includes(k))},
  {key:'video_url',label:'Link de vídeo (HTTPS)',wide:true,max:500},
  {key:'virtual_tour_url',label:'Tour virtual (HTTPS)',wide:true,max:500},
  {key:'description',label:'Descrição',kind:'textarea',wide:true}
 ];
 if(kind==='contacts')return [
  {key:'full_name',label:'Nome completo',required:true,wide:true},
  {key:'kind',label:'Perfil',kind:'select',options:[['lead','Interessado'],['buyer','Comprador'],['tenant','Locatário'],['owner','Proprietário'],['other','Outro']]},
  {key:'phone',label:'Telefone ou WhatsApp'},
  {key:'email',label:'E-mail',kind:'email'},
  {key:'notes',label:'Observações',kind:'textarea',wide:true}
 ];
 if(kind==='leads'){
  const owners=[['','Sem responsável']];
  if(['owner','manager'].includes(appState.member.role)){
   for(const member of appState.data.staff)owners.push([member.user_id,member.email]);
  }else owners.push([appState.user.id,appState.user.email||'Minha conta']);
  const fields=[
   {key:'contact_id',label:'Cliente ou interessado',kind:'select',options:contactOptions,required:true,wide:true},
   {key:'property_id',label:'Imóvel',kind:'select',options:propertyOptions,wide:true},
   {key:'stage',label:'Etapa da negociação',kind:'select',options:[['new','Novo'],['contacted','Em contato'],['visit','Visita'],['proposal','Proposta'],['won','Concluído'],['lost','Perdido']]},
   {key:'source',label:'Origem',kind:'select',options:[['manual','Manual'],['site','Site'],['whatsapp','WhatsApp'],['other','Outro']]},
   {key:'priority',label:'Prioridade',kind:'select',options:[['low','Baixa'],['normal','Normal'],['high','Alta']]},
   {key:'next_action_at',label:'Próximo retorno',kind:'datetime-local',wide:true},
   {key:'notes',label:'Observações',kind:'textarea',wide:true}
  ];
  if(['owner','manager'].includes(appState.member.role))fields.splice(4,0,
   {key:'assigned_to',label:'Responsável pelo atendimento',kind:'select',options:owners,wide:true});
  return fields;
 }
 return [
  {key:'contact_id',label:'Cliente',kind:'select',options:contactOptions,required:true,wide:true},
  {key:'property_id',label:'Imóvel',kind:'select',options:propertyOptions,required:true,wide:true},
  {key:'scheduled_at',label:'Data e horário da visita',kind:'datetime-local',required:true,wide:true},
  {key:'status',label:'Situação',kind:'select',options:[['scheduled','Agendada'],['completed','Realizada'],['cancelled','Cancelada']]},
  {key:'notes',label:'Observações',kind:'textarea',wide:true}
 ];
}

function propertyPhotoSelector(property){
 const existing=property?appState.data.property_images.filter(x=>x.property_id===property.id).length:0;
 const available=Math.max(0,12-existing);
 const section=el('section','property-upload-box');
 const heading=el('div','property-upload-heading');
 const title=el('div');title.append(el('strong','','Fotos do imóvel'),el('small','','JPG, PNG ou WEBP · máximo 7 MB por foto · até 12 fotos'));
 const count=el('span','property-upload-count',existing+' de 12');
 heading.append(title,count);section.append(heading);
 const control=el('label','property-upload-control');
 control.append(el('span','property-upload-icon','＋'),el('span','property-upload-control-main',available?'Selecionar fotos':'Limite de 12 fotos atingido'));
 const input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';input.multiple=true;
 input.disabled=available===0;input.setAttribute('aria-label','Selecionar fotos do imóvel');
 control.append(input);section.append(control);
 const cameraLabel=el('label','property-camera-control');
 cameraLabel.append(el('span','','Tirar foto com a câmera'));
 const camera=document.createElement('input');
 camera.type='file';camera.accept='image/jpeg,image/png,image/webp';camera.setAttribute('capture','environment');
 camera.setAttribute('aria-label','Fotografar imóvel com a câmera do celular');
 camera.disabled=available===0;
 cameraLabel.append(camera);section.append(cameraLabel);
 const previews=el('div','property-upload-previews'),message=el('div','property-upload-message');
 message.setAttribute('role','status');section.append(previews,message);
 let selected=[];const urls=new Map();
 const clearUrl=file=>{const url=urls.get(file);if(url){URL.revokeObjectURL(url);urls.delete(file);}};
 function paint(){
  previews.replaceChildren();
  count.textContent=(existing+selected.length)+' de 12';
  input.disabled=selected.length>=available;
  camera.disabled=selected.length>=available;
  for(const [index,file] of selected.entries()){
   const cell=el('div','property-upload-preview');
   const image=el('img');image.alt='Prévia da foto '+(index+1);
   if(!urls.has(file))urls.set(file,URL.createObjectURL(file));image.src=urls.get(file);
   const remove=el('button','property-upload-remove','×');remove.type='button';remove.setAttribute('aria-label','Remover '+file.name);
   remove.addEventListener('click',()=>{selected=selected.filter(x=>x!==file);clearUrl(file);message.textContent='';paint();});
   const indexLabel=el('span','property-upload-index',existing===0&&index===0?'Capa':String(existing+index+1));
   cell.append(image,indexLabel,remove);previews.append(cell);
  }
  if(!selected.length&&existing>0)previews.append(el('small','property-existing-hint',existing+' foto(s) cadastrada(s). Para excluí-las, use “Fotos” na lista de imóveis.'));
  control.classList.toggle('is-disabled',selected.length>=available||available===0);
 }
 const queueFiles=fileList=>{
  let rejected=0;
  for(const file of Array.from(fileList||[])){
   if(selected.length>=available){rejected++;continue;}
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||!file.size||file.size>7340032){rejected++;continue;}
   if(selected.some(x=>x.name===file.name&&x.size===file.size&&x.lastModified===file.lastModified))continue;
   selected.push(file);
  }
  input.value='';camera.value='';
  message.textContent=rejected?'Algumas fotos não foram adicionadas. Verifique o limite de 12 fotos e de 7 MB por arquivo.':'';
  paint();
 };
 input.addEventListener('change',()=>queueFiles(input.files));
 camera.addEventListener('change',()=>queueFiles(camera.files));
 paint();
 return {node:section,selected:()=>selected.slice(),setMessage:text=>{message.textContent=text;},
  dispose:()=>{for(const file of selected)clearUrl(file);}};
}
async function uploadPropertyPhotos(savedProperty,files,existingCount=0,onProgress=()=>{}){
 let uploaded=0;const errors=[];
 for(const file of files){
  onProgress('Enviando foto '+(uploaded+errors.length+1)+' de '+files.length+'...');
  const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
  const path=appState.tenant.id+'/properties/'+savedProperty.id+'/'+crypto.randomUUID()+'.'+extension;
  let stored=false;
  try{
   await uploadImage(file,path);stored=true;
   const result=await request('/rest/v1/property_images',{method:'POST',prefer:'return=representation',
    data:{tenant_id:appState.tenant.id,property_id:savedProperty.id,storage_path:path,
      position:existingCount+uploaded,created_by:appState.user.id}});
   if(!Array.isArray(result)||result.length!==1)throw Error('Foto não confirmada no banco de dados.');
   uploaded++;
  }catch(err){
   errors.push(file.name+': '+(err?.message||'falha no envio'));
   if(stored)await request('/storage/v1/object/ville-public-media/'+path.split('/').map(encodeURIComponent).join('/'),{method:'DELETE'}).catch(()=>{});
  }
 }
 return {uploaded,errors};
}

function propertyAiDescriptionControls(form,grid,isSaving){
 const tools=el('section','property-ai-tools wide');
 const header=el('div','property-ai-head'),intro=el('div');
 intro.append(el('strong','','Descrição inteligente'),el('small','','Crie um texto atrativo a partir das características do imóvel.'));
 const tag=el('span','property-ai-included','Incluso na assinatura');
 header.append(intro,tag);
 const button=el('button','secondary property-ai-button');
 button.type='button';
 const buttonLabel=el('span','','Gerar descrição com IA');
 button.append(iconElement('sparkle'),buttonLabel);
 const feedback=el('div','property-ai-feedback');
 feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
 const hint=el('p','property-ai-hint','Você poderá revisar e editar o texto antes de salvar. A IA não deve substituir a conferência das informações do imóvel.');
 tools.append(header,button,hint,feedback);
 const read=name=>String(form.elements.namedItem(name)?.value??'').trim();
 const textarea=grid.querySelector('textarea[name="description"]');
 let generating=false;
 button.addEventListener('click',async()=>{
  if(generating||isSaving())return;
  const title=read('title'),city=read('city');
  if(title.length<3||city.length<2){
   feedback.replaceChildren(el('span','property-ai-error','Informe primeiro o título e a cidade do imóvel.'));
   return;
  }
  if(textarea?.value.trim()&&!window.confirm('Deseja substituir a descrição atual por uma nova sugestão da IA?'))return;
  const property={
   title,city,
   property_type:read('property_type'),purpose:read('purpose'),
   neighborhood:read('neighborhood'),bedrooms:read('bedrooms'),
   bathrooms:read('bathrooms'),parking_spaces:read('parking_spaces'),
   area_m2:read('area_m2'),sale_price:read('sale_price'),
   rental_price:read('rental_price')
  };
  generating=true;button.disabled=true;buttonLabel.textContent='Gerando descrição...';
  button.setAttribute('aria-busy','true');
  feedback.replaceChildren(el('span','','A IA está preparando uma sugestão para este imóvel...'));
  try{
   const result=await request('/functions/v1/property-description-ai',{
    method:'POST',data:{tenant_id:appState.tenant.id,property}
   });
   if(!textarea||!tools.isConnected)return;
   if(typeof result?.description!=='string'||result.description.trim().length<40)throw Error('Não recebemos uma descrição válida. Tente novamente.');
   textarea.value=result.description.trim();
   textarea.dispatchEvent(new Event('input',{bubbles:true}));
   buttonLabel.textContent='Gerar outra versão';
   feedback.replaceChildren(el('span','property-ai-success','Descrição gerada. Revise o texto e clique em Salvar para utilizá-la.'));
   textarea.focus();
  }catch(err){
   if(!tools.isConnected)return;
   feedback.replaceChildren(el('span','property-ai-error',err.message||'Falha ao gerar descrição. Tente novamente.'));
  }finally{
   generating=false;button.disabled=false;button.removeAttribute('aria-busy');
   if(buttonLabel.textContent==='Gerando descrição...')buttonLabel.textContent='Gerar descrição com IA';
  }
 });
 return tools;
}

function openForm(kind,row=null,prefill={}){
 if(kind==='properties'&&!['owner','manager'].includes(appState.member.role))return;
 if(kind==='leads'&&!row&&!appState.data.contacts.some(x=>!x.archived)){appState.feedback='Cadastre primeiro um cliente em Clientes e proprietários.';appState.section='contacts';renderSection();return;}
 if(kind==='visits'&&!row&&(!appState.data.contacts.some(x=>!x.archived)||!appState.data.properties.length)){
  appState.feedback='Para agendar uma visita, cadastre antes um cliente e um imóvel.';appState.section=appState.data.contacts.some(x=>!x.archived)?'properties':'contacts';renderSection();return;
 }
 const labels={properties:'imóvel',contacts:'contato',leads:'oportunidade',visits:'visita'};
 const overlay=el('div','overlay'),dialog=el('div','dialog');
 dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
 const h=el('header'),headline=el('div');
 const heading=el('h2','',(row?'Editar ':'Cadastrar ')+labels[kind]);
 heading.id='agency-editor-heading';
 dialog.setAttribute('aria-labelledby',heading.id);
 headline.append(heading,el('p','helper','Informações disponíveis somente para esta imobiliária.'));
 const close=el('button','close','×');close.setAttribute('aria-label','Fechar');close.type='button';
 let saving=false;
 let photoSelector=null,propertyAssist=null;
 let hasUnsavedChanges=()=>false;
 const previousFocus=document.activeElement;
 const dismiss=(force=false)=>{
  if(saving&&!force)return;
  if(!force&&hasUnsavedChanges()&&!window.confirm('Existem alterações não salvas. Deseja sair sem salvar?'))return;
  photoSelector?.dispose();overlay.remove();
  if(previousFocus?.isConnected)previousFocus.focus();
 };
 close.addEventListener('click',()=>dismiss());
 h.append(headline,close);dialog.append(h);
 const form=el('form'),grid=el('div','form-grid'),errors=el('div');
 const fields=schema(kind,row),defaults={property_type:'house',purpose:'sale',status:kind==='properties'?'available':'scheduled',
 bedrooms:0,bathrooms:0,parking_spaces:0,kind:'lead',stage:'new',source:'manual',priority:'normal'};
 const optionalFields=new Set(['address_note','condominium_fee','iptu_monthly','video_url','virtual_tour_url']);
 const details=kind==='properties'?el('details','property-more-fields wide'):null;
 const detailGrid=kind==='properties'?el('div','form-grid property-more-grid'):null;
 if(details){
  const summary=el('summary','','Outros detalhes (opcionais)');
  details.append(summary,detailGrid);
  if(row&&[...optionalFields].some(key=>row[key]!=null&&String(row[key]).trim()!==''))details.open=true;
 }
 for(const field of fields){
  let value=row?.[field.key]??(kind==='visits'&&!row&&field.key==='scheduled_at'?prefill.scheduled_at:undefined)??defaults[field.key]??'';
  if(field.key==='sale_price')value=moneyInput(row?.sale_price_cents);
  if(field.key==='rental_price')value=moneyInput(row?.rental_price_cents);
  if(field.key==='condominium_fee')value=moneyInput(row?.condominium_fee_cents);
  if(field.key==='iptu_monthly')value=moneyInput(row?.iptu_monthly_cents);
  if(field.key==='next_action_at'&&value)value=localDateTimeValue(value);
  if(field.key==='scheduled_at'&&value)value=localDateTimeValue(value);
  const node=inputField(field,value);
  if(details&&optionalFields.has(field.key))detailGrid.append(node);else grid.append(node);
 }
 if(details){
  grid.append(details);
  propertyAssist=attachPropertyAssist(grid,appState.data.properties,row?.id,el);
 }
 if(kind==='properties')photoSelector=propertyPhotoSelector(row);
 if(kind==='properties')grid.append(propertyAiDescriptionControls(form,grid,()=>saving));
 const footer=el('div','dialog-footer'),cancel=el('button','secondary','Cancelar'),save=el('button','primary',row?'Salvar alterações':'Cadastrar');
 cancel.type='button';cancel.addEventListener('click',dismiss);save.type='submit';
 footer.append(cancel,save);form.append(grid);
 if(photoSelector)form.append(photoSelector.node);
 form.append(errors,footer);dialog.append(form);overlay.append(dialog);
 const initialValues=JSON.stringify([...new FormData(form).entries()]);
 hasUnsavedChanges=()=>JSON.stringify([...new FormData(form).entries()])!==initialValues||
  Boolean(photoSelector?.selected().length);
 overlay.addEventListener('click',e=>{if(e.target===overlay)dismiss();});
 overlay.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();dismiss();return;}
  if(e.key!=='Tab')return;
  const focusable=[...dialog.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')]
   .filter(node=>node.getClientRects().length>0);
  if(!focusable.length)return;
  if(e.shiftKey&&document.activeElement===focusable[0]){e.preventDefault();focusable[focusable.length-1].focus();}
  else if(!e.shiftKey&&document.activeElement===focusable[focusable.length-1]){e.preventDefault();focusable[0].focus();}
 });
 document.body.append(overlay);
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(saving)return;
  saving=true;save.disabled=true;cancel.disabled=true;close.disabled=true;save.textContent='Salvando...';errors.replaceChildren();
  const fd=new FormData(form),data=Object.fromEntries(fd.entries());
  try{
   if(kind==='properties'){
    data.sale_price_cents=toCents(data.sale_price,true);
    data.rental_price_cents=toCents(data.rental_price,true);
    data.condominium_fee_cents=toCents(data.condominium_fee,true);
    data.iptu_monthly_cents=toCents(data.iptu_monthly,true);
    delete data.sale_price;delete data.rental_price;delete data.condominium_fee;delete data.iptu_monthly;
    if((data.purpose==='sale'||data.purpose==='both')&&data.sale_price_cents==null)throw Error('Informe o valor de venda.');
    if((data.purpose==='rent'||data.purpose==='both')&&data.rental_price_cents==null)throw Error('Informe o valor mensal do aluguel.');
    for(const key of ['bedrooms','bathrooms','parking_spaces'])data[key]=Number(data[key]||0);
    data.area_m2=data.area_m2?Number(data.area_m2):null;
    data.listing_code=data.listing_code?.trim().toUpperCase()||null;
    data.postal_code=data.postal_code?.replace(/\D/g,'')||null;
    if(data.postal_code&&data.postal_code.length!==8)throw Error('Informe um CEP de 8 dígitos.');
    for(const key of ['video_url','virtual_tour_url']){
     if(data[key]&&(!data[key].startsWith('https://')||data[key].length>500))throw Error('Os links de vídeo e tour virtual devem usar HTTPS.');
    }
    const matches=findPropertyDuplicates(data,appState.data.properties,row?.id);
    if(matches.length&&!window.confirm('Encontramos '+matches.length+' possível(is) imóvel(is) já cadastrado(s): '+matches.slice(0,2).map(x=>x.title).join(', ')+'. Deseja salvar mesmo assim?'))
     throw Error('Cadastro pausado. Revise os imóveis semelhantes antes de continuar.');
   }
   if(kind==='leads'){
    if(!data.property_id)data.property_id=null;
    if(data.next_action_at)data.next_action_at=new Date(data.next_action_at).toISOString();
   }
   if(kind==='visits')data.scheduled_at=new Date(data.scheduled_at).toISOString();
   for(const k of Object.keys(data))if(data[k]==='')data[k]=null;
   // Primeiro confirma o imóvel no banco, depois associa as fotos ao ID persistido.
   const saved=await mutate(kind,data,row?.id);
   let photoReport={uploaded:0,errors:[]};
   if(photoSelector&&photoSelector.selected().length){
    const selected=photoSelector.selected(),existingCount=row?
     appState.data.property_images.filter(x=>x.property_id===row.id).length:0;
    photoReport=await uploadPropertyPhotos(saved,selected,existingCount,progress=>{
     photoSelector.setMessage(progress);save.textContent='Enviando fotos...';
    });
   }
   saving=false;dismiss(true);
   appState.feedback=labels[kind][0].toUpperCase()+labels[kind].slice(1)+(row?' atualizado':' cadastrado')+' com sucesso.';
   if(photoReport.uploaded)appState.feedback+=' '+photoReport.uploaded+' foto(s) adicionada(s).';
   if(photoReport.errors.length)appState.feedback+=' '+photoReport.errors.length+
    ' foto(s) não foram enviadas. Abra Fotos na lista de imóveis para tentar novamente.';
   try{await reloadData();}catch{appState.feedback+=' O registro foi salvo, mas a lista não pôde ser atualizada. Clique em Atualizar.';}
   renderSection();
  }catch(err){errors.replaceChildren(el('div','notice error',err.message));}
  finally{saving=false;save.disabled=false;cancel.disabled=false;close.disabled=false;
   save.textContent=row?'Salvar alterações':'Cadastrar';}
 });
 grid.querySelector('input,select,textarea')?.focus();
}
function future(section){
 const descriptions={
  rentals:['Locações e contratos','Contratos, cobranças recorrentes, vencimentos, reajustes e histórico de cada locação.'],
  finance:['Financeiro e repasses','Receitas, despesas, valores a receber, inadimplência e repasses aos proprietários.'],
  agents:['Corretores','Perfis de corretores, permissões e desempenho por negociação.'],
  documents:['Documentos','Arquivos e contratos vinculados aos clientes e imóveis.'],
  reports:['Relatórios','Resultados financeiros, vendas, locações e produtividade da equipe.'],
  settings:['Configurações','Dados da imobiliária, identidade visual, acessos e assinatura VILLE.']
 };
 const [title,desc]=descriptions[section];
 const div=el('div');div.append(sectionHeading(title,'Expansão planejada da gestão.'));
 const panel=el('section','panel future');
 panel.append(el('span','eyebrow','PRÓXIMO MÓDULO'),el('h2','',title),el('p','',desc),
  el('p','', 'Esta área ainda está em desenvolvimento. Nenhum registro é criado ou alterado enquanto a funcionalidade não estiver pronta.'));
 div.append(panel);return div;
}

function showHistory(property){
 const overlay=el('div','overlay'),dialog=el('div','dialog');
 const head=el('header'),title=el('div');
 title.append(el('h2','','Histórico do imóvel'),el('p','helper',property.title));
 const close=el('button','close','×');close.type='button';close.addEventListener('click',()=>overlay.remove());
 head.append(title,close);dialog.append(head);
 const events=appState.data.property_events.filter(e=>e.property_id===property.id);
 const panelHistory=el('div');
 if(!events.length)panelHistory.append(el('p','helper','Ainda não há alterações registradas.'));
 for(const event of events){
  const box=el('section','history-item');
  box.append(el('strong','',event.action==='created'?'Imóvel cadastrado':'Situação ou preço atualizado'));
  box.append(el('small','',dateTime(event.created_at)));
  const details=event.details||{};
  const description=Object.entries(details).map(([k,v])=>{
    const label={status:'Situação',before_status:'Situação anterior',after_status:'Nova situação',
     before_sale_cents:'Venda anterior',after_sale_cents:'Nova venda',
     before_rent_cents:'Aluguel anterior',after_rent_cents:'Novo aluguel'}[k]||k;
    const value=k.includes('cents')?money(v):statuses[v]||v;
    return label+': '+value;
  }).join(' · ');
  box.append(el('p','helper',description||'Registro de alteração'));
  panelHistory.append(box);
 }
 dialog.append(panelHistory);overlay.append(dialog);
 overlay.addEventListener('click',ev=>{if(ev.target===overlay)overlay.remove();});
 document.body.append(overlay);
}
function buildAlerts(){
 const result=[],today=new Date(),monthMs=86400000;
 for(const charge of appState.data.rent_charges){
  if(charge.status==='open'&&new Date(charge.due_on+'T23:59:59')<today)
   result.push('Aluguel vencido em '+day(charge.due_on)+': '+money(charge.amount_cents)+' — '+propertyName(appState.data.rental_contracts.find(c=>c.id===charge.contract_id)?.property_id));
 }
 for(const c of appState.data.rental_contracts){
  if(c.status!=='active')continue;
  const days=(new Date(c.end_on+'T23:59:59')-today)/monthMs;
  if(days>=0&&days<=30)result.push('Contrato próximo do fim: '+propertyName(c.property_id)+' — '+day(c.end_on));
 }
 for(const visit of appState.data.visits){
  if(visit.status!=='scheduled')continue;
  const diff=(new Date(visit.scheduled_at)-today)/monthMs;
  if(diff>=0&&diff<=1)result.push('Visita nas próximas 24 horas: '+propertyName(visit.property_id)+' — '+dateTime(visit.scheduled_at));
 }
 return result;
}
function futurePanel(title,description){
 const p=panel(title,description);return p;
}
function dialogForm(title,fields,saveLabel,onSave,description=''){
 const overlay=el('div','overlay'),dialog=el('div','dialog');
 dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
 const h=el('header'),intro=el('div');
 const heading=el('h2','',title);heading.id='agency-action-dialog-heading';
 dialog.setAttribute('aria-labelledby',heading.id);
 intro.append(heading,el('p','helper',description));
 const close=el('button','close','×');close.type='button';
 const previousFocus=document.activeElement;
 let saving=false,hasUnsavedChanges=()=>false;
 const dismiss=(force=false)=>{
  if(saving&&!force)return;
  if(!force&&hasUnsavedChanges()&&!window.confirm('Há informações não salvas neste formulário. Deseja descartar?'))return;
  overlay.remove();
  if(previousFocus?.isConnected)previousFocus.focus();
 };
 close.addEventListener('click',()=>dismiss());h.append(intro,close);dialog.append(h);
 const form=el('form'),grid=el('div','form-grid'),feedback=el('div');
 for(const f of fields)grid.append(inputField(f,f.value??''));
 const bottom=el('div','dialog-footer'),cancel=el('button','secondary','Cancelar'),submit=el('button','primary',saveLabel);
 cancel.type='button';cancel.addEventListener('click',()=>dismiss());submit.type='submit';
 bottom.append(cancel,submit);form.append(grid,feedback,bottom);dialog.append(form);
 const initialValues=JSON.stringify([...new FormData(form).entries()]);
 hasUnsavedChanges=()=>JSON.stringify([...new FormData(form).entries()])!==initialValues;
 overlay.append(dialog);document.body.append(overlay);
 overlay.addEventListener('click',e=>{if(e.target===overlay)dismiss();});
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();dismiss();}});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(saving)return;
  saving=true;submit.disabled=true;cancel.disabled=true;close.disabled=true;feedback.replaceChildren();
  try{
   await onSave(Object.fromEntries(new FormData(form).entries()),grid);
   saving=false;dismiss(true);
   try{await reloadData();appState.feedback='Operação concluída e registrada com sucesso.';}
   catch{appState.feedback='Operação salva. Não foi possível atualizar a lista agora.';}
   renderSection();
  }catch(err){feedback.replaceChildren(el('p','notice error',err.message));}
  finally{saving=false;submit.disabled=false;cancel.disabled=false;close.disabled=false;}
 });
 grid.querySelector('input,select,textarea')?.focus();
}
const contactOptions=filter=>[['','Selecione'],...appState.data.contacts.filter(x=>!x.archived&&(!filter||filter(x))).map(x=>[x.id,x.full_name])];
const propertyOptions=()=>[['','Selecione'],...appState.data.properties.map(x=>[x.id,x.title])];
function rentalContractDialog(){
 if(!appState.data.properties.length||appState.data.contacts.filter(x=>!x.archived).length<2){
  appState.feedback='Cadastre primeiro um imóvel e pelo menos dois contatos (locatário e proprietário).';
  appState.section=appState.data.properties.length?'contacts':'properties';renderSection();return;
 }
 dialogForm('Cadastrar contrato de locação',[
  {key:'property_id',label:'Imóvel',kind:'select',options:propertyOptions(),required:true,wide:true},
  {key:'tenant_contact_id',label:'Locatário',kind:'select',options:contactOptions(),required:true},
  {key:'owner_contact_id',label:'Proprietário',kind:'select',options:contactOptions(),required:true},
  {key:'start_on',label:'Início',kind:'date',required:true},
  {key:'end_on',label:'Fim',kind:'date',required:true},
  {key:'monthly_rent',label:'Aluguel mensal (R$)',required:true,placeholder:'1500,00'},
  {key:'administration_fee_percent',label:'Administração (%)',kind:'number',value:'10',required:true},
  {key:'due_day',label:'Dia do vencimento',kind:'number',value:'10',required:true},
  {key:'status',label:'Situação',kind:'select',options:[['draft','Rascunho'],['active','Ativo']],wide:true},
  {key:'notes',label:'Observações',kind:'textarea',wide:true}
 ],'Salvar contrato',async v=>{
  if(v.tenant_contact_id===v.owner_contact_id)throw Error('Locatário e proprietário devem ser pessoas distintas.');
  if(v.end_on<v.start_on)throw Error('A data final não pode ser anterior ao início.');
  const pct=Number(v.administration_fee_percent);
  if(!Number.isFinite(pct)||pct<0||pct>100)throw Error('Taxa de administração inválida.');
  const daynum=Number(v.due_day);
  if(!Number.isInteger(daynum)||daynum<1||daynum>28)throw Error('Dia de vencimento entre 1 e 28.');
  await mutate('rental_contracts',{property_id:v.property_id,tenant_contact_id:v.tenant_contact_id,
   owner_contact_id:v.owner_contact_id,start_on:v.start_on,end_on:v.end_on,
   monthly_rent_cents:toCents(v.monthly_rent),administration_fee_percent:pct,due_day:daynum,
   status:v.status,notes:v.notes||null});
 },'Ao ativar, são geradas as mensalidades de toda a vigência (até 240 meses).');
}
async function completeContractCharges(contract){
 if(!window.confirm('Conferir e completar parcelas deste contrato? As parcelas existentes serão preservadas.'))return;
 try{
  const added=await request('/rest/v1/rpc/agency_generate_contract_charges',{
   method:'POST',data:{p_contract_id:contract.id}
  });
  if(typeof added!=='number')throw Error('Não foi possível confirmar as parcelas.');
  appState.feedback='Mensalidades conferidas: '+added+' parcela(s) faltante(s) adicionada(s), sem duplicações.';
  try{await reloadData();}catch{appState.feedback+=' Atualize a lista para ver os dados.';}
 }catch(error){appState.feedback='Falha ao conferir as parcelas: '+error.message;}
 renderSection();
}
function activateContract(contract){
 if(contract.status!=='draft')return;
 if(!window.confirm('Ativar contrato e gerar mensalidades automaticamente?'))return;
 asyncOperation(async()=>{
  await mutate('rental_contracts',{status:'active'},contract.id);
 },'Contrato ativado.');
}
function markChargePaid(charge){
 if(charge.status!=='open')return;
 if(!window.confirm('Confirmar recebimento de '+money(charge.amount_cents)+'? Esta ação gerará o repasse ao proprietário e não poderá ser desfeita por esta tela.'))return;
 asyncOperation(async()=>{await mutate('rent_charges',{status:'paid',paid_on:localDate()},charge.id);},'Aluguel confirmado como recebido. Repasse calculado automaticamente.');
}
function markPayoutPaid(payout){
 if(payout.status!=='pending')return;
 if(!window.confirm('O valor de '+money(payout.net_cents)+' já foi realmente repassado ao proprietário?'))return;
 asyncOperation(async()=>{await mutate('owner_payouts',{status:'paid',paid_on:localDate()},payout.id);},'Repasse marcado como pago.');
}
async function asyncOperation(fn,ok){
 try{await fn();appState.feedback=ok;try{await reloadData();}catch{appState.feedback+=' Atualize a página para ver os dados.';}renderSection();}
 catch(err){appState.feedback='Não foi possível concluir: '+err.message;renderSection();}
}
function rentalScreen(){
 const content=el('div'),canEdit=['owner','manager'].includes(appState.member.role);
 content.append(sectionHeading('Locações e contratos','Acompanhe contratos e recebimentos mensais.',canEdit?rentalContractDialog:null));
 if(!canEdit){
  content.append(el('div','alert-banner','Contratos e cobranças de aluguel são acessíveis apenas a proprietários e gestores.'));
  return content;
 }
 if(appState.feedback){content.append(el('div','notice',appState.feedback));appState.feedback='';}
 const contracts=panel('Contratos registrados','Mensalidades geradas para toda a vigência, até 240 meses.');
 contracts.append(rowsTable(['Imóvel','Locatário','Proprietário','Aluguel','Vigência','Situação','Ações'],appState.data.rental_contracts,c=>[
  propertyName(c.property_id),contactName(c.tenant_contact_id),contactName(c.owner_contact_id),money(c.monthly_rent_cents),
  day(c.start_on)+' até '+day(c.end_on),{status:({draft:'Rascunho',active:'Ativo',ended:'Finalizado',cancelled:'Cancelado'})[c.status],ok:c.status==='active'},
  canEdit&&c.status==='draft'?{actions:[['Ativar',()=>activateContract(c)]]}:canEdit&&c.status==='active'?{actions:[['Conferir parcelas',()=>completeContractCharges(c)]]}:'—'
 ],"rentalContracts"));content.append(contracts);
 const charges=panel('Cobranças de aluguel','Marque como recebido somente após confirmar o pagamento.');
 charges.style.marginTop='18px';
 charges.append(rowsTable(['Imóvel','Vencimento','Valor','Situação','Ações'],appState.data.rent_charges,c=>[
  propertyName(appState.data.rental_contracts.find(r=>r.id===c.contract_id)?.property_id),
  day(c.due_on),money(c.amount_cents),
  {status:c.status==='paid'?'Recebido':c.status==='cancelled'?'Cancelado':'A receber',ok:c.status==='paid',warn:c.status==='open'&&new Date(c.due_on)<new Date()},
  canEdit&&c.status==='open'?{actions:[['Confirmar pagamento',()=>markChargePaid(c)]]}:canEdit&&c.status==='paid'?{actions:[['Recibo (PDF)',()=>agencyDocuments().rentReceipt(c)]]}:'—'
 ],"rentCharges"));content.append(charges);return content;
}
function financialEntryDialog(){
 dialogForm('Novo lançamento financeiro',[
  {key:'direction',label:'Tipo',kind:'select',options:[['expense','Despesa'],['income','Receita']]},
  {key:'category',label:'Categoria',required:true,placeholder:'Ex.: manutenção'},
  {key:'description',label:'Descrição',required:true,wide:true},
  {key:'amount',label:'Valor (R$)',required:true,placeholder:'Ex.: 250,00'},
  {key:'occurred_on',label:'Data',kind:'date',value:localDate(),required:true}
 ],'Registrar lançamento',async v=>{
  await mutate('finance_entries',{direction:v.direction,category:v.category.trim(),
   description:v.description.trim(),amount_cents:toCents(v.amount),occurred_on:v.occurred_on});
 },'Lançamentos manuais não devem duplicar os aluguéis registrados no módulo de locações.');
}

function saleDialog(){
 const available=appState.data.properties.filter(x=>x.status!=='sold');
 if(!available.length||!appState.data.contacts.some(x=>!x.archived)){
  appState.feedback='Cadastre ao menos um imóvel disponível e um comprador antes de registrar a venda.';
  appState.section=available.length?'contacts':'properties';renderSection();return;
 }
 dialogForm('Registrar venda concluída',[
  {key:'property_id',label:'Imóvel vendido',kind:'select',wide:true,required:true,
    options:[['','Selecione'],...available.map(p=>[p.id,p.title])]},
  {key:'buyer_contact_id',label:'Comprador',kind:'select',wide:true,required:true,options:contactOptions()},
  {key:'agent_user_id',label:'Corretor responsável (opcional)',kind:'select',wide:true,
   options:[['','Não informado'],...appState.data.staff.map(a=>[a.user_id,a.email])]},
  {key:'sold_on',label:'Data da venda',kind:'date',required:true,value:localDate()},
  {key:'sale_price',label:'Valor da venda (R$)',required:true,placeholder:'250000,00'},
  {key:'commission_percent',label:'Comissão (%)',kind:'number',required:true,value:'5'},
  {key:'notes',label:'Observações',kind:'textarea',wide:true}
 ],'Registrar venda',async v=>{
  const percent=Number(v.commission_percent);
  if(!Number.isFinite(percent)||percent<0||percent>100)throw Error('Comissão deve estar entre 0% e 100%.');
  await mutate('property_sales',{property_id:v.property_id,buyer_contact_id:v.buyer_contact_id,
    agent_user_id:v.agent_user_id||null,sold_on:v.sold_on,
    sale_price_cents:toCents(v.sale_price),commission_percent:percent,
    notes:v.notes||null});
 },'Ao salvar, a venda será registrada e o imóvel passará para Vendido. A comissão é calculada, não paga automaticamente.');
}
function salesScreen(){
 const manager=['owner','manager'].includes(appState.member.role),content=el('div');
 content.append(sectionHeading('Vendas e comissões','Histórico de vendas concluídas e valores de comissão.',manager?saleDialog:null));
 if(appState.feedback){content.append(el('div','notice',appState.feedback));appState.feedback='';}
 const sales=appState.data.property_sales;
 const volume=sales.reduce((s,x)=>s+Number(x.sale_price_cents),0);
 const commission=sales.reduce((s,x)=>s+Number(x.commission_cents),0);
 const stats=el('div','grid4');
 for(const [title,value] of [['Vendas registradas',sales.length],['Volume total vendido',money(volume)],['Comissões calculadas',money(commission)]]){
  const card=el('div','stat');card.append(el('span','',title),el('strong','',value));stats.append(card);
 }
 content.append(stats);
 const p=panel('Histórico de vendas','A venda registrada atualiza automaticamente a situação do imóvel.');p.style.marginTop='17px';
 p.append(rowsTable(['Imóvel','Comprador','Corretor','Valor','Comissão','Data'],sales,s=>[
  propertyName(s.property_id),contactName(s.buyer_contact_id),
  appState.data.staff.find(a=>a.user_id===s.agent_user_id)?.email||'Não informado',
  money(s.sale_price_cents),money(s.commission_cents),day(s.sold_on)],"propertySales"));
 content.append(p);
 content.append(el('p','tip','O volume de vendas não equivale à receita da imobiliária. Comissões são valores calculados, sem comprovação de recebimento.'));
 return content;
}

function financeScreen(){
 const canEdit=['owner','manager'].includes(appState.member.role);
 const content=el('div');content.append(sectionHeading('Financeiro e repasses','Acompanhe recebimentos, lançamentos e valores dos proprietários.',canEdit?financialEntryDialog:null));
 if(appState.feedback){content.append(el('div','notice',appState.feedback));appState.feedback='';}
 if(!canEdit){content.append(el('div','alert-banner','Acesso financeiro exclusivo de proprietários e gestores.'));return content;}
 const rentalReceived=appState.data.rent_charges.filter(c=>c.status==='paid').reduce((s,c)=>s+Number(c.amount_cents),0);
 const manualIncome=appState.data.finance_entries.filter(e=>e.direction==='income').reduce((s,e)=>s+Number(e.amount_cents),0);
 const manualExpense=appState.data.finance_entries.filter(e=>e.direction==='expense').reduce((s,e)=>s+Number(e.amount_cents),0);
 const toReceive=appState.data.rent_charges.filter(c=>c.status==='open').reduce((s,c)=>s+Number(c.amount_cents),0);
 const toPayout=appState.data.owner_payouts.filter(p=>p.status==='pending').reduce((s,p)=>s+Number(p.net_cents),0);
 const cards=el('div','grid4');
 for(const [label,value] of [['Recebimentos registrados',rentalReceived+manualIncome],['Despesas registradas',manualExpense],['Aluguéis a receber',toReceive],['Repasses pendentes',toPayout]]){
  const c=el('div','stat');c.append(el('span','',label),el('strong','',money(value)),el('small','','Valores históricos cadastrados'));cards.append(c);
 }
 content.append(cards);
 const entries=panel('Lançamentos financeiros','Receitas e despesas manuais');
 entries.style.marginTop='17px';
 entries.append(rowsTable(['Data','Tipo','Categoria','Descrição','Valor'],appState.data.finance_entries,r=>[
  day(r.occurred_on),r.direction==='income'?'Receita':'Despesa',r.category,r.description,money(r.amount_cents)
 ],"financeEntries"));content.append(entries);
 const payout=panel('Repasses aos proprietários','Gerados automaticamente após o recebimento de um aluguel.');payout.style.marginTop='17px';
 payout.append(rowsTable(['Proprietário','Bruto','Administração','Líquido','Situação','Ação'],appState.data.owner_payouts,r=>[
  contactName(r.owner_contact_id),money(r.gross_cents),money(r.administration_fee_cents),money(r.net_cents),
  {status:r.status==='paid'?'Pago':'Pendente',ok:r.status==='paid'},
  {actions:[...(r.status==='pending'?[['Confirmar repasse',()=>markPayoutPaid(r)]]:[]),['Demonstrativo (PDF)',()=>agencyDocuments().payoutStatement(r)]]}
 ],"ownerPayouts"));content.append(payout);
 content.append(el('p','tip','Este módulo registra movimentações e repasses; não faz transferências bancárias, Pix nem conciliação automática.'));
 return content;
}
function staffDialog(){
 dialogForm('Adicionar membro da equipe',[
  {key:'email',label:'E-mail da conta já confirmada',kind:'email',required:true,wide:true},
  {key:'role',label:'Permissão',kind:'select',options:[['agent','Corretor'],['manager','Gestor']],wide:true}
 ],'Vincular conta',async v=>{
  await request('/rest/v1/rpc/agency_assign_staff',{method:'POST',
   data:{p_tenant_id:appState.tenant.id,p_email:v.email.trim().toLowerCase(),p_role:v.role}});
 },'O profissional deve antes criar a conta no VILLE e confirmar seu e-mail.');
}
function removeStaff(member){
 if(!window.confirm('Remover o acesso de '+member.email+'?'))return;
 asyncOperation(async()=>await request('/rest/v1/rpc/agency_remove_staff',{method:'POST',
  data:{p_tenant_id:appState.tenant.id,p_user_id:member.user_id}}),'Acesso do colaborador removido.');
}
function agentsScreen(){
 const owner=appState.member.role==='owner',manager=appState.member.role==='manager';
 const content=el('div');
 content.append(sectionHeading('Corretores e equipe','Gerencie quem pode acessar os dados da imobiliária.',owner?staffDialog:null));
 if(appState.feedback){content.append(el('div','notice',appState.feedback));appState.feedback='';}
 if(!owner&&!manager){content.append(el('div','alert-banner','Somente proprietários e gestores podem consultar a equipe.'));return content;}
 const p=panel('Profissionais vinculados','Proprietário e gestor têm acesso financeiro; corretores acessam imóveis, CRM e visitas.');
 p.append(rowsTable(['E-mail','Função','Vinculado em','Ações'],appState.data.staff,r=>[
  r.email,({owner:'Proprietário',manager:'Gestor',agent:'Corretor'})[r.role]||r.role,
  day(r.created_at),owner&&r.role!=='owner'?{actions:[['Remover',()=>removeStaff(r)]]}:'—'
 ],"staff"));content.append(p);
 content.append(el('p','tip','Para adicionar um profissional, ele deve primeiro se cadastrar na página de acesso e confirmar o e-mail. Cada pessoa usa sua própria senha.'));
 return content;
}
function documentsScreen(){
 const content=el('div'),manager=['owner','manager'].includes(appState.member.role);
 content.append(sectionHeading('Documentos','Arquivos privados vinculados aos imóveis e clientes.',manager?openDocumentDialog:null));
 if(appState.feedback){content.append(el('div','notice',appState.feedback));appState.feedback='';}
 if(!manager){content.append(el('div','alert-banner','Documentos disponíveis somente para proprietários e gestores.'));return content;}
 const shortcuts=panel('Gerar documentos','Emita documentos a partir dos registros existentes, sem digitar tudo novamente.');
 const links=el('div','agency-doc-shortcuts');for(const [label,key] of [['Ficha de imóvel','properties'],['Recibo de aluguel','rentals'],['Demonstrativo de repasse','finance']]){const button=el('button','secondary',label);button.type='button';button.addEventListener('click',()=>switchTo(key));links.append(button);}shortcuts.append(links);content.append(shortcuts);
 const p=panel('Arquivos da imobiliária','PDF, JPG, PNG ou WEBP, até 10 MB. Acesso autenticado.');
 p.append(rowsTable(['Documento','Imóvel','Cliente','Data','Ação'],appState.data.documents,d=>[
  d.title,propertyName(d.property_id),contactName(d.contact_id),day(d.created_at),
  {actions:[['Abrir',()=>openDocument(d)]]}
 ],"documents"));content.append(p);return content;
}
function openDocumentDialog(){
 const overlay=el('div','overlay'),dialog=el('div','dialog'),head=el('header'),intro=el('div');
 intro.append(el('h2','','Adicionar documento'),el('p','helper','Arquivo privado em armazenamento protegido.'));
 const close=el('button','close','×');close.type='button';close.addEventListener('click',()=>overlay.remove());
 head.append(intro,close);dialog.append(head);
 const form=el('form'),grid=el('div','form-grid');
 grid.append(inputField({key:'title',label:'Nome do documento',required:true,wide:true},''));
 grid.append(inputField({key:'property_id',label:'Imóvel (opcional)',kind:'select',options:[['','Nenhum'],...propertyOptions().slice(1)]},''));
 grid.append(inputField({key:'contact_id',label:'Cliente (opcional)',kind:'select',options:[['','Nenhum'],...contactOptions().slice(1)]},''));
 const fileLabel=el('label','field wide');fileLabel.append(el('span','','Arquivo'));
 const file=document.createElement('input');file.type='file';file.name='file';file.required=true;file.accept='.pdf,.png,.jpg,.jpeg,.webp';
 fileLabel.append(file);grid.append(fileLabel);
 const feedback=el('div'),footer=el('div','dialog-footer'),cancel=el('button','secondary','Cancelar'),save=el('button','primary','Enviar documento');
 cancel.type='button';cancel.addEventListener('click',()=>overlay.remove());save.type='submit';footer.append(cancel,save);
 form.append(grid,feedback,footer);dialog.append(form);overlay.append(dialog);document.body.append(overlay);
 form.addEventListener('submit',async e=>{
  e.preventDefault();save.disabled=true;feedback.replaceChildren();
  try{
   const f=new FormData(form),picked=file.files?.[0];
   if(!picked)throw Error('Selecione um arquivo.');
   if(picked.size>10485760||picked.size<1)throw Error('Arquivo deve ter até 10 MB.');
   const types=['application/pdf','image/jpeg','image/png','image/webp'];
   if(!types.includes(picked.type))throw Error('Formato não permitido. Use PDF ou imagem.');
   const path=appState.tenant.id+'/'+crypto.randomUUID()+'-'+picked.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-100);
   const url=config.supabaseUrl+'/storage/v1/object/ville-agency-docs/'+path.split('/').map(encodeURIComponent).join('/');
   const response=await fetch(url,{method:'POST',headers:{
    apikey:config.supabasePublishableKey,Authorization:'Bearer '+await agencyAccessToken(),
    'Content-Type':picked.type,'x-upsert':'false'},body:picked});
   if(!response.ok){const result=await response.json().catch(()=>({}));throw Error(result.message||result.error||'Não foi possível enviar o arquivo.');}
   try{
    await mutate('documents',{title:esc(f.get('title')).trim(),storage_path:path,mime_type:picked.type,
     bytes:picked.size,property_id:f.get('property_id')||null,contact_id:f.get('contact_id')||null});
   }catch(e){throw Error('Arquivo enviado, mas não foi possível registrar o documento. Informe o suporte para revisar: '+e.message);}
   overlay.remove();appState.feedback='Documento enviado e registrado com sucesso.';
   await reloadData();renderSection();
  }catch(err){feedback.replaceChildren(el('div','notice error',err.message));}
  finally{save.disabled=false;}
 });
}
async function openDocument(doc){
 const link=el('a','notice','Preparando link seguro...');
 link.style.display='block';link.style.margin='14px 0';
 const area=root.querySelector('#content');
 area.prepend(link);
 try{
  const signed=await request('/storage/v1/object/sign/ville-agency-docs/'+doc.storage_path.split('/').map(encodeURIComponent).join('/'),
   {method:'POST',data:{expiresIn:60}});
  if(!signed?.signedURL)throw Error('O servidor não gerou o acesso temporário.');
  link.href=config.supabaseUrl+'/storage/v1'+signed.signedURL;
  link.target='_blank';link.rel='noopener noreferrer';
  link.textContent='Abrir "'+doc.title+'" — link válido por 60 segundos';
 }catch(err){link.className='notice error';link.textContent='Não foi possível abrir o documento: '+err.message;}
}
function reportsScreen(){
 const content=el('div');content.append(sectionHeading('Relatórios','Indicadores reais da operação da imobiliária.'));
 const manager=['owner','manager'].includes(appState.member.role);
 if(manager)content.append(createReportExport({appState,el,types,statuses}));
 const properties=appState.data.properties,leads=appState.data.leads,visits=appState.data.visits;
 const cards=el('div','grid4');
 const numbers=[
  ['Imóveis disponíveis',properties.filter(x=>x.status==='available').length],
  ['Vendas registradas',appState.data.property_sales.length],
  ['Locações registradas',appState.data.rental_contracts.filter(x=>x.status==='active'||x.status==='ended').length],
  ['Visitas realizadas',visits.filter(x=>x.status==='completed').length]
 ];
 for(const [title,num] of numbers){const c=el('div','stat');c.append(el('span','',title),el('strong','',num));cards.append(c);}
 content.append(cards);
 const p=panel('Funil de atendimento','Distribuição atual das oportunidades.');p.style.marginTop='17px';
 const stages=[['new','Novo'],['contacted','Em contato'],['visit','Visita'],['proposal','Proposta'],['won','Concluído'],['lost','Perdido']];
 for(const [k,title] of stages){
  const line=el('div','summary-line');
  line.append(el('span','',title),el('strong','',leads.filter(l=>l.stage===k).length));p.append(line);
 }
 content.append(p);
 const sourcePanel=panel('Origem dos interessados','Contagem por origem informada no cadastro ou na captação pelo site.');
 sourcePanel.style.marginTop='17px';
 const sources=[['site','Site da imobiliária'],['whatsapp','WhatsApp'],['manual','Cadastro manual'],['other','Outras origens']];
 for(const [key,label] of sources){
  const count=leads.filter(x=>x.source===key).length;
  const line=el('div','lead-source-row');
  const text=el('div','lead-source-label');
  text.append(el('span','',label),el('strong','',String(count)));
  const progress=el('progress','lead-source-progress');
  progress.max=Math.max(1,leads.length);progress.value=count;
  progress.setAttribute('aria-label',label+': '+count+' de '+leads.length+' oportunidades');
  line.append(text,progress);sourcePanel.append(line);
 }
 content.append(sourcePanel);
 if(manager){
  const performance=panel('Atividade da equipe','Atendimentos atribuídos, retornos pendentes e vendas vinculadas a cada profissional.');
  performance.style.marginTop='17px';
  performance.append(rowsTable(['Profissional','Leads atribuídos','Retornos atrasados','Visitas cadastradas','Vendas atribuídas','Comissões calculadas'],
   appState.data.staff,member=>{
    const sales=appState.data.property_sales.filter(x=>x.agent_user_id===member.user_id);
    const assigned=appState.data.leads.filter(x=>x.assigned_to===member.user_id);
    return [member.email,assigned.length,
     assigned.filter(x=>!['won','lost'].includes(x.stage)&&x.next_action_at&&Date.parse(x.next_action_at)<Date.now()).length,
     appState.data.visits.filter(x=>x.created_by===member.user_id).length,
     sales.length,money(sales.reduce((sum,x)=>sum+Number(x.commission_cents),0))];
   },"teamActivity"));
  content.append(performance);
 }
 if(manager){
  const totalIncome=appState.data.finance_entries.filter(x=>x.direction==='income').reduce((s,x)=>s+Number(x.amount_cents),0)
   +appState.data.rent_charges.filter(x=>x.status==='paid').reduce((s,x)=>s+Number(x.amount_cents),0);
  const totalExpenses=appState.data.finance_entries.filter(x=>x.direction==='expense').reduce((s,x)=>s+Number(x.amount_cents),0);
  const fi=panel('Resumo financeiro','Valores históricos registrados, sem considerar tributos ou competência.');fi.style.marginTop='17px';
  fi.append(el('p','','Receitas registradas: '+money(totalIncome)));
  fi.append(el('p','','Despesas registradas: '+money(totalExpenses)));
  fi.append(el('strong','','Saldo operacional simples: '+money(totalIncome-totalExpenses)));
  content.append(fi);
 }
 return content;
}

function websiteUrl(preview=false){
 return preview?location.origin+'/vitrine/?imobiliaria='+encodeURIComponent(appState.tenant.slug)+'&preview=1':location.origin+sitePath(appState.tenant.slug);
}
async function loadAgencyMedia(image,path){
 if(!path||!String(path).startsWith(appState.tenant.id+'/'))return;
 let failed=false;
 const unavailable=()=>{
  if(failed||!image.isConnected)return;
  failed=true;
  image.replaceWith(el('span','image-fetch-error','Imagem indisponível. Atualize a página para tentar novamente.'));
 };
 image.addEventListener('error',unavailable,{once:true});
 try{
  const response=await request('/functions/v1/website-media',{method:'POST',data:{slug:appState.tenant.slug,preview:true,paths:[path]}});
  if(!response?.urls?.[path])throw Error('Não foi possível autorizar a imagem.');
  if(image.isConnected)image.src=response.urls[path];
 }catch{unavailable();}
}
function mediaUrl(){return '';}
function colorContrastWithWhite(hex){
 if(!/^#[0-9a-f]{6}$/i.test(hex||''))return 0;
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
  .map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));
 const luminance=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
 return 1.05/(luminance+.05);
}
async function saveWebsite(patch){
 const old=appState.data.website;
 const data={...patch,updated_by:appState.user.id};
 const res=await request('/rest/v1/tenant_websites'+(old?'?tenant_id=eq.'+encodeURIComponent(appState.tenant.id):''),{
 method:old?'PATCH':'POST',prefer:'return=representation',
 data:old?data:{tenant_id:appState.tenant.id,site_name:appState.tenant.name,...data}});
 if(!Array.isArray(res)||res.length!==1)throw Error('Não foi possível confirmar a atualização do site.');
 appState.data.website=res[0];
}
function websitePublicationChecklist(website=appState.data.website,properties=appState.data.properties){
 const info=website||{};
 return [
  ['Nome da imobiliária',Boolean(info.site_name?.trim())],
  ['Logomarca',Boolean(info.logo_path)],
  ['Banner principal',Boolean(info.banner_path)],
  ['WhatsApp com DDD',/^[0-9]{10,15}$/.test(String(info.whatsapp||''))],
  ['Imóvel disponível e publicado',properties.some(p=>p.published&&p.status==='available')]
 ];
}
async function publishWebsite(published){
 if(!published){
  const missing=websitePublicationChecklist().filter(([,ok])=>!ok).map(([label])=>label);
  if(missing.length){
   appState.feedback='Para publicar, complete: '+missing.join(', ')+'. Salve as alterações e tente novamente.';
   renderSection();return;
  }
 }
 if(!window.confirm(published?'Despublicar o site da imobiliária?':'Publicar o site da imobiliária agora?'))return;
 await asyncOperation(()=>saveWebsite({is_published:!published}),published?'Site despublicado.':'Site publicado com sucesso.');
}
async function togglePropertyPublish(p){
 if(!p.published&&p.status!=='available'){appState.feedback='Apenas imóveis disponíveis podem ser publicados.';renderSection();return;}
 await asyncOperation(()=>mutate('properties',{published:!p.published},p.id),p.published?'Imóvel retirado do site.':'Imóvel publicado no catálogo.');
}
async function selectImage(){
 return new Promise(resolve=>{
  const input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';
  input.style.position='fixed';input.style.opacity='0';input.style.pointerEvents='none';
  document.body.append(input);
  let settled=false;
  const finish=file=>{if(settled)return;settled=true;input.remove();resolve(file);};
  input.addEventListener('change',()=>finish(input.files?.[0]||null),{once:true});
  input.addEventListener('cancel',()=>finish(null),{once:true});
  input.click();
 });
}
async function prepareImage(file,mode='property'){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Formato de imagem não permitido.');
 try{
  const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas');
  let w=bitmap.width,h=bitmap.height;
  if(w<250||h<200)throw Error('Escolha uma imagem com resolução maior.');
  const ctx=canvas.getContext('2d',{alpha:file.type!=='image/jpeg'});
  if(!ctx)throw Error('Não foi possível preparar a imagem.');
  if(mode==='banner'){
   const ratio=2.7;
   canvas.width=1620;canvas.height=600;
   const cropW=Math.min(w,h*ratio),cropH=cropW/ratio;
   const sx=(w-cropW)/2,sy=(h-cropH)/2;
   ctx.drawImage(bitmap,sx,sy,cropW,cropH,0,0,canvas.width,canvas.height);
  }else{
   const max=mode==='logo'?700:1600;
   const scale=Math.min(1,max/Math.max(w,h));
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
   ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  }
  bitmap.close();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,file.type,file.type==='image/png'?undefined:.85));
  if(!blob)throw Error('Não foi possível processar a imagem.');
  if(blob.size>7340032)throw Error('A imagem otimizada continua maior que 7 MB.');
  if(mode!=='banner'&&blob.size>file.size)return file;
  return new File([blob],file.name,{type:file.type});
 }catch(err){
  if(err?.message?.includes('resolução')||err?.message?.includes('7 MB'))throw err;
  if(file.size>7340032)throw Error('Imagem excede 7 MB.');
  return file;
 }
}
async function uploadImage(file,path,mode='property'){
 if(!file||file.size<1||file.size>7340032)throw Error('Imagem precisa ter entre 1 byte e 7 MB.');
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Formato inválido. Use JPG, PNG ou WEBP.');
 file=await prepareImage(file,mode);
 const url=config.supabaseUrl+'/storage/v1/object/ville-public-media/'+path.split('/').map(encodeURIComponent).join('/');
 const response=await fetch(url,{method:'POST',headers:{apikey:config.supabasePublishableKey,Authorization:'Bearer '+await agencyAccessToken(),
  'Content-Type':file.type,'x-upsert':'false'},body:file});
 if(!response.ok){const err=await response.json().catch(()=>({}));throw Error(err.message||err.error||'Falha no upload.');}
}
async function updateBrandingImage(field,file){
 if(!['logo_path','banner_path'].includes(field))throw Error('Tipo de imagem inválido.');
 if(!file)return null;
 const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
 if(!ext)throw Error('Formato de imagem inválido. Use JPG, PNG ou WEBP.');
 const path=appState.tenant.id+'/branding/'+crypto.randomUUID()+'.'+ext;
 let uploaded=false;
 try{
  await uploadImage(file,path,field==='banner_path'?'banner':'logo');
  uploaded=true;
  await saveWebsite({[field]:path});
  return path;
 }catch(err){
  if(uploaded)await request('/storage/v1/object/ville-public-media/'+path.split('/').map(encodeURIComponent).join('/'),{method:'DELETE'}).catch(()=>{});
  throw err;
 }
}
function websitePublicLinkCard(published){
 const wrap=el('section','site-public-link');
 const lead=el('div','site-public-link-intro');
 lead.append(el('strong','','Link do seu site'),el('p','','Copie o endereço para divulgar no WhatsApp, Instagram ou outras redes sociais.'));
 const bar=el('div','site-public-link-bar');
 const input=el('input','site-public-link-input');
 input.type='url';input.readOnly=true;input.value=websiteUrl(false);
 input.setAttribute('aria-label','Endereço público do site da imobiliária');
 input.addEventListener('focus',()=>input.select());
 const copy=el('button','primary site-public-link-copy','Copiar link');
 copy.type='button';
 const feedback=el('p','site-public-link-feedback');
 feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
 copy.addEventListener('click',async()=>{
  let copied=false;
  try{
   if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(input.value);copied=true;}
  }catch{}
  if(!copied){
   try{
    input.focus();input.select();
    copied=Boolean(document.execCommand?.('copy'));
   }catch{}
  }
  if(copied){
   copy.textContent='Copiado!';
   feedback.textContent=published?'Link copiado. Já pode compartilhar!':'Link copiado. Publique seu site para que outras pessoas possam acessá-lo.';
   feedback.classList.remove('is-error');
  }else{
   input.focus();input.select();
   feedback.textContent='Não foi possível copiar automaticamente. Selecione e copie o endereço acima.';
   feedback.classList.add('is-error');
  }
 });
 bar.append(input,copy);
 wrap.append(lead,bar);
 if(published){
  const note=el('p','site-public-link-note published','Seu site está publicado e pronto para receber visitantes.');
  const open=el('a','site-public-link-open','Abrir site');
  open.href=input.value;open.target='_blank';open.rel='noopener noreferrer';
  wrap.append(note,open);
 }else{
  wrap.append(el('p','site-public-link-note','O endereço já está reservado, mas só ficará acessível para visitantes depois que você publicar seu site.'));
 }
 wrap.append(feedback);
 return wrap;
}
function websiteAnalyticsWidget(){
 const wrap=el('section','website-analytics');
 const header=el('div','website-analytics-head'),intro=el('div');
 intro.append(el('span','eyebrow','DESEMPENHO DA VITRINE'),el('h2','','Visitas e interesse nos imóveis'),
  el('p','site-analytics-explain','Acompanhe as visualizações e os cliques dos visitantes. Métricas aproximadas, sem contar sua prévia.'));
 const controls=el('div','website-analytics-controls'),period=el('select','site-analytics-period');
 period.setAttribute('aria-label','Período das estatísticas');
 for(const [value,text] of [['today','Hoje'],['7d','Últimos 7 dias'],['30d','Últimos 30 dias']]){
  const option=el('option','',text);option.value=value;period.append(option);
 }
 period.value='30d';
 const refresh=el('button','secondary','Atualizar');refresh.type='button';
 controls.append(period,refresh);header.append(intro,controls);wrap.append(header);
 const content=el('div','website-analytics-content');
 content.append(el('div','analytics-loading','Carregando indicadores...'));
 wrap.append(content);
 let requestIndex=0;
 const load=async()=>{
  const requestId=++requestIndex,chosen=period.value;
  content.replaceChildren(el('div','analytics-loading','Atualizando indicadores...'));
  try{
   const summary=await request('/rest/v1/rpc/website_analytics_summary',{
    method:'POST',data:{p_tenant_id:appState.tenant.id,p_period:chosen}
   });
   if(requestId!==requestIndex||!wrap.isConnected)return;
   if(!summary||!Array.isArray(summary.properties))throw Error('Dados indisponíveis.');
   content.replaceChildren();
   const total=Number(summary.unique_visitors||0),visits=Number(summary.site_visits||0);
   const views=Number(summary.property_views||0),clicks=Number(summary.whatsapp_clicks||0);
   const cards=el('div','website-analytics-cards');
   for(const [name,value,subtitle] of [
    ['Visitantes estimados',total,'Sessões distintas'],
    ['Acessos ao site',visits,'Visitas contabilizadas'],
    ['Visualizações dos imóveis',views,'Detalhes abertos'],
    ['Cliques no WhatsApp',clicks,'Interesse em atendimento']
   ]){
    const item=el('div','website-analytics-card');
    item.append(el('span','website-analytics-label',name),
      el('strong','website-analytics-number',new Intl.NumberFormat('pt-BR').format(value)),
      el('small','website-analytics-footnote',subtitle));
    cards.append(item);
   }
   content.append(cards);
   const rank=el('div','website-ranking');
   rank.append(el('h3','','Imóveis mais visualizados'));
   const items=summary.properties.filter(p=>Number(p.views)>0||Number(p.whatsapp_clicks)>0)
    .sort((a,b)=>Number(b.views)-Number(a.views)).slice(0,10);
   if(!items.length){
    rank.append(el('p','site-rank-empty','Ainda não há visualizações de imóveis neste período. Os dados começarão a aparecer quando visitantes acessarem a vitrine publicada.'));
   }else{
    const max=Math.max(1,...items.map(p=>Number(p.views)||0));
    for(const [index,item] of items.entries()){
     const line=el('div','website-rank-line'),top=el('div','website-rank-top');
     const title=el('span','website-rank-name',(index+1)+'. '+item.title);
     const stats=el('span','website-rank-count',Number(item.views).toLocaleString('pt-BR')+' visualizações');
     top.append(title,stats);line.append(top);
     const track=el('div','website-rank-track'),bar=el('div','website-rank-bar');
     bar.style.width=(Math.max(0,Number(item.views))/max*100)+'%';track.append(bar);line.append(track);
     if(Number(item.whatsapp_clicks)>0)line.append(el('small','website-rank-clicks',item.whatsapp_clicks+' cliques no WhatsApp'));
     rank.append(line);
    }
   }
   content.append(rank);
   content.append(el('p','analytics-disclaimer','Visitantes estimados são identificados por sessão anônima neste navegador. Recarregamentos e cliques repetidos em intervalos curtos não aumentam a contagem.'));
  }catch(err){
   if(requestId!==requestIndex||!wrap.isConnected)return;
   const error=el('div','notice error','Não foi possível carregar as estatísticas. Tente novamente.');
   const retry=el('button','secondary','Tentar novamente');retry.type='button';retry.addEventListener('click',load);
   content.replaceChildren(error,retry);
  }
 };
 period.addEventListener('change',load);
 refresh.addEventListener('click',load);
 queueMicrotask(load);
 return wrap;
}

function siteLivePreview(form,initialSettings){
 const panelBox=el('section','site-live-panel');
 const head=el('div','site-live-head');
 const title=el('div');title.append(el('h3','','Prévia do site'));
 const modes=el('div','site-live-modes');
 const btnDesktop=el('button','site-live-mode active','Desktop'),btnMobile=el('button','site-live-mode','Celular');
 btnDesktop.type=btnMobile.type='button';btnDesktop.setAttribute('aria-pressed','true');btnMobile.setAttribute('aria-pressed','false');
 modes.append(btnDesktop,btnMobile);head.append(title,modes);
 const hint=el('p','site-live-hint','Salve os textos e as cores para aplicar as alterações. As imagens são salvas ao enviar.');
 const windowBox=el('div','site-live-window');
 const chrome=el('div','site-live-chrome');
 chrome.append(el('span','site-live-dots','●  ●  ●'),el('span','','Prévia da vitrine'));
 const screen=el('div','site-live-screen');
 const nav=el('div','site-live-nav');
 const logo=el('div','site-live-logo');
 const logoLetter=el('span','site-live-logo-letter','V'),logoImg=el('img','site-live-logo-img');
 logoImg.alt='Logomarca da imobiliária';logoImg.hidden=true;logo.append(logoLetter,logoImg);
 const brand=el('div','site-live-brand'),brandName=el('strong','','Minha imobiliária');
 brand.append(brandName,el('small','','IMOBILIÁRIA'));
 const contact=el('span','site-live-contact','Fale conosco');
 nav.append(logo,brand,contact);
 const hero=el('div','site-live-hero'),bannerImg=el('img','site-live-banner-img');
 bannerImg.alt='Banner da imobiliária';bannerImg.hidden=true;
 const heroCopy=el('div','site-live-hero-content');
 const greeting=el('span','site-live-greeting','BEM-VINDO'),headline=el('strong','site-live-headline','Encontre o imóvel ideal');
 heroCopy.append(greeting,headline,el('span','site-live-tag','Encontre imóveis para comprar ou alugar.'));
 hero.append(bannerImg,heroCopy);
 const search=el('div','site-live-search');
 search.append(el('span','','Bairro, cidade ou imóvel'),el('span','site-live-search-btn','Buscar'));
 const listing=el('div','site-live-listing');listing.append(el('strong','','Encontre seu novo imóvel'));
 const published=appState.data.properties.filter(p=>p.published&&p.status==='available').slice(0,2);
 if(!published.length)listing.append(el('div','site-live-empty','Seus imóveis publicados aparecerão aqui.'));
 else{
  const cards=el('div','site-live-properties');
  for(const property of published){
   const tile=el('div','site-live-property'),photo=el('div','site-live-property-photo');
   const fallback=el('span','','⌂'),picture=el('img');picture.alt='Foto de '+property.title;picture.hidden=true;
   picture.onload=()=>{picture.hidden=false;fallback.hidden=true;};
   photo.append(fallback,picture);
   const item=appState.data.property_images.filter(x=>x.property_id===property.id).sort((a,b)=>a.position-b.position)[0];
   if(item)queueMicrotask(()=>loadAgencyMedia(picture,item.storage_path));
   const info=el('div','site-live-property-copy');
   info.append(el('small','',property.city||'Imóvel'),el('strong','',property.title));
   const value=property.purpose==='rent'?property.rental_price_cents:property.sale_price_cents;
   if(value!=null)info.append(el('b','',money(value)));
   tile.append(photo,info);cards.append(tile);
  }
  listing.append(cards);
 }
 const about=el('div','site-live-about'),aboutCopy=el('p','','Conheça mais sobre nossa imobiliária');
 about.append(el('strong','','Sobre nós'),aboutCopy);
 const foot=el('div','site-live-footer'),footName=el('strong','','Minha imobiliária'),footDetails=el('span','','');
 foot.append(footName,footDetails);
 screen.append(nav,hero,search,listing,about,foot);windowBox.append(chrome,screen);
 const status=el('div','site-live-status','Prévia ilustrativa'),warning=el('div','site-live-warning');
 warning.setAttribute('role','status');
 panelBox.append(head,hint,windowBox,status,warning);
 const versions={logo_path:0,banner_path:0};
 async function setImage(field,path){
  const image=field==='logo_path'?logoImg:bannerImg;
  const version=++versions[field];
  image.hidden=true;image.removeAttribute('src');
  if(field==='logo_path')logoLetter.hidden=false;
  if(!path)return;
  try{
   const res=await request('/functions/v1/website-media',{
    method:'POST',data:{slug:appState.tenant.slug,preview:true,paths:[path]}
   });
   const src=res?.urls?.[path];
   if(!src||versions[field]!==version||!image.isConnected)return;
   image.onload=()=>{
    if(versions[field]!==version)return;
    image.hidden=false;
    if(field==='logo_path')logoLetter.hidden=true;
   };
   image.onerror=()=>{image.hidden=true;if(field==='logo_path')logoLetter.hidden=false;};
   image.src=src;
  }catch{}
 }
 const read=key=>String(form.elements.namedItem(key)?.value??'').trim();
 const sync=()=>{
  const name=read('site_name')||appState.tenant.name||'Sua imobiliária';
  const primary=read('primary_color')||'#0E359D',accent=read('accent_color')||'#FF606A';
  windowBox.style.setProperty('--live-primary',primary);
  windowBox.style.setProperty('--live-accent',accent);
  windowBox.style.setProperty('--live-accent-text',colorContrastWithWhite(accent)>=4.5?'#fff':'#18314f');
  brandName.textContent=footName.textContent=name;
  logoLetter.textContent=name.charAt(0).toLocaleUpperCase('pt-BR');
  greeting.textContent=name;
  headline.textContent=read('tagline')||'Encontre o imóvel ideal para você';
  aboutCopy.textContent=read('about_text')||'Apresente sua imobiliária e seus diferenciais.';
  contact.textContent='Fale conosco';
  contact.hidden=read('whatsapp').replace(/\D/g,'').length<10;
  footDetails.textContent=[read('public_phone'),read('address_text'),read('instagram_url')?'Instagram':''].filter(Boolean).join(' • ')||'Seus contatos aparecerão aqui';
  warning.textContent=colorContrastWithWhite(primary)<4.5?'Escolha uma cor principal mais escura para manter o texto legível.':'';
 };
 const setDirty=dirty=>{
  status.textContent=dirty?'Alterações ainda não salvas':'Prévia atualizada com os dados salvos';
  status.classList.toggle('is-dirty',dirty);
 };
 function showMobile(isMobile){
  windowBox.classList.toggle('mobile-preview',isMobile);
  btnDesktop.classList.toggle('active',!isMobile);btnMobile.classList.toggle('active',isMobile);
  btnDesktop.setAttribute('aria-pressed',String(!isMobile));
  btnMobile.setAttribute('aria-pressed',String(isMobile));
 }
 btnDesktop.addEventListener('click',()=>showMobile(false));
 btnMobile.addEventListener('click',()=>showMobile(true));
 queueMicrotask(()=>{setImage('logo_path',initialSettings.logo_path);setImage('banner_path',initialSettings.banner_path);});
 return {element:panelBox,sync,setDirty,setImage};
}

function websiteScreen(){
 const div=el('div','website-studio'),settings={...(appState.data.website||{})},canEdit=['owner','manager'].includes(appState.member.role);
 const heading=el('div','page-title studio-heading');heading.append(el('h1','','Meu Site'));div.append(heading);
 if(appState.feedback){div.append(el('div','notice',appState.feedback));appState.feedback='';}
 if(!canEdit){div.append(el('div','alert-banner','Somente gestores e proprietários podem alterar o site.'));return div;}
 const actions=el('div','studio-actions'),preview=el('a','secondary','Visualizar meu site');
 preview.href=websiteUrl(true);preview.target='_self';actions.append(preview);
 if(settings.is_published){const open=el('a','secondary','Abrir site público');open.href=websiteUrl();open.target='_blank';open.rel='noopener noreferrer';actions.append(open);}
 heading.append(actions);
 const status=el('div','site-status');
 status.append(el('span','status'+(settings.is_published?' ok':''),settings.is_published?'Site publicado':'Site não publicado'));
 status.append(el('span','status',appState.data.properties.filter(x=>x.published&&x.status==='available').length+' imóveis visíveis'));
 div.append(status);
 div.append(websitePublicLinkCard(Boolean(settings.is_published)));
 const columns=el('div','site-columns'),left=el('div','studio-editor-column'),personal=panel('Dados e aparência');
 const form=el('form','site-editor'),fields=[
 {key:'site_name',label:'Nome da imobiliária',required:true,wide:true,max:100},
 {key:'tagline',label:'Frase principal do site',required:true,wide:true,max:140},
 {key:'about_text',label:'Sobre a imobiliária',kind:'textarea',wide:true,max:1500},
 {key:'primary_color',label:'Cor principal',kind:'color',required:true},
 {key:'accent_color',label:'Cor de destaque',kind:'color',required:true},
 {key:'whatsapp',label:'WhatsApp com DDD (somente números)',placeholder:'85999999999',max:20},
 {key:'public_phone',label:'Telefone para exibição',max:30},
 {key:'instagram_url',label:'Link do Instagram',wide:true,max:180},
 {key:'address_text',label:'Endereço comercial',wide:true,max:260},
 {key:'seo_title',label:'Título do site no Google (opcional)',wide:true,max:100,placeholder:'Automático: nome da imobiliária e finalidade'},
 {key:'seo_description',label:'Descrição do site no Google (opcional)',kind:'textarea',wide:true,max:200,placeholder:'Automática: descrição da imobiliária'}
 ];
 const defaults={site_name:appState.tenant.name,tagline:'Encontre o imóvel ideal para você',primary_color:'#0E359D',accent_color:'#FF606A'};
 const g=el('div','studio-form-sections');
 const groups=[['Identidade',['site_name','tagline','primary_color','accent_color']],['Contato',['whatsapp','public_phone','instagram_url','address_text']],['Sobre a imobiliária',['about_text']],['Otimização para o Google',['seo_title','seo_description']]];
 for(const [label,keys] of groups){const group=el('section','studio-field-group'),grid=el('div','form-grid');group.append(el('h3','',label));if(label==='Otimização para o Google')group.append(el('p','helper','SEO automático. Preencha somente se desejar personalizar o título e a descrição; isso não garante exibição no Google.'));for(const key of keys){const f=fields.find(x=>x.key===key);grid.append(inputField(f,settings[f.key]??defaults[f.key]??''));}group.append(grid);g.append(group);}
 const feedback=el('div'),save=el('button','primary','Salvar alterações');save.type='submit';
 let uploading=false,saving=false;
 form.append(g,feedback,save);
 const live=siteLivePreview(form,settings);
 const original=Object.fromEntries(fields.map(f=>[f.key,String(settings[f.key]??defaults[f.key]??'')]));
 const hasUnsaved=()=>!appState.data.website||fields.some(f=>String(form.elements.namedItem(f.key)?.value??'')!==original[f.key]);
 const syncDraft=()=>{
  live.sync();
  const dirty=hasUnsaved();live.setDirty(dirty);
  save.textContent=dirty?'Salvar alterações':'Personalizações salvas';
 };
 g.addEventListener('input',syncDraft);g.addEventListener('change',syncDraft);
 syncDraft();
 preview.addEventListener('click',e=>{
  if(hasUnsaved()&&!window.confirm('Existem alterações ainda não salvas. A prévia completa mostrará a última versão salva. Continuar?'))e.preventDefault();
 });
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(uploading||saving)return;saving=true;save.disabled=true;feedback.replaceChildren();
  try{
   const values=Object.fromEntries(new FormData(form).entries());
   values.whatsapp=String(values.whatsapp||'').replace(/\D/g,'')||null;
   if(values.whatsapp&&!/^[0-9]{10,15}$/.test(values.whatsapp))throw Error('Informe um WhatsApp válido com DDD.');
   for(const field of ['site_name','tagline','about_text','public_phone','instagram_url','address_text','seo_title','seo_description'])values[field]=String(values[field]??'').trim();
   for(const field of ['public_phone','instagram_url','address_text'])if(!values[field])values[field]=null;
   if(!values.site_name||!values.tagline)throw Error('Nome e frase principal são obrigatórios.');
   // about_text no banco não pode ser NULL; limpar o campo significa string vazia.
   if(values.about_text.length>1500)throw Error('O campo Sobre a imobiliária permite até 1.500 caracteres.');
   if(values.instagram_url&&!/^https:\/\/(www\.)?instagram\.com\/[a-zA-Z0-9._/?=&-]{1,160}$/.test(values.instagram_url))
    throw Error('Informe o endereço completo do Instagram, começando por https://instagram.com/.');
   if(values.primary_color.toLowerCase()===values.accent_color.toLowerCase())throw Error('Escolha cores diferentes para os elementos do site.');
   if(colorContrastWithWhite(values.primary_color)<4.5)throw Error('Escolha uma cor principal mais escura para manter os textos legíveis.');
   await saveWebsite(values);appState.feedback='Personalizações salvas com sucesso.';await reloadData();renderSection();
  }catch(err){feedback.replaceChildren(el('div','notice error',err.message));}
  finally{saving=false;save.disabled=false;}
 });
 personal.append(form);
 const right=el('div','site-preview-column'),media=panel('Imagens do site');
 const uploads=el('div','studio-uploads'),uploadInputs=[];
 for(const [field,name] of [['logo_path','Logomarca'],['banner_path','Foto de capa']]){
  const row=el('section','studio-upload-card'),image=el('div','studio-upload-preview '+(field==='logo_path'?'is-logo':'is-cover'));
  const label=el('h3','',name),state=el('p','studio-upload-state'),hint=el('p','studio-upload-hint',field==='logo_path'?'PNG transparente recomendado · até 7 MB':'1620 × 600 px recomendado · até 7 MB');
  const showImage=path=>{image.replaceChildren();if(path){const pic=el('img');pic.alt=name;image.append(pic);queueMicrotask(()=>loadAgencyMedia(pic,path));}else{image.append(iconElement('website','studio-upload-icon'),el('span','','Sem imagem'));}};
  showImage(settings[field]);state.textContent=settings[field]?'Imagem enviada':'Nenhuma imagem enviada';
  const picker=el('label','secondary studio-upload-button'),input=el('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';input.setAttribute('aria-label','Enviar '+name.toLowerCase());uploadInputs.push(input);
  const text=el('span','',settings[field]?'Trocar imagem':'Enviar imagem');picker.append(input,text);
  const note=el('p','studio-upload-message');note.setAttribute('role','status');
  async function send(file){
   if(!file||uploading||saving)return;
   uploading=true;save.disabled=true;uploadInputs.forEach(x=>x.disabled=true);text.textContent='Enviando…';note.textContent='';note.classList.remove('is-error');
   try{
    const path=await updateBrandingImage(field,file);
    Object.assign(settings,appState.data.website);
    showImage(path);state.textContent='Imagem enviada';live.setImage(field,path);renderChecks();
    note.textContent='Imagem salva com sucesso.';
   }catch(err){note.textContent=err.message;note.classList.add('is-error');}
   finally{uploading=false;save.disabled=false;uploadInputs.forEach(x=>x.disabled=false);input.value='';text.textContent=settings[field]?'Trocar imagem':'Enviar imagem';syncDraft();}
  }
  input.addEventListener('change',()=>send(input.files?.[0]));
  image.addEventListener('dragover',e=>{e.preventDefault();if(!uploading&&!saving)image.classList.add('is-dragging');});
  image.addEventListener('dragleave',()=>image.classList.remove('is-dragging'));
  image.addEventListener('drop',e=>{e.preventDefault();image.classList.remove('is-dragging');send(e.dataTransfer?.files?.[0]);});
  row.append(label,image,state,picker,hint,note);uploads.append(row);
 }
 media.append(uploads);
 const publication=panel('Publicação','O visitante só vê o site quando estiver publicado.');
 publication.style.marginTop='17px';
 const checks=el('div','site-publish-checklist');
 function renderChecks(){
  checks.replaceChildren();
  const missing=websitePublicationChecklist().filter(([,ok])=>!ok);
  if(!missing.length){checks.append(el('span','studio-ready','Tudo pronto para publicar.'));return;}
  checks.append(el('strong','','Falta completar:'));
  for(const [name] of missing){const line=el('div','site-publish-item missing');line.append(el('span','','!'),el('span','',name));checks.append(line);}
 }
 renderChecks();publication.append(checks);
 const pub=el('button',settings.is_published?'secondary':'primary',settings.is_published?'Despublicar site':'Publicar meu site');
 pub.type='button';pub.addEventListener('click',()=>{
  if(uploading||saving)return;
  if(hasUnsaved()){
   feedback.replaceChildren(el('div','notice error','Salve suas alterações de textos e cores antes de publicar.'));
   form.scrollIntoView({behavior:'smooth',block:'start'});
   return;
  }
  publishWebsite(Boolean(appState.data.website?.is_published));
 });publication.append(pub);
 left.append(media,personal,publication);
 right.append(live.element);columns.append(left,right);div.append(columns);
 const seo=panel('Visibilidade no Google','Títulos, descrição, links e sitemap são preparados automaticamente.');
 const seoStatus=el('div','seo-status-list');
 for(const [label,ok] of [['Site publicado',Boolean(settings.is_published)],['Imóveis disponíveis e publicados',appState.data.properties.some(x=>x.published&&x.status==='available')],['Descrição da imobiliária',Boolean(settings.about_text?.trim()||settings.seo_description?.trim())],['Imóveis publicados com fotos',appState.data.properties.filter(x=>x.published&&x.status==='available').length>0&&appState.data.properties.filter(x=>x.published&&x.status==='available').every(x=>appState.data.property_images.some(i=>i.property_id===x.id))]]){
  const item=el('div','seo-check');item.append(el('span','status'+(ok?' ok':''),ok?'Completo':'Pendente'),el('span','',label));seoStatus.append(item);
 }
 const meta=seoMeta({name:settings.site_name||appState.tenant.name,about:settings.about_text,tagline:settings.tagline,seo_title:settings.seo_title,seo_description:settings.seo_description});
 const sample=el('div','seo-search-preview');sample.append(el('small','','Prévia ilustrativa — última configuração salva'),el('span','seo-url',websiteUrl()),el('strong','',meta.title),el('p','',meta.description));
 const links=el('div','seo-links');for(const [label,href] of [['Abrir sitemap do VILLE',location.origin+'/sitemap.xml'],['Google Search Console','https://search.google.com/search-console/']]){const link=el('a','secondary',label);link.href=href;link.target='_blank';link.rel='noopener noreferrer';links.append(link);}
 seo.append(seoStatus,sample,links,el('p','helper','A indexação e o posicionamento dependem do Google. O Search Console requer verificação de propriedade; o sitemap atual é compartilhado pelo VILLE.'));
 div.append(seo,websiteAnalyticsWidget());
 const listings=panel('Imóveis no site','Publique somente os imóveis que deseja mostrar ao público.');
 listings.style.marginTop='18px';
 listings.append(rowsTable(['Imóvel','Cidade','Disponibilidade','Vitrine','Ação'],appState.data.properties,p=>[
  p.title,p.city,{status:statuses[p.status]||p.status,ok:p.status==='available'},
  {status:p.published?'Publicado':'Oculto',ok:p.published},
  {actions:[['Fotos',()=>propertyGallery(p)],[p.published?'Ocultar':'Publicar',()=>togglePropertyPublish(p)]]}
 ],"websiteProperties"));div.append(listings);return div;
}
function propertyGallery(p){
 if(!['owner','manager'].includes(appState.member.role))return;
 const overlay=el('div','overlay'),dialog=el('div','dialog'),head=el('header'),heading=el('div');
 heading.append(el('h2','','Fotos do imóvel'),el('p','helper',p.title+' · máximo de 12 fotos'));
 const close=el('button','close','×');close.type='button';close.addEventListener('click',()=>overlay.remove());
 head.append(heading,close);dialog.append(head);
 const images=appState.data.property_images.filter(x=>x.property_id===p.id)
  .sort((a,b)=>Number(a.position)-Number(b.position)||Date.parse(a.created_at)-Date.parse(b.created_at));
 const grid=el('div','property-photo-grid');
 for(const [index,item] of images.entries()){
  const tile=el('div','property-photo');
  const image=el('img');image.alt='Foto cadastrada';tile.append(image);loadAgencyMedia(image,item.storage_path);
  const remove=el('button','tiny','Excluir');remove.type='button';
  remove.addEventListener('click',async()=>{
   if(!window.confirm('Excluir esta foto?'))return;
   await asyncOperation(async()=>{
    await request('/rest/v1/property_images?id=eq.'+encodeURIComponent(item.id)+'&tenant_id=eq.'+encodeURIComponent(appState.tenant.id),{method:'DELETE'});
    await request('/storage/v1/object/ville-public-media/'+item.storage_path.split('/').map(encodeURIComponent).join('/'),{method:'DELETE'}).catch(()=>{});
   },'Foto removida.');overlay.remove();
  });
  const controls=el('div','photo-order-actions');
  const movePhoto=direction=>{
   const next=index+direction;if(next<0||next>=images.length)return;
   const ids=images.map(x=>x.id);
   [ids[index],ids[next]]=[ids[next],ids[index]];
   overlay.remove();
   asyncOperation(async()=>{
    const result=await request('/rest/v1/rpc/agency_reorder_property_photos',{
     method:'POST',data:{p_property_id:p.id,p_image_ids:ids}
    });
    if(result!==true)throw Error('A ordem das fotografias não foi confirmada.');
   },'Ordem das fotografias atualizada.');
  };
  const up=el('button','tiny','↑');up.type='button';up.disabled=index===0;
  up.setAttribute('aria-label','Mover foto para cima');up.addEventListener('click',()=>movePhoto(-1));
  const down=el('button','tiny','↓');down.type='button';down.disabled=index===images.length-1;
  down.setAttribute('aria-label','Mover foto para baixo');down.addEventListener('click',()=>movePhoto(1));
  controls.append(up,down,remove);tile.append(controls);grid.append(tile);
 }
 if(!images.length)grid.append(el('p','helper','Nenhuma foto cadastrada ainda.'));
 const add=el('button','primary','Adicionar foto');add.type='button';add.disabled=images.length>=12;
 add.addEventListener('click',async()=>{
  const file=await selectImage();if(!file)return;
  const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];if(!ext)return;
  overlay.remove();
  await asyncOperation(async()=>{
   const path=appState.tenant.id+'/properties/'+p.id+'/'+crypto.randomUUID()+'.'+ext;
   await uploadImage(file,path);
   const rows=await request('/rest/v1/property_images',{method:'POST',prefer:'return=representation',
    data:{tenant_id:appState.tenant.id,property_id:p.id,storage_path:path,position:images.length,created_by:appState.user.id}});
   if(!Array.isArray(rows)||rows.length!==1)throw Error('O upload ocorreu, mas o registro não foi confirmado.');
  },'Foto adicionada com sucesso.');
 });
 dialog.append(grid,add);overlay.append(dialog);document.body.append(overlay);
}


function subscriptionPresentation(s,now,tenantState){
 const time=new Date(now),today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Fortaleza',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(time);
 const part=k=>today.find(p=>p.type===k)?.value;
 const current=part('year')+'-'+part('month')+'-'+part('day');
 const due=s?.next_due_on||null;
 const remaining=due?Math.round((Date.parse(due)-Date.parse(current))/86400000):null;
 const trialEnd=s?.trial_ends_at?Date.parse(s.trial_ends_at):NaN,trialStart=s?.trial_started_at?Date.parse(s.trial_started_at):NaN;
 const trialRemaining=Number.isFinite(trialEnd)?Math.max(0,Math.ceil((trialEnd-time.getTime())/86400000)):null;
 const progress=trialEnd>trialStart?Math.min(100,Math.max(0,(time.getTime()-trialStart)/(trialEnd-trialStart)*100)):0;
 let status='Não cadastrada',tone='neutral';
 if(tenantState==='disabled'||s?.status==='suspended'){status='Suspensa';tone='danger';}
 else if(s?.status==='cancelled'){status='Cancelada';tone='neutral';}
 else if(s?.status==='trial'&&trialEnd>time.getTime()){status='Período de teste';tone='blue';}
 else if(s?.status==='trial'){status='Teste encerrado';tone='warning';}
 else if(s?.status==='active'||s?.status==='past_due'){
  const paid=Boolean(s.paid_until&&s.paid_until>=current);
  if(!paid&&(s.status==='past_due'||(remaining!=null&&remaining<0))){status='Vencida';tone='danger';}
  else if(remaining!=null&&remaining>=0&&remaining<=3){status='Próximo do vencimento';tone='warning';}
  else {status='Ativa';tone='green';}
 }
 return {status,tone,remaining,trialRemaining,progress};
}
function renderRestrictedSubscription(){
 root.replaceChildren();
 const wrap=el('main','billing-restricted'),header=el('div','billing-restricted-head');
 header.append(el('strong','','VILLE Imobiliário'));
 const exit=el('button','secondary','Sair');exit.type='button';exit.addEventListener('click',logout);header.append(exit);
 wrap.append(header,el('div','notice error','Acesso operacional restrito. Consulte sua assinatura ou fale com a VILLE para regularizar.'),subscriptionScreen());root.append(wrap);
}
function subscriptionScreen(){
 const content=el('div','billing-screen'),head=el('div','page-title billing-heading'),body=el('div','billing-body');
 const action=(label,cls,fn)=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;};
 head.append(el('h1','','Assinatura'),action('Atualizar','secondary',load));content.append(head,body);
 const tenant=appState.tenant,role=appState.member?.role;
 const section=title=>{const card=el('section','billing-card');card.append(el('h2','',title));return card;};
 const field=(label,value)=>{const d=el('div','billing-field');d.append(el('span','',label),el('strong','',value));return d;};
 const contact=(subject,message,label='Falar com a VILLE')=>{const link=el('a','secondary billing-link',label);link.href='mailto:'+config.adminEmail+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message+'\nImobiliária: '+tenant.name);return link;};
 const stateLabel={open:'Em aberto',paid:'Paga',void:'Cancelada',submitted:'Em análise',approved:'Confirmado',rejected:'Recusado'};
 let sequence=0;
 async function load(){
  const version=++sequence;body.replaceChildren(el('p','helper','Consultando assinatura…'));
  if(!tenant||!['owner','manager'].includes(role)){body.replaceChildren(el('p','notice error','Acesso não autorizado.'));return;}
  try{
   const data=await request('/rest/v1/rpc/agency_subscription_details',{method:'POST',data:{p_tenant_id:tenant.id}});
   if(version!==sequence||appState.tenant?.id!==tenant.id)return;
   draw(data);
  }catch(e){if(version===sequence&&appState.tenant?.id===tenant.id)body.replaceChildren(el('div','notice error','Não foi possível consultar sua assinatura.'),action('Tentar novamente','secondary',load));}
 }
 function draw(data){
  const s=data.subscription,presentation=subscriptionPresentation(s,data.server_now,tenant.state);
  const top=section('Seu plano'),line=el('div','billing-plan-line'),name=el('div','billing-plan-name');
  name.append(el('strong','',s?.plan_name||'Nenhum plano vinculado'));
  if(s?.monthly_price_cents!=null){const price=el('div','billing-price');price.append(el('b','',money(s.monthly_price_cents)),el('span','','/mês'));name.append(price);}
  const badge=el('span','billing-badge',presentation.status);badge.dataset.tone=presentation.tone;line.append(name,badge);top.append(line);
  if(s){
   const details=el('div','billing-details');
   details.append(field('Ciclo de cobrança','Mensal'),field('Próximo vencimento',day(s.next_due_on)),field('Pago até',day(s.paid_until)));
   if(s.status==='trial'){details.append(field('Início do teste',day(s.trial_started_at)),field('Fim do teste',day(s.trial_ends_at)));}
   else if(presentation.remaining!=null)details.append(field('Vencimento',presentation.remaining===0?'Hoje':presentation.remaining>0?presentation.remaining+' dia(s) restantes':Math.abs(presentation.remaining)+' dia(s) em atraso'));
   top.append(details);
   if(s.status==='trial'){
    const row=el('div','billing-progress-label');row.append(el('span','','Teste gratuito'),el('strong','',presentation.trialRemaining===0?'Encerrado':presentation.trialRemaining+' dia(s) restante(s)'));
    const progress=el('progress','billing-progress');progress.max=100;progress.value=presentation.progress;progress.setAttribute('aria-label','Tempo de teste utilizado');top.append(row,progress);
   }
  }
  const payment=section('Forma de pagamento'),method=data.payment_method||{},invoices=data.invoices||[],open=invoices.find(i=>i.status==='open');
  payment.append(el('strong','','PIX manual'));
  if(open)payment.append(field('Cobrança em aberto',money(open.amount_cents)+' · '+day(open.due_on)));
  if(method.pix_key&&open){
   if(method.pix_recipient)payment.append(field('Beneficiário',method.pix_recipient));
   const key=field('Chave PIX',method.pix_key),feedback=el('p','helper');feedback.setAttribute('role','status');payment.append(key);
   payment.append(action('Copiar chave PIX','primary',async()=>{try{await navigator.clipboard.writeText(method.pix_key);feedback.textContent='Chave copiada.';}catch{feedback.textContent='Selecione e copie a chave exibida acima.';}}),feedback);
   payment.append(el('p','helper','Confira o beneficiário antes de transferir. O pagamento só será confirmado pela VILLE.'));
  }else payment.append(el('p','helper',method.pix_key?'Nenhuma cobrança em aberto registrada.':'A chave PIX ainda não foi disponibilizada. Solicite as instruções à VILLE.'));
  payment.append(contact('Pagamento da assinatura VILLE','Olá! Gostaria de informações para regularizar ou pagar minha assinatura.'));
  const main=el('div','billing-main-grid');main.append(top,payment);
  const plans=section('Planos disponíveis'),planGrid=el('div','billing-plans');
  for(const p of data.plans||[]){
   const card=el('article','billing-plan-option');card.append(el('h3','',p.name),el('strong','',money(p.monthly_price_cents)+' /mês'));
   if(p.id===s?.plan_id)card.append(el('span','billing-current','Seu plano atual'));
   else card.append(contact('Solicitação de alteração de plano VILLE','Olá! Gostaria de solicitar o plano '+p.name+'.','Solicitar alteração'));
   planGrid.append(card);
  }
  if(!planGrid.childNodes.length)planGrid.append(el('p','helper','Nenhum plano disponível no momento.'));
  plans.append(planGrid);
  const history=section('Histórico de cobranças');
  if(invoices.length)history.append(rowsTable(['Referência','Vencimento','Valor','Situação'],invoices,i=>[day(i.cycle_start)+' – '+day(i.cycle_end),day(i.due_on),money(i.amount_cents),{status:stateLabel[i.status]||i.status,ok:i.status==='paid',warn:i.status==='open'}]));
  else history.append(el('p','helper','Nenhuma cobrança registrada.'));
  if(data.invoice_count>invoices.length)history.append(el('p','helper','Mostrando as 100 cobranças mais recentes.'));
  const payments=section('Histórico de pagamentos'),items=data.payments||[];
  if(items.length)payments.append(rowsTable(['Enviado em','Valor','Situação'],items,p=>[day(p.submitted_at),money(p.amount_cents),{status:stateLabel[p.state]||p.state,ok:p.state==='approved',warn:p.state==='submitted'}]));
  else payments.append(el('p','helper','Nenhum pagamento registrado.'));
  if(data.payment_count>items.length)payments.append(el('p','helper','Mostrando os 100 pagamentos mais recentes.'));
  body.replaceChildren(main,plans,history,payments);
 }
 load();return content;
}


function tutorialsScreen(){
 const page=el('div','tutorial-library'),head=el('div','page-title');head.append(el('h1','','Tutoriais'));page.append(head);
 const toolbar=el('div','tutorial-toolbar'),search=el('input','search'),category=el('select','search');
 search.type='search';search.placeholder='Buscar tutorial…';search.setAttribute('aria-label','Buscar tutorial');
 category.setAttribute('aria-label','Filtrar por categoria');toolbar.append(search,category);page.append(toolbar);
 const grid=el('div','tutorial-grid');page.append(grid);let rows=[];
 const draw=()=>{
  grid.replaceChildren();
  const filtered=filterTutorials(rows,search.value,category.value);
  if(!filtered.length){grid.append(el('div','panel tutorial-empty',rows.length?'Nenhum tutorial encontrado.':'Os tutoriais serão disponibilizados em breve.'));return;}
  for(const t of filtered){
   const id=youtubeId(t.youtube_id);if(!id)continue;
   const card=el('article','tutorial-card'),cover=el('button','tutorial-cover');cover.type='button';cover.setAttribute('aria-label','Assistir '+t.title);
   const image=el('img');image.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';image.alt='';image.loading='lazy';image.referrerPolicy='no-referrer';image.addEventListener('error',()=>image.remove(),{once:true});
   const play=el('span','tutorial-play','▶');play.setAttribute('aria-hidden','true');cover.append(image,play);
   const copy=el('div','tutorial-copy');copy.append(el('span','tutorial-category',t.category),el('h2','',t.title));if(t.description)copy.append(el('p','',t.description));
   const buttons=el('div','tutorial-card-actions'),watch=el('button','primary','Assistir');watch.type='button';const external=el('a','secondary','YouTube');external.href='https://www.youtube.com/watch?v='+id;external.target='_blank';external.rel='noopener noreferrer';
   const open=()=>{
    // Um único player ativo por vez; o iframe só é criado após escolha do visitante.
    const old=page.querySelector('.tutorial-player');if(old){const oldFrame=old.querySelector('iframe');if(oldFrame)oldFrame.remove();old.remove();}
    const player=el('section','tutorial-player panel'),title=el('div','tutorial-player-head'),close=el('button','secondary','Fechar vídeo');close.type='button';
    title.append(el('h2','',t.title),close);
    const frame=el('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+id;frame.title=t.title;frame.allow='encrypted-media; picture-in-picture; fullscreen';frame.setAttribute('allowfullscreen','');frame.referrerPolicy='strict-origin-when-cross-origin';
    const fallback=el('a','secondary','Abrir no YouTube');fallback.href=external.href;fallback.target='_blank';fallback.rel='noopener noreferrer';
    close.addEventListener('click',()=>{player.remove();watch.focus();});player.append(title,frame,fallback);toolbar.after(player);player.scrollIntoView({block:'start'});close.focus();
   };
   cover.addEventListener('click',open);watch.addEventListener('click',open);buttons.append(watch,external);copy.append(buttons);card.append(cover,copy);grid.append(card);
  }
 };
 async function load(){
  grid.replaceChildren(el('p','helper','Carregando tutoriais…'));
  try{
   const result=await request('/rest/v1/platform_tutorials?select=id,title,category,description,youtube_id,position&published=eq.true&order=position.asc,created_at.asc,id.asc&limit=1000');
   rows=Array.isArray(result)?result:[];category.replaceChildren();const all=el('option','','Todas as categorias');all.value='';category.append(all);
   for(const label of [...new Set(rows.map(t=>t.category))].sort((a,b)=>a.localeCompare(b,'pt-BR'))){const opt=el('option','',label);opt.value=label;category.append(opt);}draw();
  }catch(e){grid.replaceChildren(el('p','notice error','Não foi possível carregar os tutoriais.'));const retry=el('button','secondary','Tentar novamente');retry.type='button';retry.addEventListener('click',load);grid.append(retry);}
 }
 search.addEventListener('input',draw);category.addEventListener('change',draw);load();return page;
}

function settingsScreen(){
 const content=el('div');content.append(sectionHeading('Configurações','Dados básicos e acesso à conta.'));
 const p=panel('Imobiliária','Informações cadastradas pela VILLE.');
 for(const [k,v] of [['Nome',appState.tenant.name],['Identificador',appState.tenant.slug],
 ['E-mail de acesso',appState.user.email],['Sua permissão',appState.member.role]]){
  const row=el('div','summary-line');row.append(el('span','',k),el('strong','',v));p.append(row);
 }
 content.append(p);content.append(el('p','tip','Alterações cadastrais e de faturamento são tratadas pela administração VILLE.'));
 return content;
}

function renderSection(){
 if(appState.section==='subscription'&&!['owner','manager'].includes(appState.member?.role)){appState.section='dashboard';}
 if(!root.querySelector('#content'))return;
 root.querySelectorAll('[data-section]').forEach(x=>x.classList.toggle('active',x.dataset.section===appState.section));
 const area=root.querySelector('#content');
 if(appState.member.role==='agent'&&['rentals','finance','agents','documents','website'].includes(appState.section)){
  area.replaceChildren(el('div','alert-banner','Esta área é reservada ao proprietário e aos gestores da imobiliária.'));
  return;
 }
 area.replaceChildren(appState.section==='dashboard'?dashboard():
  ['properties','contacts','leads','visits'].includes(appState.section)?listScreen(appState.section):
  appState.section==='sales'?salesScreen():
  appState.section==='financing'?createFinancingScreen({appState,el,money,moneyInput,toCents,loadAgencyMedia,whatsappUrl}):
  appState.section==='rentals'?rentalScreen():
  appState.section==='finance'?financeScreen():
  appState.section==='agents'?agentsScreen():
  appState.section==='documents'?documentsScreen():
  appState.section==='website'?websiteScreen():
  appState.section==='reports'?reportsScreen():
  appState.section==='settings'?settingsScreen():
   appState.section==='subscription'?subscriptionScreen():appState.section==='tutorials'?tutorialsScreen():future(appState.section));
 if(appState.dataTruncated.length){
  area.prepend(el('div','notice error','Atenção: há mais de 10 mil registros em '+appState.dataTruncated.join(', ')+'. Os totais exibidos podem estar incompletos. Contate o suporte VILLE para exportação e relatórios completos.'));
 }
}

function passwordResetScreen(){
 root.innerHTML=`<div class="login-wrap"><aside class="login-side"><div class="logo">VILLE<i>.</i><small>IMOBILIÁRIO</small></div>
 <div><h1>Seu acesso.<br>Sua segurança.</h1><p>Defina uma nova senha para continuar usando a gestão da imobiliária.</p></div>
 <small>Área de acesso protegida</small></aside><main class="login-main"><section class="login-card">
 <span class="eyebrow">VILLE • RECUPERAÇÃO</span><h2>Definir nova senha</h2>
 <p class="subtext">Escolha uma nova senha com pelo menos 12 caracteres.</p>
 <div id="reset-feedback"></div><form id="reset-password-form" class="form-grid">
 <label class="field wide">Nova senha<input name="password" type="password" minlength="12" autocomplete="new-password" required></label>
 <label class="field wide">Confirmar senha<input name="confirm" type="password" minlength="12" autocomplete="new-password" required></label>
 <div class="wide" style="grid-column:1/-1"><button class="primary" type="submit">Salvar nova senha</button></div>
 </form></section></main></div>`;
 const form=root.querySelector('#reset-password-form');
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  const btn=form.querySelector('button[type="submit"]');btn.disabled=true;
  const data=new FormData(form),password=esc(data.get('password'));
  const feedback=root.querySelector('#reset-feedback');feedback.replaceChildren();
  try{
   if(password.length<12)throw Error('Use pelo menos 12 caracteres.');
   if(password!==esc(data.get('confirm')))throw Error('As duas senhas precisam ser iguais.');
   await request('/auth/v1/user',{method:'PUT',data:{password}});
   saveSession({...appState.session,recovery:false});
   await bootstrap();
  }catch(err){feedback.replaceChildren(el('div','notice error',err.message));}
  finally{btn.disabled=false;}
 });
}

function recoverSessionFromUrl(){
 const params=new URLSearchParams(location.hash.slice(1));
 if(!params.has('access_token')||!params.has('refresh_token'))return false;
 saveSession({access_token:params.get('access_token'),refresh_token:params.get('refresh_token'),
  expires_at:Date.now()+Number(params.get('expires_in')||3600)*1000,recovery:params.get('type')==='recovery'});
 history.replaceState(null,'',location.pathname);
 return true;
}
const recovered=recoverSessionFromUrl();
if(recovered&&appState.session?.recovery){
 passwordResetScreen();
}else if(appState.session?.access_token){bootstrap();}else{loginScreen();}
