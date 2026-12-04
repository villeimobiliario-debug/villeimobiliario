import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reportDate,inPeriod,reportCsv,buildReport} from '../public/painel/report-export.js';
test('CSV brasileiro com proteção contra fórmulas',()=>{
 const s=reportCsv(['Nome','Valor'],[['=HYPERLINK("malicioso")','1250,50'],['Ana "Maria"','0,00']]);
 assert.ok(s.startsWith('\uFEFF'));assert.match(s,/"'=HYPERLINK/);assert.match(s,/"1250,50"/);assert.match(s,/"Ana ""Maria"""/);
});
test('Filtros inclusivos, fuso Fortaleza e isolamento de registros',()=>{
 assert.equal(reportDate('2026-12-04T01:00:00Z'),'2026-12-03');assert.equal(inPeriod('2026-12-04','2026-12-04','2026-12-04'),true);
 const args={tenantId:'a',role:'owner',kind:'properties',from:'2026-12-04',to:'2026-12-04',data:{properties:[{tenant_id:'a',title:'Casa A',created_at:'2026-12-04T12:00:00Z',sale_price_cents:25000000},{tenant_id:'b',title:'SEGREDO',created_at:'2026-12-04T12:00:00Z'},{tenant_id:'a',title:'Antiga',created_at:'2026-12-01'}]}};
 const r=buildReport(args);assert.equal(r.rows.length,1);assert.match(reportCsv(r.headers,r.rows),/250000,00/);assert.doesNotMatch(reportCsv(r.headers,r.rows),/SEGREDO|Antiga/);assert.throws(()=>buildReport({...args,role:'agent'}));assert.throws(()=>buildReport({...args,from:'2026-12-05'}));
});
test('Destaques em página pública sem duplicação e controles de gestor',()=>{
 const panel=readFileSync(new URL('../public/painel/app.js',import.meta.url),'utf8'),site=readFileSync(new URL('../public/vitrine/app.js',import.meta.url),'utf8'),sql=readFileSync(new URL('../supabase/sql/030_property_featured_public_catalog.sql',import.meta.url),'utf8');
 assert.match(panel,/mutate\('properties',\{featured:!p.featured\}/);assert.match(site,/result.properties.filter\(p=>p.featured!==true\)/);assert.match(sql,/new.featured:=false/);assert.match(sql,/p\.tenant_id=v_tenant and p\.published=true and p\.status='available'/);assert.match(sql,/order by p.featured desc,p.created_at desc,p.id desc/);
});
