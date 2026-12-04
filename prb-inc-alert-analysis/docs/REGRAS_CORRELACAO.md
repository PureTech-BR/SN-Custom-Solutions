# Regras de correlação — Alertas de TI x Incidentes

Esta documentação descreve o comportamento implementado em `AOOP_PRBAnalysis.js` v1.3, motor de regras v0.2. “Paridade” significa uma correspondência para investigação. Não cria vínculo na plataforma nem afirma causalidade.

## 1. Seleção dos registros e janela

1. Carrega os INC ligados ao PRB por `problem_id = PRB` **ou** `parent = PRB`, somente se os campos existirem. A alternativa Parent exige PRB da classe `problem`. Um INC associado pelas duas formas conta uma vez.
2. Usa `incident.opened_at` como referência. Não usa início/fim real de sala de crise, prioridade, relevância ou fechamento para definir a janela.
3. Para cada INC, inclui alertas com `initial_remote_time` entre abertura menos as horas escolhidas (**2–8h**) e abertura mais **1h**, incluindo os limites.
4. O total de alertas avaliados é a união dessas janelas, sem duplicar um alerta que apareça em mais de uma. Um mesmo alerta pode ser candidato de vários INC.
5. Não filtra os alertas por tipo, fonte, severidade ou estado. Alerta fechado também entra.
6. Em paralelo, consulta `em_alert.incident` para os INC do PRB **sem filtro temporal**. Um vínculo direto fora da janela permanece no detalhe e no indicador de vínculo real; não entra no total temporal só por estar vinculado.

**Exemplo:** INC às 14h e janela anterior de 2h → candidatos temporais entre 12h e 15h. Alerta às 11h só entra ao selecionar 3h ou mais. Horário próximo sem evidência de identidade não gera correspondência.

Datas são consultadas em UTC interno. A exibição utiliza o fuso do contexto de execução no servidor. Δ = horário inicial do alerta − abertura do INC; negativo indica alerta anterior.

## 2. Informações comparadas

| Origem | Campos / informações utilizadas |
|---|---|
| INC — primários para identificação dinâmica | `short_description`, `description`, `u_subject`, `u_business_apllication`, `u_incident_title` |
| INC — secundários | `u_titulo_quadro`, `u_descricao_ocorrencia_quadro_avisos`, `business_service`, `service_offering`, `comments`, `work_notes`, `close_notes`, `u_bia_tech` |
| INC — contexto técnico | `cmdb_ci`; SIs diretamente associadas e serviços impactados; ambiente em `u_incident_environment` ou `environment` |
| INC — variáveis de Record Producer | `question_answer`, perguntas identificadoras de aplicação/sistema/URL; tipos 6, 16 e 8, conforme configuração |
| Alerta — identificação dinâmica | `node`, `cmdb_ci`, `short_description`, descrição operacional e campos de aplicação `u_business_apllication`, `u_application_list`, `application_name`, `application` quando disponíveis |
| Alerta — tags | JSON de `sn_alert_tags` e pares chave/valor após `TAGS:` na descrição |
| Alerta — contexto | `incident`, ambiente `u_ambiente`, SI direta e serviços impactados |

Campos opcionais ausentes ficam vazios. `u_business_apllication` conserva a grafia efetiva do código; não foi corrigida para outro nome presumido. Referências de aplicação usam o nome exibido. Não se presume que toda coluna opcional seja texto ou exista em qualquer instância.

As regras de aliases também usam os textos agregados do INC: primário (`short_description`, `description`, `cmdb_ci`, `u_subject`) e secundário (`PRB_SECONDARY_FIELDS`, incluindo títulos/ações do quadro, causa, rotina, serviço/oferta, comentários e notas). O código distingue esses agregados dos campos primários/secundários da extração dinâmica acima.

Variáveis: a pergunta deve identificar aplicação/sistema ou URL. Tipos de referência são aceitos somente para tabelas `cmdb_ci` ou suas classes. Não lê senhas/tipos mascarados e não interpreta UI Policies para afirmar se a pergunta estava visível.

## 3. Todas as regras de correspondência

**A maior evidência vence.** Forte: pontuação ≥90. Média: 60–89. Fraca: abaixo de 60. Pontuações são prioridades internas; não são probabilidade, percentual ou soma dos critérios. Sem evidência, o par não é candidato.

