var aoopPRBRequestPending=false;
function aoopCancelAnalysis(){GlideModal.get().destroy();}
function aoopSubmitAnalysis(){
    if(aoopPRBRequestPending)return;
    var modal=GlideModal.get(),id=String(modal.getPreference('problem_id')||''),hours=document.getElementById('aoop_before_hours').value;
    var button=document.getElementById('aoop_start_analysis'),status=document.getElementById('aoop_request_status');
    if(!/^[a-f0-9]{32}$/i.test(id)||!/^[2-8]$/.test(hours)){status.textContent='Problem ou janela invalida.';return;}
    aoopPRBRequestPending=true;button.disabled=true;status.textContent='Registrando solicitacao...';
    var ga=new GlideAjax('AOOP_PRBAnalysisAjax');
    ga.addParam('sysparm_name','requestAnalysis');ga.addParam('sysparm_problem_id',id);ga.addParam('sysparm_before_hours',hours);
    // Callback assincrono: nunca getXMLWait(), gsftSubmit() ou polling bloqueante.
    ga.getXMLAnswer(function(answer){
        var response;try{response=JSON.parse(answer);}catch(e){response={ok:false,message:'Resposta indisponivel. Verifique as Work notes antes de tentar novamente.'};}
        if(!response.ok){status.textContent=response.message;button.disabled=false;aoopPRBRequestPending=false;return;}
        status.textContent=response.message;
        if(typeof g_form!=='undefined')g_form.addInfoMessage(response.message);
        modal.destroy();
    });
}
