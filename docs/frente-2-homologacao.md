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
