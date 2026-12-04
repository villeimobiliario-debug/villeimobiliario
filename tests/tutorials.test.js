import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {youtubeId,filterTutorials} from '../public/tutorials.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Aceita links oficiais do YouTube, rejeita outras origens e HTML',()=>{
 const id='dQw4w9WgXcQ';
 for(const url of [id,'https://youtu.be/'+id,'https://www.youtube.com/watch?v='+id,'https://www.youtube.com/shorts/'+id,'https://www.youtube.com/embed/'+id])assert.equal(youtubeId(url),id);
 for(const url of ['https://youtube.com.evil.test/watch?v='+id,'https://evil.test/'+id,'javascript:alert(1)','<iframe>','https://youtube.com@evil.test/watch?v='+id])assert.equal(youtubeId(url),null);
});
test('Busca e categoria dos tutoriais',()=>{
 const rows=[{title:'Locações e contratos',category:'Locações'},{title:'Cadastro de imóvel',category:'Imóveis'}];
 assert.equal(filterTutorials(rows,'locacoes').length,1);
 assert.equal(filterTutorials(rows,'','Imóveis').length,1);
});
test('Tutoriais integrados aos painéis, CSP e permissões',()=>{
 const p=read('public/painel/app.js'),a=read('public/app.js'),h=read('public/painel/index.html'),sql=read('supabase/sql/028_platform_tutorials.sql');
 assert.match(p,/\['tutorials','Tutoriais'\]/);assert.match(p,/published=eq.true/);assert.match(p,/youtube-nocookie.com\/embed\//);assert.match(a,/admin_save_tutorial/);assert.match(h,/frame-src https:\/\/www.youtube-nocookie.com/);assert.match(sql,/enable row level security/);assert.match(sql,/tutorials_insert/);
});
