# Instalação, arquitetura e operação

## Arquitetura

```mermaid
flowchart TD
    A["Related Link no Problem"] --> B["Modal: janela de 2–8h"]
    B --> C["GlideAjax: validar acesso"]
    C --> D["Evento na fila padrão"]
    D --> E["Script Action: executar motor"]
    E --> F["Ler INC, alertas e evidências"]
    F --> G["HTML em anexo e Work notes no PRB"]
```

A transação interativa só valida a solicitação, registra uma nota e publica o evento. A busca e a montagem do HTML ocorrem no servidor. Não há `getXMLWait`, espera ativa ou submissão do formulário para iniciar a análise.

## Componentes transportados pelo XML

| Tipo | Nome | Responsabilidade |
|---|---|---|
| Script Include | `AOOP_PRBAnalysisConfig` | Role, janela padrão, relações SI, marcadores ITOM, tags e limites. |
| Script Include | `AOOP_PRBAnalysis` | Seleção dos registros, correlação, indicadores, HTML e gravação do anexo. |
| Script Include client callable | `AOOP_PRBAnalysisAjax` | Autorizar pedido, validar parâmetros, registrar início e publicar evento. |
| Event Registry | `aoop.prb.inc_alert.analysis` | Evento na fila padrão. |
| Script Action | `AOOP - PRB INC Alert Analysis Worker` | Executar o motor e registrar conclusão ou falha no PRB. |
| UI Page | `aoop_prb_analysis_options` | Escolha da janela e envio da solicitação com callback. |
| UI Action | `aoop_prb_inc_alert_analysis` | Related Link Client no formulário clássico de Problem salvo. |
| Tradução | Campo name da UI Action, idioma en | Exibir o rótulo completo da ação. |

As fontes separadas em `servicenow/` correspondem ao conteúdo do XML. O pacote não inclui tabelas customizadas, Business Rules, relatórios de dados ou alterações nos motores nativos. O script de massa é separado e não é executado pela importação.

## Instalação

1. Em subprodução, confirme os módulos/tabelas de Problem, Incident e Event Management e privilégios de administrador para importar os componentes.
2. Baixe `servicenow/AOOP_PRB_Analysis_v1_3.xml`.
3. Importe o arquivo pela opção **Import XML** de uma lista administrativa apropriada.
4. Confira os registros da tabela acima no escopo Global, principalmente a UI Page, a UI Action, o evento e a Script Action.
5. Revise `AOOP_PRBAnalysisConfig`, especialmente relações/colunas de impacto, classes SI e marcadores de origem ITOM.
6. Abra um PRB salvo no formulário clássico e confirme o Related Link. Execute uma análise pequena e confira notas e HTML anexado.

**Formato do pacote:** a raiz é `<unload>`, com registros `INSERT_OR_UPDATE`; não é um Retrieved Update Set. Não usar Preview/Commit de Update Set nesse arquivo como se fosse um pacote `sys_remote_update_set`. Para promoção regida por Update Sets, capture os componentes em um Update Set no ambiente de origem, conforme o processo local. Compare alterações locais antes de importar sobre componentes existentes com os mesmos sys_ids.

Não é necessário criar/restaurar `incident.problem_id`: o motor usa `parent` quando esse for o vínculo disponível. O pacote mantém a interface clássica; não acrescenta ação no SOW/Configurable Workspace.

## Acesso e contexto de execução

- A UI Action exige Problem salvo, permissão de escrita no registro e a role configurada, padrão `itil`.
- O endpoint Ajax também exige a role e utiliza `GlideRecordSecure` para exigir leitura/escrita no PRB e escrita em Work notes.
- Só aceita sys_id no formato esperado e janela inteira de 2 a 8; a janela posterior é validada em 1h no evento.
- O worker executa no contexto servidor do processador de eventos. Não impersona o solicitante; o nome/ID do solicitante acompanham o pedido.
- As permissões do botão não são uma concessão automática de acesso aos incidentes, alertas ou anexos. Revisar o público autorizado e as ACLs dos anexos do PRB na promoção.

## Configuração e limites padrão

Configuração em `AOOP_PRBAnalysisConfig.get()`. Os padrões relevantes são:

