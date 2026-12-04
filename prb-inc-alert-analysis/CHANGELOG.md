# Histórico e retorno

## 1.4 — 04/12/2026

- Motor de regras 0.3, sem dicionários de aplicações/aliases, prefixos específicos ou nomes amigáveis predefinidos.
- Remoção física das três estruturas e da função/regras de aliases; família técnica fraca usa somente padrões genéricos srv/bff.
- Preservados SI direta/impactada, nomes/componentes completos extraídos, URLs, tags, variáveis, janela, ITOM e proteções de contexto.
- Mantidos UI Action, modal, Ajax, evento, worker e configurações. Apenas o Script Include do motor precisa de atualização na PDI existente.
- O script funcional de massa permanece byte a byte igual ao da entrega anterior.
- Testes direcionados distinguem perdas esperadas de aliases dos comportamentos preservados; comparação na PDI antes da implantação não alterou o resultado da massa.

## 1.3

Última versão com apoio de dicionários. Preservada no commit `872c859b858c7369bae1b43c12e8c896a16abebe`.

## Retorno para 1.3

Se necessário, recuperar o conteúdo de `prb-inc-alert-analysis/servicenow/AOOP_PRBAnalysis.js` naquele commit e restaurar somente o Script Include `AOOP_PRBAnalysis`, preservando seu sys_id. Também é possível usar a versão anterior do registro na PDI. O botão, Ajax, worker e registros operacionais não precisam ser revertidos. Relatórios antigos permanecem como histórico; executar novamente para produzir resultado com a versão restaurada.
