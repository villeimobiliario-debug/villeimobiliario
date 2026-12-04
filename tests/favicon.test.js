import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('Páginas do VILLE usam o favicon institucional',()=>{
 const paths=["public/admin/index.html","public/cadastro/index.html","public/entrar/index.html","public/funcionalidades/index.html","public/index.html","public/painel/index.html","public/planos/index.html","public/privacidade/index.html","public/termos/index.html","public/vitrine/index.html"];
 for(const path of paths)assert.match(readFileSync(new URL('../'+path,import.meta.url),'utf8'),/rel="icon" type="image\/svg\+xml" sizes="any" href="\/favicon.svg"/,path);
 const svg=readFileSync(new URL('../public/favicon.svg',import.meta.url),'utf8');
 assert.match(svg,/viewBox="0 0 64 64"/);assert.match(svg,/#081b3f/);assert.match(svg,/#ff606a/);
});