| Parâmetro | Padrão / finalidade |
|---|---|
| `REQUIRED_ROLE` | `itil` |
| `DEFAULT_BEFORE_HOURS` | 2; interface aceita 2–8 |
| `AFTER_HOURS` | 1; também fixado/validado no fluxo de execução |
| `ALERT_TIME_FIELD` | `initial_remote_time` |
| `ITOM_CALLER_SYS_IDS` | Caller técnico Event Management confirmado no handler nativo; conferir no destino. |
| `ITOM_CONTACT_TYPES` | `alarm`, `alert`; alternativas de classificação, não obrigação de criar essas choices. |
| `ITOM_CREATORS` | `system`; só vale quando já existe alerta diretamente vinculado. |
| `SI_CLASSES` | Quatro classes de Application Service/SI documentadas nas regras. |
| `INCIDENT_IMPACTED_RELATION` | `task_cmdb_ci_service(task, cmdb_ci_service)` |
| `ALERT_IMPACTED_RELATION` | `sn_em_ai_alert_services(alert, business_service)` |
| `READ_APPLICATION_VARIABLES` / `ALLOWED_VARIABLE_TYPES` | true / 6, 16, 8 |
| `MAX_INCIDENTS` | 100 |
| `MAX_ALERTS` | 50.000 distintos na união temporal |
| `MAX_NATIVE_ALERTS` | 10.000 vínculos diretos, sem filtro de janela |
| `MAX_VARIABLE_ANSWERS` | 10.000 respostas |
| `MAX_IMPACTED_RELATIONS` | 20.000 relações na respectiva leitura |
| `MAX_SECONDS` | 240s nas verificações locais |
| `STRONG_MEDIUM_EXAMPLES` / `WEAK_EXAMPLES` | 10 reunidos / 5 fracos por INC |
| `ENABLE_NATIVE_SIMILAR_ALERTS` | true; falha nativa vira indisponibilidade explícita. |
| `FILE_PREFIX` | `Relatorio_PRB_INC_Alertas` |

Limites excedidos interrompem o processamento e registram falha; o fluxo não deve apresentar um relatório parcial como conclusão. `MAX_SECONDS` não interrompe uma query que já está executando, nem substitui limites de transação da plataforma. Uma interrupção externa pode impedir que o catch grave a nota final.

A visão de SI agrupa por sys_id do `cmdb_ci` do alerta, somente nas classes permitidas. Os cards distinguem SI direta, IC de outra classe e sem IC; seus percentuais usam todos os alertas avaliados. O TOP 20 usa somente alertas com SI direta. SIs impactadas e inferências por tags/texto não viram referências diretas nessa visão.

## Acompanhamento e diagnóstico

| Situação | Onde conferir / comportamento |
|---|---|
| Solicitação aceita | Mensagem no modal e nota de início no PRB. |
| Em processamento | Evento na fila padrão e Script Action ativa. A UI não espera o término. |
| Sucesso | Nota de conclusão com nome/link do HTML, quantidade de INC/alertas e tempo. |
| Falha | Nota de falha e log servidor com prefixo da ação. |
| Sem acesso | Resposta recusada pelo Ajax, sem envio do evento. |
| Botão ausente | Interface clássica, Problem salvo, role configurada, acesso de escrita e UI Action ativa. |
| INC não aparece | Verificar `problem_id`/`parent` persistido com o sys_id do PRB. |
| Alerta não aparece nos candidatos | Conferir `initial_remote_time`, janela e evidências específicas; tempo próximo não basta. |
| Alerta direto fora da janela | Continua no bloco de vínculo real, mas não amplia o total temporal. |
| ITOM aparece No | Precisa de alerta diretamente vinculado e marcador técnico configurado. Caller por nome não substitui sys_id. |
| Alertas Similares indisponível | Conferir `EmAiInsight`; não interpretar a falha como zero similares. |

A proteção contra clique repetido cobre a mesma instância do modal. Pedidos independentes, inclusive de outras abas, geram novas execuções/anexos; não há trava global de deduplicação por PRB. Preservar os relatórios antigos permite comparação histórica. A solução não agenda execução recorrente nem modifica os vínculos operacionais.
