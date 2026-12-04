(function processPRBAnalysis() {
    var prefix='[Create - INC and Alert Relationship Analysis]',id=String(current.getUniqueValue()),payload;
    try {
        payload=JSON.parse(String(event.parm1));
        if(!payload||typeof payload.beforeHours!=='number'||payload.beforeHours%1||payload.beforeHours<2||payload.beforeHours>8||payload.afterHours!==1)throw new Error('Janela de analise invalida no evento.');
        var result=new AOOP_PRBAnalysis().run(id,payload.beforeHours,payload);
        var p=new GlideRecord('problem');if(!p.get(id))throw new Error('Problem nao localizado apos a analise.');
        p.work_notes=prefix+' - Conclu\u00eddo, anexo dispon\u00edvel neste registro. Por favor, baixar e avaliar.'+
            '\nArquivo: '+result.file+'\nAcesso: '+gs.getProperty('glide.servlet.uri')+'sys_attachment.do?sys_id='+result.attachment+
            '\nJanela: '+payload.beforeHours+'h antes ate 1h depois da abertura de cada INC.'+
            '\nIncidentes: '+result.incidents+' | Alertas avaliados: '+result.alerts+' | Tempo de execucao: '+result.seconds+' s.'+
            '\nSolicitado por: '+payload.requestedName;
        if(!p.update())throw new Error('HTML anexado, mas nao foi possivel registrar a nota de conclusao.');
    } catch(e) {
        gs.error(prefix+' PRB='+id+' | '+String(e.message||e));
        var failed=new GlideRecord('problem');if(failed.get(id)){
            failed.work_notes=prefix+' - Falha na an\u00e1lise automatizada. '+String(e.message||e)+
                '\nNenhum relatorio parcial deve ser considerado conclusivo. Consulte o log da execucao.';failed.update();
        }
    }
})();
