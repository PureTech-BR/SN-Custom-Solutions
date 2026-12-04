const fs=require('fs'),vm=require('vm'),assert=require('assert'),p=__dirname+'/../servicenow/';
const m={exports:{}};new Function('exports','module',process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'])(m.exports,m);
for(const f of ['AOOP_PRBAnalysisConfig.js','AOOP_PRBAnalysis.js','AOOP_PRBAnalysisAjax.js','Script_Action.js','UI_Action.js','UI_Page_Client.js'])m.exports.parse(fs.readFileSync(p+f,'utf8'),{ecmaVersion:3,allowReserved:'never'});
const Class={create:()=>function(){if(this.initialize)this.initialize.apply(this,arguments);}};
const source=fs.readFileSync(p+'AOOP_PRBAnalysis.js','utf8');
// Extract the pure rule functions from the exact deployed source.
const helpers=source.slice(source.indexOf('    function keys'),source.indexOf('    if(!/^[a-f0-9]'));
const legacy=source.slice(source.indexOf('    function apps(text)'),source.indexOf('    impacted(scoped.map'));
const dynamic=source.slice(source.indexOf('    // Motor v0.2'),source.indexOf('    C.ITOM_CREATORS'));
const context={C:{MAX_SECONDS:240,TRUSTED_TAG_KEYS:['app','application','system']},startedMs:Date.now(),PRB_CORRELATION_RULES:[],PRB_COMPONENT_PREFIXES:[],PRB_FRIENDLY_NAMES:{},keys:Object.keys,isSI:()=>false};
vm.createContext(context);vm.runInContext(helpers+legacy+dynamic,context);
function test(inc={},alert={}){
 let i={id:'i',number:'INC001',opened:0,primary:'',secondary:'',ci:'',si:{},fields:{},...inc};
 let a={id:'a',number:'Alert1',incidentId:'',time:-1,description:'',node:'',ci:'',si:{},siClass:'',environment:'',fields:{},...alert};
 i.fields={...i.fields};a.fields={node:a.node,cmdb_ci:a.ci,description:a.description,...a.fields};context.features(i);return context.match(i,a);
}
assert.equal(test({}, {incidentId:'i'}).grade,'Forte');
assert.equal(test({si:{s:'impactada'}},{si:{s:'direta'}}).grade,'Forte');
assert.equal(test({fields:{u_business_apllication:'Aplicacao Nova'}},{fields:{application:'APLICAÇÃO-NOVA'}}).grade,'Forte');
assert.equal(test({fields:{short_description:'[Aplicacao Nova] falha'}},{tags:'{"application":"Aplicacao Nova"}'}).grade,'Forte');
assert.equal(test({fields:{description:'A aplicação NovaDigital está indisponível'}},{tags:'{"application":"NovaDigital"}'}).grade,'Media');
assert.equal(test({fields:{u_business_apllication:'Aplicacao Nova'}},{tags:'{"anything":"Aplicacao Nova"}'}).grade,'Fraca');
assert.equal(test({ci:'servidor123'},{ci:'servidor123'}).grade,'Media');
assert.equal(test({fields:{short_description:'JOB: NISA9280 ABEND'}},{node:'NISA9280'}).grade,'Forte');
assert.equal(test({fields:{short_description:'JOB: NISA9280 ABEND'}},{node:'NISA9281'}),null);
assert.equal(test({fields:{description:'https://app.example.com/API/abc'}},{description:'https://app.example.com/API/abc'}).grade,'Forte');
assert.equal(test({fields:{description:'https://app.example.com/API/abc'}},{description:'https://app.example.com/api/abc'}).grade,'Fraca');
assert.equal(test({fields:{u_business_apllication:'Aplicacao Nova',u_incident_environment:'Production'}},{fields:{application:'Aplicacao Nova'},environment:'Homologation'}).grade,'Media');
assert.equal(test({fields:{u_business_apllication:'Aplicacao Nova',u_incident_environment:'Production'}},{incidentId:'i',fields:{application:'Aplicacao Nova'},environment:'Homologation'}).grade,'Forte');
assert.equal(test({variables:[{question:'Qual aplicação afetada?',value:'NovaDigital'}]},{fields:{application:'NovaDigital'}}).grade,'Forte');
assert.equal(test({fields:{description:'Sistema com erro'}},{description:'Sistema com erro'}),null);
// Real runtime record adapters, based on the original validated Background mocks.
let original=fs.readFileSync(__dirname+'/fixtures/background_mock_reference.cjs','utf8');
let harness=original.slice(original.indexOf("const prb="),original.indexOf('const m={exports:{}};'));
harness=harness.replace("short_description:'Problema <teste>'","sys_class_name:opts.nonProblem?'change_request':'problem',short_description:'Problema <teste>'");
harness=harness.replace(" em_alert:[", " cmdb_ci:[{sys_id:'ci1',name:'SISB',sys_class_name:'cmdb_ci_service_calculated'}],question_answer:[],task_cmdb_ci_service:[], em_alert:[");
harness=harness.replace("isValid(){return !!rows[this.t];}","isValid(){return !!rows[this.t];}getDisplayValueRecord(){return 'SISB';}");
harness=harness.replace("isValidField(){return true;}","isValidField(f){return !(this.t==='incident'&&((opts.noProblemId&&f==='problem_id')||(opts.noParent&&f==='parent')));}");
harness=harness.replace("this.filters.push([f,op,String(v)]);", "if(this.t==='incident'&&['problem_id','parent'].includes(f)){this.relationFields=[f];this.relationValue=String(v);return {addOrCondition:(name,value)=>{this.relationFields.push(name);}};}this.filters.push([f,op,String(v)]);return {addOrCondition:()=>{throw Error('Unexpected OR');}};");
harness=harness.replace("rows[this.t].filter(r=>this.filters.every", "rows[this.t].filter(r=>(!this.relationFields||this.relationFields.some(f=>String(r[f]||'')===this.relationValue))&&this.filters.every");
harness=harness.replace(" if(opts.empty)rows.incident=[];", " if(opts.parentOnly)rows.incident.forEach(r=>{r.parent=r.problem_id;delete r.problem_id;});if(opts.both)rows.incident.forEach(r=>r.parent=r.problem_id);if(opts.unrelated)rows.incident.forEach(r=>{delete r.problem_id;r.parent='other_task';}); if(opts.empty)rows.incident=[];");
harness=harness.replace("getRowCount(){return this.result.length;}","getRowCount(){return this.result.length;}getUniqueValue(){return this.current.sys_id;}");
let at=harness.indexOf(' let source=original.replace');
harness=harness.slice(0,at)+` let error,result;try{let ctx={GlideRecord:GR,GlideDateTime:GDT,EmAiInsight:Similar,GlideSysAttachment:Att,gs,Class};vm.createContext(ctx);vm.runInContext(fs.readFileSync(p+'AOOP_PRBAnalysisConfig.js','utf8'),ctx);vm.runInContext(source,ctx);if(opts.limit)ctx.AOOP_PRBAnalysisConfig.prototype.get=(function(old){return function(){let c=old();c.MAX_INCIDENTS=1;return c;};})(ctx.AOOP_PRBAnalysisConfig.prototype.get);result=new ctx.AOOP_PRBAnalysis().run(prb,opts.before||2,{requestedName:'Diego'});}catch(e){error=e;}return {html,writes,rows,logs,error,queries,result};}\n`;
let h={fs,vm,assert,Class,p,source,console};vm.createContext(h);vm.runInContext(harness+'this.run=run;',h);
let r=h.run();assert.ifError(r.error);assert.deepEqual(Array.from(r.writes),['attachment']);assert.equal(r.rows.incident.length,2);assert.equal(r.result.incidents,2);assert.equal(r.result.alerts,2);assert(r.html.includes('Diego'));assert(!r.html.includes('INC de saida'));assert(!r.queries.some(q=>q[1].some(f=>['type','source','severity'].includes(f[0]))));
assert(r.html.includes('2h antes ate 1h depois'));new vm.Script(r.html.match(/<script>([\s\S]*?)<\/script>/)[1]);
r=h.run({before:8});assert.ifError(r.error);assert(r.html.includes('8h antes ate 1h depois'));
r=h.run({before:9});assert(r.error);assert.equal(r.writes.length,0);
r=h.run({limit:true});assert(r.error);assert.equal(r.writes.length,0);
r=h.run({attachmentFail:true});assert(r.error);
r=h.run({nativeFail:true});assert.ifError(r.error);assert(r.html.includes('Indisponivel'));
r=h.run({empty:true});assert.ifError(r.error);assert.equal(r.result.incidents,0);
// Client request validation and asynchronous queue: no engine in the request path.
const objectCompat=vm.runInNewContext('Object');objectCompat.extendsObject=(base,props)=>props;
function ajax(raw,permission=true){let notes=[],events=[];class GR {get(){return true;}canRead(){return permission;}canWrite(){return permission;}get work_notes(){return {canWrite:()=>permission};}set work_notes(v){notes.push(v);}update(){return 'p';}}
const c={Object:objectCompat,Class,AbstractAjaxProcessor:function(){},GlideRecordSecure:GR,GlideDateTime:function(){this.getValue=()=> '2026-12-02 15:00:00';},gs:{hasRole:()=>permission,getUserID:()=> 'user',getUserDisplayName:()=> 'Diego',eventQueue:(...v)=>events.push(v),error:()=>{}}};vm.createContext(c);vm.runInContext(fs.readFileSync(p+'AOOP_PRBAnalysisConfig.js','utf8'),c);vm.runInContext(fs.readFileSync(p+'AOOP_PRBAnalysisAjax.js','utf8'),c);let a=new c.AOOP_PRBAnalysisAjax();a.getParameter=k=>k==='sysparm_problem_id'?'1'.repeat(32):raw;return {answer:JSON.parse(a.requestAnalysis()),notes,events};}
for(let n=2;n<=8;n++){let a=ajax(String(n));assert(a.answer.ok);assert.equal(a.events.length,1);assert.equal(JSON.parse(a.events[0][2]).afterHours,1);assert(a.notes[0].includes('Iniciará'));}
for(const raw of ['1','9','2.5','2foo','02','']){let a=ajax(raw);assert(!a.answer.ok);assert.equal(a.events.length,0);}
assert(!ajax('2',false).answer.ok);
console.log('PASS: ES3; rules; direct/impacted SI; TAG; URL case; env; variables; PRB-only attachment; no INC insert; 2-8h/1h windows; limits; empty input; native similarity failure; ACL/role and Ajax validation; event-only dispatch.');
function worker(opts={}){let notes=[],calls=0;class GR{get(){return true;}set work_notes(v){notes.push(v);}update(){return 'p';}}class Engine{run(){calls++;if(opts.fail)throw Error('TEST FAILURE');return {file:'report.html',attachment:'att',incidents:5,alerts:100,seconds:'1.23'};}}let ctx={current:{getUniqueValue:()=> 'p'},event:{parm1:JSON.stringify({beforeHours:opts.bad?9:2,afterHours:1,requestedName:'Diego'})},GlideRecord:GR,AOOP_PRBAnalysis:Engine,gs:{getProperty:()=> 'https://example.service-now.com/',error:()=>{}}};vm.runInNewContext(fs.readFileSync(p+'Script_Action.js','utf8'),ctx);return {notes,calls};}
let w=worker();assert.equal(w.calls,1);assert(w.notes[0].includes('Concluído'));assert(w.notes[0].includes('sys_attachment.do?sys_id=att'));assert(w.notes[0].includes('1.23 s'));
w=worker({fail:true});assert(w.notes[0].includes('Falha'));assert(!w.notes[0].includes('Concluído'));
w=worker({bad:true});assert.equal(w.calls,0);assert(w.notes[0].includes('Falha'));
console.log('PASS: worker completion link/time and failure notes; malformed event rejected before engine.');

r=h.run({parentOnly:true,noProblemId:true});assert.ifError(r.error);assert.equal(r.result.incidents,2);assert(!r.queries.some(q=>q[0]==='incident'&&q[1].some(f=>f[0]==='problem_id')));
r=h.run({both:true});assert.ifError(r.error);assert.equal(r.result.incidents,2);
r=h.run({noParent:true});assert.ifError(r.error);assert.equal(r.result.incidents,2);
r=h.run({noProblemId:true,noParent:true});assert(r.error);assert.equal(r.writes.length,0);
r=h.run({parentOnly:true,noProblemId:true,nonProblem:true});assert(r.error);assert.equal(r.writes.length,0);
r=h.run({parentOnly:true,noProblemId:true,unrelated:true});assert.ifError(r.error);assert.equal(r.result.incidents,0);
console.log('PASS: parent-only schema, problem_id-only schema, OR dedup, neither field, non-Problem parent rejected, unrelated parent excluded.');
context.C.ITOM_CALLER_SYS_IDS=['native-event-caller'];context.C.ITOM_CONTACT_TYPES=['alarm','alert'];context.creatorMap={'$system':true};
vm.runInContext(source.slice(source.indexOf('    function classifyITOM'),source.indexOf('    // Motor v0.2')),context);
function origin(overrides={}){const inc={directAlerts:[{id:'a'}],callerId:'ordinary-user',contactType:'phone',creator:'diego.peukert',...overrides};return {yes:context.classifyITOM(inc),reason:inc.itomReason};}
assert.equal(origin({callerId:'native-event-caller'}).yes,true);
assert.equal(origin({contactType:'Alert'}).yes,true);
assert.equal(origin({contactType:'ALARM'}).yes,true);
assert.equal(origin({creator:'system'}).yes,true);
assert.equal(origin().yes,false);
assert.equal(origin({contactType:'Abend'}).yes,false);
assert.equal(origin({callerId:'Event Management'}).yes,false); // Display name is not an ID.
assert.equal(origin({contactType:'alarm-like'}).yes,false);
assert.equal(origin({directAlerts:[],callerId:'native-event-caller',contactType:'Alert',creator:'system'}).yes,false);
assert(origin({callerId:'native-event-caller'}).reason.includes('sys_id'));
console.log('PASS: ITOM native caller + real link, alert channel case insensitive, creator fallback; no real link/name-only/Abend/generic caller rejected.');
r=h.run();assert.ifError(r.error);let siBlock=r.html.slice(r.html.indexOf('<section id="service-instances"'));assert(siBlock.includes('1</strong><h3>SI informada no IC do alerta'));assert(siBlock.includes('1</strong><h3>Sem IC associado no alerta'));assert(siBlock.includes('50,00% dos 2 alertas avaliados.'));assert(siBlock.includes('<small>100,00%</small>'));assert.equal((siBlock.match(/<div class="ranking-row">/g)||[]).length,1);
r=h.run({empty:true});assert.ifError(r.error);siBlock=r.html.slice(r.html.indexOf('<section id="service-instances"'));assert(siBlock.includes('N/D dos 0 alertas avaliados.'));assert(siBlock.includes('O ranking nao possui itens para exibir.'));assert(!siBlock.includes('NaN'));
console.log('PASS: SI card denominators over assessed alerts; ranking over SI alerts; empty scope without invalid percentages.');
