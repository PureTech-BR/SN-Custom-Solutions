# PRB — Autoavaliação de Incidentes x Alertas de TI

Solução ServiceNow **v1.4**, no escopo **Global**, para gerar um relatório HTML de investigação de Problem a partir dos incidentes associados ao PRB. Identifica vínculos diretos e correspondências por Service Instance, aplicação, componente, URL, texto estruturado e tags. O motor é dinâmico e não exige cadastro de aplicações ou aliases.

## Pacote único de instalação

**[AOOP_PRB_Analysis_v1_4_COMPLETE.xml](servicenow/AOOP_PRB_Analysis_v1_4_COMPLETE.xml)**

O XML é um **Update Set completo**, capturado dos componentes atuais da instância de origem. Inclui todos os **8 Customer Updates** necessários à solução; não depende de outro XML desta aplicação.

| Item | Conteúdo |
|---|---|
| Versão / motor | 1.4 / regras 0.3 |
| Aplicação | Global |
| Formato do XML | Retrieved Update Set com 8 Customer Updates |
| Interface | Related Link no formulário clássico de Problem salvo |
| Saída | HTML em anexo no PRB e acompanhamento em Work notes |
| Captura | AOOP - PRB INC Alert Analysis v1.4 - Complete |
| Inventário | [components.json](components.json) |
| Integridade | [SHA256SUMS](SHA256SUMS) |

O pacote transporta definições e scripts. Não contém PRBs, incidentes, alertas, CIs, credenciais, relatórios operacionais ou massa de testes. A massa permanece disponível separadamente em [test-data](test-data/).

## Instalação resumida em uma nova instância

1. Confirme as dependências de Problem, Incident e Event Management e o acesso de administrador para importar Update Sets.
2. Baixe somente o XML completo indicado acima.
3. No destino, abra **System Update Sets → Retrieved Update Sets → Import Update Set from XML** e selecione o arquivo.
4. Execute **Preview Update Set**, revise e resolva os problemas de preview conforme a governança do ambiente.
5. Execute **Commit Update Set**.
6. Confira os oito componentes e as configurações de relações SI, Caller técnico e role.
7. Abra um Problem salvo no formulário clássico e execute o Related Link com uma amostra pequena.

Este arquivo é importado como **Update Set**, com Preview/Commit. Não use a opção genérica Import XML de uma lista como procedimento de instalação da solução.

Veja [OPERACAO.md](docs/OPERACAO.md) para as dependências, configurações e conferência pós-instalação. O pacote não instala os produtos/plugins nativos exigidos no destino.

## Componentes incluídos

| Tipo | Componente |
|---|---|
| Script Include | `AOOP_PRBAnalysisConfig` |
| Script Include | `AOOP_PRBAnalysis` |
| Script Include client callable | `AOOP_PRBAnalysisAjax` |
| Event Registry | `aoop.prb.inc_alert.analysis` |
| Script Action | `AOOP - PRB INC Alert Analysis Worker` |
| UI Page | `aoop_prb_analysis_options` |
| UI Action | `aoop_prb_inc_alert_analysis` |
| Tradução en | Rótulo completo da UI Action |

As fontes em [servicenow](servicenow/) correspondem aos payloads deste XML. A tradução é capturada do registro efetivamente utilizado na instância de origem; não altera o tamanho do campo nativo de nome da ação.

## Como utilizar

1. Abra um **Problem já salvo** no formulário clássico.
2. Em **Related Links**, clique em **Create - INC and Alert Relationship Analysis**.
3. Escolha de **2 a 8 horas antes** da abertura de cada INC; padrão **2h**. A janela posterior é sempre **1h**.
4. Confirme **Iniciar análise**. O processamento ocorre em segundo plano por evento.
5. Acompanhe as Work notes e baixe o HTML nos anexos. Recarregue o registro se necessário.

A ação considera dados persistidos e não salva alterações pendentes no formulário. A interface é clássica: esta solução não inclui ação para Service Operations Workspace (SOW).

## Documentação

- [Regras completas de correlação e exemplos](docs/REGRAS_CORRELACAO.md)
- [Instalação, arquitetura, configuração e operação](docs/OPERACAO.md)
- [Massa de testes e resultados esperados](docs/MASSA_TESTE.md)
- [Validação do pacote e limites de verificação](docs/VALIDACAO.md)

## Comportamento principal

| Questão | Regra |
|---|---|
| INCs avaliados | Associados ao PRB por `problem_id` ou `parent`, conforme os campos existentes; sem filtro de prioridade. |
| Alertas avaliados | União distinta das janelas dos INC, por `initial_remote_time`, sem filtro de fonte, tipo, severidade ou estado. |
| Vínculo real | `em_alert.incident`; consultado inclusive fora da janela. |
| Correspondência indireta | SI por sys_id direta/impactada, nome completo extraído, componente, URL, texto operacional, tags e IC técnico. |
| Classificação | Maior evidência vence: Forte ≥90, Média ≥60, Fraca <60. Pontos não são probabilidade e não são somados. |
| Proteções | Nomes genéricos descartados; evidências secundárias pesam menos; ambiente/SIs divergentes limitam inferências textuais a Média. |
| Referência temporal | `incident.opened_at`; não é substituído por datas reais de sala de crise. |

O relatório apresenta indicadores de incidentes e alertas, origem ITOM, vínculo real, evidências por par, destaques temporais e visão das SIs diretamente associadas aos alertas. A consulta nativa de Alertas Similares é apresentada separadamente da correlação própria.

Correspondência não comprova causa raiz, impacto nem abertura automática. O motor usa regras determinísticas, sem IA/ML ou comparação semântica de frases livres. Somente proximidade temporal não gera relação. Não há dicionário de aplicações, aliases, prefixos específicos ou nomes amigáveis predefinidos.

## Testes locais

Node.js com o parser Acorn interno disponível e Python 3 para validar o XML. Os testes usam APIs simuladas e não acessam a instância.

```bash
python3 tests/validate_package.py
node tests/test_components.cjs
node tests/test_dynamic_identity.cjs
node tests/test_mass_data.cjs
LINK_MODE=parent node tests/test_mass_data.cjs
LINK_MODE=parent NATIVE_FAIL=1 node tests/test_mass_data.cjs
LINK_MODE=none node tests/test_mass_data.cjs
CLOSE_MODE=missing node tests/test_mass_data.cjs
```
