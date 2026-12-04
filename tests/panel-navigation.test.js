import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../public/painel/app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../public/painel/styles.css',import.meta.url),'utf8');
test('Painel sem cabeçalho superior, com navegação móvel preservada',()=>{
 const shell=code.slice(code.indexOf('function renderShell()'),code.indexOf('function sectionHeading('));
 assert.doesNotMatch(shell,/<header class="topbar">|id="top-(?:name|role|avatar|plan)"|querySelector\('#top-(?:name|role|avatar|plan)'\)/);
 assert.match(shell,/id="mobile-menu"/);
 assert.match(shell,/aria-controls="agency-sidebar"/);
 assert.match(shell,/menu\.addEventListener\('click'/);
 assert.match(css,/\.mobile-navigation\{display:none\}/);
 assert.match(css,/@media\(max-width:780px\)\{\s*\.mobile-navigation\{display:flex/);
});

test('Informações de teste gratuito não ocupam menu lateral nem dashboard',()=>{
 const shell=code.slice(code.indexOf('function renderShell()'),code.indexOf('function sectionHeading('));
 assert.doesNotMatch(shell,/sidebar-access|side-status|Seu espaço exclusivo VILLE/);
 assert.match(shell,/id="logout"/);
 assert.doesNotMatch(code,/trial-strip|Teste gratuito em andamento/);
 assert.match(code,/function subscriptionScreen\(/);
 assert.match(code,/billing-progress/);
});

test('Menu lateral compacto sem identificação redundante do espaço de trabalho',()=>{
 const shell=code.slice(code.indexOf('function renderShell()'),code.indexOf('function sectionHeading('));
 assert.doesNotMatch(shell,/workspace-chip|ESPAÇO DE TRABALHO|MENU PRINCIPAL/);
 assert.match(shell,/class="brand-block"/);
 assert.match(shell,/id="nav"/);
 assert.match(shell,/id="logout"/);
});

test('Dashboard começa pelo cartão principal sem cabeçalho redundante',()=>{
 const start=code.indexOf('function dashboard(){');
 const dashboardStart=code.slice(start,start+1200);
 assert.ok(start>=0);
 assert.doesNotMatch(dashboardStart,/sectionHeading\('Visão geral'|Acompanhe sua operação de forma simples e inteligente/);
 assert.match(dashboardStart,/dashboard-hero/);
});
