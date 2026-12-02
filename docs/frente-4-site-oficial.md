# VILLE Imobiliário — Frente 4: site oficial, login e cadastro

## Status verificado
- Código do site, autenticação, cadastro, design e testes entregues na branch principal do GitHub.
- Migrações 020 e 021 aplicadas no Supabase.
- Cadastro de imobiliária testado com transação e ROLLBACK: novo proprietário, plano de teste de 7 dias e site não publicado foram criados corretamente e os dados fictícios descartados.
- **Não foi verificado o deploy da atualização do frontend Cloudflare, nem o fluxo real de confirmação por e-mail em navegador.**

## Rotas
- / — site oficial comercial VILLE
- /funcionalidades/ — recursos e benefícios
- /planos/ — planos ativos e preços carregados do banco
- /cadastro/ — criação de conta e nova imobiliária
- /entrar/ — login do cliente
- /admin/ — administração da plataforma preservada
- /painel/ — gestão da imobiliária existente, preservada
- /vitrine/ — site público dos imóveis existente, preservado
- /termos/ e /privacidade/ — textos preliminares; revisão jurídica necessária

A página inicial antiga do administrador foi copiada para public/admin/index.html. Seus scripts e CSS continuam nos caminhos originais /app.js, /auth.js e /styles.css.

## Segurança
- Autenticação via Supabase Auth e confirmação obrigatória de e-mail no provisionamento.
- Nenhuma service role ou API secreta no navegador; somente publishable key.
- Operação self_service_provision autenticada e validada no servidor.
- O banco consulta auth.uid() e e-mail verificado de auth.users. Dados fornecidos pelo navegador não determinam identidade ou papel.
- Plano cadastrado conferido contra subscription_plans.active. Duração de teste e tolerância lidas de platform_settings.
- Registro privado de provisionamentos evita duplicatas por usuário, permitindo tentar novamente com segurança.
- Cadastro de empresa, owner, assinatura e vitrine inicial ocorre atomicamente, revertendo em caso de erro.
- Controles multi-tenant e RLS atuais continuam valendo.
- Senhas NÃO são armazenadas em rascunho no navegador. Somente nome, e-mail, telefone, slug e plano são preservados localmente para continuar após a verificação.

## Configurações necessárias antes do lançamento
1. No Supabase, abrir Authentication > URL Configuration.
2. Manter o endereço principal e adicionar URLs de redirecionamento:
   https://villeimobiliario.villeimobiliario.workers.dev/cadastro/
   https://villeimobiliario.villeimobiliario.workers.dev/entrar/
   https://villeimobiliario.villeimobiliario.workers.dev/admin/
   https://villeimobiliario.villeimobiliario.workers.dev/painel/
3. Habilitar confirmação por e-mail e confirmar limites/capacidade de envio SMTP.
4. Revisar juridicamente os textos de termos e privacidade antes de aceitar clientes reais. As páginas estão como preliminares e noindex.
5. Configurar CAPTCHA/medidas antiabuso para a autenticação pública.
6. Fazer teste de cadastro real com conta nova, recebimento de e-mail, login, provisionamento, edição, bloqueio e recuperação de senha.
7. Rodar npm test e as checagens de sintaxe JavaScript.
8. Fazer deploy autorizado a partir do repositório existente: npx wrangler deploy.
9. Validar todas as páginas em desktop/mobile, e regressões em /admin/, /painel/ e /vitrine/.

## Planos e assinaturas
Os planos e duração do teste são obtidos de signup_catalog() no Supabase. Não criar preços fictícios no HTML.
O site não contém checkout: pagamentos recorrentes são a etapa seguinte. Ao fim do teste, regras existentes podem limitar o acesso até a contratação e regularização.

## IA imobiliária
O gerador de descrições é uma integração separada. Para ativá-lo, a chave OPENAI_API_KEY precisa estar no ambiente seguro das Edge Functions Supabase.

## Publicação contínua pela Cloudflare (GitHub Actions)

O workflow `.github/workflows/deploy-cloudflare.yml` foi criado e pode ser executado com push na `main` ou manualmente em GitHub → Actions → Publicar VILLE na Cloudflare → Run workflow.

**Pré-requisitos:** configure em GitHub → Settings → Secrets and variables → Actions os dois repository secrets `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`. Crie um token restrito à conta e à edição do Worker VILLE (não envie valores em chat ou arquivos do repositório). O account ID está no painel Cloudflare. Sem esses secrets, a execução para na verificação de credenciais e não publica.

O fluxo executa `npm test`, valida a sintaxe, publica por `cloudflare/wrangler-action@v4` com `wrangler deploy` e confere as rotas públicas importantes. O status real do deploy deve ser confirmado na execução do GitHub Actions e no painel Cloudflare; criar o workflow não é confirmação de publicação.