| Evidência implementada | Pontos | Classe inicial | Exemplo simples |
|---|---:|---|---|
| Vínculo explícito `em_alert.incident = INC` | 110 | Forte / direta | O alerta aponta para aquele INC. |
| Mesma SI pelo **sys_id**, direta ou impactada em ambos | 105 | Forte / indireta quando não há vínculo | INC e alerta contêm a mesma SI, mesmo por relações de impacto. |
| URL específica exata em campo primário do INC e descrição operacional do alerta | 98 | Forte | `https://app.exemplo/api/cotacao` nos dois. |
| Nome específico completo normalizado em evidências primárias, sem ser apenas a descrição do alerta | 96 | Forte | Aplicação no título do INC corresponde ao `node`/campo de aplicação do alerta; JOB ou componente completo também pode identificar. |
| TAG de chave identificadora exata, sustentada por entidade primária do INC **fora de description** | 92 | Forte | INC `[Coral Sinistro] ...`; alerta `application=Coral Sinistro`. |
| Nome completo, mas correspondência na **descrição operacional do alerta** | 76 | Média | Nome identificado no INC aparece em `Aplicacao: Coral Sinistro` na descrição do alerta. |
| URL específica exata presente somente em informação secundária do INC | 74 | Média | URL igual encontrada nas notas do INC. |
| Mesmo nome normalizado de IC técnico do INC e IC ou node do alerta | 74 | Média | Mesmo servidor, sem comprovar SI/aplicação. Não exige sys_id igual nessa regra. |
| Nome completo identificado somente em informação secundária do INC | 72 | Média | Aplicação aparece somente no serviço/histórico do INC. |
| Nome específico do INC primário citado no texto operacional do alerta | 70 | Média | Nome aparece no texto com limites de palavras e separadores compatíveis. |
| Alias conhecido no texto primário do INC e no texto primário/operacional do alerta | 70 | Média | Um alias cadastrado aponta para a mesma família de aplicação. |
| TAG identificadora exata apoiada somente por entidade secundária ou `description` do INC | 68 | Média | Nome da aplicação só foi extraído da descrição do INC. |
| Nome específico secundário do INC citado no texto operacional do alerta | 65 | Média | Informação vem apenas de notas/histórico. |
| Alias conhecido somente no texto secundário do INC e no texto primário/operacional do alerta | 65 | Média | Alias aparece apenas em informação secundária do INC. |
| Nome exato em TAG de chave não identificadora | 40 | Fraca | `observacao=Coral Sinistro`, sem chave de aplicação confiável. |
| Alias de aplicação encontrado apenas no trecho genérico de TAGS do alerta | 38 | Fraca | A aplicação é mencionada no bloco de tags, sem uma identificação estruturada forte. |
| Mesmo prefixo/família de componentes extraídos, sem identidade completa | 35 | Fraca | Componentes diferentes compartilham o prefixo `SCAM`. |
| Mesmo host de URL, sem confirmar caminho específico igual | 32 | Fraca | `/api/cotacao` no INC e `/api/emissao` no alerta. |

O componente completo não tem uma regra de pontuação separada: usa a igualdade de entidades específicas. Se estiver apenas na descrição operacional, a pontuação acompanha a regra de descrição. Severidade, fonte, métrica, tipo e quantidade de palavras como “erro”, “falha”, “timeout” não promovem por si só um par a Forte.

## 4. Proteções de contexto

### SI e ambiente divergentes

- Se ambos têm SIs conhecidas e os conjuntos não compartilham **nenhum sys_id**, há conflito de SI.
- Se ambos têm ambiente reconhecido e são diferentes, há conflito de ambiente.
- Nesses casos, uma evidência **textual** com pontuação ≥90 é reduzida para **79 (Média)**, com o motivo no relatório.
- Vínculo explícito (110) e SI compartilhada por sys_id (105) são estruturais e não sofrem esse rebaixamento.
- Campo vazio ou ambiente não reconhecido não é tratado como conflito comprovado. Ausência de informação não comprova igualdade.

Ambientes reconhecidos: Production/Producao/PRD/Prod; Homologation/Homologacao/HML/Homolog/Hom; Development/Desenvolvimento/DEV/DSV. Outras palavras não são automaticamente convertidas.

### SI por referência, sem inventar vínculos

Classes permitidas em `SI_CLASSES`: `cmdb_ci_service_auto`, `cmdb_ci_service_calculated`, `cmdb_ci_service_discovered`, `cmdb_ci_service_by_tags`.

| Registro | SI direta | SIs impactadas |
|---|---|---|
| INC | `incident.cmdb_ci`, se a classe for permitida | `task_cmdb_ci_service`, campos `task` e `cmdb_ci_service` |
| Alerta | `em_alert.cmdb_ci`, se a classe for permitida | `sn_em_ai_alert_services`, campos `alert` e `business_service` |

As definições são configuráveis. Relações/campos indisponíveis são sinalizados quando a leitura correspondente é necessária. Nome igual de SI pode ser evidência textual, mas não substitui o sys_id estrutural nem preenche referência ausente. Mesma SI ou aplicação não garante impacto ou causalidade.

## 5. Como extrai nomes, URLs, tags e componentes

