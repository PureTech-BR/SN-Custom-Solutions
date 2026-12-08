# Partial Availability

Permite registrar indisponibilidade parcial com peso de 50% para o cálculo nativo de disponibilidade. A janela é informada completa; Begin é preservado e End é reduzido à metade do intervalo.

**Exemplo:** Begin 10h, End 12h, Partial Availability=true → grava Begin 10h, End 11h; a regra nativa calcula Duration=1h.

## Pacote

[XML completo do Update Set](outage-partial-availability.xml), 5 componentes. Origem: `AOOP - Outage Partial - 50 percent on creation`, sys_id `60c3f34147cdd3105f3752e1d16d43fc`.

| Componente | Uso |
|---|---|
| Campo cmdb_ci_outage.u_partial_availability | Boolean, padrão false |
| Labels em inglês e português | Apresentação do campo |
| BR AOOP - Outage Partial - Reduce window on | Before, ordem 50, insert/update |
| Seção do formulário de Outage | Exibe o novo campo |

A BR `8a04f38147cdd3105f3752e1d16d4325` aplica-se somente ao tipo **Outage**, com flag true. Executa na criação, quando a flag passa a true em um registro existente ou no primeiro preenchimento de End de um parcial em andamento. Atualizações comuns não reduzem novamente o intervalo. A mensagem recebe `[OUTAGE-Partial] - Tempo reduzido em 50%`.

End é ajustado antes da regra nativa Outage Calculations, ordem 100, que calcula Duration. Metades de segundo são arredondadas para baixo. Desmarcar a flag não restaura automaticamente o End original.

## Instalação e validação

Importar o XML, executar Preview e Commit. Preservar os sys_ids: o catálogo verifica a existência e ativação desta BR. Nenhuma ACL ou regra nativa de cálculo é substituída; a seção de formulário incluída acrescenta o campo.

Validar em homologação: criação parcial 10h–12h → 1h; marcação posterior em Outage existente; atualização comum sem novo desconto; parcial em andamento fechado posteriormente. O catálogo já foi testado com gravação real usando esta dependência, inclusive com segundos ímpares.
