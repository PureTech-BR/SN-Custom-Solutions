# Validação do pacote v1.4

## Pacote completo

| Item | Conferência |
|---|---|
| XML canônico | `servicenow/AOOP_PRB_Analysis_v1_4_COMPLETE.xml` |
| Origem | Captura dos componentes atuais da PDI em 04/12/2026. |
| Update Set local | AOOP - PRB INC Alert Analysis v1.4 - Complete; estado Complete. |
| Transporte | 1 Retrieved Update Set e 8 Customer Updates com payloads completos. |
| Componentes | 3 Script Includes, evento, Script Action, UI Page, UI Action e tradução en do rótulo. |
| Motor | PRB Analysis v1.4 / Motor v0.3; sem estruturas de dicionário de aplicações. |
| Fontes | Sete seções de código/HTML conferidas contra os payloads capturados. |
| Massa | JS/TXT preservados byte a byte; execução independente da importação. |

A captura utilizou o mecanismo nativo de Customer Updates e a representação nativa de exportação do Update Set. O XML completo foi validado e anexado ao Update Set local na origem. O Update Set que estava corrente antes da captura foi restaurado. A captura não alterou as definições funcionais dos componentes nem registros operacionais.

A tradução incluída é a efetivamente usada pela UI Action na origem. A validação confere que seu valor corresponde ao nome base da ação e que o rótulo completo em inglês foi transportado. Não há modificação no tamanho do campo nativo de nome.

O inventário técnico está em [components.json](../components.json); os hashes dos arquivos estão em [SHA256SUMS](../SHA256SUMS).

## Testes locais

| Teste | Cobertura |
|---|---|
| `validate_package.py` | Estrutura de Update Set, 8 payloads válidos, unicidade dos componentes, fontes equivalentes, ausência de dicionários no motor, tradução e links locais. |
| `test_components.cjs` | Sintaxe ES3, SI direta/impactada, TAG, URL, ambiente, variáveis, janela, limites, anexo no PRB, autorização Ajax, evento e notas do worker. |
| `test_dynamic_identity.cjs` | Identificação dinâmica e rejeição de equivalência baseada apenas em aliases ou prefixos específicos. |
| `test_mass_data.cjs` | Criação sintética, vínculo alternativo por Parent, fechamento, identificação ITOM e cenários indiretos com APIs simuladas. |

Resultados esperados de identidade:

| Caso | Resultado |
|---|---|
| Alias isolado PIX em frases livres | Sem correspondência por alias. |
| BSPN e PDN sem outra evidência | Sem equivalência por cadastro. |
| CADP-NODE1 e CADP-NODE2 sem outra evidência | Sem correspondência apenas por prefixo específico. |
| Aplicação nova em TAG identificadora | Forte / 92. |
| Mesmo componente completo CADP-NODE1 | Forte / 96. |
| Mesma SI impactada nos dois lados | Forte / 105. |
| Família técnica genérica XYZ-srv-api1 / XYZ-bff-api2 | Fraca / 35. |
| Nome exato em campo estruturado de aplicação | Forte / 96. |

## Execução funcional na origem

O Related Link foi executado na PDI em um PRB com a massa de testes e janela de 4h antes/1h depois. Ajax, evento e worker concluíram e o novo HTML foi lido para conferir a versão e os resultados:

| Conferência | Resultado |
|---|---|
| Incidentes avaliados | 4 |
| Alertas avaliados | 18 |
| Alertas com correspondência | 16 |
| Pares por classe | 12 fortes, 4 médios, 0 fracos |
| INC manuais | 4 fortes e 2 médios por INC |
| INC ITOM | 2 fortes por INC |
| Origem ITOM | 50% dos INC |
| INC sem vínculo direto e com potencial | 50% dos INC |
| INC sem potencial forte/médio | 0% |
| IC dos alertas | 4 com SI direta, 0 de outra classe, 14 sem IC |
| Rodapé do HTML | PRB Analysis v1.4 / Motor v0.3; 11 consultas. |

Esses números são resultados da massa sintética, não indicadores fixos do produto. O motor os recalcula e dados adicionais nas mesmas janelas podem aumentar as contagens.

## Limites da validação

O pacote completo foi capturado e validado na origem e por testes locais. **Importação, Preview e Commit em uma segunda instância ainda precisam ser executados no destino.** A captura na origem não comprova dependências, permissões, dados de referência ou desempenho de outro ambiente.

Os testes locais usam APIs simuladas. Não substituem testes do fluxo assíncrono real no destino, das consultas nativas de similares ou de carga em produção. O script de massa exige subprodução com Event Management e não é instalado/executado pelo XML.
