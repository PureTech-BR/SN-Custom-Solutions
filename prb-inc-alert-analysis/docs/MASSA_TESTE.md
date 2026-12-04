# Massa sintética — INC x Alertas de TI para um PRB

Última revisão do gerador confirmada como funcional pelo usuário em **04/12/2026**. Preservada sem alterações nesta publicação.

Arquivos: [JS](../test-data/AOOP_PRB_Massa_Teste_v1.js) e [TXT](../test-data/AOOP_PRB_Massa_Teste_v1.txt), com conteúdo idêntico. O XML da solução não executa esse gerador.

## Execução

1. Na instância de desenvolvimento/homologação com Event Management e a solução instalados, abra **Scripts - Background**, escopo **Global**.
2. Cole todo o conteúdo do TXT/JS e execute uma vez. O lote padrão é `AOOP_PRB_TEST_v1`.
3. Leia o **RESUMO FINAL**: resultado, etapa, quantidade inserida por tabela, campo de vínculo, código de encerramento dos manuais, estados dos INC, link do PRB e tempo.
4. Abra o PRB indicado e execute o Related Link com 2h antes; depois repita com 4h antes. A janela posterior permanece em 1h.
5. Confira o anexo `Manifesto_AOOP_PRB_TEST_v1.json` do PRB: contém os números reais, sys_ids, horários e correspondência I1–I4/A01–A18.

Não é necessário cadastrar o canal `alarm`: os INC ITOM são identificados pelo Caller Event Management atribuído pelo handler nativo. Prioriza `incident.problem_id`, ou usa `incident.parent`; se não houver nenhum, para antes de inserir.

## Sequência do gerador

1. Valida tabelas, campos e choices; carrega o executor e o Caller técnico usado pelo handler.
2. Bloqueia duplicação do lote, inclusive quando já existe tentativa parcial.
3. Cria 4 SIs exclusivas e 2 INC manuais abertos.
4. Cria cada alerta em **Open**. Nos dois cenários diretos, chama `EvtMgmtIncidentHandler.createIncident(alert, false)` e relê `em_alert.incident` para localizar o INC nativo e conferir a SI e o Caller.
5. Atualiza os alertas para **Closed**, com Business Rules habilitadas. Verifica se os INC diretos ficaram em Resolved (6) ou Closed (7). Não força o estado desses INC; ajusta somente as datas históricas de teste.
6. Fecha diretamente os 2 INC manuais, com estado Closed (7), código ativo e notas de resolução.
7. Cria o PRB **ao final** e associa os 4 INC pelo campo disponível. Anexa o manifesto e imprime o resumo.

O handler dessa PDI retorna false mesmo quando cria o INC: o gerador confere o vínculo real persistido. `autoOpen=false` significa chamada nativa iniciada pelo script, não validação de uma regra automática sem intervenção humana.

## Parâmetros e reexecução

| Parâmetro | Uso |
|---|---|
| `BATCH` | Identificação fixa e bloqueio de duplicação; alterar somente para outra massa independente. |
| `LAST_DAY_UTC` | Vazio: último dia completo UTC; opcional YYYY-MM-DD passado. |
| `CALLER_SYS_ID` | Vazio: executor, para INC manuais; Caller ITOM vem do handler. |
| `COMPANY_SYS_ID` | Vazio: empresa do executor, quando houver. |
| `INCIDENT_CLOSE_CODE` | Padrão `Solution provided` para manuais; se ausente, escolhe uma opção ativa para teste e informa no log. |
| `INCIDENT_CLOSED` / `ALERT_CLOSED` / `PROBLEM_OPEN` | Estados verificados nas choices. |
| `MANUAL_CHANNEL` | `phone`; validado nas choices. |
| `LOG_DETALHADO` | false: resumo curto; true: inclui cada inserção e manifesto completo. |

Em erro tratado, não relança a exceção; informa etapa e motivo. Se já inseriu registros, imprime os IDs parciais mesmo com log detalhado false. Não remove nada automaticamente. Nova execução com o mesmo lote é bloqueada: verificar os IDs antes de qualquer limpeza/troca de lote. Não há retomada ou rollback automáticos.

Mantém regras nativas na criação ITOM e no fechamento dos alertas/INC manuais; ajustes de datas/vínculos usam workflow=false. As automações normais do ambiente podem executar nesses pontos; use subprodução. Erro de compilação/interrupção externa pode ocorrer antes do resumo.

## Calendário e incidentes

Usa os últimos **3 dias completos**, com datas internas UTC. Na execução em **04/12/2026**, serão **01, 02 e 03/12/2026**. A interface converte para o fuso do usuário: 10h UTC equivale a 7h em São Paulo. `LAST_DAY_UTC` permite fixar outro dia final passado.

| Cenário | Dia | Abertura UTC | Aplicação / SI de teste | Origem / criacao | Alerta direto | Encerramento UTC |
|---|---|---|---|---|---|---|
| I1 | D1 | 10:00 | Aurora Cotacao | ITOM / handler nativo | A01 | 11:40 (Resolved nativo) |
| I2 | D1 | 16:00 | Boreal Emissao | ITOM / handler nativo | A03 | 17:40 (Resolved nativo) |
| I3 | D2 | 14:00 | Coral Sinistro | Manual / phone | Nenhum | 16:00 |
| I4 | D3 | 11:00 | Delta Reembolso | Manual / phone | Nenhum | 13:00 |

