# Linux Pattern Custom

Extensão do Discovery horizontal para **Linux Server** no ServiceNow. A solução enriquece os CIs de servidores Linux por SSH com tempo de atividade, contas locais não sistêmicas e teste de conectividade HTTPS externa, mantendo a coleta em uma seção de extensão do pattern nativo.

## Artefatos

- [Linux_Pattern_Custom.xml](Linux_Pattern_Custom.xml) — export original do Pattern Designer, incluindo a extensão `My Extension`, seu vínculo ao Linux Server, a definição de Tracked File do sudoers e dependências exportadas pelo ServiceNow.
- [Linux_Pattern_Custom_CMDB_Attributes_v1.0.xml](Linux_Pattern_Custom_CMDB_Attributes_v1.0.xml) — Update Set Global **Linux Pattern Custom - CMDB Attributes v1.0** com as duas entradas de dicionário abaixo e seus respectivos labels em inglês (4 Customer Updates). Deve ser instalado antes do export da Pattern. O XML de transporte foi montado com os quatro payloads originais recuperados via Show XML no ServiceNow e metadados do Update Set concluído; os identificadores do envelope de transporte foram gerados separadamente porque o navegador bloqueou a exportação direta. A estrutura XML e os payloads foram verificados; a importação/Preview em uma instância de destino ainda deve ser validada.

> O export original da Pattern contém 91 registros `sys_update_xml`, inclusive classificadores, scripts e patterns OOTB. Faça Preview do lote e revise as diferenças de versões e conflitos antes do Commit. Não aceite sobrescritas OOTB automaticamente. A extensão customizada tem 6 steps; nenhum script adicional de pós-processamento foi criado para ela.

## Modelo de dados

Os dois campos customizados pertencem à classe pai `cmdb_ci_server` e são herdados por `cmdb_ci_linux_server`.

| Campo | Classe de definição | Tipo | Finalidade |
|---|---|---|---|
| `u_local_accounts` | `cmdb_ci_server` | String (120 caracteres no dicionário de origem) | Lista de contas locais não sistêmicas separadas por `;` |
| `u_uptime_days` | `cmdb_ci_server` | Decimal | Tempo de atividade em dias |
| `internet_facing` | Campo existente acessado em `cmdb_ci_linux_server` | Boolean | Resultado do teste de HTTPS de saída, conforme a extensão atual |

## Implementação da Pattern Extension

| Step | Operação | Origem / destino |
|---|---|---|
| 1. Verify External Access - Server | Parse Command Output | `vea_out` |
| 2. Set Internet | Set Parameter Value | `$cmdb_ci_linux_server[1].internet_facing` |
| 3. Verify Local Users | Parse Command Output | `temp_localusers.localusers` |
| 4. Set Local Users | Set Parameter Value | `$cmdb_ci_linux_server[*].u_local_accounts` |
| 5. Verify Uptime | Parse Command Output | `temp_uptime` |
| 6. Set Uptime | Set Parameter Value | `$cmdb_ci_linux_server[*].u_uptime_days` |

### Acesso externo (Internet Facing)

Comando presente no export:

```bash
curl -fsS --connect-timeout 5 --max-time 10 https://www.google.com -o /dev/null 2>/dev/null && echo true || echo false
```

O resultado `true` ou `false` é gravado no campo `internet_facing`. **Atenção à semântica:** o teste verifica apenas acesso HTTPS de saída ao destino selecionado; não comprova exposição do servidor à internet por conexões de entrada (Internet Facing no sentido de exposição). Um resultado negativo também pode indicar falha de DNS, certificado, proxy, ferramenta ausente ou bloqueio específico do destino. Para produção, use um endpoint externo homologado e avalie se um atributo de conectividade de saída específico é mais adequado que `internet_facing`.

### Contas locais (Local Accounts)

```bash
awk -F: '$3 >= 1000 && $3 <= 60000 {print $1}' /etc/passwd | paste -sd ';' -
```

O comando retorna uma única linha, por exemplo `usuario1;usuario2;usuario3`. O parsing existente preserva essa linha e a atribuição `$temp_localusers[*].localusers` grava a String completa. Não exige EVAL nem acesso root. O filtro por UID exclui contas de sistema convencionais, mas é uma heurística: a faixa varia entre distribuições e não distingue com certeza usuários humanos, contas técnicas ou contas criadas manualmente. A consulta a `/etc/passwd` evita enumerar contas externas de LDAP/AD. Verifique o tamanho do campo e o comportamento quando a lista está vazia.

### Uptime (Uptime Days)

O export usa `uptime`, parsing de texto delimitado por espaço na posição 3 e atribuição a `u_uptime_days`. A leitura foi validada no servidor de demonstração para o caso de uptime em dias. **Limitação:** o formato do comando varia por locale e tempo de atividade (por exemplo, minutos, horas ou dias), portanto o parsing posicional não garante um valor correto universalmente. Uma alternativa futura, não incluída no XML original, é extrair o primeiro valor de `/proc/uptime` e dividir por 86400:

```bash
LC_ALL=C awk '{printf "%.2f\n", $1/86400}' /proc/uptime
```

### Tracked File — sudoers (adicional)

O export contém uma definição nativa ativa para `"/etc/sudoers"`, com Save Content habilitado. A coleta é feita por Configuration File Tracking, fora dos steps da extensão. Requer `glide.discovery.enable_file_tracking=true` e permissão de leitura apropriada da credencial Discovery. Os resultados podem ser visualizados em `cmdb_ci_config_file_tracked`; não são anexos diretos do CI. Restrinja a leitura do conteúdo e dos logs através das ACLs e políticas de segurança. O repositório não deve armazenar conteúdo real recuperado do sudoers.

## Instalação

1. Em uma instância de teste com Discovery e os patterns Linux compatíveis, importe `Linux_Pattern_Custom_CMDB_Attributes_v1.0.xml` pela área **Retrieved Update Sets → Import Update Set from XML**.
2. Execute **Preview Update Set**; resolva conflitos e confirme o Commit. Verifique os dois campos e seus labels no dicionário de `cmdb_ci_server`.
3. Importe `Linux_Pattern_Custom.xml` como Update Set/lote. Faça Preview (do batch quando aplicável), compare as dependências OOTB e confirme apenas as mudanças compatíveis. Não importe o lote indiscriminadamente em versões diferentes.
4. Abra **Pattern Designer → Discovery Patterns → Linux Server**, confira a extensão `My Extension`, os seis steps e a definição em **Tracked Files**.
5. Execute Quick Discovery de um servidor Linux de teste com credencial SSH apropriada, curl, awk e paste disponíveis. Confira a saída de cada step e os valores do CI.
6. Repita o Discovery, teste um servidor sem conectividade externa, sem usuários na faixa, com uptime inferior a um dia e com diferentes locales. Valide a política de acesso ao sudoers antes de ativar o tracking em produção.

Nenhum CI de demonstração ou conteúdo real de arquivo coletado é necessário para instalar essa solução.

## Validação e governança

- Instalação em outra instância ainda não testada; Preview e validação em ambiente de teste são obrigatórios.
- Não alterar o NDL do Pattern OOTB para adicionar a lógica customizada: utilizar sua seção de extensão.
- Caso seja necessário reverter, avalie Back Out dos Update Sets e desabilite a extensão/Tracked File; remover atributos pode afetar dados e consumidores existentes.
- O arquivo original foi preservado sem ajustes no comando de uptime nem na semântica do campo `internet_facing`.
