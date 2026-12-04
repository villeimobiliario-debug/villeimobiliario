# VILLE Imobiliário • Frente 2 — Homologação do Painel da Imobiliária

## Escopo
Somente a Frente 2 (painel operacional da imobiliária) e suas regras de acesso Supabase. Não modificar o VILLE Admin, site comercial ou vitrines sem necessidade comprovada.

## Correções concluídas nesta revisão
- Paginação das coleções operacionais (antes carregavam no máximo 500 registros por tabela, o que distorcia dashboards, financeiro e relatórios). Limite preventivo atual: 10.000 registros por coleção, com alerta explícito quando atingido.
- Renovação única de sessão para requisições simultâneas; repetição segura em caso de HTTP 401; logout no servidor quando acessível.
- Uploads de documentos e imagens utilizam credenciais de sessão renovadas antes de transferir arquivos.
- Formulários de imóvel, contato, CRM, visita, venda, locação e lançamento financeiro possuem proteção contra descarte acidental de alterações; formulários de operação impedem envio duplicado.
- Diálogos de cadastro/editáveis com Esc e atributos de acessibilidade.
- Segurança RLS: agentes não podem consultar contratos de aluguel e cobranças financeiras de locação de toda a imobiliária. Módulos restritos foram ocultados para corretores; o banco é a proteção final.
- Testes de código e banco incluídos: tests/panel-finalization.test.js e supabase/sql/022_private_rental_finance_reads.sql.

## Resultados técnicos verificados
- Sintaxe do painel: OK.
- Simulação de 12 requisições simultâneas com token expirado: 1 renovação, 12 consultas autenticadas.
- Simulação de 1.251 registros: três páginas carregadas sem truncamento.
- Transação isolada/ROLLBACK no banco: usuário corretor pode acessar operações autorizadas, mas não recebe autorização gerencial para contratos/cobranças.
- Migração 022 aplicada no Supabase.
- Publicação da versão atual na Cloudflare e testes completos no navegador: NÃO confirmados por estas verificações.

## Matriz de homologação funcional
As telas existem no código, mas não se deve anunciar como homologadas sem reproduzir os fluxos em navegador real.

| Módulo | Fluxos a validar em produção controlada |
|---|---|
| Dashboard | Estatísticas e avisos condizem com os registros; atualização da contagem de visitantes |
| Imóveis | Criar, editar, fotos, mudança de disponibilidade, publicar/despublicar, histórico, formulário com alterações pendentes |
| Contatos | Criar, editar, pesquisar, vincular a imóvel/negócio |
| CRM | Criar e editar interessados, avançar etapas, vínculo com contatos recebidos pela vitrine |
| Visitas | Agendar, concluir, cancelar, datas e horários corretos |
| Vendas | Registrar venda, calcular comissão e verificar mudança do imóvel para Vendido |
| Locações | Criar rascunho, ativar, gerar mensalidades, confirmar aluguel recebido e repasse |
| Financeiro | Despesas e receitas manuais, valores a receber, repasses, não duplicar entradas |
| Corretores | Adicionar/remover usuário confirmado, garantir permissões diferenciadas e bloqueio pós-remoção |
| Documentos | Upload autenticado, abertura segura, rejeição de formatos e arquivos excessivos |
| Meu Site | Cores, logo/banner, preview, imagens, publicação, WhatsApp e métricas reais |
| Relatórios | Totalizadores, funil, receita operacional, filtros das consultas e dados com mais de 500 registros |
| Configurações | Permissões, status e datas da assinatura exibidos corretamente |
| Mobile | Menu, listagens, edição, upload, modais e teclado em celulares |
| Login | Confirmar login, renovação, logout, recuperar senha e restringir assinatura vencida |

## Pontos funcionais ainda em aberto para decidir/entregar
1. **Descrições com IA:** requer cadastrar OPENAI_API_KEY nos segredos do projeto Supabase e testar uma geração real.
2. **Contrato superior a 12 meses:** o fluxo atual declara gerar até 12 mensalidades ao ativar. Validar como gerar as seguintes para contratos longos, sem perder cobrança futura.
3. **Correção de operações já registradas:** avaliar edição, cancelamento e trilha de auditoria para vendas e movimentações financeiras; o código atual prioriza registro e confirmação.
4. **Documentos:** há upload e leitura, mas não há controle de exclusão/arquivamento visível neste módulo.
5. **Configurações da imobiliária:** exibem dados cadastrais e da assinatura, sem autoedição geral nesta área.
6. **Dados volumosos:** o painel está preparado para paginar até 10.000 registros por coleção e avisar se ultrapassar; escala maior exigirá relatórios agregados no banco ou paginação das listagens.
7. **Homologação visual e funcional de ponta a ponta:** validar em dispositivos reais e checar o deploy efetivo no Cloudflare Worker.

## Ordem de testes sugerida para aceitar a Frente 2
1. Login do proprietário de teste e abertura de todas as abas.
2. Criar imóvel de teste com fotos; editar e publicar a vitrine.
3. Registrar contato, criar oportunidade e agendar visita.
4. Testar uma venda de exemplo validando comissão e status.
5. Criar contrato de locação de exemplo, ativá-lo e inspecionar as 12 cobranças geradas sem marcar pagamentos de teste na base real.
6. Entrar com usuário corretor e confirmar ausência de contratos, financeiro, documentos e administração de equipe.
7. Repetir upload após manter a sessão aberta tempo suficiente para renovar o token.
8. Verificar mobile e mensagens de validação/erro.
9. Revisar valores e regras contábeis antes de comercializar.

