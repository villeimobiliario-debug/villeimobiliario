import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=path=>readFileSync(resolve(root,path),'utf8');
const app=read('public/painel/app.js');
const html=read('public/painel/index.html');
const css=read('public/painel/styles.css');

test('CSP autoriza imagens do domínio do Supabase e previews blob locais',()=>{
 assert.match(html,/img-src 'self' data: blob: https:\/\/yawwgscylcrqqbzqvfoc\.supabase\.co/);
 assert.doesNotMatch(html,/img-src[^;]*\*/);
});

test('Locações usam contratos registrados e não a situação do imóvel',()=>{
 const match=app.match(/\['Locações registradas',([^\n]+?)\],/);
 assert.ok(match,'Indicador existe');
 assert.match(match[1],/appState\.data\.rental_contracts/);
 assert.doesNotMatch(match[1],/properties\.filter/);
 const compute=new Function('appState','return ('+match[1].trim()+');');
 const state={data:{rental_contracts:[
  {status:'draft'},{status:'active'},{status:'ended'},{status:'cancelled'}
 ],properties:[{status:'available'},{status:'available'}]}};
 assert.equal(compute(state),2);
});

test('Checklist da publicação identifica WhatsApp faltante',()=>{
 const begin=app.indexOf('function websitePublicationChecklist(');
 const end=app.indexOf('async function publishWebsite(',begin);
 assert.ok(begin>=0&&end>begin);
 const checklist=new Function('appState',
  app.slice(begin,end)+'return websitePublicationChecklist;')({data:{}});
 const website={
  site_name:'Imobiliária de teste',logo_path:'tenant/logo.png',
  banner_path:'tenant/banner.png',whatsapp:''
 };
 const property={published:true,status:'available'};
 const issues=checklist(website,[property]);
 assert.deepEqual(issues.filter(([,ready])=>!ready).map(([name])=>name),['WhatsApp com DDD']);
 assert.ok(checklist({...website,whatsapp:'85999990000'},[property]).every(([,ready])=>ready));
 assert.deepEqual(
  checklist({...website,whatsapp:'85999990000'},[{published:false,status:'available'}])
   .filter(([,ready])=>!ready).map(([name])=>name),
  ['Imóvel disponível e publicado']
 );
});

test('Carregamento de fotos informa falhas em vez de ignorá-las',()=>{
 assert.match(app,/function loadAgencyMedia\(/);
 assert.match(app,/image\.addEventListener\('error',unavailable/);
 assert.match(app,/Imagem indisponível/);
 assert.match(css,/\.image-fetch-error/);
});

test('A tela apresenta pré-requisitos visuais de publicação',()=>{
 assert.match(app,/websitePublicationChecklist\(\)\.filter/);
 assert.match(app,/site-publish-checklist/);
 assert.match(app,/Salve as alterações e tente novamente/);
 assert.match(css,/\.site-publish-item\.missing/);
});
