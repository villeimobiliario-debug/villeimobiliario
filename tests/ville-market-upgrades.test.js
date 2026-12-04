import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
import {matchClientProperties} from '../public/painel/matching.js';
import {crmPending} from '../public/painel/crm.js';

const dir=dirname(fileURLToPath(import.meta.url));
const panel=readFileSync(resolve(dir,'../public/painel/app.js'),'utf8');
const css=readFileSync(resolve(dir,'../public/painel/styles.css'),'utf8');
const vitrine=readFileSync(resolve(dir,'../public/vitrine/app.js'),'utf8');

test('Perfil de busca: filtra finalidade, teto de preço, cidade sem acentos e quartos',()=>{
 const profile={purpose:'sale',max_price_cents:45000000,city:'Sao Paulo',bedrooms_min:3};
 const properties=[
  {id:'1',title:'Apartamento A',status:'available',purpose:'sale',city:'São Paulo',bedrooms:3,sale_price_cents:42000000},
  {id:'2',title:'Apartamento B',status:'available',purpose:'sale',city:'São Paulo',bedrooms:3,sale_price_cents:47000000},
  {id:'3',title:'Apartamento C',status:'available',purpose:'rent',city:'São Paulo',bedrooms:3,rental_price_cents:220000},
  {id:'4',title:'Apartamento D',status:'sold',purpose:'sale',city:'São Paulo',bedrooms:3,sale_price_cents:40000000},
  {id:'5',title:'Apartamento E',status:'available',purpose:'sale',city:'São Paulo',bedrooms:2,sale_price_cents:39000000}
 ];
 const matched=matchClientProperties(profile,properties);
 assert.deepEqual(matched.map(x=>x.property.id),['1']);
});
test('Perfil de busca ordena imóveis disponíveis que respeitam o orçamento',()=>{
 const profile={purpose:'rent',max_price_cents:300000};
 const result=matchClientProperties(profile,[
  {id:'a',title:'A',purpose:'rent',status:'available',rental_price_cents:270000},
  {id:'b',title:'B',purpose:'rent',status:'available',rental_price_cents:180000},
  {id:'c',title:'C',purpose:'sale',status:'available',sale_price_cents:20000000}
 ]);
 assert.deepEqual(result.map(x=>x.property.id),['a','b']);
});
test('CRM mostra somente tarefas abertas em negociações ativas',()=>{
 const data={leads:[{id:'1',stage:'new'},{id:'2',stage:'won'},{id:'3',stage:'proposal'}],
  lead_activities:[
   {lead_id:'1',event_kind:'task',status:'open'},
   {lead_id:'2',event_kind:'task',status:'open'},
   {lead_id:'3',event_kind:'task',status:'done'},
   {lead_id:'1',event_kind:'note',status:'open'}
  ]};
 assert.equal(crmPending(data).length,1);
});
test('Novo CRM, formulários e site público estão integrados',()=>{
 assert.match(panel,/import \{createCrmScreen,crmPending\} from '\.\/crm\.js'/);
 assert.match(panel,/import \{editContactProfile,showContactMatches\} from '\.\/matching\.js'/);
 assert.match(panel,/function crmScreen\(\)/);
 assert.match(panel,/contact_search_profiles/);
 assert.match(panel,/lead_activities/);
 assert.match(panel,/next_action_at/);
 assert.match(panel,/condominium_fee_cents/);
 assert.match(panel,/agency_reorder_property_photos/);
 assert.match(vitrine,/property-extra-link/);
 assert.match(vitrine,/virtual_tour_url/);
 assert.match(css,/\.crm-kanban/);
 assert.match(css,/\.crm-dashboard-alert/);
});
test('Banco isolado por tenant e histórico sem alteração direta',()=>{
 const migration=readFileSync(resolve(dir,'../supabase/sql/023_crm_kanban_tasks_routing.sql'),'utf8');
 assert.match(migration,/alter table public\.lead_activities enable row level security/);
 assert.match(migration,/foreign key \(tenant_id,assigned_to\)/);
 assert.match(migration,/revoke all on public\.lead_activities from public,anon,authenticated/);
 assert.match(migration,/create trigger leads_activity_audit/);
 const preferences=readFileSync(resolve(dir,'../supabase/sql/024_advanced_property_client_profiles.sql'),'utf8');
 assert.match(preferences,/contact_profile_same_tenant_fkey/);
 assert.match(preferences,/agency_reorder_property_photos/);
 const charges=readFileSync(resolve(dir,'../supabase/sql/025_full_term_rent_charges.sql'),'utf8');
 assert.match(charges,/for i in 0\.\.239 loop/);
 assert.match(charges,/on conflict\(tenant_id,contract_id,due_on\) do nothing/);
});
