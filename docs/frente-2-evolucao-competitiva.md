# VILLE Imobiliário — Evolução competitiva da Frente 2

## Objetivo
Evoluir o painel operacional em CRM, relacionamento com clientes, imóveis, vitrine, locações e relatórios, preservando a base multi-tenant, o VILLE Admin, os clientes existentes e os contratos ativos.

## Funcionalidades implementadas nesta entrega

### CRM Kanban
- Funil visual com seis etapas existentes no banco: Novo, Em contato, Visita, Proposta, Concluído e Perdido.
- Arrastar e soltar no desktop; seletor de etapas acessível em dispositivos móveis.
- Responsável pelo lead, prioridade, data do próximo atendimento.
- Histórico persistido de criação, mudanças de etapa, responsável, anotações e tarefas.
- Tarefas datadas com conclusão individual; alertas por prazo e informações no dashboard.
- Distribuição automática opcional para corretores com menos atendimentos abertos, aplicada a NOVOS leads de origem site. Desligada por padrão.
- Relatório de origem dos interessados e produtividade por profissional/atribuído, sem números fabricados.

### Imóveis e clientes
- Cadastro opcional de código de referência único por imobiliária, CEP, condomínio, IPTU mensal, URL de vídeo e tour virtual.
- Formulário de preferências de busca por contato: finalidade, cidade, bairro, tipo, orçamento e quartos.
- Seleção determinística de imóveis compatíveis com as preferências, excluindo indisponíveis e valores superiores ao orçamento.
- Ação de preparar mensagem de WhatsApp para cliente apenas quando o imóvel e o site estão publicados e o telefone do cliente é válido.
- Galeria com ordenação segura das fotografias (subir/descer), transação autorizada por gestor.
- A vitrine pública recebeu campos seguros: referência, condomínio, IPTU e links HTTPS para vídeo/tour. O CEP e as notas internas de endereço não foram expostos.

### Locações
- Substituição do gerador de até 12 meses por geração completa de cobranças da vigência (limite de 240 meses).
- RPC de conferência de parcelas para contratos ativos: adiciona apenas as ausentes, sem duplicar ou alterar recebidas.
- Mantido o controle de pagamento e repasse existente; não executa PIX, boletos ou transferências.

## Migrações aplicadas ao Supabase
- 023_crm_kanban_tasks_routing.sql
- 024_advanced_property_client_profiles.sql
- 025_full_term_rent_charges.sql
- 026_public_property_advanced_details.sql

Todas aditivas; dados existentes preservados. Tabelas novas com RLS, permissões autenticadas e regras compostas tenant+contato/lead/usuário. A origem site usa o fluxo de captação atual.

## Arquivos alterados
- public/painel/app.js
- public/painel/crm.js (novo)
- public/painel/matching.js (novo)
- public/painel/styles.css
- public/vitrine/app.js
- public/vitrine/styles.css
- tests/ville-market-upgrades.test.js (novo)

## Testes executados
- SQL transacional: criação de oportunidade, mudança de etapa, atribuição e registro de atividade/tarefa (4 eventos). ROLLBACK.
- SQL transacional: corretor autorizado conclui sua tarefa, sem ganhar permissão gerencial. ROLLBACK.
- SQL transacional: distribuição automática habilitada direciona novo lead da vitrine para um corretor. ROLLBACK.
- SQL transacional: contrato fictício de 36 meses cria 36 parcelas e conferência posterior retorna 0 pendências. ROLLBACK.
- SQL transacional: ordenação de 8 fotos preserva todas e a sequência 0..7. ROLLBACK.
- SQL transacional: gravação e leitura de perfil de busca vinculado ao mesmo tenant. ROLLBACK.
- Verificações JavaScript: sintaxe dos módulos, seleção de imóveis por orçamento/cidade/quartos, filtragem de tarefas pendentes.
- Conferência do banco: nenhuma conta, lead, tarefa, perfil ou contrato de teste desses cenários permaneceu cadastrado.

## O que ainda NÃO está entregue
- Integração contratada com portais imobiliários: depende de formato/API e credenciais oficiais de cada parceiro.
- Aplicativos nativos para Android/iOS: requer projeto mobile e publicação nas respectivas lojas.
- Cadastro por áudio com IA, chatbot inteligente e automações de conversação: dependem de provedor de IA e configuração segura de chave/API.
- Cobrança automática por PIX/boleto, assinatura eletrônica, reajustes por índice e notificações externas automáticas: exigem integrações, regras contábeis e consentimentos próprios.
- Etapas personalizáveis do Kanban: o funil utiliza as seis etapas já suportadas pelos registros históricos; customização de etapas requer migração de dados e regras adicionais.
- Homologação em navegador real de desktop/mobile e teste de performance ainda não executados para ESTA versão.

## Próximo procedimento de homologação
1. Confirmar deploy do commit atualizado na Cloudflare.
2. No painel: abrir CRM, criar oportunidade, atribuir responsável, mover etapa e registrar nota/tarefa.
3. Validar tarefa atrasada no dashboard e origens no relatório.
4. Cadastrar perfil de busca de um contato e conferir resultados por orçamento e localização.
5. Cadastrar imóvel com referência, condomínio, IPTU e tour, publicar e conferir detalhes na vitrine.
6. Ordenar fotos e atualizar página, garantindo persistência.
7. Simular contrato de locação com mais de 12 meses em tenant de homologação e revisar vencimentos.
8. Usar perfil corretor e gestor para confirmar as permissões.
9. Testar em navegador mobile e verificar Core Web Vitals, acessibilidade e redirecionamentos.

**Status desta entrega:** código salvo no GitHub; banco Supabase migrado e testado por transações reversíveis. Deploy atualizado na Cloudflare não foi confirmado pelo GitHub Actions, e testes E2E no navegador ainda são necessários.
