import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const site=readFileSync(new URL('../public/vitrine/app.js',import.meta.url),'utf8');
const official=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
test('Rodapé da vitrine usa a marca VILLE e aponta para o site oficial',()=>{
 const url=official.match(/<link rel="canonical" href="([^"]+)"/)[1];
 assert.ok(site.includes('attribution.href='+JSON.stringify(url)));
 assert.match(site,/ville-footer-symbol/);
 assert.match(site,/ville-footer-word/);
 assert.match(site,/attribution\.rel='noopener noreferrer'/);
 assert.match(site,/bottom\.append\([^\n]*attribution\)/);
});
