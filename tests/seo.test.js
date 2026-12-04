import test from 'node:test';
import assert from 'node:assert/strict';
import {sitePath,parseSiteUrl,seoMeta,structuredListing,safeJson} from '../public/seo.js';
import {readFileSync} from 'node:fs';
const id='12345678-1234-1234-1234-123456789abc',site={slug:'almeida-imoveis',name:'Almeida Imóveis'},p={id,title:'Casa moderna',city:'Cascavel',neighborhood:'Centro',type:'house',purpose:'sale',price_sale:28000000,bedrooms:3,description:'Casa ampla',photos:['a']};
test('URLs amigáveis e legadas resolvem o mesmo imóvel',()=>{
 for(const path of [sitePath(site.slug,id),'/vitrine/?imobiliaria='+site.slug+'&imovel='+id])assert.deepEqual(parseSiteUrl(new URL('https://example.com'+path)),{slug:site.slug,id,valid:true});
 assert.equal(parseSiteUrl(new URL('https://example.com/vitrine/almeida-imoveis/imovel/invalido/')).valid,false);
});
test('Metadados locais e personalização opcional',()=>{
 const m=seoMeta(site,p);assert.match(m.title,/Cascavel/);assert.match(m.description,/3 quartos/);assert.match(m.description,/280/);
 assert.equal(seoMeta({...site,seo_title:'Título próprio'}).title,'Título próprio');
 assert.match(seoMeta(site).title,/Almeida/);
});
test('Dados estruturados e proteção contra fechamento de script',()=>{
 const schema=structuredListing(site,p,'https://example.com'+sitePath(site.slug,id),'https://example.com');
 assert.equal(schema.offers[0].price,280000);assert.equal(schema['@type'],'RealEstateListing');assert.ok(!safeJson({name:'</script>'}).includes('</script>'));
});
test('Worker inclui conteúdo inicial e links rastreáveis',()=>{
 const worker=readFileSync(new URL('../src/index.js',import.meta.url),'utf8'),app=readFileSync(new URL('../public/vitrine/app.js',import.meta.url),'utf8');
 assert.match(worker,/application\/ld\+json/);assert.match(worker,/seo-initial/);assert.match(app,/\$\('a','property-more','Ver detalhes'\)/);
});
