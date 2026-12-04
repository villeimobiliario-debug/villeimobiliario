# VILLE — Usabilidade para pequenas imobiliárias

## Entrega
Melhorias implementadas no painel da imobiliária, sem criar novos menus ou alterar o VILLE Admin.

### 1. Central do dia no Dashboard
- Cartões: interessados recebidos hoje, retornos e tarefas com prazo até hoje, visitas de hoje.
- Proprietários e gestores veem também aluguéis abertos vencidos ou com vencimento dentro de sete dias.
- Listagem de até oito ações relevantes, com atalhos para atendimento/histórico do CRM, visita ou cobranças.
- Valores calculados a partir das tabelas reais da própria imobiliária, respeitando as permissões de cada papel.
- Informações prioritárias disponíveis logo após os indicadores existentes.

### 2. WhatsApp rápido, sem custos de integração
- Ação direta de WhatsApp nos contatos que têm telefone válido.
- Mensagem preparada para confirmar visita, com nome do cliente, imóvel e horário.
- A conversa abre no WhatsApp; **nenhum envio automático** é realizado. O corretor revisa e envia.
- Preservado o compartilhamento de imóvel por WhatsApp existente no módulo de perfil de busca.
- Não foram incluídos bots, disparos em massa, credenciais ou APIs de mensagens.

### 3. Cadastro de imóvel mais rápido
- Botão Buscar CEP; ao sair do campo com oito números, o painel também consulta o ViaCEP.
- Cidade, bairro e endereço auxiliar são preenchidos somente quando vazios, sem sobrescrever os dados do operador.
- Caso o serviço falhe, o cadastro manual continua disponível. A CSP permite apenas HTTPS do ViaCEP e Supabase.
- Aviso de possível imóvel duplicado por código ou por características e localização, antes de salvar.
- Duplicidade não bloqueia automaticamente cadastros legítimos: exige confirmação explícita do operador.
- Campos adicionais (endereço auxiliar privado, condomínio, IPTU, vídeo e tour) ficam em seção opcional recolhível; o restante continua visível.
- Fotografias podem ser selecionadas da galeria ou capturadas pela câmera do celular, respeitando o limite existente de 12 arquivos e 7 MB/foto.

### 4. Mobile
- Ajustes de espaçamento, fontes, campos de formulário, botões e tabelas para telas menores.
- Alvos de toque maiores, campos de formulário legíveis, galeria e importação acessíveis.
- A agenda e o CRM existentes continuam acessíveis com os fluxos de teclado/touch.
- Não foi criado aplicativo nativo nem PWA offline; a experiência segue web responsiva.

### 5. Importador assistido de dados
- Botão **Importar planilha** diretamente em Imóveis e Clientes e proprietários.
- Modelo CSV para download, aceitando arquivos CSV e XLSX de até 4 MB, 150 linhas por operação.
- CSV brasileiro com ponto e vírgula, aspas escapadas, BOM e compatibilidade com arquivos salvos pelo Excel.
- XLSX: leitura local do primeiro conjunto de dados em planilha XML compactada usando APIs do navegador; sem biblioteca externa ou envio da planilha a terceiros.
- Prévia antes de qualquer gravação, classificação em válido / possível duplicado / inválido e exibição de falhas por linha.
- Só registros válidos são gravados, após confirmação do usuário. Importação **não modifica nem apaga** registros existentes.
- Propriedades importadas entram como **disponíveis, porém ocultas na vitrine**. A imobiliária decide depois quais publicar.
- O backend continua impondo isolamento por tenant, autenticação e regras de integridade; importação parcial é relatada sem falsa confirmação.
- XLS antigo não é aceito diretamente: usuário pode salvar como XLSX ou CSV.
- Para planilhas superiores a 150 linhas, dividir em lotes menores.
- O arquivo fica no navegador; apenas os dados aprovados em cada linha são gravados no Supabase.

## Arquivos
- public/painel/workflow.js (central diária e WhatsApp)
- public/painel/property-assist.js (CEP e duplicidades)
- public/painel/importer.js (CSV/XLSX, modelo e revisão)
- public/painel/app.js (integração nas telas existentes e câmera)
- public/painel/styles.css (layouts responsivos)
- public/painel/index.html (CSP ViaCEP)
- public/painel/crm.js (abertura de histórico pelo Dashboard)
- tests/ville-small-agencies.test.js (regressões)

## Testes já feitos
- Testes funcionais isolados de lógica de datas, contagens e segregação financeira por perfil.
- Testes de mensagens WhatsApp e rejeição de telefone inválido.
- Simulação de resposta CEP.
- CSV com nomes entre aspas, acentuação e separador ponto e vírgula.
- Importação simulada com item válido, duplicado e inválido.
- Supabase: INSERT autenticado de cliente e imóvel e leitura do tenant correto. Transação com ROLLBACK, sem deixar registros fictícios.
- Confirmação de que os elementos e arquivos novos estão no repositório GitHub.

## Verificações pendentes antes de homologar
1. Confirmar deploy atualizado da Cloudflare e carregamento de todos os novos arquivos .js.
2. Abrir Dashboard em desktop e celular, verificar contagens e atalhos com dados reais.
3. Abrir WhatsApp a partir de um contato e de uma visita; não enviar mensagem sem revisão.
4. Consultar CEP real online e testar falha de rede; validar que cidade e bairro manuais não são substituídos.
5. Tentar cadastrar imóvel duplicado e testar opção de não salvar.
6. Tirar foto no Android e iOS e verificar upload/miniatura.
7. Importar CSV e XLSX reais de exemplo em ambiente de teste; revisar linha por linha, confirmar e recarregar.
8. Testar arquivos com erros, duplicatas e listas com 150 linhas.
9. Executar auditoria responsiva, acessibilidade, desempenho e teste entre imobiliárias distintas.

**Status:** alterações no GitHub. Não há confirmação de publicação deste conjunto de commits na Cloudflare ou homologação E2E no navegador. Nenhuma integração paga foi adicionada.
