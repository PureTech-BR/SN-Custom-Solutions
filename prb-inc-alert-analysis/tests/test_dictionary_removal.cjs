// Run normally for v1.4 expectations, or pass --baseline <v1.3 source> to compare versions.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const current=fs.readFileSync(path.join(__dirname,'../servicenow/AOOP_PRBAnalysis.js'),'utf8');
function engine(source){
 const ctx={C:{MAX_SECONDS:240,TRUSTED_TAG_KEYS:['application','app','system']},startedMs:Date.now(),isSI:()=>false};vm.createContext(ctx);
 const dictionary=source.indexOf('var PRB_CORRELATION_RULES=');
 if(dictionary>=0)vm.runInContext(source.slice(dictionary,source.indexOf('var PRB_REPORT_CSS=')),ctx);
 const helpers=source.slice(source.indexOf('    function keys'),source.indexOf('    if(!/^[a-f0-9]'));
 const generic=source.slice(source.indexOf(source.includes('function apps(text)')?'    function apps(text)':'    function components(s)'),source.indexOf('    impacted(scoped.map'));
 const dynamic=source.slice(source.indexOf(source.includes('// Motor dinamico')?'    // Motor dinamico':'    // Motor v0.2'),source.indexOf('    C.ITOM_CREATORS'));
 vm.runInContext(helpers+generic+dynamic,ctx);
 return (inc={},alert={})=>{
  let i={id:'i',number:'INC_TEST',opened:0,title:'',description:'',board:'',primary:'',secondary:'',ci:'',si:{},variables:[],fields:{},...inc};
  let a={id:'a',number:'ALERT_TEST',time:-1,incidentId:'',description:'',node:'',ci:'',si:{},siClass:'',environment:'',fields:{},...alert};
  a.fields={node:a.node,cmdb_ci:a.ci,description:a.description,...a.fields};ctx.features(i);const m=ctx.match(i,a);
  return m?{grade:m.grade,score:m.rank,rules:m.reasons.map(r=>r.rule)}:null;
 };
}
assert(!/PRB_CORRELATION_RULES|PRB_COMPONENT_PREFIXES|PRB_FRIENDLY_NAMES|function apps\(/.test(current));
const cases=[
 {name:'Alias isolado PIX',inc:{primary:'Falha no PIX',fields:{short_description:'Falha no PIX'}},alert:{description:'PIX indisponivel'},old:70,now:null},
 {name:'Aliases diferentes da mesma aplicacao',inc:{primary:'Falha no BSPN',fields:{short_description:'Falha no BSPN'}},alert:{description:'PDN indisponivel'},old:70,now:null},
 {name:'Somente familia por prefixo cadastrado',inc:{primary:'CADP-NODE1 falha',fields:{short_description:'CADP-NODE1 falha'}},alert:{node:'CADP-NODE2'},old:35,now:null},
 {name:'TAG identificadora de aplicacao nova',inc:{fields:{short_description:'[NovaDigital] indisponivel'}},alert:{tags:'{"application":"NovaDigital"}'},old:92,now:92},
 {name:'Mesmo componente completo sem cadastro',inc:{primary:'CADP-NODE1 falha',fields:{short_description:'CADP-NODE1 falha'}},alert:{node:'CADP-NODE1'},old:96,now:96},
 {name:'Mesma SI impactada nos dois lados',inc:{si:{s:'impactada'}},alert:{si:{s:'impactada'}},old:105,now:105},
 {name:'Familia tecnica generica srv/bff',inc:{primary:'XYZ-srv-api1 falha',fields:{short_description:'XYZ-srv-api1 falha'}},alert:{node:'XYZ-bff-api2'},old:35,now:35},
 {name:'Aplicacao especifica em campo estruturado',inc:{primary:'BSPN',fields:{u_business_apllication:'Portal de Negocios'}},alert:{description:'PDN',fields:{application:'Portal de Negocios'}},old:96,now:96}
];
let baseline=null;if(process.argv[2]==='--baseline')baseline=engine(fs.readFileSync(process.argv[3],'utf8'));
const run=engine(current),results=[];
for(const c of cases){const result=run(c.inc,c.alert),old=baseline?baseline(c.inc,c.alert):null;assert.equal(result?.score??null,c.now,c.name);if(baseline)assert.equal(old?.score??null,c.old,c.name+' baseline');results.push({case:c.name,baseline:baseline?(old?.score??null):'not executed',v14:result?.score??null});}
console.log(JSON.stringify(results,null,2));console.log('PASS: dictionary-dependent evidence removed; dynamic identity, impacted SI and generic families preserved.');
