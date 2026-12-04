var AOOP_PRBAnalysisAjax = Class.create();
AOOP_PRBAnalysisAjax.prototype = Object.extendsObject(AbstractAjaxProcessor, {
    requestAnalysis: function() {
        var C=new AOOP_PRBAnalysisConfig().get(),prefix='[Create - INC and Alert Relationship Analysis]';
        try {
            if(!gs.hasRole(C.REQUIRED_ROLE))throw new Error('Permissao insuficiente para executar a analise.');
            var id=String(this.getParameter('sysparm_problem_id')||''),raw=String(this.getParameter('sysparm_before_hours')||'');
            if(!/^[a-f0-9]{32}$/i.test(id))throw new Error('Problem invalido.');
            if(!/^[2-8]$/.test(raw))throw new Error('Selecione um numero inteiro entre 2 e 8 horas.');
            var p=new GlideRecordSecure('problem');if(!p.get(id)||!p.canRead()||!p.canWrite()||!p.work_notes.canWrite())throw new Error('Sem acesso para ler e atualizar o Problem.');
            // Metodo rapido: somente nota + evento. Nenhuma query de alertas ou geracao de HTML.
            var payload={beforeHours:Number(raw),afterHours:1,requestedBy:String(gs.getUserID()),requestedName:String(gs.getUserDisplayName()),requestedAt:String(new GlideDateTime().getValue())};
            p.work_notes=prefix+' - Iniciar\u00e1 a an\u00e1lise automatizada dos incidentes associados ao este registro de problema.';
            if(!p.update())throw new Error('Nao foi possivel registrar a solicitacao no Problem.');
            gs.eventQueue(C.EVENT_NAME,p,JSON.stringify(payload),'');
            return JSON.stringify({ok:true,message:'Solicitacao recebida. A analise sera executada em segundo plano. Acompanhe as Work notes e os anexos do PRB.'});
        } catch(e) {
            gs.error(prefix+' Solicitacao recusada: '+String(e.message||e));
            return JSON.stringify({ok:false,message:String(e.message||e)});
        }
    },
    isPublic: function(){return false;},
    type: 'AOOP_PRBAnalysisAjax'
});
