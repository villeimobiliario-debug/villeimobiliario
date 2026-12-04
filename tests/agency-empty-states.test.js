import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const js=readFileSync(resolve(root,'public/painel/app.js'),'utf8');
const first=js.indexOf('function rowsTable('),last=js.indexOf('function currentSummary(',first);
assert.ok(first>=0&&last>first);
const stub=(tag,cls,text)=>({
 tag,cls,text,children:[],classList:{add(){}},
 append(...items){this.children.push(...items)}
});
const table=new Function('el','iconElement','esc',js.slice(first,last)+'return rowsTable;')(
 stub,()=>stub('span','icon'),value=>String(value??'')
);
const texts=node=>[String(node?.text??''),...(node?.children||[]).flatMap(texts)];
const render=context=>texts(table(['Data','Imóvel','Ações'],[],()=>[],context)).join(' | ');

test('Um lançamento financeiro vazio não apresenta mensagem da agenda',()=>{
 const result=render('financeEntries');
 assert.match(result,/Nenhum lançamento financeiro/);
 assert.match(result,/Registre uma receita ou despesa/);
 assert.doesNotMatch(result,/Agenda tranquila por aqui|Cadastre o primeiro imóvel/);
});
test('Cada módulo vazio descreve a ação correspondente',()=>{
 const cases=[
 ['properties','Nenhum imóvel cadastrado'],
 ['contacts','Nenhum contato cadastrado'],
 ['leads','Nenhuma oportunidade cadastrada'],
 ['visits','Nenhuma visita cadastrada'],
 ['rentCharges','Nenhuma cobrança de aluguel'],
 ['rentalContracts','Nenhum contrato de locação'],
 ['propertySales','Nenhuma venda registrada'],
 ['ownerPayouts','Nenhum repasse gerado'],
 ['documents','Nenhum documento cadastrado'],
 ['staff','Nenhum profissional vinculado'],
 ['teamActivity','Sem atividade da equipe'],
 ['websiteProperties','Nenhum imóvel para exibir'],
 ['recentProperties','Nenhum imóvel recente'],
 ['upcomingVisits','Nenhuma visita agendada']
 ];
 for(const [context,expected] of cases)
  assert.ok(render(context).includes(expected),context+' não mostrou '+expected);
});
test('Uma busca sem resultados explica como procurar novamente',()=>{
 const result=render('search');
 assert.match(result,/Nenhum resultado encontrado/);
 assert.match(result,/outra palavra ou limpe a busca/);
 for(const type of ['properties','contacts','leads','visits'])
  assert.ok(js.includes("term ? 'search' : '"+type+"'"),type+' não adapta o vazio à busca');
});