Os INC manuais são resolvidos em abertura +1h50 e fechados em abertura +2h. Todos os alertas são fechados em abertura do INC de referência +1h40. Os INC ITOM preservam o estado retornado pela automação nativa (na PDI: Resolved, 6); sua data de resolução é ajustada para a data sintética de fechamento do alerta, sem alterar o estado. O PRB é criado ao final, com abertura em D3 às 14h UTC, após os encerramentos, e permanece ativo.

## Alertas e resultado esperado

Δ = início do alerta menos abertura do INC. Negativo significa alerta anterior. Relação forte/média é evidência de investigação, não prova de causalidade.

| Alerta | INC de referência | Dia / início UTC | Δ | Tipo | Relação | Evidência predominante | Grau esperado | Janela 2h / 4h |
|---|---|---|---|---|---|---|---|---|
| A01 | I1 | D1 09:50 | -10 min | Availability | Direta | `incident=I1`; SI igual | Forte | Entra / Entra |
| A02 | I1 | D1 09:15 | -45 min | HTTP Error | Indireta | Mesmo sys_id de SI | Forte | Entra / Entra |
| A03 | I2 | D1 15:52 | -8 min | Timeout | Direta | `incident=I2`; SI igual | Forte | Entra / Entra |
| A04 | I2 | D1 15:30 | -30 min | Database | Indireta | Mesmo sys_id de SI | Forte | Entra / Entra |
| A05 | I3 | D2 12:10 | -110 min | Availability | Indireta | TAG `application=Coral Sinistro` | Forte | Entra / Entra |
| A06 | I3 | D2 12:50 | -70 min | HTTP Error | Indireta | URL exata com caminho `/api/sinistro` | Forte | Entra / Entra |
| A07 | I3 | D2 13:40 | -20 min | Latency | Indireta | Nome da aplicação e sintoma na descrição | Média | Entra / Entra |
| A08 | I3 | D2 14:15 | +15 min | Database | Indireta | TAG `application=Coral Sinistro` | Forte | Entra / Entra |
| A09 | I3 | D2 14:50 | +50 min | Timeout | Indireta | Nome da aplicação e sintoma na descrição | Média | Entra / Entra |
| A10 | I3 | D2 11:00 | -180 min | Availability | Indireta | TAG exata; controle de janela | Forte em 4h | Fora / Entra |
| A11 | I3 (controle) | D2 13:25 | -35 min | Storage | Sem relação esperada | Aplicação Arquivo Historico; sem SI/URL comum | Nenhum | Entra / Entra |
| A12 | I4 | D3 09:10 | -110 min | Availability | Indireta | TAG `application=Delta Reembolso` | Forte | Entra / Entra |
| A13 | I4 | D3 09:50 | -70 min | HTTP Error | Indireta | URL exata com caminho `/api/reembolso` | Forte | Entra / Entra |
| A14 | I4 | D3 10:40 | -20 min | Latency | Indireta | Nome da aplicação e sintoma na descrição | Média | Entra / Entra |
| A15 | I4 | D3 11:15 | +15 min | Database | Indireta | TAG `application=Delta Reembolso` | Forte | Entra / Entra |
| A16 | I4 | D3 11:50 | +50 min | Timeout | Indireta | Nome da aplicação e sintoma na descrição | Média | Entra / Entra |
| A17 | I4 | D3 08:00 | -180 min | Availability | Indireta | TAG exata; controle de janela | Forte em 4h | Fora / Entra |
| A18 | I4 (controle) | D3 10:25 | -35 min | Storage | Sem relação esperada | Aplicação Arquivo Historico; sem SI/URL comum | Nenhum | Entra / Entra |

Os 10 candidatos A05–A09 e A12–A16 atendem ao teste principal dos dois INC manuais. A10 e A17 permitem ampliar o teste de 2h para 4h. A11 e A18 confirmam que proximidade temporal sozinha não gera relação.

As TAGs são gravadas em `sn_alert_tags`, se disponível, e no bloco textual `TAGS:` que o motor v1.3 também lê. As URLs usam o domínio reservado `.invalid`.

## Conferência do relatório

| Indicador / evidência | Com 2h antes +1h depois | Com 4h antes +1h depois |
|---|---|---|
| Incidentes avaliados | 4 | 4 |
| INC de origem ITOM nativo | 2 | 2 |
| INC sem alerta diretamente vinculado | 2 / 50% | 2 / 50% |
| INC com potencial forte/médio, sem vínculo direto | 2 / 50% | 2 / 50% |
| INC sem potencial forte/médio | 0 / 0% | 0 / 0% |
| Alertas distintos avaliados temporalmente | 16 | 18 |
| Alertas distintos com relação | 14 | 16 |
| Candidatos em I1 | 2 fortes | 2 fortes |
| Candidatos em I2 | 2 fortes | 2 fortes |
| Candidatos em I3 | 3 fortes + 2 médios | 4 fortes + 2 médios |
| Candidatos em I4 | 3 fortes + 2 médios | 4 fortes + 2 médios |
| Alertas na janela sem correspondência | A11 e A18 | A11 e A18 |
| SIs diretamente informadas nos alertas | 2 SIs / 4 alertas | 2 SIs / 4 alertas |

A05/A12 são os primeiros fortes anteriores na janela de 2h; A10/A17 assumem essa posição em 4h. A08/A15 são os primeiros fortes posteriores. Isso permite conferir os destaques temporais do relatório.

**As contagens exatas pressupõem uma instância sem outros alertas nas mesmas janelas.** O motor consulta todos os alertas dos períodos, sem filtrar por lote, fonte, tipo ou severidade. Em uma instância com dados preexistentes, o total avaliado e eventuais correspondências adicionais podem aumentar. Os cenários do manifesto continuam identificáveis.

