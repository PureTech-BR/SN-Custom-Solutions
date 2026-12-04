/*
 * Revisao: fluxo ITOM nativo validado na PDI em 04/12/2026.
 * Massa sintetica para AOOP_PRBAnalysis v1.3. Executar em Scripts - Background / Global.
 * Somente subproducao. INC ITOM criados via EvtMgmtIncidentHandler.createIncident(alert,false).
 * Cria 1 PRB aberto ao final, 4 SIs, 2 INC ITOM resolvidos nativamente, 2 INC manuais fechados e 18 alertas fechados.
 * Datas internas UTC: ultimos 3 dias completos. Preserva horarios historicos.
 * Mantem regras nativas na criacao ITOM e no fechamento dos alertas. Ajustes de datas/vinculos usam workflow=false.
 * Veja o arquivo Cenarios_PRB_Massa_Teste.md antes de executar.
 */
(function () {
    var C = {
        BATCH: 'AOOP_PRB_TEST_v1', // trocar somente para criar OUTRA massa
        // Opcional: YYYY-MM-DD. Dia final do cenario, sempre anterior a hoje UTC.
        LAST_DAY_UTC: '',
        CALLER_SYS_ID: '', // vazio = usuario executor
        COMPANY_SYS_ID: '', // vazio = empresa do executor, se houver
        INCIDENT_CLOSED: '7',
        INCIDENT_CLOSE_CODE: 'Solution provided',
        ALERT_CLOSED: 'Closed',
        PROBLEM_OPEN: '101', // New na estrutura moderna de Problem
        MANUAL_CHANNEL: 'phone',
        LOG_DETALHADO: false // true = manifesto completo e cada insercao no resultado
    };
    var manifest = {batch:C.BATCH, created:[], incidents:[], alerts:[]};
    var prefix = '[' + C.BATCH + ']';
    var stage='Validacao inicial', failure='', completed=false, startedAt=new Date().getTime();
    var notices=[];
    function detail(m) { if(C.LOG_DETALHADO) gs.print(prefix+' '+m); }
    function fail(m) { throw new Error(prefix + ' ' + m); }
    function required(t, fields) {
        var g = new GlideRecord(t);
        if (!g.isValid()) fail('Tabela ausente: ' + t);
        fields.forEach(function (f) { if (!g.isValidField(f)) fail('Campo ausente: ' + t + '.' + f); });
        return g;
    }
    function optional(g,k,v) { if (g.isValidField(k)) g.setValue(k,v); }
    function read(t,id) { var g=new GlideRecord(t); if(!g.get(id)) fail('Registro nao encontrado: '+t+'/'+id); return g; }
    function time(s,seconds) { var d=new GlideDateTime(); d.setValue(s); d.addSeconds(seconds||0); return String(d.getValue()); }
    function choice(t,field,wanted,labels) {
        stage='Validacao de '+t+'.'+field;
        var q=new GlideRecord('sys_choice');
        q.addQuery('name','IN',t+',task');q.addQuery('element',field);q.addQuery('inactive',false);q.query();
        var found='', matches={}, available={}, preferred={};
        while(q.next()) {
            var v=String(q.getValue('value')||''),label=String(q.getValue('label')||''),l=label.toLowerCase();
            if(!v) continue;
            available[v]=label;
            if(v===wanted) found=v;
            if(labels.indexOf(l)>=0) matches[v]=true;
            if(/solved|solution provided|resolvid|solucionad|successful|resolucao|resolu\u00e7\u00e3o/i.test(label+' '+v)&&
                !/not |unsolved|cancel|duplicate|n[a\u00e3]o |sem solu/i.test(label+' '+v)) preferred[v]=true;
        }
        if(found) return found;
        var vs=Object.keys(matches);if(vs.length===1) return vs[0];
        // Exclusivamente para INC manuais de teste: codigo existente, nunca um valor inventado.
        if(t==='incident'&&field==='close_code') {
            var options=Object.keys(preferred).sort();
            if(!options.length) options=Object.keys(available).sort();
            if(options.length) {
                var selected=options[0];
                notices.push('close_code selecionado para teste: '+selected+' ('+available[selected]+').');
                return selected;
            }
        }
        var choices=Object.keys(available).sort().map(function(v){return v+' = '+available[v];}).join('; ');
        fail('Configure '+t+'.'+field+'; valor '+wanted+' nao validado. Opcoes ativas: '+(choices||'nenhuma encontrada')+'.');
    }
    function insert(t, values, created, updated) {
        stage='Insercao em '+t;
        var g=new GlideRecord(t);g.initialize();g.setWorkflow(false);g.autoSysFields(false);
        Object.keys(values).forEach(function(k){if(!g.isValidField(k)) fail('Campo invalido: '+t+'.'+k);g.setValue(k,values[k]);});
        optional(g,'sys_created_on',created);optional(g,'sys_updated_on',updated||created);
        optional(g,'sys_created_by',gs.getUserName());optional(g,'sys_updated_by',gs.getUserName());
        var id=g.insert();if(!id) fail('Falha ao inserir '+t+': '+g.getLastErrorMessage());
        var saved=read(t,String(id));
        manifest.created.push({table:t,sys_id:String(id),number:String(saved.getValue('number')||saved.getValue('name')||'')});
        detail('CRIADO '+t+' '+id);
        return saved;
    }
    function assertValue(g,k,v) { if(String(g.getValue(k)||'')!==String(v)) fail('Verificacao falhou: '+g.getTableName()+'.'+k+'; esperado='+v+' recebido='+g.getValue(k)); }
    try {
        if(String(gs.getProperty('instance_name')||'').toLowerCase().indexOf('prod')>=0) fail('Nome da instancia indica producao. Use ambiente de teste.');
        required('problem',['number','short_description','description','state','active','opened_at']);
        required('incident',['number','short_description','description','state','active','cmdb_ci','contact_type','caller_id','opened_at','resolved_at','closed_at','close_code','close_notes']);
        var incidentSchema=new GlideRecord('incident');
        var problemLink=incidentSchema.isValidField('problem_id')?'problem_id':
            (incidentSchema.isValidField('parent')?'parent':'');
        if(!problemLink) fail('Nenhum campo disponivel para vincular INC ao PRB: problem_id/parent.');
        manifest.incident_problem_field=problemLink;
        detail('Vinculo INC -> PRB pelo campo: '+problemLink);
        required('em_alert',['number','short_description','description','state','incident','cmdb_ci','initial_remote_time','last_remote_time','severity','type','source','node','metric_name','message_key']);
        required('cmdb_ci_service_auto',['name','sys_class_name']);
        var caller=read('sys_user',C.CALLER_SYS_ID||gs.getUserID());
        var company=C.COMPANY_SYS_ID||String(caller.getValue('company')||'');
        if(company) read('core_company',company);
        if(typeof EvtMgmtIncidentHandler==='undefined'||typeof EvtMgmtIncidentHandler.createIncident!=='function') fail('EvtMgmtIncidentHandler.createIncident indisponivel. Execute em Global com Event Management instalado.');
        read('sys_user','9d5de9e5930022005bc5f179077ffb07');
        C.INCIDENT_CLOSED=choice('incident','state',C.INCIDENT_CLOSED,['closed','encerrado']);
        C.INCIDENT_CLOSE_CODE=choice('incident','close_code',C.INCIDENT_CLOSE_CODE,['solved (permanently)','solved permanently','resolvido (permanentemente)']);
        var alertOpen=choice('em_alert','state','Open',['open','aberto']);
        C.ALERT_CLOSED=choice('em_alert','state',C.ALERT_CLOSED,['closed','encerrado']);
        C.PROBLEM_OPEN=choice('problem','state',C.PROBLEM_OPEN,['new','novo','open','aberto']);
        C.MANUAL_CHANNEL=choice('incident','contact_type',C.MANUAL_CHANNEL,['phone','telefone']);
        stage='Verificacao de duplicacao';
        // Evita duplicar tambem quando uma execucao anterior ficou incompleta.
        ['problem','incident','em_alert','cmdb_ci_service_auto'].forEach(function(t){
            var g=new GlideRecord(t);g.addQuery(t==='cmdb_ci_service_auto'?'name':'description','CONTAINS',prefix);g.setLimit(1);g.query();
            if(g.next()) fail('Massa ja existe (inclusive parcial): '+t+' '+g.getUniqueValue()+'. Nao foram criados novos registros.');
        });
        stage='Preparacao das datas';
        var today=String(new GlideDateTime().getValue()).slice(0,10);
        var last=C.LAST_DAY_UTC||time(today+' 00:00:00',-86400).slice(0,10);
        if(!/^\d{4}-\d{2}-\d{2}$/.test(last)||last>=today) fail('LAST_DAY_UTC deve ser um dia completo anterior a hoje UTC.');
        var checkDate=new GlideDateTime();checkDate.setValue(last+' 00:00:00');
        if(String(checkDate.getValue()).slice(0,10)!==last) fail('LAST_DAY_UTC invalido.');
        var day1=time(last+' 00:00:00',-172800).slice(0,10),day2=time(last+' 00:00:00',-86400).slice(0,10);
        var specs=[
            {key:'I1',app:'Aurora Cotacao',day:day1,hour:'10:00:00',auto:true,issue:'HTTP 503 no endpoint de cotacao',path:'cotacao'},
            {key:'I2',app:'Boreal Emissao',day:day1,hour:'16:00:00',auto:true,issue:'Timeout na emissao de apolices',path:'emissao'},
            {key:'I3',app:'Coral Sinistro',day:day2,hour:'14:00:00',auto:false,issue:'Erro HTTP 500 ao consultar sinistro',path:'sinistro'},
            {key:'I4',app:'Delta Reembolso',day:last,hour:'11:00:00',auto:false,issue:'Lentidao e timeout ao solicitar reembolso',path:'reembolso'}
        ];
        specs.forEach(function(s){
            s.opened=s.day+' '+s.hour;s.closed=time(s.opened,7200);
            s.url='https://'+s.path+'.teste.invalid/api/'+s.path;
            var cv={name:prefix+' SI '+s.app};
            var cg=new GlideRecord('cmdb_ci_service_auto');if(company&&cg.isValidField('company')) cv.company=company;
            var ci=insert('cmdb_ci_service_auto',cv,day1+' 05:00:00');s.si=String(ci.getUniqueValue());
            if(!s.auto) {
                var iv={short_description:'['+s.app+'] '+s.issue+' '+prefix,description:'Aplicacao: '+s.app+'\n'+s.issue+'\nURL: '+s.url+'\n'+prefix+' Cenario '+s.key+'; sem sala de crise.',state:'1',active:true,cmdb_ci:s.si,contact_type:C.MANUAL_CHANNEL,caller_id:caller.getUniqueValue(),opened_at:s.opened,impact:'2',urgency:'2',priority:'3'};
                var ig=new GlideRecord('incident');if(company&&ig.isValidField('company')) iv.company=company;
                var inc=insert('incident',iv,s.opened);
                s.id=String(inc.getUniqueValue());s.number=String(inc.getValue('number'));
            }

        });
        var alerts=[];
        function add(key,ix,delta,mode,type,severity,metric){alerts.push({key:key,ix:ix,delta:delta,mode:mode,type:type,severity:severity,metric:metric});}
        add('A01',0,-10,'direct','Availability','1','http.availability');
        add('A02',0,-45,'si','HTTP Error','2','http.errors');
        add('A03',1,-8,'direct','Timeout','1','request.timeout');
        add('A04',1,-30,'si','Database','2','db.connections');
        [2,3].forEach(function(ix){
            var n=ix===2?5:12;
            add('A'+('0'+n).slice(-2),ix,-110,'tag','Availability','1','synthetic.failure');
            add('A'+('0'+(n+1)).slice(-2),ix,-70,'url','HTTP Error','2','http.errors');
            add('A'+('0'+(n+2)).slice(-2),ix,-20,'text','Latency','3','response.time');
            add('A'+('0'+(n+3)).slice(-2),ix,15,'tag','Database','2','db.pool');
            add('A'+('0'+(n+4)).slice(-2),ix,50,'text','Timeout','3','request.timeout');
            add('A'+('0'+(n+5)).slice(-2),ix,-180,'tag','Availability','2','early.failure');
            add('A'+('0'+(n+6)).slice(-2),ix,-35,'noise','Storage','4','disk.used');
        });
        alerts.forEach(function(a,index){
            var s=specs[a.ix],opened=time(s.opened,a.delta*60),end=time(s.opened,6000);
            var title='Sinal sintetico '+a.key,body='Falha detectada pelo monitor sintetico.';
            var tags={environment:'test',fixture:C.BATCH},ci='',inc='';
            if(a.mode==='direct'||a.mode==='si') {ci=s.si;title='['+s.app+'] '+s.issue;body='Aplicacao: '+s.app+'\n'+s.issue;}
            if(a.mode==='tag') {tags.application=s.app;body='Limite operacional excedido. Identificacao da aplicacao somente em TAG.';}
            if(a.mode==='url') body='Falha na chamada HTTP. URL: '+s.url;
            if(a.mode==='text') body='Aplicacao: '+s.app+'\n'+s.issue;
            if(a.mode==='noise') {title='Volume de disco do arquivo historico';body='Disco acima do limite no equipamento de arquivo historico.';tags.application='Arquivo Historico';}
            // A TAGS textual e lida pelo motor v1.3 mesmo sem sn_alert_tags no dicionario.
            body+='\nTAGS: '+(tags.application?'application='+tags.application+'; ':'')+'environment=test; fixture='+C.BATCH+'\n'+prefix;
            var av={short_description:title+' '+prefix,description:body,state:alertOpen,incident:inc,cmdb_ci:ci,initial_remote_time:opened,last_remote_time:end,severity:a.severity,type:a.type,source:index%2===0?'AOOP Test Dynatrace':'AOOP Test Grafana',node:'testnode'+('00'+index).slice(-3),metric_name:a.metric,message_key:C.BATCH+':'+a.key};
            var ag=new GlideRecord('em_alert');
            if(ag.isValidField('sn_alert_tags')) av.sn_alert_tags=JSON.stringify(tags);
            ['first_event_time','opened_at'].forEach(function(f){if(ag.isValidField(f)) av[f]=opened;});
            ['last_event_time'].forEach(function(f){if(ag.isValidField(f)) av[f]=end;});
            if(ag.isValidField('active')) av.active=true;
            var alert=insert('em_alert',av,opened,opened);
            if(a.mode==='direct') {
                stage='Criacao nativa ITOM para '+a.key;
                var nativeAlert=read('em_alert',alert.getUniqueValue());
                // O retorno do handler desta PDI e false mesmo quando cria: verificar em_alert.incident.
                EvtMgmtIncidentHandler.createIncident(nativeAlert,false);
                alert=read('em_alert',alert.getUniqueValue());
                inc=String(alert.getValue('incident')||'');
                if(!inc) fail('Handler nativo nao vinculou INC ao alerta '+alert.getValue('number')+'. Verifique regras/populator ITOM.');
                var ni=read('incident',inc);s.id=inc;s.number=String(ni.getValue('number'));
                manifest.created.push({table:'incident',sys_id:inc,number:s.number,native_itom:true});
                assertValue(ni,'caller_id','9d5de9e5930022005bc5f179077ffb07');
                assertValue(ni,'cmdb_ci',s.si);
                ni.setWorkflow(false);ni.autoSysFields(false);
                ni.setValue('short_description','['+s.app+'] '+s.issue+' '+prefix);
                ni.setValue('description','Aplicacao: '+s.app+'\n'+s.issue+'\nURL: '+s.url+'\n'+prefix);
                ni.setValue('opened_at',s.opened);optional(ni,'sys_created_on',s.opened);optional(ni,'sys_updated_on',s.opened);
                if(!ni.update()) fail('Falha ao ajustar datas do INC nativo '+s.number);
            }
            stage='Fechamento do alerta '+a.key;
            alert=read('em_alert',alert.getUniqueValue());alert.setWorkflow(true);alert.autoSysFields(false);
            alert.setValue('state',C.ALERT_CLOSED);
            optional(alert,'closed_at',end);optional(alert,'sys_updated_on',end);
            if(alert.isValidField('active')) alert.setValue('active',false);
            if(!alert.update()) fail('Falha no fechamento do alerta '+a.key);
            alert=read('em_alert',alert.getUniqueValue());
            assertValue(alert,'state',C.ALERT_CLOSED);assertValue(alert,'incident',inc);assertValue(alert,'cmdb_ci',ci);assertValue(alert,'initial_remote_time',opened);
            manifest.alerts.push({key:a.key,number:String(alert.getValue('number')),sys_id:String(alert.getUniqueValue()),incident_scenario:s.key,incident_number:s.number,direct:!!inc,mode:a.mode,delta_minutes:a.delta,opened_utc:opened,closed_utc:end,si:ci,type:a.type,severity:a.severity,expected_window_2h:a.delta>=-120&&a.delta<=60,expected_window_4h:a.delta>=-240&&a.delta<=60});
        });
        stage='Conferencia dos registros';
        var direct=new GlideRecord('em_alert');direct.addQuery('incident','IN',specs.map(function(s){return s.id;}).join(','));direct.query();
        var count=0;while(direct.next()){count++;if([specs[0].id,specs[1].id].indexOf(String(direct.getValue('incident')))<0) fail('INC manual recebeu vinculo direto inesperado.');}
        if(count!==2) fail('Esperados 2 vinculos diretos, obtidos '+count);
        specs.forEach(function(s){
            stage='Conferencia e finalizacao do INC '+s.key;
            var record=read('incident',s.id);
            if(s.auto) {
                var nativeState=String(record.getValue('state'));
                if(['6','7'].indexOf(nativeState)<0) fail('Alerta fechado, mas INC ITOM '+s.number+' esta em '+nativeState+'. Verifique automacao nativa de fechamento. Nenhum estado foi forcado no INC ITOM.');
                // Datas sinteticas coerentes; nao altera estado/caller/contact_type do resultado nativo.
                record.setWorkflow(false);record.autoSysFields(false);
                record.setValue('resolved_at',time(s.opened,6000));
                if(nativeState==='7') record.setValue('closed_at',time(s.opened,6000));
                optional(record,'sys_updated_on',time(s.opened,6000));
            } else {
                record.setWorkflow(true);record.autoSysFields(false);
                record.setValue('state',C.INCIDENT_CLOSED);record.setValue('active',false);
                record.setValue('resolved_at',time(s.opened,6600));record.setValue('closed_at',s.closed);
                record.setValue('close_code',C.INCIDENT_CLOSE_CODE);record.setValue('close_notes',prefix+' Servico restabelecido. Fechamento de INC manual de teste.');
                optional(record,'resolved_by',caller.getUniqueValue());optional(record,'closed_by',caller.getUniqueValue());optional(record,'sys_updated_on',s.closed);
            }
            if(!record.update()) fail('Falha na finalizacao do INC '+s.number);
            record=read('incident',s.id);
            if(!s.auto) {assertValue(record,'state',C.INCIDENT_CLOSED);assertValue(record,'active','0');}
            manifest.incidents.push({key:s.key,number:s.number,sys_id:s.id,app:s.app,si:s.si,opened_utc:s.opened,resolved_utc:String(record.getValue('resolved_at')||''),closed_utc:String(record.getValue('closed_at')||''),native_itom:s.auto,state:String(record.getValue('state')),state_label:String(record.getDisplayValue('state')),caller:String(record.getDisplayValue('caller_id'))});
        });
        stage='Criacao do PRB apos finalizar alertas e incidentes';
        var prbTime=time(specs[3].opened,10800);
        var pv={short_description:prefix+' Avaliacao INC x Alertas - massa de 3 dias',description:prefix+' Massa sintetica com 2 INC ITOM criados via handler nativo e resolvidos pelo fechamento dos alertas; 2 INC manuais fechados pelo script. PRB criado ao final.',state:C.PROBLEM_OPEN,active:true,opened_at:prbTime};
        var pg=new GlideRecord('problem');if(company&&pg.isValidField('company')) pv.company=company;
        var prb=insert('problem',pv,prbTime);
        manifest.problem={sys_id:String(prb.getUniqueValue()),number:String(prb.getValue('number'))};
        specs.forEach(function(s){
            stage='Associacao INC -> PRB por '+problemLink;
            var record=read('incident',s.id);record.setWorkflow(false);record.autoSysFields(false);
            record.setValue(problemLink,prb.getUniqueValue());
            if(!record.update()) fail('Falha ao associar '+s.number+' ao PRB.');
            assertValue(read('incident',s.id),problemLink,prb.getUniqueValue());
        });
        assertValue(read('problem',prb.getUniqueValue()),'active','1');
        manifest.expected={incidents:4,itom:2,manual:2,alerts_created:18,alerts_in_2h:16,alerts_in_4h:18,direct_alerts:2,manual_without_direct_percent:50,manual_with_potential_percent:50};
        stage='Anexo do manifesto';
        manifest.notices=notices;
        var attachment=new GlideSysAttachment().write(prb,'Manifesto_'+C.BATCH+'.json','application/json',JSON.stringify(manifest,null,2));
        if(!attachment) fail('Massa criada, mas falhou o anexo do manifesto. Copie o JSON do log.');
        completed=true;
        stage='Concluido';
    } catch(e) {
        failure=String(e.message||e).replace(/[\r\n]+/g,' ');
    } finally {
        var counts={problem:0,incident:0,em_alert:0,cmdb_ci_service_auto:0};
        manifest.created.forEach(function(r){if(counts[r.table]!==undefined) counts[r.table]++;});
        var lines=[prefix+' RESUMO FINAL',
            'Resultado: '+(completed?'SUCESSO':manifest.created.length?'FALHA COM CRIACAO PARCIAL':'FALHA SEM CRIAR REGISTROS'),
            'Etapa: '+stage,
            'Criados: PRB='+counts.problem+' | INC='+counts.incident+' | Alertas='+counts.em_alert+' | SIs='+counts.cmdb_ci_service_auto,
            'Vinculo INC -> PRB: '+(manifest.incident_problem_field||'nao definido')];
        if(C.INCIDENT_CLOSE_CODE) lines.push('Codigo de encerramento configurado: '+C.INCIDENT_CLOSE_CODE);
        notices.forEach(function(n){lines.push('Observacao: '+n);});
        if(manifest.problem) lines.push('PRB: '+manifest.problem.number+' | '+gs.getProperty('glide.servlet.uri')+'problem.do?sys_id='+manifest.problem.sys_id);
        if(failure) lines.push('Motivo: '+failure);
        manifest.incidents.forEach(function(i){lines.push(i.key+' '+i.number+' | '+(i.native_itom?'ITOM nativo':'Manual')+' | estado='+i.state+' ('+i.state_label+')');});
        if(completed) lines.push('Proximo passo: abrir o PRB e usar o botao de avaliacao com 2h e 4h antes.');
        if(!completed&&manifest.created.length) {
            lines.push('IDs criados nesta tentativa (nao removidos):');
            manifest.created.forEach(function(r){lines.push(r.table+' | '+r.number+' | '+r.sys_id);});
        }
        if(C.LOG_DETALHADO) lines.push('Manifesto: '+JSON.stringify(manifest));
        lines.push('Tempo: '+((new Date().getTime()-startedAt)/1000).toFixed(2)+' s');
        gs.print(lines.join('\n'));
    }
})();
