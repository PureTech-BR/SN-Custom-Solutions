// Validate dynamic identity without any application/alias/prefix registry.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const current=fs.readFileSync(path.join(__dirname,'../servicenow/AOOP_PRBAnalysis.js'),'utf8');
function engine(source){
 const ctx={C:{MAX_SECONDS:240,TRUSTED_TAG_KEYS:['application','app','system']},startedMs:Date.now(),isSI:()=>false};vm.createContext(ctx);
 
 const helpers=source.slice(source.indexOf('    function keys'),source.indexOf('    if(!/^[a-f0-9]'));
 const generic=source.slice(source.indexOf('    function components(s)'),source.indexOf('    impacted(scoped.map'));
 const dynamic=source.slice(source.indexOf('    // Motor dinamico'),source.indexOf('    C.ITOM_CREATORS'));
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
 {name:'Alias isolado PIX',inc:{primary:'Falha no PIX',fields:{short_description:'Falha no PIX'}},alert:{description:'PIX indisponivel'},now:null},
 {name:'Aliases diferentes da mesma aplicacao',inc:{primary:'Falha no BSPN',fields:{short_description:'Falha no BSPN'}},alert:{description:'PDN indisponivel'},now:null},
 {name:'Somente familia por prefixo cadastrado',inc:{primary:'CADP-NODE1 falha',fields:{short_description:'CADP-NODE1 falha'}},alert:{node:'CADP-NODE2'},now:null},
 {name:'TAG identificadora de aplicacao nova',inc:{fields:{short_description:'[NovaDigital] indisponivel'}},alert:{tags:'{"application":"NovaDigital"}'},now:92},
 {name:'Mesmo componente completo sem cadastro',inc:{primary:'CADP-NODE1 falha',fields:{short_description:'CADP-NODE1 falha'}},alert:{node:'CADP-NODE1'},now:96},
 {name:'Mesma SI impactada nos dois lados',inc:{si:{s:'impactada'}},alert:{si:{s:'impactada'}},now:105},
 {name:'Familia tecnica generica srv/bff',inc:{primary:'XYZ-srv-api1 falha',fields:{short_description:'XYZ-srv-api1 falha'}},alert:{node:'XYZ-bff-api2'},now:35},
 {name:'Aplicacao especifica em campo estruturado',inc:{primary:'BSPN',fields:{u_business_apllication:'Portal de Negocios'}},alert:{description:'PDN',fields:{application:'Portal de Negocios'}},now:96}
];
const run=engine(current),results=[];
for(const c of cases){const result=run(c.inc,c.alert);assert.equal(result?.score??null,c.now,c.name);results.push({case:c.name,v14:result?.score??null});}
console.log(JSON.stringify(results,null,2));console.log('PASS: no application registry; dynamic identity, impacted SI and generic families preserved.');