**Nomes:** converte caixa e acentos para comparação; a chave de identidade remove caracteres não alfanuméricos. Reconhece padrões `Aplicacao:`, `Sistema:`, `Application=`, `System=`, o primeiro bloco `[Aplicação]` no título, expressões de JOB e componentes técnicos completos. A captura para em separadores/frases que indicam início do sintoma. O bloco inicial não é usado como nome de aplicação quando contém URL, data ou termos de controle como job/host/alert/status/step.

Uma entidade específica deve ter chave com pelo menos 4 caracteres, texto menor que 150 caracteres, não ser apenas números/símbolos e não começar como frase genérica (`com`, `sem`, `nao`, `esta`, `que`, `afetado/afetada`, `indisponivel`, `erro`, `falha`). São descartados nomes isolados: portal, sistema, aplicacao, servico, infraestrutura, sap, auto, saude, seguros, bradesco, hml, prd, production, homologation, erro, falha, indisponibilidade, mainframe, batch, control, ended, operacional.

**URLs:** extrai HTTP/HTTPS, remove pontuação final, query string e fragmento da comparação. Compara host normalizado sem portas padrão 80/443 e caminho com caixa preservada; remove a barra final. Caminho `/` não sustenta identidade forte. Caminhos `/API` e `/api` são diferentes. Desconsidera URLs de Dynatrace, ServiceNow, Teams, Zoom e SharePoint (domínios e subdomínios definidos na função `urls`), evitando correlacionar apenas pelo link de ferramenta/reunião.

**Tags:** lê objetos JSON, arrays/objetos aninhados e formas `{key|name, value}`; também lê pares separados por vírgula, ponto e vírgula ou nova linha depois de `TAGS:`. JSON inválido não derruba o motor; o bloco textual ainda pode ser lido. O texto antes de `TAGS:` é a descrição operacional; menções posteriores não são promovidas como se fossem texto operacional.

Chaves identificadoras padrão: `application`, `app`, `application_name`, `app_name`, `service`, `service_name`, `system`, `sistema`, `aplicacao`. A igualdade é entre o valor normalizado da tag e a entidade identificada no INC. Chaves `environment`, `env`, `ambiente`, `company`, `empresa`, `team`, `equipe`, `no_ic`, `no_group` são ignoradas na regra de identidade por tag. O contexto de ambiente é lido dos campos de ambiente, não inferido dessas tags.

**Componentes e aliases:** o motor contém dicionário de aliases de aplicações e prefixos técnicos. Os aliases usam limites de palavra; alias isolado permanece Média. Há proteção específica para não interpretar “alta” em criticidade/prioridade/severidade como a aplicação ALTA. Na identificação dinâmica, componentes precisam de formato técnico (hífens, números, `-srv-`, `-bff-`, `-api-` ou prefixo em maiúsculas conforme a expressão do código); elimina tokens como `service-now` e `post-mortem`. JOBs são comparados por identificador completo. A comparação fraca de família usa os componentes reconhecidos pela função `components`, não qualquer palavra com hífen.

Os dicionários completos e os campos agregados estão em `PRB_CORRELATION_RULES`, `PRB_COMPONENT_PREFIXES`, `PRB_FRIENDLY_NAMES` e `PRB_SECONDARY_FIELDS` no código. A lista de aliases transportada nesta versão está no apêndice abaixo. Os nomes amigáveis são apresentação, não nova evidência de correlação.

## 6. Ordenação, exemplos e evidências

- Regras duplicadas são removidas por critério/chave/campos. Ordena evidências por pontuação decrescente, critério e chave; a primeira define a classe do par.
- Cada INC contabiliza todos os candidatos, mesmo que nem todos sejam exibidos.
- Exibe até **10 fortes/médios reunidos**: prioriza fortes e garante o primeiro forte no instante/depois da abertura; completa vagas com médias por pontuação e proximidade temporal.
- Exibe até **5 fracos**, priorizados por pontuação e proximidade. Os grupos exibidos ficam em ordem de Δ.
- Detalhe do par exibe até seis evidências. As contagens não são limitadas a esses exemplos.
- Verde destaca fortes anteriores; azul destaca o primeiro forte no instante ou após a abertura. Forte posterior não comprova capacidade de antecipação.
- INCs são ordenados pelo Δ do primeiro forte; sem forte vão ao fim. Desempata por abertura e número.

## 7. Indicadores e origem ITOM

| Indicador | Regra / denominador |
|---|---|
| Incidentes avaliados | INCs distintos associados ao PRB. |
| INC sem alerta — vínculo real | INCs sem nenhum `em_alert.incident` correspondente em toda a consulta direta / total de INCs. |
| INC com alertas em potencial | Sem vínculo real e com pelo menos um Forte/Médio na janela / total de INCs. |
| INC sem potencial correlação | Sem Forte/Médio na janela / total de INCs; somente fracos também entram aqui. |
| Alertas avaliados | Alertas distintos na união temporal das janelas. |
| Alertas — potencial relacionamento | Alertas distintos com qualquer correspondência Forte, Média **ou Fraca** na janela de algum INC; pode incluir alertas com vínculo direto. |

