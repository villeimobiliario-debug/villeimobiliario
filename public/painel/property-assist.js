// Assistentes não intrusivos para cadastro de imóveis no VILLE.
const clean=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ').trim();
export function findPropertyDuplicates(candidate,properties,editingId=null){
 const code=String(candidate.listing_code||'').toUpperCase().trim();
 const title=clean(candidate.title),city=clean(candidate.city);
 const cep=String(candidate.postal_code||'').replace(/\D/g,'');
 const neighborhood=clean(candidate.neighborhood);
 if(!code&&(!title||!city))return [];
 return properties.filter(item=>{
  if(item.id===editingId)return false;
  if(code&&String(item.listing_code||'').toUpperCase().trim()===code)return true;
  if(!title||!city||clean(item.title)!==title||clean(item.city)!==city)return false;
  const pcep=String(item.postal_code||'').replace(/\D/g,'');
  if(cep&&pcep&&cep===pcep)return true;
  if(neighborhood&&clean(item.neighborhood)===neighborhood&&item.property_type===candidate.property_type)return true;
  return false;
 });
}
export async function lookupCep(postalCode,fetcher=fetch){
 const cep=String(postalCode||'').replace(/\D/g,'');
 if(!/^\d{8}$/.test(cep))throw Error('Informe um CEP de 8 dígitos.');
 const response=await fetcher('https://viacep.com.br/ws/'+cep+'/json/',{
  method:'GET',cache:'no-store',headers:{Accept:'application/json'}
 });
 if(!response.ok)throw Error('Serviço de CEP indisponível. Digite o endereço manualmente.');
 const data=await response.json();
 if(!data||data.erro||!data.localidade)throw Error('CEP não encontrado. Confira os oito dígitos.');
 return {cep,city:String(data.localidade||''),neighborhood:String(data.bairro||''),
  address:String(data.logradouro||''),state:String(data.uf||'')};
}
export function attachPropertyAssist(grid,properties,editingId,el){
 const postal=grid.querySelector('input[name="postal_code"]');
 const city=grid.querySelector('input[name="city"]');
 const neighborhood=grid.querySelector('input[name="neighborhood"]');
 const street=grid.querySelector('input[name="address_note"]');
 const title=grid.querySelector('input[name="title"]');
 const code=grid.querySelector('input[name="listing_code"]');
 const propertyType=grid.querySelector('select[name="property_type"]');
 if(!postal||!city||!title)return;
 const search=el('button','secondary cep-lookup','Buscar CEP');search.type='button';
 const status=el('span','cep-status');status.setAttribute('role','status');
 postal.parentElement.append(search,status);
 let working=false,completed='';
 const perform=async()=>{
  const postalValue=postal.value.replace(/\D/g,'');
  if(!/^\d{8}$/.test(postalValue)){status.textContent='Informe oito dígitos.';return;}
  if(working)return;
  search.disabled=true;working=true;status.textContent='Consultando CEP...';
  try{
   const result=await lookupCep(postalValue);
   if(postal.value.replace(/\D/g,'')!==result.cep)return;
   if(!city.value.trim())city.value=result.city;
   if(neighborhood&&!neighborhood.value.trim())neighborhood.value=result.neighborhood;
   if(street&&!street.value.trim())street.value=[result.address,result.state].filter(Boolean).join(' — ');
   completed=result.cep;
   status.textContent='CEP encontrado: '+[result.neighborhood,result.city,result.state].filter(Boolean).join(' · ')+'. Campos existentes foram preservados.';
   for(const input of [city,neighborhood,street])input?.dispatchEvent(new Event('input',{bubbles:true}));
  }catch(error){status.textContent=error.message||'Não foi possível consultar o CEP.';}
  finally{search.disabled=false;working=false;}
 };
 search.addEventListener('click',perform);
 postal.addEventListener('blur',()=>{const cep=postal.value.replace(/\D/g,'');if(cep.length===8&&cep!==completed)void perform();});
 const notice=el('div','property-duplicate-notice');
 notice.setAttribute('role','status');
 grid.append(notice);
 let current=[];
 const check=()=>{
  current=findPropertyDuplicates({
   title:title.value,city:city.value,postal_code:postal.value,
   neighborhood:neighborhood?.value,listing_code:code?.value,
   property_type:propertyType?.value
  },properties,editingId);
  notice.replaceChildren();
  if(current.length){
   const strong=el('strong','','Possível imóvel já cadastrado');
   notice.append(strong,el('span','',current.slice(0,3).map(x=>
    x.title+(x.listing_code?' ('+x.listing_code+')':'')).join(' · ')+
    '. Confira antes de salvar para evitar duplicações.'));
   notice.hidden=false;
  }else notice.hidden=true;
 };
 for(const input of [title,city,postal,neighborhood,code,propertyType])if(input){
  input.addEventListener('input',check);input.addEventListener('change',check);
 }
 check();
 return {check,duplicates:()=>current};
}
