// Scripts - Background (Global). O limite aplica-se SOMENTE à seleção dos Children.
// Cada Child percorre TODOS os seus pais na relação Depends on::Used by.
(function () {
    var QUERY_CHILD = 'operational_status=1^sys_id=26551f63e78d579090dc3fb5ed802dce';
    var LIMITE_CHILD = 1;
    var APLICAR = true; // false = simular; true = executar.

    function log(msg) { gs.info('[SI-POP] ' + msg); }
    function novoResumo() {
        return { relacoes: 0, duplicadas: 0, paisElegiveis: 0,
            ignorados: 0, existentes: 0, simulados: 0,
            tentados: 0, confirmados: 0, pendentes: 0, falhas: 0 };
    }
    function somar(total, parcial) {
        for (var campo in parcial)
            if (parcial.hasOwnProperty(campo)) total[campo] += parcial[campo];
    }
    function resumoString(r) {
        return 'relações=' + r.relacoes + ', duplicadas=' + r.duplicadas +
            ', paisElegíveis=' + r.paisElegiveis + ', ignorados=' + r.ignorados +
            ', jáAssociados=' + r.existentes + ', simulados=' + r.simulados +
            ', tentados=' + r.tentados + ', confirmados=' + r.confirmados +
            ', associaçãoPendente=' + r.pendentes + ', falhas=' + r.falhas;
    }
    function buscarAssoc(paiId, childId) {
        var gr = new GlideRecord('svc_ci_assoc');
        gr.addQuery('service_id', paiId);
        gr.addQuery('ci_id', childId);
        gr.query();
        return gr.next() ? gr.getUniqueValue() : '';
    }

    if (!QUERY_CHILD || LIMITE_CHILD < 1) {
        log('ERRO: configure QUERY_CHILD e LIMITE_CHILD maior que zero.');
        return;
    }

    log('INÍCIO | query Child=' + QUERY_CHILD + ' | limite Children=' +
        LIMITE_CHILD + ' | modo=' + (APLICAR ? 'EXECUTAR' : 'SIMULAR'));

    var children = new GlideRecord('cmdb_ci_service_auto');
    children.addEncodedQuery(QUERY_CHILD);
    children.orderBy('name');
    children.setLimit(LIMITE_CHILD); // ÚNICO limite de registros do processamento.
    children.query();

    var total = novoResumo();
    var childrenSelecionados = 0;
    var childSemRelacao = 0;

    while (children.next()) {
        childrenSelecionados++;
        var childId = children.getUniqueValue();
        var childName = children.getValue('name');
        var childClass = children.getValue('sys_class_name');
        var r = novoResumo();
        var vistos = {};
        log('CHILD INÍCIO | ' + childName + ' | ' + childId + ' | ' + childClass);

        var rels = new GlideRecord('cmdb_rel_ci');
        rels.addQuery('child', childId);
        rels.addQuery('type.name', 'Depends on::Used by');
        rels.query(); // SEM LIMITE: percorre todos os pais do Child.

        while (rels.next()) {
            r.relacoes++;
            var parentId = rels.getValue('parent');
            if (vistos[parentId]) {
                r.duplicadas++;
                log('DUPLICADA | Child=' + childName + ' | Pai=' + parentId +
                    ' | rel=' + rels.getUniqueValue());
                continue;
            }
            vistos[parentId] = true;

            var parent = new GlideRecord('cmdb_ci_service_auto');
            if (!parent.get(parentId)) {
                r.ignorados++;
                log('IGNORADO | Pai=' + parentId +
                    ' | não encontrado em cmdb_ci_service_auto');
                continue;
            }

            var parentName = parent.getValue('name');
            var parentClass = parent.getValue('sys_class_name');
            var pair = childName + ' [' + childId + '] -> ' +
                parentName + ' [' + parentId + ']';
            if (parentClass !== 'cmdb_ci_service_auto' &&
                parentClass !== 'cmdb_ci_service_discovered') {
                r.ignorados++;
                log('IGNORADO | ' + pair + ' | classe=' + parentClass);
                continue;
            }
            r.paisElegiveis++;

            var existente = buscarAssoc(parentId, childId);
            if (existente) {
                r.existentes++;
                log('JÁ ASSOCIADO | ' + pair + ' | svc_ci_assoc=' + existente);
                continue;
            }

            try {
                var helper = new CSDMAppServiceHelper();
                var resposta = helper.getApplicationService(parentId);
                if (!resposta || !resposta.service_details) {
                    r.falhas++;
                    log('FALHA | ' + pair + ' | detalhes do pai indisponíveis');
                    continue;
                }

                var methods = resposta.service_details.build_methods || [];
                var entryPoints = [];
                var jaTemEntrypoint = false;
                var metodoInvalido = '';

                // Reenvia os entrypoints existentes com os IDs originais.
                for (var i = 0; i < methods.length; i++) {
                    var method = methods[i];
                    if (method.type === 'manual') {
                        if (String(method.ci_id) === childId)
                            jaTemEntrypoint = true;
                        entryPoints.push(helper.createManualEntryPoint(method, parentId));
                    } else if (method.type === 'discovery') {
                        entryPoints.push(helper.createDiscoveryEntryPoint(method, parentId));
                    } else {
                        metodoInvalido = String(method.type);
                        break;
                    }
                }

                if (metodoInvalido) {
                    r.falhas++;
                    log('FALHA | ' + pair +
                        ' | método de população não previsto=' + metodoInvalido);
                    continue;
                }

                if (!jaTemEntrypoint) {
                    entryPoints.push(helper.createManualEntryPoint({
                        type: 'manual', ci_id: childId,
                        class_name: childClass, ci_label: childName,
                        comments: 'Entrypoint manual: ' + childName
                    }, parentId));
                }

                if (!APLICAR) {
                    r.simulados++;
                    log('SIMULADO | ' + pair + ' | classe=' + parentClass +
                        ' | entrypoint=' + (jaTemEntrypoint ? 'reutilizar' : 'adicionar') +
                        ' | totalEntryPoints=' + entryPoints.length);
                    continue;
                }

                r.tentados++;
                if (parentClass === 'cmdb_ci_service_auto') {
                    var convertido = helper.createDiscoveredService(
                        {basic_details: {}}, parentId);
                    if (String(convertido) !== parentId) {
                        r.falhas++;
                        log('FALHA | ' + pair +
                            ' | conversão retornou=' + String(convertido));
                        continue;
                    }
                }

                var model = {
                    id: parentId,
                    className: 'cmdb_ci_service_discovered',
                    isLeafDomain: 'true',
                    hasFullServiceFormAccess: 'true',
                    removedEntryPoints: [],
                    entryPoints: entryPoints
                };
                (new SNC.BusinessServiceManager())
                    .updateBusinessService(JSON.stringify(model));

                var novoId = buscarAssoc(parentId, childId);
                if (novoId) {
                    r.confirmados++;
                    log('CONFIRMADO | ' + pair + ' | svc_ci_assoc=' + novoId +
                        ' | entrypoint=' +
                        (jaTemEntrypoint ? 'reutilizado' : 'adicionado'));
                } else {
                    r.pendentes++;
                    log('PENDENTE | ' + pair +
                        ' | sem svc_ci_assoc após chamada; confira recomputação');
                }
            } catch (e) {
                r.falhas++;
                log('FALHA | ' + pair + ' | exceção=' + String(e) +
                    ' | confira possível gravação parcial antes de repetir');
            }
        }

        if (r.relacoes === 0) childSemRelacao++;
        log('CHILD FIM | ' + childName + ' | ' + resumoString(r));
        somar(total, r);
    }

    log('TOTAL | Children selecionados=' + childrenSelecionados +
        ', sem relação=' + childSemRelacao + ' | ' + resumoString(total));
})();
