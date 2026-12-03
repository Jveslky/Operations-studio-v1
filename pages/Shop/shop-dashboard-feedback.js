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
  pendingPayload ||= {id:requestId,shop_id:ctx.shopId,submitted_by:ctx.user.id,kind:String(values.get('kind')),page:String(values.get('page')||'').trim(),message};
  if(pendingPayload.shop_id!==ctx.shopId||pendingPayload.submitted_by!==ctx.user.id)throw Error('The active shop changed. Reload before submitting.');
  const result=await window.trackRightSupabase.from('shop_product_feedback').insert(pendingPayload);
  if(result.error){
   // A retry after a lost response confirms the original receipt instead of creating another one.
   if(result.error.code!=='23505')throw result.error;
   const check=await window.trackRightSupabase.from('shop_product_feedback').select('id,message,kind,page').eq('shop_id',ctx.shopId).eq('submitted_by',ctx.user.id).eq('id',requestId).single();
   if(check.error||check.data.message!==pendingPayload.message||check.data.kind!==pendingPayload.kind||check.data.page!==pendingPayload.page)throw result.error;
  }
  status.textContent='Feedback saved. Thank you—your input helps shape Long Shift. Reference '+requestId.slice(0,8)+'.';form.reset();requestId=null;pendingPayload=null;
 }catch(error){status.className='is-error';status.textContent='Could not confirm your feedback was saved. Your text is still here; try again. '+(error.message||'');}
 finally{busy=false;Array.from(form.elements).forEach(control=>control.disabled=false);}
});
})();
