# Versões e validação

## Versões preservadas nesta entrega

| Item | Versão / identificação | Origem |
|---|---|---|
| Solução instalada por ação de PRB | v1.4, motor v0.3 | Evolução controlada do pacote v1.3 em 04/12/2026, com remoção física dos dicionários. |
| XML | `servicenow/AOOP_PRB_Analysis_v1_4.xml` | XML gerado das fontes v1.4; preserva sys_ids dos componentes e mantém o fluxo clássico. |
| Massa | `test-data/AOOP_PRB_Massa_Teste_v1.js` e `.txt` | Última revisão entregue, com criação ITOM nativa e PRB criado ao final; funcionamento confirmado pelo usuário em 04/12/2026. |
| Documentação | 04/12/2026 | Regras conferidas no código v1.4, com perdas de aliases documentadas. |

O pedido de armazenamento confirma que a última massa funcionou. Não foram fornecidos nesta confirmação números do novo PRB/INC/alertas nem o log final; nenhum resultado operacional novo foi inventado ou anexado ao repositório.

## Evolução da solução

- **v1.0:** ação no formulário clássico, modal, pedido Ajax assíncrono, evento, worker, relatório anexado ao próprio PRB.
- **v1.1:** vínculo de INC por `problem_id` e/ou `parent`, respeitando o schema; Parent apenas para Problem, sem criar campo ausente.
- **v1.2:** reconhecimento ITOM aceita Caller técnico por sys_id, canal configurado ou criador configurado, sempre exigindo vínculo real com alerta.
- **v1.3:** visão de SIs com três cards, percentuais e TOP 20 por sys_id; preserva regras de janela/correlação.

- **v1.4:** remoção física de aliases/aplicações, prefixos específicos e nomes amigáveis; motor dinâmico v0.3.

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


## Aceite da remoção do dicionário — 04/12/2026

Foram comparados oito casos direcionados no código v1.3 e no código final v1.4:

| Caso | v1.3 | v1.4 | Avaliação |
|---|---|---|---|
| Alias isolado PIX | Média / 70 | Sem correspondência | Perda esperada: sem identidade estruturada. |
| BSPN e PDN como aliases da mesma aplicação | Média / 70 | Sem correspondência | Perda esperada: equivalência cadastrada removida. |
| CADP-NODE1 e CADP-NODE2, somente prefixo cadastrado | Fraca / 35 | Sem correspondência | Perda esperada: família específica retirada. |
| Aplicação nova em TAG identificadora | Forte / 92 | Forte / 92 | Preservado. |
| Mesmo componente completo CADP-NODE1 | Forte / 96 | Forte / 96 | Preservado por extração dinâmica, sem cadastro. |
| Mesma SI impactada nos dois lados | Forte / 105 | Forte / 105 | Preservado. |
| Família genérica XYZ-srv-api1 / XYZ-bff-api2 | Fraca / 35 | Fraca / 35 | Preservado sem prefixos específicos. |
| Nome exato em campo estruturado de aplicação | Forte / 96 | Forte / 96 | Preservado; aliases secundários deixam de participar. |

Na PDI, o código final v1.4 foi comparado antes da instalação com a versão instalada v1.3, usando uma única leitura dos dados do PRB0040001 e janela de 4h antes/1h depois: 4 INC, 18 alertas, 16 pares (12 fortes, 4 médios, 0 fracos), sem mudança de pares, classes, pontuações, evidências ou aplicações candidatas. Nenhum componente foi alterado durante essa comparação.

O resumo da comparação usa uma massa sintética. Não garante preservação de correspondências que dependiam apenas de cadastros específicos em bases reais. Essas perdas são intencionais na v1.4, conforme os testes direcionados.


## Instalação e teste final pelo botão — 04/12/2026

Após o commit de release `3a2056e13dfe97c239e73ceecb9945bd00aa2aa8`, foi atualizado somente o Script Include `AOOP_PRBAnalysis` na PDI de desenvolvimento. A atualização verificou previamente que a fonte instalada correspondia à inspecionada; após gravar, releu o registro e confirmou igualdade com a fonte v1.4 publicada. O histórico nativo da plataforma registrou a alteração. UI Action, UI Page, Ajax, evento, worker e configurações não foram alterados.

O Related Link foi acionado no PRB0040001, selecionando 4h antes e 1h depois. A solicitação Ajax foi aceita, o worker concluiu e anexou um novo HTML, preservando os anexos anteriores. A nota de conclusão registrou 4 INC, 18 alertas e 0,24s. O conteúdo do novo anexo foi lido e confirmou o rodapé **PRB Analysis v1.4 / Motor v0.3**.

| Conferência no HTML final | Resultado |
|---|---|
| Incidentes avaliados | 4 |
| Alertas avaliados | 18 |
| Alertas com correspondência | 16 |
| Classes dos pares | 12 fortes, 4 médias, 0 fracas |
| INC manuais | Cada um com 4 fortes e 2 médias |
| INC ITOM | Cada um com 2 fortes |
| Origem ITOM | 50% dos INC |
| INC sem vínculo direto e com potencial | 50% dos INC |
| INC sem potencial forte/médio | 0% |
| IC dos alertas | 4 com SI direta, 0 de outra classe, 14 sem IC |
| Rodapé do relatório | v1.4 / Motor v0.3; 11 consultas; 0,17s até montagem do HTML |

O XML v1.4 e as fontes foram conferidos por validação local de consistência. A massa de dados funcional não foi modificada ou recriada para este teste. Não houve alteração dos campos operacionais de INC/alertas; o acionamento normal acrescentou o HTML e as Work notes no PRB.
