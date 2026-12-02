# VILLE — descrições de imóveis com IA

## Funcionamento
Em **Imóveis → Cadastrar/Editar imóvel**, preencha título, cidade, tipo, finalidade e características. Clique em **Gerar descrição com IA**. O texto é somente uma sugestão no campo Descrição: pode ser editado e só é gravado quando o operador salva o imóvel. Se já existir texto, a substituição pede confirmação.

## Arquitetura
- Frontend: public/painel/app.js e public/painel/styles.css
- Edge Function: supabase/functions/property-description-ai/index.ts
- Banco: supabase/sql/019_property_ai_descriptions.sql (migração property_ai_descriptions_quotas)
- Modelo: gpt-4.1-mini via OpenAI Responses API
- O prompt obriga a IA a usar somente atributos explicitamente cadastrados. A revisão do corretor continua necessária.

## Configuração operacional necessária
No **projeto Supabase exclusivo do VILLE** (yawwgscylcrqqbzqvfoc), vá ao Dashboard → Edge Functions → Secrets e crie a variável **OPENAI_API_KEY** com a chave de API do projeto OpenAI destinado ao VILLE.

A chave deve ser registrada diretamente no painel de segredos, jamais nesta conversa, no GitHub ou no frontend.
Opcional: OPENAI_PROPERTY_MODEL permite selecionar um modelo compatível com Responses API.

A conta e o faturamento da API OpenAI são independentes do plano ChatGPT. Configure limites de gastos no painel OpenAI.
Sem a chave, a função responde HTTP 503 com aviso de configuração e não registra consumo.

## Controle de uso e segurança
- Somente proprietários e gestores autenticados de imobiliária com acesso válido.
- Limite interno de 100 gerações bem-sucedidas por imobiliária por mês, sem carteira ou cobrança individual.
- Até 5 solicitações por minuto por imobiliária; tentativas com erro não consomem o limite mensal.
- Reservas pendentes com mais de 10 minutos não entram na franquia.
- Chave apenas na Edge Function; logs privados protegidos por autorização no servidor.
- Requisições à OpenAI com store:false. Apenas dados cadastrais do imóvel são enviados.

## Checklist para conclusão
1. Migração aplicada no Supabase.
2. Edge Function property-description-ai com status ACTIVE.
3. OPENAI_API_KEY cadastrada no painel seguro do Supabase.
4. Publicar o Cloudflare Worker a partir da branch main, seguindo o comando do projeto: npx wrangler deploy.
5. No painel, preencher imóvel, gerar descrição, editar texto e salvar. Conferir que o texto não é gravado antes do salvamento.
6. Testar reprocessamento, erros, acesso indevido, limite, celular e publicação no site público.

A função Edge e a migração são publicadas no Supabase, mas o frontend Cloudflare é um deploy separado.
