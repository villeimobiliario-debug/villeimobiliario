import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const js=readFileSync(new URL('../public/vitrine/app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../public/vitrine/styles.css',import.meta.url),'utf8');
test('WhatsApp flutuante usa apenas o contato configurado pela imobiliária e registra clique',()=>{
 const start=js.indexOf('function floatingWhatsApp('),end=js.indexOf('function render(data)',start);
 const events=[];
 const fn=new Function('$','trackEvent',js.slice(start,end)+'return floatingWhatsApp;')((tag,cls)=>({tag,cls,setAttribute(k,v){this[k]=v},addEventListener(k,v){this[k]=v}}),e=>events.push(e));
 assert.equal(fn(''),null);
 const url='https://wa.me/5585999999999?text=Ola';
 const button=fn(url);assert.equal(button.href,url);assert.equal(button.rel,'noopener noreferrer');
 assert.equal(button.target,'_blank');button.click();assert.deepEqual(events,['whatsapp_click']);
 assert.match(js,/const contactLink=whatsapp\(site\.whatsapp,/);
 assert.match(js,/floatingWhatsApp\(contactLink\)/);
 assert.match(css,/\.whatsapp-floating\{position:fixed/);
});
