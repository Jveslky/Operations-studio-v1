(async function () {
    'use strict';
    const context = await window.trackRightAuthReady;
    if (!['platform_owner', 'platform_admin'].includes(context?.platformRole)) return;
    const panel = document.getElementById('pilot-feedback');
    if (!panel) return;
    panel.hidden = false;
    const el = id => document.getElementById(id);
    const form = el('feedback-filters');
    const kinds = {bug:'Something isn’t working',usability:'Usability issue',easier:'Would be easier if…',idea:'Idea or suggestion',general:'General feedback'};
    const pages = {dashboard:'Dashboard',schedule:'Schedule',customers:'Customers',repair_orders:'Repair orders',invoices:'Invoices',inventory:'Parts / inventory',receiving:'Receiving',prebuilt_jobs:'Prebuilt jobs',net_accounts:'NET accounts',accounts_payable:'Accounts payable',settings:'Settings',other:'Other'};
    const node = (tag, text, cls) => { const item=document.createElement(tag);if(text!=null)item.textContent=text;if(cls)item.className=cls;return item; };
    let offset=0, busy=false, total=0;
    let filters={p_status:'open',p_kind:null,p_page:null,p_severity:null};
    function setBusy(value) { busy=value;panel.querySelectorAll('button,select').forEach(control=>control.disabled=value);if(!value){el('feedback-previous').disabled=offset===0;el('feedback-next').disabled=offset+20>=total;} }
    function breakdown(id, rows, names) {
        const box=el(id);box.replaceChildren();
        for(const row of rows){const chip=node('span',null,'feedback-count');chip.append(node('span',names[row.label]||row.label||'Not specified'),node('strong',row.count));box.append(chip);}
        if(!rows.length)box.append(node('p','No submissions yet.'));
    }
    async function load() {
        if(busy)return;setBusy(true);el('feedback-owner-status').textContent='Loading feedback…';
        try {
            const result=await window.trackRightSupabase.rpc('platform_feedback_inbox',{...filters,p_offset:offset});
            if(result.error)throw result.error;
            const data=result.data;total=Number(data.total);
            if(offset>0 && offset>=total){offset=Math.max(0,Math.floor(Math.max(0,total-1)/20)*20);setBusy(false);return load();}
            const summary=el('feedback-summary');summary.replaceChildren();
            for(const [key,label]of [['total','All submissions'],['open','Open'],['urgent','Urgent and open'],['new','New']]){const card=node('div');card.append(node('strong',data.summary[key]),node('span',label));summary.append(card);}
            breakdown('feedback-types',data.by_type,kinds);breakdown('feedback-pages',data.by_page,pages);
            const select=el('feedback-page-filter'),chosen=filters.p_page||'';select.replaceChildren(new Option('All pages',''));
            for(const row of data.by_page)select.add(new Option(pages[row.label]||row.label||'Not specified',row.label));select.value=chosen;
            const list=el('feedback-owner-list');list.replaceChildren();
            for(const entry of data.rows){
                const article=node('article',null,'feedback-report feedback-severity-'+entry.severity);
                const heading=node('div',null,'feedback-report-heading');heading.append(node('strong',(entry.severity||'normal').toUpperCase()+' · '+(kinds[entry.kind]||entry.kind)),node('span',new Date(entry.created_at).toLocaleString()));
                article.append(heading,node('p',(entry.shop_name||'Shop')+' · '+(pages[entry.page]||entry.page||'Page not specified')+' · Reference '+entry.id.slice(0,8),'feedback-report-meta'),node('p',entry.message,'feedback-report-message'));
                const controls=node('div',null,'feedback-report-controls'),label=node('label','Review status'),status=node('select');
                for(const value of ['new','reviewing','planned','resolved'])status.add(new Option(value[0].toUpperCase()+value.slice(1),value));status.value=entry.status;label.append(status);
                const save=node('button','Save status','secondary-button');save.type='button';
                save.onclick=async()=>{if(busy)return;const next=status.value;setBusy(true);try{const r=await window.trackRightSupabase.rpc('triage_shop_product_feedback',{p_id:entry.id,p_status:next,p_expected_updated_at:entry.updated_at});if(r.error)throw r.error;setBusy(false);await load();}catch(error){el('feedback-owner-status').textContent='Could not update status: '+error.message;setBusy(false);}};
                controls.append(label,save);article.append(controls);list.append(article);
            }
            if(!data.rows.length)list.append(node('p','No feedback matches these filters.'));
            el('feedback-page-status').textContent=total?`${offset+1}–${Math.min(offset+20,total)} of ${total}`:'0 submissions';
            el('feedback-owner-status').textContent='Updated '+new Date().toLocaleTimeString()+'. Breakdown counts include all submissions; filters apply to the list below.';
        } catch(error) {
            el('feedback-owner-status').textContent='Could not refresh feedback: '+error.message+'. Any earlier results may be out of date.';
        } finally {setBusy(false);}
    }
    form.onsubmit=event=>{event.preventDefault();if(busy)return;const values=new FormData(form);filters={p_status:values.get('status')||null,p_kind:values.get('kind')||null,p_page:values.get('page')||null,p_severity:values.get('severity')||null};offset=0;load();};
    el('feedback-refresh').onclick=load;
    el('feedback-previous').onclick=()=>{if(!busy){offset=Math.max(0,offset-20);load();}};
    el('feedback-next').onclick=()=>{if(!busy){offset+=20;load();}};
    await load();
    // Refresh only while visible, and never interrupt a status edit.
    window.setInterval(()=>{if(!document.hidden&&!el('feedback-owner-list').contains(document.activeElement))load();},60000);
})();
