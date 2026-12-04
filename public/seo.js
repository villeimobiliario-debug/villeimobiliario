// SEO público: somente informações já autorizadas para publicação.
export const slugPattern=/^[a-z0-9][a-z0-9-]{1,62}$/;
export const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const cleanText=(v,max=200)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,max).trim();
export function sitePath(slug,id=null){
 return '/vitrine/'+encodeURIComponent(slug)+'/'+(id?'imovel/'+encodeURIComponent(id)+'/':'');
}
export function parseSiteUrl(url){
 const match=url.pathname.match(/^\/vitrine\/([^/]+)(?:\/imovel\/([^/]+))?\/?$/);
 const slug=match?match[1]:url.searchParams.get('imobiliaria')||'';
 const id=match?match[2]||null:url.searchParams.get('imovel');
 return {slug,id,valid:slugPattern.test(slug)&&(!id||uuidPattern.test(id))};
}
const types={house:'Casa',apartment:'Apartamento',land:'Terreno',commercial:'Imóvel comercial',rural:'Imóvel rural',other:'Imóvel'};
const purposes={sale:'à venda',rent:'para alugar',both:'à venda e para alugar'};
const brl=c=>Number.isFinite(Number(c))&&Number(c)>0?new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(c)/100):'';
export function seoMeta(site,p=null){
 if(!p)return {title:cleanText(site.seo_title||site.name+' | Imóveis para venda e aluguel',100),description:cleanText(site.seo_description||site.about||site.tagline||'Encontre imóveis para venda e aluguel com '+site.name+'.',200)};
 const locality=[p.neighborhood,p.city].filter(Boolean).join(', ');
 const title=[p.title||types[p.type]||'Imóvel',purposes[p.purpose]||'',locality?'em '+locality:''].filter(Boolean).join(' ');
 const features=[[p.bedrooms,'quartos'],[p.bathrooms,'banheiros'],[p.parking,'vagas'],[p.area,'m²']].filter(([n])=>Number(n)>0).map(([n,l])=>n+' '+l);
 const prices=[p.purpose!=='rent'&&brl(p.price_sale)?'Venda: '+brl(p.price_sale):'',p.purpose!=='sale'&&brl(p.price_rent)?'Aluguel: '+brl(p.price_rent)+'/mês':''].filter(Boolean);
 return {title:cleanText(title+' | '+site.name,150),description:cleanText([types[p.type]||'Imóvel',purposes[p.purpose],locality,...features,...prices,p.description].filter(Boolean).join(' · '),200)};
}
export function imagePath(slug,id=null){return '/vitrine/compartilhar-imagem?imobiliaria='+encodeURIComponent(slug)+(id?'&imovel='+encodeURIComponent(id):'');}
export function structuredListing(site,p,canonical,origin){
 const agency={'@type':'RealEstateAgent',name:site.name,url:origin+sitePath(site.slug),...(site.phone?{telephone:site.phone}:{}),...(site.address?{address:site.address}:{})};
 if(!p)return {'@context':'https://schema.org','@type':'WebPage',name:seoMeta(site).title,url:canonical,description:seoMeta(site).description,publisher:agency};
 const item={'@type':'Place',name:p.title,address:{'@type':'PostalAddress',...(p.city?{addressLocality:p.city}:{}),...(p.neighborhood?{addressRegion:undefined,description:p.neighborhood}:{}),addressCountry:'BR'},...(Number(p.area)>0?{floorSize:{'@type':'QuantitativeValue',value:Number(p.area),unitCode:'MTK'}}:{})};
 const offers=[['sale',p.price_sale,'Sell'],['rent',p.price_rent,'LeaseOut']].filter(([k,n])=>(p.purpose===k||p.purpose==='both')&&Number(n)>0).map(([,n,k])=>({'@type':'Offer',price:Number(n)/100,priceCurrency:'BRL',businessFunction:'https://schema.org/'+k,url:canonical}));
 return {'@context':'https://schema.org','@type':'RealEstateListing',name:seoMeta(site,p).title,description:seoMeta(site,p).description,url:canonical,mainEntity:item,publisher:agency,...(p.photos?.length?{image:origin+imagePath(site.slug,p.id)}:{}),...(offers.length?{offers}: {})};
}
export const safeJson=value=>JSON.stringify(value).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
