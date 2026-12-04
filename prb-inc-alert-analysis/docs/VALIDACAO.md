# Versões e validação

## Versões preservadas nesta entrega

| Item | Versão / identificação | Origem |
|---|---|---|
| Solução instalada por ação de PRB | v1.3, motor v0.2 | Pacote `AOOP_PRB_Analysis_ServiceNow_v1_3.zip` entregue em 02/12/2026. |
| XML | `servicenow/AOOP_PRB_Analysis_v1_3.xml` | Mesmo conteúdo do pacote v1.3; não é uma nova exportação da instância. |
| Massa | `test-data/AOOP_PRB_Massa_Teste_v1.js` e `.txt` | Última revisão entregue, com criação ITOM nativa e PRB criado ao final; funcionamento confirmado pelo usuário em 04/12/2026. |
| Documentação | 04/12/2026 | Regras conferidas no código versionado, sem ampliar funcionalidade. |

O pedido de armazenamento confirma que a última massa funcionou. Não foram fornecidos nesta confirmação números do novo PRB/INC/alertas nem o log final; nenhum resultado operacional novo foi inventado ou anexado ao repositório.

## Evolução da solução

- **v1.0:** ação no formulário clássico, modal, pedido Ajax assíncrono, evento, worker, relatório anexado ao próprio PRB.
- **v1.1:** vínculo de INC por `problem_id` e/ou `parent`, respeitando o schema; Parent apenas para Problem, sem criar campo ausente.
- **v1.2:** reconhecimento ITOM aceita Caller técnico por sys_id, canal configurado ou criador configurado, sempre exigindo vínculo real com alerta.
- **v1.3:** visão de SIs com três cards, percentuais e TOP 20 por sys_id; preserva regras de janela/correlação.

A interface continua clássica. Nenhum botão adicional para SOW foi incluído nesta entrega.

## Verificações locais

`tests/test_components.cjs` confere os componentes do pacote, incluindo parser ES3, evidências de SI/TAG/URL/ambiente/variáveis, janela, limites, anexo no PRB sem criação de INC de saída, autorização Ajax e notas do worker.

`tests/test_mass_data.cjs` executa o gerador e o motor com APIs de banco/data/anexo/handler simuladas. Confere contagens, vínculos, campos alternativos, cronologia, reconhecimento de origem ITOM sem canal alarm e candidaturas indiretas. Os testes usam o código da solução e do gerador presentes nesta pasta; não acessam a instância.

| Cenário local | Resultado esperado |
|---|---|
| Schema com `problem_id` | 4 INC associados por esse campo. |
| Schema sem `problem_id`, com `parent` | 4 INC associados por Parent. |
| Sem os dois campos | Falha resumida antes de inserir. |
| Sem opções de código de encerramento | Falha resumida antes de inserir. |
| Retorno false do handler, com vínculo criado | Vínculo em `em_alert.incident` prevalece; gerador prossegue. |
| Fechamento nativo não resolve INC | Falha com IDs parciais; não força estado e não cria PRB. |
| Janela de 2h antes +1h depois | 16 alertas avaliados; cada INC manual com 3 fortes e 2 médios. |
| Janela de 4h antes +1h depois | 18 alertas avaliados; cada INC manual com 4 fortes e 2 médios. |
| Repetição do lote | Bloqueia nova massa, incluindo tentativa anterior parcial. |

As contagens acima pressupõem somente os registros sintéticos no recorte. Dados preexistentes podem aumentar os totais consultados pelo motor.

## Limites das evidências

A inspeção dos exemplos fornecidos na PDI confirmou Caller Event Management, canal vazio e resolução do INC após fechar o alerta. O código do handler nativo foi lido para adaptar a chamada e a verificação do vínculo; não foi modificado. O fluxo acionado pelo gerador usa `autoOpen=false`: criação pelo handler a partir do alerta, não teste de regra automática sem intervenção humana.

Os testes locais não comprovam permissões, desempenho em produção, execução assíncrona real, rotinas nativas de agrupamento/Alertas Similares ou promoção para outro ambiente. O XML versionado corresponde ao pacote entregue e suas fontes; não confirma eventual edição posterior feita diretamente na instância.
