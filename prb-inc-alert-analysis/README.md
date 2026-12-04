# PRB — Autoavaliação de Incidentes x Alertas de TI

Gera um relatório HTML de apoio à investigação de Problem a partir dos incidentes associados ao PRB. Apresenta os alertas diretamente vinculados e procura alertas potencialmente relacionados por Service Instance, aplicação, componente, URL, texto estruturado e tags.

| Item | Entrega |
|---|---|
| Versão da solução / motor | 1.4 / regras 0.3 |
| Aplicação | Global |
| Interface | Formulário clássico de Problem; Related Link |
| Ação | **Create - INC and Alert Relationship Analysis** |
| Saída | HTML anexado ao próprio PRB e acompanhamento em Work notes |
| XML | [AOOP_PRB_Analysis_v1_4.xml](servicenow/AOOP_PRB_Analysis_v1_4.xml) |
| Massa de testes | [JS](test-data/AOOP_PRB_Massa_Teste_v1.js) · [TXT para copiar no Background](test-data/AOOP_PRB_Massa_Teste_v1.txt) |

A análise apoia o post-mortem e a identificação de oportunidades de monitoração. Similaridade não comprova causa raiz, impacto ou que um alerta poderia criar automaticamente um incidente. O motor usa regras determinísticas, sem IA/ML, embeddings ou comparação semântica de frases livres.

## Documentação

- [Todas as regras de correlação, com exemplos e pontuações](docs/REGRAS_CORRELACAO.md)
- [Instalação, arquitetura, configuração e operação](docs/OPERACAO.md)
- [Massa de testes e tabela de alertas x incidentes](docs/MASSA_TESTE.md)
- [Versões, evidências de validação e limites](docs/VALIDACAO.md)
- [Fontes da solução](servicenow/)

## Como utilizar

1. Abra um **Problem já salvo** no formulário clássico.
2. Em **Related Links**, clique em **Create - INC and Alert Relationship Analysis**.
3. Selecione entre **2 e 8 horas antes** da abertura de cada INC; padrão **2h**. A janela posterior é sempre **1h**.
4. Confirme **Iniciar análise**. A execução ocorre em segundo plano, por evento.
5. Acompanhe as Work notes do PRB e baixe o HTML em anexo. Recarregue o registro se necessário.

A ação considera dados já salvos. Ela não salva alterações pendentes do formulário. Fechar o modal antes da confirmação cancela a solicitação; fechar a aba depois do aceite não cancela o processamento. Não há ação específica para Service Operations Workspace (SOW) nesta versão, conforme escopo mantido.

## Regras em linguagem simples

| Pergunta | Resposta do motor |
|---|---|
| Quais INC entram? | Os associados ao PRB por `problem_id` ou `parent`, conforme os campos existentes. Sem filtro de prioridade. |
| Quais alertas entram? | Todos os alertas distintos nas janelas dos INC, usando `initial_remote_time`, sem filtrar fonte, tipo, severidade ou estado. |
| O que é vínculo direto? | `em_alert.incident` referencia o INC; esse vínculo é consultado mesmo fora da janela. |
| Como acha relação indireta? | Compara SI por ID, URL específica, nome completo de aplicação/componente, texto operacional, tags identificadoras, IC técnico e famílias técnicas genéricas de componentes. |
| Como decide a força? | A evidência de maior pontuação vence: Forte ≥90, Média ≥60, Fraca <60. Não soma pontos. |
| O que evita falso positivo? | Nomes genéricos são descartados; contexto secundário pesa menos; ambiente/SIs divergentes limitam inferências textuais a Média. Proximidade de horário sozinha não cria relação. |
| Altera vínculos de INC/alerta? | Não. A solução lê esses registros e grava somente o relatório e notas no PRB. A massa de testes é um script separado que cria registros. |

Consulte a tabela completa em [REGRAS_CORRELACAO.md](docs/REGRAS_CORRELACAO.md); ela distingue regras parecidas que têm pontuações diferentes.

## Conteúdo do relatório

- Metadados de execução e identificação do PRB.
- Indicadores separados de incidentes e alertas.
- Aplicação candidata, origem ITOM, vínculo real e primeiro alerta forte por INC.
- Exemplos fortes/médios e fracos, com critério, chave e evidências de origem.
- Destaque dos fortes anteriores e do primeiro forte posterior à abertura.
- Consulta nativa de Alertas Similares para os alertas diretamente associados.
- Visão de SIs diretamente informadas nos alertas, com três cards e TOP 20 por volume.

Não confundir esta aplicação com o assessment anterior em Python/CSV do repositório SN-Assessment: aqui a consulta é feita na instância, por PRB, e a referência temporal é `incident.opened_at`. Esta v1.4 não substitui a abertura por datas reais de sala de crise.

## Reprodução das verificações locais

Requer Node.js com o parser Acorn interno disponível, como no ambiente usado na entrega. Os testes não se conectam à instância; usam APIs simuladas. A v1.4 não contém cadastro de aplicações, aliases ou prefixos específicos.

```bash
python3 tests/validate_package.py
node tests/test_components.cjs
node tests/test_dictionary_removal.cjs
node tests/test_mass_data.cjs
LINK_MODE=parent node tests/test_mass_data.cjs
LINK_MODE=parent NATIVE_FAIL=1 node tests/test_mass_data.cjs
LINK_MODE=none node tests/test_mass_data.cjs
CLOSE_MODE=missing node tests/test_mass_data.cjs
```

O XML é um **unload de registros para Import XML**, não um Update Set para Preview/Commit. Veja a instalação antes de promover. Não inclui incidentes, alertas, relatórios operacionais ou credenciais.

## Atualização v1.4

Removidos fisicamente os dicionários de aplicações/aliases, prefixos específicos e nomes amigáveis e as regras dependentes desses cadastros. Identificação dinâmica, SI direta/impactada, URLs, tags e controles de contexto permanecem. Aliases isolados/diferentes e famílias sustentadas somente por prefixo cadastrado deixam de gerar correspondência. Famílias genéricas `-srv-`/`-bff-` continuam como evidência fraca. Veja o [histórico e plano de retorno](CHANGELOG.md).
