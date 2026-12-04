var AOOP_PRBAnalysisConfig = Class.create();
AOOP_PRBAnalysisConfig.prototype = {
    initialize: function() {},
    get: function() {
        // CONFIGURACOES EDITAVEIS: manter a janela posterior fixa em 1h.
        return {
            EVENT_NAME: 'aoop.prb.inc_alert.analysis',
            REQUIRED_ROLE: 'itil',
            DEFAULT_BEFORE_HOURS: 2,
            AFTER_HOURS: 1,
            ITOM_CREATORS: ['system'],
            ITOM_CALLER_SYS_IDS: ['9d5de9e5930022005bc5f179077ffb07'], // Caller Event Management confirmado no handler nativo.
            ITOM_CONTACT_TYPES: ['alarm','alert'], // comparacao sem diferenciar maiusculas/minusculas.
            ALERT_TIME_FIELD: 'initial_remote_time',
            ENABLE_NATIVE_SIMILAR_ALERTS: true,
            MAX_INCIDENTS: 100,
            MAX_ALERTS: 50000,
            MAX_NATIVE_ALERTS: 10000,
            MAX_SECONDS: 240,
            MAX_VARIABLE_ANSWERS: 10000,
            MAX_IMPACTED_RELATIONS: 20000,
            STRONG_MEDIUM_EXAMPLES: 10,
            WEAK_EXAMPLES: 5,
            MAX_SI_GROUPS: 30,
            READ_APPLICATION_VARIABLES: true,
            ALLOWED_VARIABLE_TYPES: ['6','16','8'], // texto simples, multilinha, referencia ao CMDB.
            SI_CLASSES: ['cmdb_ci_service_auto','cmdb_ci_service_calculated','cmdb_ci_service_discovered','cmdb_ci_service_by_tags'],
            INCIDENT_IMPACTED_RELATION: {table:'task_cmdb_ci_service',parent:'task',service:'cmdb_ci_service'},
            // Relacao nativa validada no dicionario desta instancia.
            ALERT_IMPACTED_RELATION: {table:'sn_em_ai_alert_services',parent:'alert',service:'business_service'},
            TRUSTED_TAG_KEYS: ['application','app','application_name','app_name','service','service_name','system','sistema','aplicacao'],
            FILE_PREFIX: 'Relatorio_PRB_INC_Alertas'
        };
    },
    type: 'AOOP_PRBAnalysisConfig'
};
