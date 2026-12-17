# População dos SIs pais a partir de um SI Child

Script de **Scripts - Background**, no escopo **Global**, para completar a população dos Service Instances pais de um SI Child. O caso inicial é o **BSPN - Portal de Negócios**.

## Como funciona

1. Consulta os Children em `cmdb_ci_service_auto` usando `QUERY_CHILD` e aplica `LIMITE_CHILD` **apenas nessa consulta**.
2. Para cada Child selecionado, percorre **todos** os pais ligados por `cmdb_rel_ci` com o tipo `Depends on::Used by` (`parent` = SI pai; `child` = SI selecionado).
3. Ignora pais sem classe de SI suportada ou com o par `service_id` (pai) + `ci_id` (Child) já presente em `svc_ci_assoc`.
4. Para os pares ausentes, converte o pai de `cmdb_ci_service_auto` para `cmdb_ci_service_discovered` quando necessário, preserva os entrypoints já existentes e envia o modelo para `SNC.BusinessServiceManager().updateBusinessService()`.
5. Verifica novamente `svc_ci_assoc` e registra o resultado por par, por Child e no total.

Não insere diretamente em `svc_ci_assoc`, não altera `cmdb_rel_ci` e não chama a atualização de atributos básicos via IRE. Pais com outros métodos de população são ignorados; métodos de entrypoint desconhecidos são registrados como falha.

## Execução

Copie [`populate-parents-from-child.js`](./populate-parents-from-child.js) para **System Definition > Scripts - Background** em Global. Ajuste as três variáveis no início:

```javascript
var QUERY_CHILD = 'operational_status=1^sys_id=26551f63e78d579090dc3fb5ed802dce';
var LIMITE_CHILD = 1;
var APLICAR = true; // false = simular; true = executar
```

Use `APLICAR = false` para inspecionar os pares pendentes antes de executar. Para processar outros Children, altere a encoded query e o limite. A ordenação por `name` determina quais Children entram quando a consulta devolve mais registros que `LIMITE_CHILD`. **Não há limite de pais por Child.**

Os logs têm prefixo `[SI-POP]`. `CONFIRMADO` indica que o par foi encontrado em `svc_ci_assoc` após a chamada; `PENDENTE` requer verificação da recomputação; `FALHA` pode ter deixado uma conversão parcial, então confira o SI antes de repetir. O resumo final informa Children selecionados, relações, pais ignorados, já associados, simulados, tentados, confirmados, pendentes e falhas.

## Validação

Na validação anterior com o BSPN, a população de dez pais foi confirmada em `svc_ci_assoc`. Depois de executar com uma nova query, confira os registros confirmados e teste com um **novo alerta** de Event Management associado ao Child para verificar o impacto nos pais.
