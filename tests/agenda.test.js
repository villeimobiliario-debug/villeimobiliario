import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dateKey,addDays,weekStart,monthDays,shiftMonth,agendaEvents} from '../public/painel/agenda.js';
test('Calendário inclui semanas completas, mudança de mês e ano bissexto',()=>{
 assert.equal(weekStart('2026-12-04'),'2026-11-29');assert.equal(monthDays('2026-12-04').length,42);assert.equal(monthDays('2026-12-04')[0],'2026-11-29');
 assert.equal(shiftMonth('2024-01-31',1),'2024-02-29');assert.equal(shiftMonth('2026-12-31',1),'2027-01-31');assert.equal(addDays('2026-12-31',1),'2027-01-01');
});
test('Agenda usa registros do próprio tenant, tarefas e retornos abertos',()=>{
 const r=(id,x)=>({id,tenant_id:'a',...x}),when='2026-12-04T09:00:00';
 const data={visits:[r('v',{contact_id:'c',scheduled_at:when,status:'scheduled'}),{id:'b',tenant_id:'b',scheduled_at:when}],contacts:[r('c',{full_name:'Cliente A'})],leads:[r('l',{contact_id:'c',stage:'new',next_action_at:when}),r('closed',{stage:'won',next_action_at:when})],lead_activities:[r('t',{lead_id:'l',event_kind:'task',status:'open',due_at:when}),r('x',{lead_id:'closed',event_kind:'task',status:'open',due_at:when}),r('note',{lead_id:'l',event_kind:'note',due_at:when})]};
 const events=agendaEvents(data,'a');assert.deepEqual(events.map(e=>e.kind).sort(),['return','task','visit']);assert.ok(events.every(e=>e.day==='2026-12-04'&&e.contact==='Cliente A'));
});
test('Integração preserva formulário existente e horário pré-selecionado',()=>{
 const app=readFileSync(new URL('../public/painel/app.js',import.meta.url),'utf8'),agenda=readFileSync(new URL('../public/painel/agenda.js',import.meta.url),'utf8');
 assert.match(app,/if\(kind==='visits'\)return createAgendaScreen/);assert.match(app,/prefill\.scheduled_at/);assert.match(agenda,/openForm\('visits',e.record\)/);assert.match(agenda,/openCrmHistory\(crmContext\(\),e.lead\)/);assert.match(agenda,/openForm\('visits',null,\{scheduled_at:key/);
});
