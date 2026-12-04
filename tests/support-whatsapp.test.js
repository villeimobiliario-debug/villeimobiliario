import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {config} from '../public/config.js';
import {whatsappUrl} from '../public/painel/workflow.js';
test('Suporte VILLE abre o WhatsApp oficial com mensagem inicial',()=>{
 const url=new URL(whatsappUrl(config.supportWhatsApp,'Olá! Preciso de suporte no VILLE Imobiliário.'));
 assert.equal(url.origin,'https://wa.me');assert.equal(url.pathname,'/5585985192513');assert.equal(url.searchParams.get('text'),'Olá! Preciso de suporte no VILLE Imobiliário.');
 const panel=readFileSync(new URL('../public/painel/app.js',import.meta.url),'utf8');
 assert.match(panel,/id="ville-support"[^>]*target="_blank" rel="noopener noreferrer"/);assert.match(panel,/support.href=whatsappUrl\(config.supportWhatsApp/);
 const site=readFileSync(new URL('../public/vitrine/app.js',import.meta.url),'utf8');assert.doesNotMatch(site,/config\.supportWhatsApp/);
});
