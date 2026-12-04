const fs=require('fs'),vm=require('vm'),assert=require('assert');
const path=require('path'),base=path.join(__dirname,'..'),src=fs.readFileSync(path.join(base,'test-data/AOOP_PRB_Massa_Teste_v1.js'),'utf8');
const db={problem:[],incident:[],em_alert:[],cmdb_ci_service_auto:[],cmdb_ci:[],sys_user:[{sys_id:'user1',company:''},{sys_id:'9d5de9e5930022005bc5f179077ffb07',company:''}],core_company:[],sys_choice:[],question_answer:[],task_cmdb_ci_service:[],sn_em_ai_alert_services:[]};
for(const [name,element,value,label] of [['incident','state','7','Closed'],['incident','close_code','Solved (Permanently)','Solved (Permanently)'],['incident','contact_type','alarm','Alarm'],['incident','contact_type','phone','Phone'],['problem','state','101','New'],['em_alert','state','Open','Open'],['em_alert','state','Closed','Closed']]) db.sys_choice.push({name,element,value,label,inactive:'0'});
if(process.env.CLOSE_MODE==='alternate'){db.sys_choice.find(r=>r.element==='close_code').value='solution_provided';db.sys_choice.find(r=>r.element==='close_code').label='Solution provided';}
if(process.env.CLOSE_MODE==='missing')db.sys_choice=db.sys_choice.filter(r=>r.element!=='close_code');
db.sys_choice=db.sys_choice.filter(r=>!(r.element==='contact_type'&&r.value==='alarm'));
let id=0,html='',logs=[];
const val=x=>x===true?'1':x===false?'0':String(x??'');
class GDT{constructor(){this.n=Date.parse('2026-12-04T18:00:00Z');}setValue(v){this.n=Date.parse(v.replace(' ','T')+'Z');}addSeconds(n){this.n+=n*1000;}getValue(){return new Date(this.n).toISOString().slice(0,19).replace('T',' ');}getDisplayValue(){return this.getValue();}getNumericValue(){return this.n;}setNumericValue(n){this.n=Number(n);}}
class GR{
 constructor(t){this.t=t;this.f=[];this.cur={};}isValid(){return !!db[this.t];}isValidField(f){return !(this.t==='incident'&&((process.env.LINK_MODE==='parent'&&f==='problem_id')||(process.env.LINK_MODE==='none'&&['problem_id','parent'].includes(f))));}
 getTableName(){return this.t;}getUniqueValue(){return this.cur.sys_id;}initialize(){this.cur={};}setWorkflow(v){this.wf=v;}autoSysFields(){}
 setValue(k,v){this.cur[k]=val(v);}getValue(k){return this.cur[k]||'';}getLastErrorMessage(){return '';}
 getDisplayValue(k){const v=this.getValue(k);if(k==='cmdb_ci')return db.cmdb_ci.find(x=>x.sys_id===v)?.name||v;if(k==='incident')return db.incident.find(x=>x.sys_id===v)?.number||v;return v;}
 getElement(k){return {getRefRecord:()=>{const g=new GR(k==='cmdb_ci'?'cmdb_ci':'sys_user');g.get(this.getValue(k));return g;}};}isValidRecord(){return !!this.cur.sys_id;}
 insert(){this.cur.sys_id=(++id).toString(16).padStart(32,'0');if(['problem','incident','em_alert'].includes(this.t))this.cur.number=this.t.toUpperCase()+id;if(this.t==='problem')this.cur.sys_class_name='problem';if(this.t==='cmdb_ci_service_auto'){this.cur.sys_class_name=this.t;db.cmdb_ci.push({...this.cur});}db[this.t].push({...this.cur});return this.cur.sys_id;}
 update(){const index=db[this.t].findIndex(r=>r.sys_id===this.cur.sys_id);assert(index>=0);db[this.t][index]={...this.cur};if(this.t==='em_alert'&&this.cur.state==='Closed'&&this.cur.incident&&this.wf!==false&&process.env.NATIVE_FAIL!=='1'){const i=db.incident.find(r=>r.sys_id===this.cur.incident);i.state='6';i.close_code='Solved Remotely (Permanently)';i.resolved_at=this.cur.last_remote_time;}return this.cur.sys_id;}
 get(id){this.cur=db[this.t].find(x=>x.sys_id===String(id))||{};return !!this.cur.sys_id;}
 addQuery(k,op,v){if(arguments.length===2){v=op;op='=';}const f={k,op,v:val(v)};this.f.push(f);return {addOrCondition:(k,v)=>{f.or=[k,val(v)];}};}
 orderBy(k){this.order=k;}setLimit(n){this.limit=n;}getRowCount(){return this.results.length;}
 query(){this.results=db[this.t].filter(r=>this.f.every(f=>{let x=val(r[f.k]),v=f.v;let ok=f.op==='IN'?v.split(',').includes(x):f.op==='CONTAINS'?x.includes(v):f.op==='>='?x>=v:f.op==='<='?x<=v:x===v;return ok||(f.or&&val(r[f.or[0]])===f.or[1]);}));if(this.order)this.results.sort((a,b)=>val(a[this.order]).localeCompare(val(b[this.order])));if(this.limit)this.results=this.results.slice(0,this.limit);this.idx=-1;}
 next(){this.cur=this.results[++this.idx]||{};return !!this.cur.sys_id||!!this.cur.element;}
}
const gs={getProperty:k=>k==='instance_name'?'devtest':k==='glide.servlet.uri'?'https://example.service-now.com/':'',getUserID:()=> 'user1',getUserName:()=> 'admin',getUserDisplayName:()=> 'Admin',print:m=>logs.push(m),error:m=>logs.push(m),info:m=>logs.push(m)};
class Attachment{write(g,n,t,b){if(t.indexOf('text/html')===0)html=b;return 'attachment';}}
const Handler={createIncident(a){const i=new GR('incident');i.initialize();i.setValue('state','1');i.setValue('active',true);i.setValue('caller_id','9d5de9e5930022005bc5f179077ffb07');i.setValue('cmdb_ci',a.getValue('cmdb_ci'));i.setValue('short_description',a.getValue('description'));i.setValue('description',a.getValue('description'));const id=i.insert();a.setValue('incident',id);a.update();return false;}};
const context=vm.createContext({EvtMgmtIncidentHandler:Handler,GlideRecord:GR,GlideDateTime:GDT,gs,GlideSysAttachment:Attachment,Class:{create:()=>function(){}},EmAiInsight:function(){this.getRelatedAlertQuery=()=>{throw Error('Native similarity not mocked');};}});
if(process.env.LINK_MODE==='none'){vm.runInContext(src,context);assert(logs.join('\n').includes('Nenhum campo disponivel'));assert.equal(id,0);console.log('Sem os dois campos: interrompe sem inserir registros: OK');process.exit(0);}
vm.runInContext(src,context);
if(process.env.CLOSE_MODE==='missing'){assert.equal(id,0);assert(logs.join('\n').includes('FALHA SEM CRIAR REGISTROS'));assert(logs.join('\n').includes('nenhuma encontrada'));console.log('Sem close_code: resumo de falha, zero escritas, sem excecao propagada: OK');process.exit(0);}
if(process.env.NATIVE_FAIL==='1'){assert(logs.join('\n').includes('FALHA COM CRIACAO PARCIAL'));assert(logs.join('\n').includes('Nenhum estado foi forcado'));assert.equal(db.problem.length,0);console.log('Falha nativa de resolucao: sem forcar estado, sem PRB, resumo parcial: OK');process.exit(0);}
assert(logs.join('\n').includes('Resultado: SUCESSO'),logs.join('\n'));
if(process.env.CLOSE_MODE==='alternate'){assert(db.incident.filter(i=>i.caller_id==='user1').every(i=>i.close_code==='solution_provided'));assert(logs.join('\n').includes('close_code selecionado para teste'));}
const linkField=process.env.LINK_MODE==='parent'?'parent':'problem_id';
for(const i of db.incident)assert.equal(i[linkField],db.problem[0].sys_id);
assert.equal(db.problem.length,1);assert.equal(db.incident.length,4);assert.equal(db.em_alert.length,18);assert.equal(db.cmdb_ci.length,4);
assert.equal(db.em_alert.filter(a=>a.incident).length,2);assert.equal(db.incident.filter(i=>i.caller_id==='9d5de9e5930022005bc5f179077ffb07').length,2);
for(const a of db.em_alert){assert.equal(a.state,'Closed');assert(a.initial_remote_time<a.last_remote_time);if(a.incident)assert.equal(a.cmdb_ci,db.incident.find(i=>i.sys_id===a.incident).cmdb_ci);}
for(const i of db.incident){if(i.caller_id==='user1'){assert.equal(i.active,'0');assert.equal(i.state,'7');assert(i.opened_at<i.resolved_at&&i.resolved_at<i.closed_at);}else{assert.equal(i.state,'6');assert(i.opened_at<i.resolved_at);}}
vm.runInContext(src,context);assert(logs.join('\n').includes('Massa ja existe'));assert.equal(db.em_alert.length,18);
vm.runInContext(fs.readFileSync(path.join(base,'servicenow/AOOP_PRBAnalysisConfig.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(base,'servicenow/AOOP_PRBAnalysis.js'),'utf8'),context);
for(const [h,n] of [[2,16],[4,18]]){
 context.problemId=db.problem[0].sys_id;context.hours=h;
 const result=vm.runInContext('new AOOP_PRBAnalysis().run(problemId,hours,{requestedName:"Teste"})',context);
 assert.equal(result.incidents,4);assert.equal(result.alerts,n);

 const cases=[...html.matchAll(/<details class="incident ([^"]*)" id="case-([^"]+)"><summary>(.*?)<\/summary>/g)];
 assert.equal(cases.length,4);
 const manualCases=cases.filter(c=>db.incident.find(i=>i.sys_id===c[2]).caller_id==='user1');
 for(const c of manualCases){assert(c[3].includes(h===2?'3 fortes / 2 medias / 0 fracas':'4 fortes / 2 medias / 0 fracas'),c[3]);}
 assert.equal((html.match(/ITOM: Yes/g)||[]).length,2);
 const manual=manualCases.map(c=>c[2]);for(const m of manual){const section=html.split('id="case-'+m+'"')[1].split('</summary>')[1];assert(section.includes('Nenhum alerta diretamente vinculado.'));}
 console.log('Motor v1.3: '+h+'h, '+n+' alertas, 2 ITOM, manuais com 3/4 fortes + 2 medias: OK');
}
console.log('Massa: contagens, cronologia, fechamento, SI compartilhada, duplicacao e execucao no motor real com APIs simuladas: OK');
