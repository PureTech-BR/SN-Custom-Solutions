# Outages: criação assistida e Partial Availability

Dois Update Sets completos e independentes, com os XMLs incluídos nesta pasta. Não é necessário acessar a instância de origem para obter os pacotes.

| Ordem | Solução | XML | Componentes |
|---|---|---|---:|
| 1 | [Partial Availability](partial-availability/README.md) | [outage-partial-availability.xml](partial-availability/outage-partial-availability.xml) | 5 |
| 2 | [Outages — Criação Assistida no Employee Center](assisted-catalog/README.md) | [outages-assisted-esc-v1.3.0.xml](assisted-catalog/outages-assisted-esc-v1.3.0.xml) | 18 |

Importar cada XML em **Retrieved Update Sets**, executar **Preview**, resolver eventuais conflitos/referências e aplicar **Commit**, nesta ordem. O catálogo é um pacote completo: não é necessário instalar suas versões anteriores. Conferir catálogo, categoria e roles no destino.

O catálogo envia o intervalo real completo e marca Partial Availability. A BR da primeira solução reduz End uma única vez; o cálculo nativo de Duration processa o intervalo ajustado. Os dois pacotes não duplicam essa redução.

Não há alterações de ACL ou do motor nativo de disponibilidade. O cálculo customizado de indicadores de Degradação em service_availability é outra solução, não incluída nestes dois Update Sets.

Os XMLs foram exportados pela plataforma em 08/12/2026, preservando os payloads nativos. `SHA256SUMS` permite conferir sua integridade.
