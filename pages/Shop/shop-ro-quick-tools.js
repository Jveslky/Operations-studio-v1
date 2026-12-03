(function(){
'use strict';
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
let mounted=false;
function mount(){
 const bridge=window.shopRoQuickContext;if(!bridge||mounted)return;mounted=true;
 const ctx=bridge.context,client=window.trackRightSupabase,canEdit=['owner','admin','service_writer'].includes(ctx.role)&&window.trackRightCan('customers.write')&&window.trackRightCan('repair_orders.write');
 const trigger=node('button','Customer / vehicle','ro-contact-target');trigger.type='button';trigger.setAttribute('aria-haspopup','dialog');document.body.append(trigger);
 const dialog=node('dialog',null,'ro-quick-dialog');dialog.setAttribute('aria-label','Customer and vehicle details');document.body.append(dialog);
 trigger.onclick=async()=>{
  const order=bridge.order;dialog.replaceChildren();const title=node('h2','Customer & vehicle'),close=node('button','Close','ro-quick-close');close.type='button';close.onclick=()=>dialog.close();dialog.append(title,close);const status=node('p','Loading details…');status.setAttribute('role','status');dialog.append(status);dialog.showModal();
  try{
   const [c,u]=await Promise.all([client.from('Customers').select('id,name,contact_name,email,phone,updated_at').eq('shop_id',ctx.shopId).eq('id',order.customerId).maybeSingle(),client.from('customer_units').select('id,customer_id,name,year,make,model,serial,updated_at').eq('shop_id',ctx.shopId).eq('id',order.unitId).maybeSingle()]);
   if(c.error||u.error)throw c.error||u.error;if(!c.data||!u.data||u.data.customer_id!==c.data.id)throw Error('Linked customer or vehicle is unavailable.');
   status.textContent='Edits update the customer, vehicle record, and this RO’s display names. Issued invoices keep their snapshots.';
   const actions=node('div',null,'ro-contact-links');for(const [label,url] of [['Call',c.data.phone?'tel:'+c.data.phone:null],['Email',c.data.email?'mailto:'+c.data.email:null]])if(url){const a=node('a',label);a.href=url;actions.append(a);}dialog.append(actions);
   const form=node('form'),fields={};form.className='ro-contact-fields';
   for(const [section,rows,source] of [['Customer',[['name','Customer name',200],['contact_name','Contact name',200],['phone','Phone',100],['email','Email',254]],c.data],['Vehicle',[['name','Vehicle / unit name',300],['year','Year',10],['make','Make',100],['model','Model',100],['serial','VIN / serial',100]],u.data]]){
    const group=node('fieldset');group.append(node('legend',section));
    for(const [key,label,max]of rows){const wrap=node('label',label),input=node('input');input.value=source[key]||'';input.maxLength=max;input.required=key==='name';input.readOnly=!canEdit;if(key==='email')input.type='email';if(key==='phone')input.type='tel';if(key==='year')input.inputMode='numeric';if(key==='serial'){const vinRow=node('span',null,'ro-vin-copy'),copy=node('button','Copy VIN');copy.type='button';copy.disabled=!input.value.trim();copy.onclick=async()=>{try{await navigator.clipboard.writeText(input.value.trim());copy.textContent='Copied';}catch(_){input.focus();input.select();copy.textContent='Select & copy';}};input.addEventListener('input',()=>{copy.disabled=!input.value.trim();copy.textContent='Copy VIN';});vinRow.append(input,copy);wrap.append(vinRow);}else wrap.append(input);group.append(wrap);fields[section+'.'+key]=input;}form.append(group);
   }
   if(canEdit){const save=node('button','Save customer & vehicle','ro-quick-save');save.type='submit';form.append(save);form.onsubmit=async e=>{e.preventDefault();if(!form.reportValidity())return;Array.from(form.elements).forEach(x=>x.disabled=true);status.textContent='Saving…';try{
    const customer={},unit={};for(const [key,input]of Object.entries(fields)){const [section,name]=key.split('.');(section==='Customer'?customer:unit)[name]=input.value.trim();}
    const result=await client.rpc('update_shop_ro_contact',{p_ro:order.recordId,p_ro_updated:order.updatedAt,p_customer_updated:c.data.updated_at,p_unit_updated:u.data.updated_at,p_customer:customer,p_unit:unit});if(result.error)throw result.error;
    bridge.onSaved(result.data);status.textContent='Customer and vehicle saved. Other unsaved RO edits are still on this page.';save.hidden=true;for(const input of Object.values(fields))input.readOnly=true;
   }catch(error){status.textContent='Not saved: '+error.message;}finally{Array.from(form.elements).forEach(x=>x.disabled=false);}};}
   dialog.append(form);
  }catch(error){status.textContent='Could not load details: '+error.message;dialog.append(node('p',order.customer+' · '+order.unit));}
 };
 setupFees(bridge);
}
async function setupFees(bridge){
 const ctx=bridge.context,client=window.trackRightSupabase,section=document.querySelector('.estimate-fees-section');if(!section)return;
 const definitions=[['supplies','Shop supplies','estimate-shop-supplies'],['environmental','Environmental / disposal','estimate-environmental-fee'],['misc','Miscellaneous fee','estimate-other-charges'],['discount','Discount','estimate-discount']];
 let visible=definitions.map(d=>d[0]),settingsExist=false;const message=node('p','','ro-fee-preference-status');message.setAttribute('role','status');
 const apply=()=>{for(const [key,,id]of definitions){const input=document.getElementById(id),card=input?.closest('.estimate-fee-card');if(card)card.hidden=!visible.includes(key)&&!(Number(input.value)>0);}};
 try{const result=await client.from('shop_estimate_display_settings').select('visible_fees').eq('shop_id',ctx.shopId).maybeSingle();if(result.error)throw result.error;if(result.data){visible=result.data.visible_fees;settingsExist=true;}}catch(error){message.textContent='Fee display settings could not load; all fields are shown.';}
 for(const [,,id]of definitions)document.getElementById(id)?.addEventListener('input',apply);apply();
 if(!['owner','admin'].includes(ctx.role)){section.append(message);return;}
 const settings=node('details',null,'ro-fee-preferences');settings.append(node('summary','Choose fee fields for this shop'));
 settings.append(node('p','Hide fields your shop does not use. Existing amounts always stay visible and included in totals.'));
 const form=node('form'),checks=[];for(const [key,label]of definitions){const row=node('label'),check=node('input');check.type='checkbox';check.checked=visible.includes(key);row.append(check,node('span',label));form.append(row);checks.push([key,check]);}
 const save=node('button','Save display settings');save.type='submit';form.append(save,message);form.onsubmit=async e=>{e.preventDefault();save.disabled=true;const next=checks.filter(([,c])=>c.checked).map(([key])=>key);try{let result=settingsExist?await client.from('shop_estimate_display_settings').update({visible_fees:next}).eq('shop_id',ctx.shopId):await client.from('shop_estimate_display_settings').insert({shop_id:ctx.shopId,visible_fees:next});if(result.error?.code==='23505')result=await client.from('shop_estimate_display_settings').update({visible_fees:next}).eq('shop_id',ctx.shopId);if(result.error)throw result.error;settingsExist=true;visible=next;apply();message.textContent='Saved for this shop. Existing charges remain visible.';}catch(error){message.textContent='Could not save settings: '+error.message;}finally{save.disabled=false;}};
 settings.append(form);section.querySelector('.estimate-fees-heading').after(settings);
}
document.addEventListener('shop-ro-ready',mount);mount();
})();
