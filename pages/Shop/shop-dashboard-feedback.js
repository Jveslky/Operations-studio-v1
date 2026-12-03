(function(){
'use strict';
const form=document.getElementById('shop-feedback-form'),status=document.getElementById('shop-feedback-status');if(!form)return;
let requestId=null,pendingPayload=null,busy=false;
form.addEventListener('input',()=>{if(!busy){requestId=null;pendingPayload=null;}});
form.addEventListener('submit',async event=>{
 event.preventDefault();if(busy||!form.reportValidity())return;
 const values=new FormData(form),message=String(values.get('message')||'').trim();
 if(message.length<10){status.textContent='Please add at least 10 characters of detail.';return;}
 busy=true;const button=form.querySelector('button[type=submit]');Array.from(form.elements).forEach(control=>control.disabled=true);status.className='';status.textContent='Saving feedback…';
 try{
  const ctx=await window.trackRightAuthReady;if(!ctx?.shopId)throw Error('Please sign in to your shop again.');
  requestId ||= crypto.randomUUID();
  pendingPayload ||= {id:requestId,shop_id:ctx.shopId,submitted_by:ctx.user.id,kind:String(values.get('kind')),severity:String(values.get('severity')||'normal'),page:String(values.get('page')||'').trim(),message};
  if(pendingPayload.shop_id!==ctx.shopId||pendingPayload.submitted_by!==ctx.user.id)throw Error('The active shop changed. Reload before submitting.');
  const result=await window.trackRightSupabase.from('shop_product_feedback').insert(pendingPayload);
  if(result.error){
   // A retry after a lost response confirms the original receipt instead of creating another one.
   if(result.error.code!=='23505')throw result.error;
   const check=await window.trackRightSupabase.from('shop_product_feedback').select('id,message,kind,page,severity').eq('shop_id',ctx.shopId).eq('submitted_by',ctx.user.id).eq('id',requestId).single();
   if(check.error||check.data.message!==pendingPayload.message||check.data.kind!==pendingPayload.kind||check.data.page!==pendingPayload.page||check.data.severity!==pendingPayload.severity)throw result.error;
  }
  status.textContent='Feedback saved. Thank you—your input helps shape Long Shift. Reference '+requestId.slice(0,8)+'.';form.reset();requestId=null;pendingPayload=null;
 }catch(error){status.className='is-error';status.textContent='Could not confirm your feedback was saved. Your text is still here; try again. '+(error.message||'');}
 finally{busy=false;Array.from(form.elements).forEach(control=>control.disabled=false);}
});
})();

(async function(){
const ctx=await window.trackRightAuthReady,button=document.getElementById('shop-feedback-inbox');if(!button||!ctx||(!ctx.platformRole&&!['owner','admin'].includes(ctx.role)))return;button.hidden=false;
const dialog=document.createElement('dialog');dialog.className='feedback-inbox';dialog.setAttribute('aria-label','Feedback inbox');document.body.append(dialog);let page=0;
async function render(){dialog.replaceChildren();const heading=document.createElement('h2');heading.textContent=ctx.platformRole?'Feedback inbox · all shops':'Feedback inbox · this shop';const close=document.createElement('button');close.textContent='Close';close.onclick=()=>dialog.close();dialog.append(heading,close);const status=document.createElement('p');status.setAttribute('role','status');status.textContent='Loading feedback…';dialog.append(status);
let query=window.trackRightSupabase.from('shop_product_feedback').select('id,shop_id,kind,page,message,severity,status,created_at').order('created_at',{ascending:false}).order('id').range(page*20,page*20+20);if(!ctx.platformRole)query=query.eq('shop_id',ctx.shopId);
const result=await query;if(result.error){status.textContent='Could not load feedback: '+result.error.message;return;}status.textContent=result.data.length?'Saved submissions · newest first':'No feedback submitted yet.';
for(const entry of result.data.slice(0,20)){const row=document.createElement('article'),meta=document.createElement('small'),body=document.createElement('p');meta.textContent=new Date(entry.created_at).toLocaleString()+' · '+({easier:'Would be easier if…',usability:'Usability issue',bug:'Bug',idea:'Idea',general:'General'}[entry.kind]||entry.kind)+' · '+entry.severity+' · '+entry.status+' · '+entry.id.slice(0,8)+(ctx.platformRole?' · Shop '+entry.shop_id.slice(0,8):'')+(entry.page?' · '+entry.page:'');body.textContent=entry.message;row.append(meta,body);dialog.append(row);}
for(const [label,step,disabled]of [['Previous',-1,page===0],['Next',1,result.data.length<=20]]){const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.onclick=()=>{page+=step;render();};dialog.append(b);}}
button.onclick=()=>{page=0;dialog.showModal();render();};
})();
