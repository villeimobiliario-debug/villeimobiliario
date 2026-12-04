import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const panel=readFileSync(new URL('../public/painel/app.js',import.meta.url),'utf8');
const site=readFileSync(new URL('../public/vitrine/app.js',import.meta.url),'utf8');
test('Editor apresenta upload direto de logomarca e capa com prévia',()=>{
 assert.match(panel,/\['logo_path','Logomarca'\],\['banner_path','Foto de capa'\]/);
 assert.match(panel,/updateBrandingImage\(field,file\)/);
 assert.match(panel,/live\.setImage\(field,path\);renderChecks\(\)/);
 assert.match(panel,/left\.append\(media,personal,publication\)/);
});
test('Vitrine usa cor de destaque com contraste e apresenta os dois preços',()=>{
 const start=site.indexOf('function accentText('),end=site.indexOf('const whatsapp=',start);
 const fn=new Function(site.slice(start,end)+'return accentText;')();
 assert.equal(fn('#FFFFFF'),'#111827');assert.equal(fn('#000000'),'#fff');
 assert.match(site,/--accent-text/);assert.match(site,/p\.purpose==='both'&&p\.price_rent!=null/);
});
