const fs=require('fs'),vm=require('vm'),assert=require('assert');
const original=fs.readFileSync(__dirname+'/AOOP_PRB_INC_Alertas_Background_Teste_v0_1.js','utf8');
const prb='11111111111111111111111111111111',i1='22222222222222222222222222222222',i2='33333333333333333333333333333333';
function run(opts={}){
 const rows={problem:[{sys_id:prb,number:'PRB0001',short_description:'Problema <teste>',company:'Empresa'}],
 incident:[{sys_id:i1,problem_id:prb,number:'INC001',opened_at:'2026-11-25 10:00:00',sys_created_by:'system',short_description:'E-mail e SISB',description:'SISB falha',cmdb_ci:'ci1',priority:'2'},
 {sys_id:i2,problem_id:prb,number:'INC002',opened_at:'2026-11-25 12:00:00',sys_created_by:'user',short_description:'SISB instavel',description:'SISB problema',cmdb_ci:'ci1',priority:'2'}],
 em_alert:[{sys_id:'a1',number:'Alert1',incident:i1,initial_remote_time:'2026-11-25 09:00:00',source:'Dynatrace',severity:'1',node:'SISB',description:'CI: SISB',cmdb_ci:'ci1',type:'SERVICES'},
 {sys_id:'a2',number:'Alert2',incident:'',initial_remote_time:'2026-11-25 11:00:00',source:'Grafana',severity:'2',node:'SISB',description:'CI: SISB',type:'Infrastructure'},
 {sys_id:'a3',number:'Alert3',incident:'',initial_remote_time:'2026-11-25 23:00:00',source:'ITM',severity:'3',node:'SISB',description:'CI: SISB',type:'ABEND'}]};
 if(opts.empty)rows.incident=[];
 if(opts.inject)rows.incident[0].short_description='SISB </script><img src=x> ação 😀';
 if(opts.outside)rows.em_alert[0].initial_remote_time='2026-11-20 09:00:00';
 const writes=[],logs=[],queries=[];let html='';
 class GDT{constructor(){this.n=Date.parse('2026-12-02T12:00:00Z');}setValue(v){this.n=Date.parse(v.replace(' ','T')+'Z');}setNumericValue(n){this.n=Number(n);}getNumericValue(){return String(this.n);}getValue(){return new Date(this.n).toISOString().slice(0,19).replace('T',' ');}getDisplayValue(){return this.getValue();}}
 class GR{
 constructor(t){this.t=t;this.filters=[];this.current={};}
 isValid(){return !!rows[this.t];}isValidField(){return true;}
 addQuery(f,op,v){if(arguments.length===2){v=op;op='=';}this.filters.push([f,op,String(v)]);}
 getEncodedQuery(){return this.filters.map(x=>x[0]+x[1]+x[2]).join('^');}
 orderBy(f){this.order=f;}setLimit(n){this.limit=n;}
 query(){queries.push([this.t,this.filters]);this.result=rows[this.t].filter(r=>this.filters.every(([f,op,v])=>{const x=String(r[f]||'');return op==='IN'?v.split(',').includes(x):op==='>='?x>=v:op==='<='?x<=v:x===v;}));if(this.order)this.result.sort((a,b)=>String(a[this.order]).localeCompare(String(b[this.order])));if(this.limit)this.result=this.result.slice(0,this.limit);this.index=-1;}
 next(){this.current=this.result[++this.index];return !!this.current;}get(id){this.current=rows[this.t].find(x=>x.sys_id===String(id));return !!this.current;}
 getValue(f){return this.current[f]||'';}
 getDisplayValue(f){const x=this.getValue(f);if(f==='incident'){const i=rows.incident.find(x=>x.sys_id===this.current.incident);return i?i.number:x;}if(f==='cmdb_ci'&&x)return 'SISB';if(f==='priority')return '2 - High';if(f==='severity')return x==='1'?'Critical':'Major';return x;}
 getElement(){return {getRefRecord:()=>({isValidRecord:()=>true,getValue:()=> 'cmdb_ci_service_calculated'})};}
 getRowCount(){return this.result.length;}initialize(){this.current={};}setValue(k,v){this.current[k]=v;}
 insert(){this.current.sys_id='output';this.current.number='INC_OUT';rows[this.t].push({...this.current});writes.push('insert');return 'output';}getLastErrorMessage(){return '';}
 }
 class Similar{getRelatedAlertQuery(q,parent){if(opts.nativeFail)throw Error('Not available');if(!opts.emptyQuery)q.addQuery('sys_id','IN','a2,a3');}}
 class Att{write(out,file,type,body){writes.push('attachment');if(opts.attachmentFail)return '';html=body;return 'att1';}}
 const gs={getProperty:k=>k==='instance_name'?'devtest':'https://example.service-now.com/',getUserDisplayName:()=> 'Teste',getUserID:()=> 'user',info:m=>logs.push(m)};
 let source=original.replace("PROBLEM_SYS_ID: 'COLE_O_SYS_ID_DO_PROBLEM_AQUI'","PROBLEM_SYS_ID: '"+prb+"'");
 if(opts.limit)source=source.replace('MAX_INCIDENTS: 100','MAX_INCIDENTS: 1');
 if(opts.invalid)source=original;
 let error;try{vm.runInNewContext(source,{GlideRecord:GR,GlideDateTime:GDT,EmAiInsight:Similar,GlideSysAttachment:Att,gs});}catch(e){error=e;}
 return {html,writes,rows,logs,error,queries};
}
const m={exports:{}};new Function('exports','module',process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'])(m.exports,m);
m.exports.parse(original,{ecmaVersion:3,allowReserved:'never'});
let r=run();assert.ifError(r.error);assert.deepEqual(r.writes,['insert','attachment']);assert(!r.rows.incident.at(-1).problem_id);
assert(r.html.includes('PRB0001'));assert(r.html.includes('50,00%'));assert(r.html.includes('2</strong><h3>Alertas de TI - Avaliados'));
assert(r.html.includes('Grafana'));assert(r.html.includes('Critical'));assert(r.html.includes('SISB'));assert(!/[^\x00-\x7f]/.test(r.html));
let js=r.html.match(/<script>([\s\S]*?)<\/script>/)[1];new vm.Script(js);fs.writeFileSync(__dirname+'/mock-report.html',r.html);fs.writeFileSync(__dirname+'/mock-inline.js',js);
assert(!r.queries.some(q=>q[1].some(f=>['type','source','severity'].includes(f[0]))));
assert(r.html.includes('2</a>'),'Native similarity count returned without imposing a time window');
r=run({nativeFail:true});assert.ifError(r.error);assert(r.html.includes('Indisponivel'));
r=run({emptyQuery:true});assert.ifError(r.error);assert(r.html.includes('Consulta nativa vazia'));
r=run({empty:true});assert.ifError(r.error);assert(r.html.includes('N/D'));assert.equal(r.writes.length,2);
r=run({outside:true});assert.ifError(r.error);assert(r.html.includes('1 alerta(s) diretamente vinculado(s) fora das janelas'));
r=run({limit:true});assert(r.error);assert.equal(r.writes.length,0);
r=run({invalid:true});assert(r.error);assert.equal(r.writes.length,0);
r=run({attachmentFail:true});assert(r.error);assert.deepEqual(r.writes,['insert','attachment']);
console.log('OK: ES3, output INC isolated from PRB, distinct union, no type/source/severity filters, ITOM, native similarity/failure, out-of-window direct link, limits, empty input, attachment failure, HTML script syntax.');

r=run({inject:true});assert.ifError(r.error);assert.equal((r.html.match(/<script>/g)||[]).length,1);assert.equal((r.html.match(/<\/script>/g)||[]).length,1);new vm.Script(r.html.match(/<script>([\s\S]*?)<\/script>/)[1]);console.log('OK: non-ASCII and script delimiter escaping.');
