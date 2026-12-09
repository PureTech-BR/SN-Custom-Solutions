# Outages — Criação Assistida — Employee Center v1.3.2

Record Producer para apoiar os times de Gerenciamento de Incidentes e Disponibilidade na criação de múltiplos Outages, com janelas e composição de impacto independentes por objeto.

## Uso

1. Informar um INC e carregar seus serviços, ou buscar CIs manualmente. As duas ordens são aceitas; o INC é opcional e o CI não precisa estar previamente associado a ele.
2. Selecionar Service Instance, Business Service ou Business Service Offering. Selecionar um agrupador bloqueia suas ofertas filhas; ofertas repetidas na árvore possuem uma única seleção.
3. Configurar Begin/End por objeto. O Begin sugerido do INC zera os segundos sem alterar opened_at; horários já configurados são preservados ao carregar o incidente depois.
4. Distribuir a janela em **Outage**, **Partial** e **Degradation**, por HH:MM:SS ou percentual. O primeiro trecho começa com 100% em Outage; adicionar trecho preenche o saldo exato. Há atalhos 25/50/25, 50% Degradation + 50% Partial e 50% Partial + 50% Total.
5. Revisar sobreposições e Outages criados nos últimos sete dias e enviar pelo Submit nativo. Sobreposições exigem confirmação; o resultado lista os registros criados.

A ajuda inicia recolhida. As barras mostram a distribuição real e a prévia após redução do Partial, incluindo **Não descontado X%**, sempre em relação à janela completa. Degradation permanece separado do indicador nativo de indisponibilidade.

## Componentes e dependências

[XML completo v1.3.2](outages-assisted-esc-v1.3.2.xml), 19 componentes. Update Set `240584f147c1db105f3752e1d16d43a3`.

Inclui Record Producer, 2 variáveis, 1 Catalog Client Script para Mobile / Service Portal, 1 Script Include, widget, página de resultado com seus elementos de layout, vínculos de catálogo/categoria, User Criteria e grupo Availability Service com as roles itil e service_viewer. Inclui também um vínculo nativo de Connected Content com o tópico de Employee Center. Não transporta membros do grupo nem dados de teste.

**Instalar [Partial Availability](../partial-availability/README.md) primeiro.** O catálogo valida a BR ativa pelo sys_id `8a04f38147cdd3105f3752e1d16d4325`. Service Portal/Employee Center, catálogo/categoria e as roles nativas devem existir no destino. Indicadores customizados de Degradação exigem a solução correspondente instalada e habilitada separadamente.

O acesso exige **itil + service_viewer**, ou Admin para administração. Nenhuma ACL foi alterada. O produtor e GlideRecordSecure usam as permissões existentes; plano e revisão são validados no servidor, com token vinculado ao usuário/sessão e proteção contra reenvio.

## Instalação e verificação

Importar o XML, Preview e Commit, após a dependência. No Employee Center, acessar `/esc?id=sc_cat_item&sys_id=2b422a9547c197105f3752e1d16d43b3`. O catálogo é exclusivo do Employee Center (/esc). Não inclui UI Macro, inicialização Desktop ou adaptador GlideAjax. A variável usa somente o widget; o serviço aceita apenas o plano do Employee Center. O pacote inclui a associação do item ao tópico Technology services / IT for IT da taxonomia Employee, necessária para sua descoberta na busca nativa do Employee Center.

Homologado com Admin e usuário itil + service_viewer; itil sem service_viewer foi bloqueado. Foram testados CI manual com/sem INC, janelas independentes, trechos mistos, deduplicação da seleção, conflitos, gravação real, redução parcial única e preservação do horário do trecho seguinte. A suíte local teve 39 verificações aprovadas, incluindo recusa do formato legado. Após remover os componentes clássicos, um envio real pelo /esc criou dois Outages (Partial de 1h → 30min; Total de 1h), com redirecionamento e vínculos corretos. A massa temporária foi removida.

Limites: até 20 trechos por objeto e 100 Outages por envio. Revisão válida por 30 minutos. O lote não é uma transação atômica global; falhas por registro são apresentadas como pendências. Percentuais são arredondados ao segundo inteiro; o saldo fecha a janela. O motor nativo de disponibilidade e as regras de Partial Availability permanecem preservados.

## Atualização de instâncias que usavam a interface clássica

O XML contém somente os 19 componentes vigentes, sem componentes inativos nem payloads de exclusão. Na instância de desenvolvimento, foram removidos: UI Macro `63422a9547c197105f3752e1d16d43a9`, Client Script Desktop `b7426a9547c197105f3752e1d16d4344` e Script Include `AOOP_AssistedOutageAjax` (`27422a9547c197105f3752e1d16d433d`). Caso uma instância de destino já tenha instalado a versão anterior, remover esses três componentes customizados após aplicar a versão atual. A solução de Partial Availability permanece igual.

## Validação de início futuro

Cada trecho gera um Outage com seu próprio Begin. A revisão bloqueia um trecho cujo início ainda não ocorreu, antecipando a restrição ativa na instância para Outage/Degradation. Não é uma exigência de que End seja anterior ao momento atual. Para impacto em andamento, usar um trecho sem End; não cadastrar futuros períodos de impacto como se já tivessem começado. Partial exige uma janela definida.

Falhas de revisão aparecem também junto do botão Revisar, identificando objeto, número do trecho, início e horário atual no fuso da sessão. Isso evita que o erro seja percebido apenas no topo da página. Validado no Employee Center: início futuro recusado com mensagem detalhada e janela passada revisada com sucesso, sem criar Outages nem alterar o incidente.

## Publicação na busca do Employee Center

O vínculo em `m2m_connected_content` (`a00584f147c1db105f3752e1d16d43ae`) associa o produtor ao tópico `676497a7c3053010069aec4b7d40dd89` — Employee / Technology services / IT for IT. A gravação nativa preenche o `taxonomy_topic` do item. O tópico já é ativo e pertence à taxonomia associada ao portal /esc na instância de origem. Não foi necessário alterar fontes, scripts nativos de busca, indexadores ou permissões.

No destino, conferir durante o Preview se esse tópico existe e pertence à taxonomia ativa do seu Employee Center. Se o destino usa uma taxonomia diferente, associar o item ao tópico operacional adequado em Assigned Topics / Connected Content. Categoria de catálogo e acesso por link direto, isoladamente, não garantem descoberta na busca do Employee Center.

Validação real em 09/12/2026: buscas por “assistida” e “Outages” retornaram o item; abrir o resultado levou ao formulário completo no /esc. A checagem nativa de User Criteria foi preservada (itil + service_viewer ou Admin), sem criação de Outages durante o teste.
