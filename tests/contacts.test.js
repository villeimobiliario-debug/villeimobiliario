import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {filterContacts,contactRelations} from '../public/painel/contacts.js';
test('Busca por nome sem acento, telefone e perfil; arquivados separados',()=>{
 const rows=[{id:'1',full_name:'João Silva',phone:'(85) 99800-1234',kind:'owner'},{id:'2',full_name:'João Souza',kind:'owner',archived:true},{id:'3',full_name:'Ana',kind:'lead'}];
 assert.deepEqual(filterContacts(rows,{query:'joao'}).map(x=>x.id),['1']);assert.deepEqual(filterContacts(rows,{query:'998001234'}).map(x=>x.id),['1']);assert.deepEqual(filterContacts(rows,{archived:true}).map(x=>x.id),['2']);assert.deepEqual(filterContacts(rows,{kind:'lead'}).map(x=>x.id),['3']);
});
test('Vínculos não cruzam imobiliárias nem expõem financeiro aos corretores',()=>{
 const row=(id,x)=>({id,tenant_id:'a',...x});
 const data={properties:[row('p',{owner_contact_id:'c'}),row('q',{}),{id:'evil',tenant_id:'b',owner_contact_id:'c'}],rental_contracts:[row('r',{owner_contact_id:'c',property_id:'q'})],rent_charges:[row('charge',{contract_id:'r'})],owner_payouts:[row('pay',{owner_contact_id:'c'})],documents:[row('doc',{contact_id:'c'})]};
 const manager=contactRelations(data,{id:'c'},'a','owner');assert.deepEqual(manager.properties.map(x=>x.id),['p','q']);assert.equal(manager.charges.length,1);
 const agent=contactRelations(data,{id:'c'},'a','agent');assert.deepEqual(agent.properties.map(x=>x.id),['p']);assert.equal(agent.charges.length+agent.payouts.length+agent.docs.length+agent.contracts.length,0);
});
test('Vínculo cadastral e arquivamento sem exclusão',()=>{
 const app=readFileSync(new URL('../public/painel/app.js',import.meta.url),'utf8'),sql=readFileSync(new URL('../supabase/sql/031_contact_archive_property_owner.sql',import.meta.url),'utf8');
 assert.match(app,/return createContactsScreen/);assert.match(app,/key:'owner_contact_id',label:'Proprietário/);assert.match(sql,/foreign key\(owner_contact_id,tenant_id\)/);assert.match(sql,/tenant_can_manage/);assert.doesNotMatch(sql,/delete from/i);
});