Os percentuais de incidentes com e sem potencial não precisam somar 100%, pois o primeiro exclui vínculos reais e o segundo considera a ausência de Forte/Médio na janela. Não confundir o limiar Forte/Médio dos INCs com o card de alertas, que inclui fracos.

Origem ITOM não é uma regra de similaridade. Exige alerta **diretamente vinculado** e pelo menos um marcador configurado: Caller técnico por sys_id, canal alarm/alert (ignorando caixa) ou criador de automação. `system` sozinho não basta; nome exibido “Event Management” sozinho não basta. Na PDI, o handler usa o Caller técnico mesmo com canal vazio. A classificação inclui criação a partir do alerta acionada por operador; não significa automaticamente execução sem intervenção humana.

“Alertas Similares” usa `EmAiInsight.getRelatedAlertQuery` nos alertas diretos. Essa consulta é nativa e tem critérios/período próprios, diferentes do motor descrito aqui. Indisponível não significa zero.

Esta v1.3 não implementa o indicador separado de “vínculo com outros INC” do assessment Python/CSV anterior. No detalhe, o campo **INC vinculado** do alerta permite conferir eventual referência a outro incidente; essa referência não elimina a candidatura ao INC em análise.

## 8. Exemplos de leitura

| INC manual | Alerta sem vínculo direto | Resultado esperado, sem conflito de contexto |
|---|---|---|
| SI X associada | Mesma SI X pelo sys_id | Forte, 105. |
| `[Coral Sinistro] HTTP 500` | `TAGS: application=Coral Sinistro` | Forte, 92. |
| `Aplicacao: Coral Sinistro` só na descrição | Mesma tag identificadora | Média, 68. |
| URL `/api/sinistro` | URL exata na descrição operacional | Forte, 98. |
| Nome no título | Nome somente na descrição operacional do alerta | Média, 76. |
| Mesmo host, caminho diferente | Mesmo host | Fraca, 32. |
| “Sistema com erro” | “Sistema com erro”, na mesma hora | Sem evidência específica: não corresponde. |

## Apêndice — dicionário de aliases transportado

| Aplicação canônica | Aliases |
|---|---|
| Portal de Negócios | PDN, Portal de Negocios, BSPN |
| Portal do Corretor | Portal do corretor |
| Portal Institucional | Portal Institucional, Site Institucional |
| Portal Proteção | Portal Protecao |
| App Corretor | App Corretor, Aplicativo do Corretor |
| App Bradesco Seguros | App Bradesco Seguros, Aplicativo Bradesco Seguros, MOBI-BradescoSegurosCelular |
| App Bradesco Saúde | App Bradesco Saude, App Saude |
| Sala de Seguros / App Banco | Sala de Seguros, Sala Seguros, App Banco Seguros, AppBanco |
| PIX | PIX |
| GCN | GCN |
| SMB | SMB |
| ICMClient | ICMClient |
| Citrix | Citrix |
| PEGA | PEGA |
| SCAM | SCAM |
| SISB | SISB |
| SISE | SISE |
| SISA | SISA |
| SASE | SASE |
| ALTA | ALTA |
| CRVP | CRVP |
| TCAP | TCAP |
| SGRC | SGRC |
| OPIN | OPIN |
| FINCH | FINCH |
| SAP Ariba | SAP Ariba |
| SAP Logon | SAP Logon |
| SAP GUI | SAP GUI |
| EDW | EDW |
| Simule e Contrate Previdência | simule e contrate, simule contrate, simulecontrate, mobilebvp_simulecontrate |
| Previdência / PPRA | PPRA-Previdencia, PPRAD000 |
| Portal de Negócios | PortalDeNegocios, PortalNegocios, BSPN-PortalNegocios |
| SAP | SAP |

Prefixos cadastrados: `BSBI`, `BSFP`, `BSMO`, `BSSI`, `BUCB`, `BVP`, `CADP`, `CRVP`, `CVCR`, `EEDI`, `EEEM`, `EEM`, `GSRE`, `GTAB`, `LEXW`, `MOBI`, `NASA`, `PDN`, `PPRA`, `RSAP`, `SCAM`, `SCBA`, `SEGU`, `SGSD`, `SIAW`, `SISB`, `TCAP`, `TDCC`, `VIDA`, `WSAF`, `WSBL`, `WSRE`. Além desses prefixos, a função de componentes aceita padrões `-srv-` e `-bff-`.
