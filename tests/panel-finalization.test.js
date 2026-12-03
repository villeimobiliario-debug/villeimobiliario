import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=path=>readFileSync(resolve(root,path),'utf8');
const panel=read('public/painel/app.js');
const fragment=(from,to)=>{
 const start=panel.indexOf(from),end=panel.indexOf(to,start+from.length);
 assert.ok(start>=0&&end>start,'Fragmento não encontrado: '+from);
 return panel.slice(start,end);
};

test('Doze consultas simultâneas usam uma única renovação de sessão',async()=>{
 const authCode=fragment('function saveSession(v)','const qs=v=>');
 const original={
  access_token:'expired',refresh_token:'refresh-original',expires_at:Date.now()-2000
 };
 const storage={
  getItem:()=>JSON.stringify(original),
  setItem:()=>{},
  removeItem:()=>{}
 };
 let tokenRenewals=0,authorized=0;
 const fakeFetch=async(url,options)=>{
  if(String(url).includes('/auth/v1/token')){
   tokenRenewals++;
   return {status:200,ok:true,text:async()=>JSON.stringify({
    access_token:'renewed',refresh_token:'refresh-next',expires_in:3600
   })};
  }
  authorized++;
  assert.equal(options.headers.Authorization,'Bearer renewed');
  return {status:200,ok:true,text:async()=>JSON.stringify({ok:true})};
 };
 const state={session:{...original}};
 const api=new Function('config','appState','sessionStorage','fetch','tokenKey',
  authCode+'return {request};')(
   {supabaseUrl:'https://test.invalid',supabasePublishableKey:'public'},
   state,storage,fakeFetch,'ville_agency_session_v1'
  );
 const responses=await Promise.all(
  Array.from({length:12},(_,i)=>api.request('/rest/v1/properties?test='+i))
 );
 assert.equal(tokenRenewals,1);
 assert.equal(authorized,12);
 assert.ok(responses.every(x=>x.ok));
});
test('Paginação retorna todos os 1251 registros, não apenas os 500 primeiros',async()=>{
 const pagingCode=fragment('async function listComplete(table)','async function reloadData()');
 const offsets=[];
 const list=async(_table,columns,params)=>{
  assert.equal(columns,'*');
  const offset=Number(params.match(/offset=(\d+)/)[1]);
  const limit=Number(params.match(/limit=(\d+)/)[1]);
  offsets.push(offset);
  return Array.from({length:Math.max(0,Math.min(limit,1251-offset))},
   (_,index)=>({id:offset+index}));
 };
 const load=new Function('list',pagingCode+'return listComplete;')(list);
 const result=await load('properties');
 assert.equal(result.rows.length,1251);
 assert.equal(result.truncated,false);
 assert.deepEqual(offsets,[0,500,1000]);
});
test('Formulários protegem dados antes de fechar e bloqueiam submissão repetida',()=>{
 assert.match(panel,/hasUnsavedChanges\(\)/);
 assert.match(panel,/window\.confirm\('Existem alterações não salvas/);
 assert.match(panel,/window\.confirm\('Há informações não salvas/);
 assert.match(panel,/saving=true;submit\.disabled=true;cancel\.disabled=true/);
 assert.match(panel,/if\(e\.key==='Escape'\)/);
});
test('Corretor não navega em módulos financeiros restritos',()=>{
 assert.match(panel,/appState\.member\.role==='agent'&&\['rentals','finance','agents','documents','website'\]/);
 assert.match(panel,/Contratos e cobranças de aluguel são acessíveis apenas a proprietários e gestores/);
 const migration=read('supabase/sql/022_private_rental_finance_reads.sql');
 assert.match(migration,/create policy rental_read/);
 assert.match(migration,/create policy charges_read/);
 assert.match(migration,/tenant_can_manage\(tenant_id\)/);
});
