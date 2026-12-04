// Apenas links de vídeos individuais do YouTube; nunca incorpora HTML fornecido pelo usuário.
export function youtubeId(value){
 const raw=String(value||'').trim();
 if(/^[A-Za-z0-9_-]{11}$/.test(raw))return raw;
 let u;try{u=new URL(raw);}catch{return null;}
 if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 const host=u.hostname.toLowerCase();let id='';
 if(host==='youtu.be')id=u.pathname.split('/')[1]||'';
 else if(['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(host)){
  const parts=u.pathname.split('/');
  if(u.pathname==='/watch')id=u.searchParams.get('v')||'';
  else if(['embed','shorts','live'].includes(parts[1]))id=parts[2]||'';
 }
 return /^[A-Za-z0-9_-]{11}$/.test(id)?id:null;
}
export const tutorialCategories=['Primeiros passos','Imóveis','Clientes e proprietários','CRM','Agenda','Vendas','Locações','Financeiro','Corretores','Documentos','Meu Site','Assinatura','Outros'];
export const normalizeTutorialText=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function filterTutorials(rows,query='',category=''){
 const needle=normalizeTutorialText(query.trim());
 return rows.filter(t=>(!category||t.category===category)&&normalizeTutorialText([t.title,t.description,t.category].join(' ')).includes(needle));
}
