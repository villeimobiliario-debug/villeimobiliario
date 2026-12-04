import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
import {dailySummary,whatsappUrl} from '../public/painel/workflow.js';
import {findPropertyDuplicates,lookupCep} from '../public/painel/property-assist.js';
import {parseCsv,importPreview,parseXlsx} from '../public/painel/importer.js';

const dir=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const code=readFileSync(resolve(dir,'public/painel/app.js'),'utf8');
const css=readFileSync(resolve(dir,'public/painel/styles.css'),'utf8');
const html=readFileSync(resolve(dir,'public/painel/index.html'),'utf8');

test('WhatsApp só prepara mensagem para telefones válidos e não envia automaticamente',()=>{
 assert.equal(whatsappUrl('85999999999','Oi'),'https://wa.me/5585999999999?text=Oi');
 assert.equal(whatsappUrl('(85) 99999-9999','Olá').split('?text=')[0],'https://wa.me/5585999999999');
 assert.equal(whatsappUrl('123','Olá'),'');
});
test('Central diária calcula o que vence hoje sem expor cobranças a agentes',()=>{
 const now=new Date(2026,11,3,12);
 const today=new Date(2026,11,3,9).toISOString();
 const tomorrow=new Date(2026,11,4,9).toISOString();
 const data={
  leads:[{id:'a',stage:'new',created_at:today,next_action_at:today},
   {id:'b',stage:'won',created_at:today}],
  lead_activities:[{lead_id:'a',event_kind:'task',status:'open',due_at:today},
   {lead_id:'b',event_kind:'task',status:'open',due_at:today}],
  visits:[{status:'scheduled',scheduled_at:today},{status:'scheduled',scheduled_at:tomorrow}],
  rent_charges:[{status:'open',due_on:'2026-12-10'}]
 };
 const manager=dailySummary(data,now,true),agent=dailySummary(data,now,false);
 assert.equal(manager.todayLeads.length,2);
 assert.equal(manager.tasks.length,1);
 assert.equal(manager.nextActions.length,1);
 assert.equal(manager.visitsToday.length,1);
 assert.equal(manager.charges.length,1);
 assert.equal(agent.charges.length,0);
});
test('Busca de CEP aceita retorno sem sobrescrever dados do imóvel',async()=>{
 const result=await lookupCep('01001-000',async()=>({
  ok:true,json:async()=>({localidade:'São Paulo',bairro:'Sé',logradouro:'Praça da Sé',uf:'SP'})
 }));
 assert.equal(result.cep,'01001000');
 assert.equal(result.city,'São Paulo');
 assert.equal(result.neighborhood,'Sé');
 await assert.rejects(lookupCep('000'),/oito dígitos|8 dígitos/i);
});
test('Duplicidade de imóvel compara referência e localização; edição ignora o próprio registro',()=>{
 const existing=[{id:'a',title:'Casa azul',city:'Fortaleza',neighborhood:'Meireles',
  property_type:'house',listing_code:'CA-101',postal_code:'60000000'}];
 const candidate={title:'Casa Azul',city:'Fortaleza',neighborhood:'Meireles',
  property_type:'house'};
 assert.equal(findPropertyDuplicates(candidate,existing).length,1);
 assert.equal(findPropertyDuplicates(candidate,existing,'a').length,0);
 assert.equal(findPropertyDuplicates({listing_code:'CA-101'},existing).length,1);
});
test('CSV exportado pelo Excel aceita aspas escapadas e separador brasileiro',()=>{
 const matrix=parseCsv('\uFEFFNome;Telefone;Observações\r\n"Ana ""Maria""";85999999999;"Telefone, fixo"\r\n');
 assert.equal(matrix.length,2);
 assert.equal(matrix[1][0],'Ana "Maria"');
 assert.equal(matrix[1][2],'Telefone, fixo');
});
test('Importação mostra duplicados e linhas inválidas antes de salvar',()=>{
 const rows=parseCsv('Título;Cidade;Tipo;Finalidade;Preço venda;Código\nCasa Azul;Fortaleza;Casa;Venda;350000,00;CA-001\nCasa Azul;Fortaleza;Casa;Venda;350000,00;CA-001\nCasa sem valor;Fortaleza;Casa;Venda;;CA-002');
 const preview=importPreview(rows,'properties');
 assert.deepEqual(preview.map(r=>r.status),['valid','duplicate','invalid']);
 assert.equal(preview[0].data.published,false);
});
test('Importação de contato protege telefones e lista cadastros repetidos',()=>{
 const rows=parseCsv('Nome;Telefone;E-mail\nAna;85999999999;ana@example.com\nBruno;123;bruno@example.com');
 const preview=importPreview(rows,'contacts',[{full_name:'Ana',phone:'85999999999'}]);
 assert.deepEqual(preview.map(r=>r.status),['duplicate','invalid']);
});
test('Planilhas vazias ou XLSX inválidos retornam erro',async()=>{
 assert.throws(()=>importPreview([],'contacts'),/vazia/);
 await assert.rejects(parseXlsx(new ArrayBuffer(5)),/ZIP/);
});
test('Integração do painel e proteção de CSP estão presentes',()=>{
 for(const name of ['workflow','property-assist','importer'])
  assert.ok(code.includes("from './"+name+".js'"),name+' não foi importado');
 assert.match(code,/createDayCenter\(/);
 assert.match(code,/openImportWizard\(/);
 assert.match(code,/attachPropertyAssist\(/);
 assert.match(code,/Confirmar pelo WhatsApp/);
 assert.match(code,/camera\.setAttribute\('capture','environment'\)/);
 assert.match(html,/connect-src https:\/\/yawwgscylcrqqbzqvfoc\.supabase\.co https:\/\/viacep\.com\.br/);
 assert.match(css,/\.day-center/);
 assert.match(css,/\.import-dialog/);
 assert.match(css,/@media\(max-width:520px\)/);
});
