import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {propertyFields,propertyShareText,receiptData,payoutData} from '../public/painel/agency-documents.js';
const money=n=>'R$ '+(Number(n)/100).toFixed(2),day=x=>x,types={house:'Casa'};
const p={id:'p',title:'Casa',property_type:'house',purpose:'both',city:'Cascavel',sale_price_cents:25000000,rental_price_cents:125000,address_note:'SEGREDO',notes:'INTERNO',bedrooms:3};
const c={id:'c',contract_id:'r',status:'paid',paid_on:'2026-12-03',due_on:'2026-12-01',amount_cents:125000};
const contract={id:'r',tenant_contact_id:'t',property_id:'p'},contact={id:'t',full_name:'Locatário'},owner={id:'o',full_name:'Proprietário'};
test('Ficha e compartilhamento usam dados comerciais, não endereço privado nem notas',()=>{
 const fields=propertyFields(p,money,types);assert.ok(fields.some(([k,v])=>k==='Aluguel mensal'&&v==='R$ 1250.00'));assert.ok(fields.some(([k,v])=>k==='Valor de venda'&&v==='R$ 250000.00'));
 const text=propertyShareText(p,'Agência',money,types);assert.doesNotMatch(text,/SEGREDO|INTERNO|https:/);assert.match(propertyShareText(p,'Agência',money,types,'https://example.com/imovel'),/https:\/\/example.com/);
});
test('Recibo somente após recebimento e com vínculos corretos',()=>{
 const r=receiptData(c,contract,contact,p,day,money);assert.equal(r.title,'Recibo de aluguel');assert.ok(r.fields.some(([k,v])=>k==='Valor recebido'&&v==='R$ 1250.00'));
 assert.throws(()=>receiptData({...c,status:'open'},contract,contact,p,day,money));assert.throws(()=>receiptData(c,contract,{...contact,id:'outro'},p,day,money));
});
test('Demonstrativo não confunde repasse pendente com pagamento',()=>{
 const row={id:'x',charge_id:'c',owner_contact_id:'o',gross_cents:125000,administration_fee_cents:12500,net_cents:112500,status:'pending'};
 assert.match(payoutData(row,c,contract,owner,p,day,money).note,/não comprova pagamento/);assert.throws(()=>payoutData({...row,net_cents:1},c,contract,owner,p,day,money));
 assert.throws(()=>payoutData({...row,status:'paid'},c,contract,owner,p,day,money));
 assert.match(payoutData({...row,status:'paid',paid_on:'2026-12-04'},c,contract,owner,p,day,money).note,/marcado como pago/);
});
test('Ações integradas ao painel e sem integração na vitrine',()=>{
 const panel=readFileSync(new URL('../public/painel/app.js',import.meta.url),'utf8');
 const site=readFileSync(new URL('../public/vitrine/app.js',import.meta.url),'utf8');
 assert.match(panel,/documents.shareProperty\(p\)/);assert.match(panel,/agencyDocuments\(\).rentReceipt\(c\)/);assert.match(panel,/agencyDocuments\(\).payoutStatement\(r\)/);assert.doesNotMatch(site,/agency-documents/);
});
