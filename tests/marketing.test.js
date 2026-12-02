import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const read=path=>readFileSync(join(root,path),'utf8');

test('Frente 4 preserva o administrador e substitui apenas a página inicial',()=>{
 const home=read('public/index.html'),admin=read('public/admin/index.html');
 assert.match(home,/<main id="conteudo">/);
 assert.match(home,/Mais VILLE/);
 assert.match(home,/\/marketing\/app\.js/);
 assert.doesNotMatch(home,/src="\/app\.js"/);
 assert.match(admin,/\/app\.js/);
 assert.match(admin,/noindex/);
});
test('Páginas comerciais e formulários existem',()=>{
 for(const slug of ['funcionalidades','planos','cadastro','entrar','privacidade','termos']){
  const path='public/'+slug+'/index.html';
  assert.ok(existsSync(join(root,path)),path);
  const html=read(path);
  assert.match(html,/<html lang="pt-BR">/);
  assert.match(html,/<main id="conteudo">/);
  assert.match(html,/\/marketing\/styles\.css/);
 }
 assert.match(read('public/cadastro/index.html'),/id="signup-form"/);
 assert.match(read('public/entrar/index.html'),/id="login-form"/);
});
test('Fluxo de cadastro usa infraestrutura existente e não expõe segredo',()=>{
 const js=read('public/marketing/app.js');
 assert.match(js,/\/auth\/v1\/signup/);
 assert.match(js,/\/auth\/v1\/user/);
 assert.match(js,/\/rest\/v1\/rpc\/self_service_provision/);
 assert.match(js,/\/rest\/v1\/rpc\/signup_catalog/);
 assert.match(js,/ville_agency_session_v1/);
 assert.doesNotMatch(js,/SUPABASE_SERVICE_ROLE_KEY|OPENAI_API_KEY/);
 const sql=read('supabase/sql/020_self_service_onboarding.sql');
 assert.match(sql,/email_confirmed_at is not null/);
 assert.match(sql,/app_private\.self_service_provision_impl/);
 assert.match(sql,/grant execute on function public\.self_service_provision/);
});
test('Marketing tem motion acessível e não incorpora CDN',()=>{
 const css=read('public/marketing/styles.css');
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 assert.match(css,/\.hero-section/);
 assert.match(css,/\.feature-grid/);
 assert.match(css,/\.auth-layout/);
 assert.doesNotMatch(read('public/index.html'),/https:\/\/fonts\.googleapis\.com/);
});
test('O painel administrativo continua usando seu callback correto',()=>{
 const auth=read('public/auth.js');
 assert.match(auth,/location\.origin \+ '\/admin\/'/);
 const worker=read('src/index.js');
 assert.match(worker,/Disallow: \/admin\//);
 assert.match(worker,/\/funcionalidades\//);
});
