function aoopOpenPRBAnalysis() {
    if(g_form.getTableName()!=='problem'||g_form.isNewRecord())return false;
    var modal=new GlideModal('aoop_prb_analysis_options',false,520);
    modal.setTitle('Create - INC and Alert Relationship Analysis');
    modal.setPreference('problem_id',g_form.getUniqueValue());
    modal.render();
    return false;
}
