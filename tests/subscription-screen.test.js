import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../public/painel/app.js',import.meta.url),'utf8');
const start=code.indexOf('function subscriptionPresentation('),end=code.indexOf('function renderRestrictedSubscription(',start);
const view=new Function(code.slice(start,end)+'return subscriptionPresentation;')();
test('Período gratuito mostra dias restantes e progresso',()=>{const x=view({status:'trial',trial_started_at:'2026-12-01T12:00:00Z',trial_ends_at:'2026-12-08T12:00:00Z'},'2026-12-03T12:00:00Z','enabled');assert.equal(x.trialRemaining,5);assert.equal(x.status,'Período de teste');assert.ok(x.progress>28&&x.progress<29);});
test('Expiração e suspensão não são apresentadas como assinatura ativa',()=>{assert.equal(view({status:'trial',trial_ends_at:'2026-12-01T00:00:00Z'},'2026-12-03T12:00:00Z','enabled').status,'Teste encerrado');assert.equal(view({status:'active',next_due_on:'2026-12-15'},'2026-12-03T12:00:00Z','disabled').status,'Suspensa');assert.equal(view({status:'active',next_due_on:'2026-12-01'},'2026-12-03T12:00:00Z','enabled').status,'Vencida');});
test('Área comercial separada e acessível no modo restrito',()=>{assert.match(code,/agency_subscription_details/);assert.match(code,/renderRestrictedSubscription\(\);return;/);assert.match(code,/method\.pix_key&&open/);});