**Atenção:** fluxos financeiros fictícios devem ser realizados somente em ambiente de homologação ou transação reversível. Não inserir vendas ou pagamentos artificiais em produção.


## Atualização da homologação em 03/12/2026 — Relatório Work e verificações adicionais

O relatório do ChatGPT Work foi apresentado pelo usuário como base desta revisão. Resultados reportados:

- **Imóveis:** cadastro, edição, histórico e prévia aprovados; carregamento PNG reprovado; IA bloqueada por falta de ativação.
- **Clientes/CRM/Agenda:** fluxos de cadastros, contatos, mudança de etapa e visita aprovados; captura via site público bloqueada.
- **Vendas:** registro de R$ 350.000,00, comissão calculada de 5% (R$ 17.500,00), estado vendido aprovado.
- **Locações:** contrato ativo e três parcelas de R$ 1.800,00, vencendo em 10/12/2026, 10/01/2027 e 10/02/2027; notificações não testadas pelo navegador.
- **Financeiro:** total pendente de R$ 5.400,00 aprovado; geração e confirmação de repasse não testadas no Work.
- **Meu Site:** preview, personalização e links aprovados; publicação reprovada no relato; formulário público bloqueado.
- **Dashboard/Corretores/Documentos/Configurações:** operações descritas como aprovadas; permissões com contas distintas ainda não homologadas.
- **Relatórios:** totalizações de vendas e funil aprovadas; indicador de locações reprovado.
- **Mobile/desempenho/acessibilidade:** não testados integralmente.

### Causas verificadas e correções feitas em código
1. **Foto PNG:** o arquivo existe em storage.objects como image/png e na tabela de fotos; o gateway autoriza a foto de imóvel vendido na prévia privada. O CSP do painel, entretanto, bloqueava imagens da URL assinada do Supabase e URLs locais blob:. Ajustado em public/painel/index.html para permitir exclusivamente o domínio do projeto Supabase, além de blob:. Mensagem visível adicionada se houver falha de mídia. **Ainda falta retestar no navegador com frontend atualizado publicado.**
2. **Publicação:** tenant_websites do ambiente teste tinha nome, logo, banner e um imóvel disponível marcado para o catálogo, mas **WhatsApp vazio**. A validação da aplicação e do gatilho do banco exige WhatsApp válido; não relaxar essa verificação. Implementado checklist de requisitos no painel Meu Site. Usuário deverá inserir e salvar o WhatsApp legítimo da imobiliária teste e clicar em Publicar meu site. Não houve publicação automática.
3. **Relatórios de locações:** o indicador usava propriedades com status rented, que não corresponde ao número de contratos. Corrigido para contar contratos de locação em status active ou ended, excluindo rascunhos e cancelados.
4. **Formulário público/CRM:** teste SQL reversível executado simulando site publicado, WhatsApp habilitado e visitante sem login (role anon). A função website_request_contact criou contato e lead de origem site, com vínculo correto. Transação revertida integralmente. **A jornada real em navegador segue bloqueada até publicação com WhatsApp legítimo.**

### Testes controlados de pagamentos e alertas
- Em transação ROLLBACK, a baixa de aluguel de **R$ 1.800,00** criou 1 repasse pendente com administração de **R$ 180,00** e valor líquido de **R$ 1.620,00** (taxa de 10%); a confirmação de repasse mudou o status para paid. Nenhuma baixa fictícia foi mantida.
- Simulação do código de alerta com cobrança vencida gerou a mensagem esperada; disparo real e apresentação visual ainda exigem homologação.
- Os arquivos da imobiliária teste permaneceram na sua situação anterior; nenhum anúncio ou contato fictício da simulação foi mantido.

### Testes de regressão adicionados
Arquivo: tests/qa-homologation-fixes.test.js
Cobre CSP, contagem de locações, checklist de publicação, tratamento de falhas de imagem e requisitos de publicação.

### Pendências para liberar a Frente 2
- Publicar alterações frontend na Cloudflare e retestar foto PNG, indicador e checklist.
- Configurar WhatsApp legítimo e publicar intencionalmente a vitrine teste.
- Testar fluxo público: envio de formulário -> contato -> CRM -> métricas e WhatsApp.
- Configurar a chave de OpenAI no Supabase para testar descrição IA.
- Validar experiência em celulares reais, acessibilidade, desempenho e permissões entre duas imobiliárias/contas.
- Homologar faturamento/repasses por UI, contratos longos e rotinas de correção/cancelamento dos registros.


### Revisão adicional — mensagens de listas vazias
- Falha reproduzida pela leitura do frontend: a função rowsTable escolhia a mensagem a partir dos títulos de coluna. Por isso, listas financeiras que continham a coluna "Data" exibiam "Agenda tranquila por aqui" e listas com "Imóvel" sugeriam cadastrar imóvel, mesmo quando o módulo era outro.
- Corrigido public/painel/app.js para receber contexto explícito em cada uma das 15 tabelas de listagem (financeiro, repasses, locações, vendas, documentos, equipe, agenda, imóveis, CRM, clientes, relatório e site).
- Mensagem contextual ao filtrar uma lista e não encontrar resultados: "Nenhum resultado encontrado. Tente outra palavra ou limpe a busca".
- Teste tests/agency-empty-states.test.js adicionado. A execução simulada do renderizador validou mensagens para Financeiro, Cobranças, Vendas, Agenda, Documentos, Site e busca.
- A correção está no GitHub, mas não há confirmação de execução do workflow para o último commit nem publicação em Cloudflare. É necessário testar na página publicada.
