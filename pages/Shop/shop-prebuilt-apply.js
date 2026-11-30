(function(){
'use strict';
window.shopPrebuiltApply={async mount({order,stockEditor,fields,changed}){
 const context=await window.trackRightAuthReady;if(!window.trackRightCan('repair_orders.write')||!['owner','admin','service_writer'].includes(context.role))return;
 const host=document.getElementById('stocked-estimate-parts');if(!host)return;
 const section=document.createElement('section');section.className='detail-card ro-prebuilt-picker';const title=document.createElement('h3');title.textContent='Prebuilt jobs';const link=document.createElement('a');link.href='prebuilt-jobs.html';link.target='_blank';link.rel='noopener';link.textContent='Open Prebuilt Jobs';const select=document.createElement('select');select.setAttribute('aria-label','Choose prebuilt job');const button=document.createElement('button');button.type='button';button.className='primary-btn';button.textContent='Add prebuilt job';const status=document.createElement('p');status.setAttribute('role','status');const allocation=document.createElement('p');allocation.id='prebuilt-allocation-summary';const controls=document.createElement('div');controls.className='ro-prebuilt-controls';
 const search=document.createElement('input');search.type='search';search.placeholder='Find a prebuilt job';search.setAttribute('aria-label','Find a prebuilt job');
 const jobs=document.createElement('ul');jobs.className='ro-prebuilt-jobs';
 controls.append(button);section.append(title,link,controls,status,jobs,allocation);host.before(section);
 let templates=[],pickerOpen=false;
 if(order.estimatePrebuiltJobs===undefined||!order.prebuiltAllocationsAvailable){status.textContent='Prebuilt migration is required before adding jobs.';button.disabled=true;return;}
 function renderJobs(){
  jobs.replaceChildren();
  for(const job of order.estimatePrebuiltJobs){
   const item=document.createElement('li');
   const name=document.createElement('strong');
   name.textContent=job.definition?.name||job.quote?.definition?.name||'Prebuilt job';
   item.append(name);
   if(Number.isFinite(job.quote?.total)){
    const amount=document.createElement('span');
    amount.textContent=`$${(job.application?money(Number(job.quote.labor)+partValue(job)):job.quote.total).toFixed(2)} before tax`;
    item.append(amount);
   }
   if(job.schema_version===2){
    for(const [label,action] of [['Edit',()=>openPicker(job)],['Remove',()=>removeJob(job)]]){
     const control=document.createElement('button');control.type='button';control.className='ro-prebuilt-action '+(label==='Edit'?'ro-prebuilt-edit':'ro-prebuilt-remove');control.textContent=label;control.setAttribute('aria-label',label+' '+name.textContent);control.onclick=action;item.append(control);
    }
   }
   jobs.append(item);
  }
 }
 async function load(){const r=await window.trackRightSupabase.from('shop_prebuilt_jobs').select('*').eq('shop_id',context.shopId).eq('archived',false).order('updated_at',{ascending:false}).limit(200);if(r.error)throw r.error;return r.data||[];}
 function renderOptions(add,note,mode){
  const selected=select.value;
  const query=search.value.trim().toLowerCase();
  const matches=templates.filter(t=>(mode==='mixed'||t.definition.mode===mode)&&t.definition.name.toLowerCase().includes(query));
  select.replaceChildren();
  for(const template of matches){
   const option=document.createElement('option');option.value=template.id;
   option.textContent=`${template.definition.name} · ${template.definition.mode}`;
   select.append(option);
  }
  if(matches.some(template=>template.id===selected))select.value=selected;
  add.disabled=!matches.length;
  note.textContent=matches.length?'':templates.length?'No matching jobs in this category.':'No active jobs. Add one in the catalog.';
 }
 async function quoteJob(templateId,adjust){
  const latest=await window.trackRightSupabase.from('shop_prebuilt_jobs').select('*').eq('id',templateId).eq('shop_id',context.shopId).single();if(latest.error)throw latest.error;if(latest.data.archived)throw Error('Template is archived. Refresh the page.');
  const template=structuredClone(latest.data);if(adjust)template.definition=adjust(template);
  for(const l of template.definition.lines){if(!l.item_id)continue;const r=await window.trackRightSupabase.rpc('shop_inventory_directory',{p_shop:context.shopId,p_search:l.part_number||'',p_filter:'active',p_page:0,p_size:25});if(r.error)throw r.error;const item=r.data.rows.find(i=>i.id===l.item_id);if(!item)throw Error('A stocked part is unavailable. Update the template first.');Object.assign(l,{description:item.description,part_number:item.part_number,stock_unit:item.stock_unit});}
  const quote=window.shopPrebuiltPricing.quote(template.definition,Number(fields.rate.value||0));
  return {template,quote};
 }
 const money=n=>Math.round(n*100)/100;
 function contributions(job){return [...(job.quote?.lines||job.definition?.lines||[]).filter(l=>l.item_id).map(l=>({...l,unit_price:0})),...(job.application?.extra_parts||[])];}
 function partValue(job){return Number(job.quote.parts)+(job.application?.extra_parts||[]).reduce((n,p)=>n+money(p.quantity*p.unit_price),0)+(job.application?.non_stock_parts||[]).reduce((n,p)=>n+p.total,0);}
 function detachNotes(job){const block=job.application?.notes_block||job.summary;if(!block)return;const i=fields.notes.value.indexOf(block);if(i>=0&&!job.application){const tail=fields.notes.value.slice(i+block.length).split('\n');let cursor=1;while(cursor<tail.length&&/^(Add-on part:|Non-stock part:|Add-on labor:)/.test(tail[cursor])){if(tail[cursor].startsWith('Add-on labor:'))tail.splice(cursor,1);else cursor++;}fields.notes.value=fields.notes.value.slice(0,i+block.length)+tail.join('\n');}if(i>=0)fields.notes.value=(fields.notes.value.slice(0,i)+fields.notes.value.slice(i+block.length)).replace(/\n{3,}/g,'\n\n').trim();}
 renderJobs();
 function updateTotals(){Object.assign(order,{estimatePrebuiltLaborTotal:window.shopPrebuiltPricing.totals(order.estimatePrebuiltJobs).labor,estimatePrebuiltPartsTotal:window.shopPrebuiltPricing.totals(order.estimatePrebuiltJobs).parts});renderJobs();changed();}
 function removeJob(job){
  if(pickerOpen)return;
  if(!window.confirm('Remove '+job.definition.name+' from this estimate?'+(!job.application||job.application.unlinked_legacy_addons?' Earlier standalone add-ons remain as regular estimate entries.':'')))return;
  try{
   const old=Number(fields.parts.value||0),next=money(old-partValue(job));if(next<0)throw Error('Parts total was changed separately. Review it before removing the package.');
   const stock=contributions(job);if(stock.length&&!stockEditor?.replaceContributions)throw Error('Stock editor unavailable. No package removed.');
   if(stock.length)stockEditor.replaceContributions(stock,[]);
   fields.parts.value=next.toFixed(2);detachNotes(job);order.estimatePrebuiltJobs.splice(order.estimatePrebuiltJobs.indexOf(job),1);updateTotals();status.textContent='Package removed. Save the repair order to keep this change.';
  }catch(e){status.textContent=e.message;}
 }
 function addJob(template,q,extraParts,extraLabor,nonStockParts,editingJob,application){
  if(q.laborHours>0&&Number(fields.rate.value||0)<=0)throw Error('Enter the estimate labor rate before adding itemized labor.');
  if(q.lines.some(l=>l.item_id)&&!stockEditor)throw Error('Stock editor unavailable. No job added.');
  if(!editingJob&&order.estimatePrebuiltJobs.length>=100)throw Error('At most 100 prebuilt instances per estimate.');
  if(extraParts.length&&!stockEditor)throw Error('Stock editor unavailable. No job added.');
  const extraCharge=extraParts.reduce((sum,p)=>sum+Math.round(p.quantity*p.unit_price*100)/100,0);
  const oldParts=Number(fields.parts.value||0);
  // Existing line value is preserved when adding a second use of the same part.
  // Package billing is carried by the estimate totals, not charged twice here.
  const stockLines=q.lines.filter(l=>l.item_id).map(l=>({item_id:l.item_id,part_number:l.part_number,description:l.description,stock_unit:l.stock_unit,quantity:l.quantity,unit_price:0}));
  // The add-on charge is included in Parts Total even when it shares a stock line with the package.
  stockLines.push(...extraParts);
  const previousParts=editingJob?partValue(editingJob):0;
  if(oldParts-previousParts<-.001)throw Error('Parts total was changed separately. Review it before editing the package.');
  if(editingJob){if((stockLines.length||contributions(editingJob).length)&&!stockEditor?.replaceContributions)throw Error('Stock editor unavailable. No package changed.');if(stockEditor)stockEditor.replaceContributions(contributions(editingJob),stockLines);detachNotes(editingJob);}
  else if(stockEditor)stockEditor.addLines(stockLines);
  fields.parts.value=(oldParts-previousParts+q.parts+extraCharge+nonStockParts.reduce((sum,p)=>sum+p.total,0)).toFixed(2);

  const summary=`${q.definition.name} (${q.definition.mode}): prebuilt labor $${q.labor.toFixed(2)}, prebuilt parts $${q.parts.toFixed(2)}, expected job time ${q.expectedHours} h.${q.definition.labor_basis==='fixed'?' Direct package pricing.':` Legacy hourly labor: ${q.laborHours} h × $${q.rate.toFixed(2)}.`} ${q.definition.labor_lines?.map(l=>`${l.description}: $${Number(l.charge).toFixed(2)} labor`).join('; ')||''} ${q.lines.map(l=>`${l.part_number||l.description}: ${l.quantity} ${l.stock_unit||'units'}, charge $${l.charge.toFixed(2)}`).join('; ')}`;
  const notesBlock=[summary,
   ...extraParts.map(p=>`Add-on part: ${p.part_number} · ${p.quantity} ${p.stock_unit} · $${(p.quantity*p.unit_price).toFixed(2)}`),
   ...nonStockParts.map(p=>`Non-stock part: ${p.description} · $${p.total.toFixed(2)}`),
   extraLabor&&`Add-on labor: $${extraLabor.toFixed(2)}`].filter(Boolean).join('\n');
  fields.notes.value=[fields.notes.value,notesBlock].filter(Boolean).join('\n');
  const instance={schema_version:2,instance_id:editingJob?.instance_id||crypto.randomUUID(),template_id:template.id,template_version:template.version,added_at:editingJob?.added_at||new Date().toISOString(),definition:q.definition,quote:q,summary,application:{...application,unlinked_legacy_addons:!!editingJob&&(!editingJob.application||!!editingJob.application.unlinked_legacy_addons),extra_parts:extraParts,non_stock_parts:nonStockParts,notes_block:notesBlock}};
  if(editingJob)order.estimatePrebuiltJobs.splice(order.estimatePrebuiltJobs.indexOf(editingJob),1,instance);else order.estimatePrebuiltJobs.push(instance);
  Object.assign(order,{estimatePrebuiltLaborTotal:window.shopPrebuiltPricing.totals(order.estimatePrebuiltJobs).labor,estimatePrebuiltPartsTotal:window.shopPrebuiltPricing.totals(order.estimatePrebuiltJobs).parts});
  renderJobs();changed();status.textContent=editingJob?'Package updated. Save the repair order to keep this change.':'Job added. Save the repair order to keep it.';
 }
 async function openPicker(editingJob=null){
  if(pickerOpen)return;
  pickerOpen=true;
  search.value='';select.replaceChildren();templates=[];
  const dialog=document.createElement('dialog');
  dialog.className='prebuilt-dialog ro-prebuilt-dialog';
  dialog.setAttribute('aria-label',editingJob?'Edit applied prebuilt job':'Add prebuilt job');
  const heading=document.createElement('h2');heading.textContent=editingJob?'Edit applied prebuilt job':'Add prebuilt job';
  const info=document.createElement('p');info.textContent=`Current repair order${order.customer?' · '+order.customer:''} · Prebuilt prices are set separately from the shop labor rate`;
  const note=document.createElement('p');note.setAttribute('role','status');note.textContent='Loading active jobs…';
  const actions=document.createElement('div');actions.className='prebuilt-actions';
  const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>dialog.close();
  const add=document.createElement('button');add.type='button';add.textContent=editingJob?'Update package':'Add to estimate';add.disabled=true;
  const catalogLink=link.cloneNode(true);
  const categories=document.createElement('div');categories.className='ro-prebuilt-categories';
  categories.setAttribute('role','group');categories.setAttribute('aria-label','Pricing type');
  let mode=editingJob?'mixed':'flat',loading=true,adding=false;
  const filter=()=>{renderOptions(add,note,mode);if(add.disabled){++previewSequence;quantityTemplate=null;quantityInputs=[];quantityArea.hidden=true;quantityArea.replaceChildren();}else renderQuantities();};
  const extras=document.createElement('fieldset');extras.hidden=true;
  const legend=document.createElement('legend');legend.textContent='Optional add-ons';extras.append(legend);
  const addonRows=[];
  const rowList=document.createElement('div');rowList.className='ro-addon-list';extras.append(rowList);
  function addonRow(type,values={}){
   if(addonRows.length>=30){note.textContent='Use at most 30 optional add-on lines.';return;}
   const box=document.createElement('fieldset');box.className='ro-addon-row';
   const caption=document.createElement('legend');caption.textContent={stock:'Stocked part',nonstock:'Non-stock part',labor:'Additional labor'}[type];box.append(caption);
   const inputs={};
   function field(key,labelText,inputType='text',value=''){
    const label=document.createElement('label');label.textContent=labelText;const input=document.createElement('input');input.type=inputType;input.value=value;
    if(inputType==='number'){input.min='0';input.step=key==='quantity'||key==='time'?'0.001':'0.01';}
    else input.maxLength=150;
    label.append(input);box.append(label);inputs[key]=input;
   }
   if(type==='stock'){field('number','Stocked part number');field('quantity','Part quantity','number','1');}
   if(type==='nonstock'){field('description','Non-stock part number or description');field('total','Non-stock part total','number');}
   if(type==='labor'){field('description','Labor description');field('charge','Labor charge ($)','number');field('time','Additional estimated time (hours)','number');}
   const remove=document.createElement('button');remove.type='button';remove.textContent='Remove '+caption.textContent.toLowerCase();
   for(const [key,value] of Object.entries(values))if(inputs[key])inputs[key].value=String(value);
   const row={type,box,inputs};addonRows.push(row);rowList.append(box);box.append(remove);
   remove.onclick=()=>{addonRows.splice(addonRows.indexOf(row),1);box.remove();previewQuantities();};
   previewQuantities();
  }
  const addonActions=document.createElement('div');addonActions.className='prebuilt-actions';extras.append(addonActions);
  for(const [type,text] of [['stock','Add stocked part'],['nonstock','Add non-stock part'],['labor','Add labor']]){
   const button=document.createElement('button');button.type='button';button.textContent=text;button.onclick=()=>addonRow(type);addonActions.append(button);
  }
  async function getExtraPart(number,count){
   if(!number)return null;
   if(!Number.isFinite(count)||count<=0||count>9999999||Math.abs(count*1000-Math.round(count*1000))>0.00001)throw Error('Enter a positive part quantity with up to three decimals.');
   const result=await window.trackRightSupabase.rpc('shop_inventory_directory',{p_shop:context.shopId,p_search:number,p_filter:'active',p_page:0,p_size:25});
   if(result.error)throw result.error;
   const item=result.data.rows.find(row=>row.part_number.toLowerCase()===number.toLowerCase());
   if(!item)throw Error('Enter an exact active stocked part number.');
   return {item_id:item.id,part_number:item.part_number,description:item.description,stock_unit:item.stock_unit,quantity:count,unit_price:Number(item.sale_price)};
  }
  const categoryButtons=['flat','mixed'].map(value=>{
   const category=document.createElement('button');category.type='button';
   category.textContent=value[0].toUpperCase()+value.slice(1);
   category.onclick=()=>selectCategory(value);
   categories.append(category);
   return [value,category];
  });
  function selectCategory(value){
   mode=value;extras.hidden=mode!=='mixed';
   for(const [key,category] of categoryButtons)category.setAttribute('aria-pressed',String(key===mode));
   catalogLink.href='prebuilt-jobs.html?mode='+mode;
   catalogLink.textContent='Build a '+mode+' job in Prebuilt Jobs';
   if(!loading)filter();
  }
  const quantityArea=document.createElement('section');quantityArea.className='ro-prebuilt-quantities';
  let quantityTemplate=null,quantityInputs=[];
  function adjustedDefinition(template){
   if(quantityTemplate&&template.id===quantityTemplate.id&&template.version!==quantityTemplate.version)throw Error('This job changed in the catalog. Close and reopen the picker before adding it.');
   const definition=structuredClone(template.definition);
   if(quantityTemplate&&template.id===quantityTemplate.id)quantityInputs.forEach((input,index)=>{definition.lines[index].quantity=input.value;});
   return definition;
  }
  let previewSequence=0;const stockPreviewCache=new Map();
  if(editingJob)for(const part of editingJob.application?.extra_parts||[])stockPreviewCache.set(part.part_number,Promise.resolve(part));
  function extraValues(){
   const result={extraLabor:0,extraTime:0,nonStockParts:[],stockParts:[],laborLines:[]};
   if(mode!=='mixed')return result;
   function numeric(input,name,precision){
    const value=input.value,n=Number(value);
    if(value===''||!Number.isFinite(n)||n<0||n>9999999||Math.abs(n*10**precision-Math.round(n*10**precision))>.00001)throw Error('Enter a valid '+name+'.');return n;
   }
   for(const {type,inputs:i} of addonRows){
    if(type==='stock'){
     if(!i.number.value.trim())throw Error('Enter an exact active stocked part number.');
     const quantity=numeric(i.quantity,'part quantity',3);if(!quantity)throw Error('Part quantity must be positive.');
     result.stockParts.push({number:i.number.value.trim(),quantity});
    }else{
     const description=i.description.value.trim();if(!description)throw Error(type==='labor'?'Describe each additional labor line.':'Describe each non-stock part.');
     if(type==='nonstock')result.nonStockParts.push({description,total:numeric(i.total,'non-stock part total',2)});
     else {const charge=numeric(i.charge,'labor charge',2),estimated_hours=i.time.value===''?0:numeric(i.time,'additional estimated time',3);result.laborLines.push({description,charge,estimated_hours});result.extraLabor+=charge;result.extraTime+=estimated_hours;}
    }
   }
   result.extraLabor=Math.round(result.extraLabor*100)/100;result.extraTime=Math.round(result.extraTime*1000)/1000;return result;
  }
  function withExtraLabor(quote,{extraLabor,extraTime,laborLines}){
   if(!laborLines.length)return quote;
   const d={...quote.definition,mode:quote.definition.mode==='flat'?'mixed':quote.definition.mode,labor_basis:'fixed',labor_charge:Math.round((quote.labor-(quote.definition.mode==='itemized'?0:Number(quote.definition.base_labor))+extraLabor)*100)/100,billable_hours:0,labor_hours:0,expected_hours:Math.round((Number(quote.definition.expected_hours)+extraTime)*1000)/1000};
   d.labor_lines=[...(quote.definition.labor_lines||[{description:'Included add-on labor',charge:quote.labor-(quote.definition.mode==='itemized'?0:Number(quote.definition.base_labor))}]),...laborLines];
   return window.shopPrebuiltPricing.quote(d,0);
  }
  async function previewQuantities(){
   const sequence=++previewSequence;if(!quantityTemplate)return;add.disabled=true;
   try{
    const extras=extraValues(),q=withExtraLabor(window.shopPrebuiltPricing.quote(adjustedDefinition(quantityTemplate),Number(editingJob?editingJob.quote.rate||0:fields.rate.value||0)),extras);
    const extraParts=[];
    for(const part of extras.stockParts){
     quantityTotal.textContent='Checking add-on part prices…';const number=part.number;
     if(!stockPreviewCache.has(number))stockPreviewCache.set(number,getExtraPart(number,1).catch(e=>{stockPreviewCache.delete(number);throw e;}));
     extraParts.push({...await stockPreviewCache.get(number),quantity:part.quantity});
    }
    if(sequence!==previewSequence)return;
    const parts=Math.round((q.parts+extraParts.reduce((sum,p)=>sum+Math.round(p.quantity*p.unit_price*100)/100,0)+extras.nonStockParts.reduce((sum,p)=>sum+p.total,0))*100)/100,total=Math.round((q.labor+parts)*100)/100;
    quantityTotal.textContent=`${editingJob?'Package total':'Total to add'}: $${total.toFixed(2)} before tax · parts $${parts.toFixed(2)} · labor $${q.labor.toFixed(2)} · planned time ${q.expectedHours} h`;add.disabled=false;
   }catch(e){if(sequence===previewSequence){quantityTotal.textContent=e.message;add.disabled=true;}}
  }
  const quantityTotal=document.createElement('p');quantityTotal.className='ro-prebuilt-total';quantityTotal.setAttribute('role','status');
  function renderQuantities(){
   const previous=quantityTemplate?{id:quantityTemplate.id,version:quantityTemplate.version,values:quantityInputs.map(input=>input.value)}:null;quantityArea.replaceChildren();quantityInputs=[];quantityTemplate=templates.find(t=>t.id===select.value)||null;
   quantityArea.hidden=!quantityTemplate;if(!quantityTemplate){++previewSequence;return;}
   const title=document.createElement('h3');title.textContent='Parts for this repair order';quantityArea.append(title);
   const guidance=document.createElement('p');guidance.textContent='Enter actual quantities. Included units stay in the package; additional units use the saved price.';quantityArea.append(guidance);
   quantityTemplate.definition.lines.forEach((line,index)=>{
    const row=document.createElement('div');row.className='ro-prebuilt-quantity-line';const label=document.createElement('label');label.textContent=line.part_number?`${line.part_number} · ${line.description}`:line.description;
    const input=document.createElement('input');input.type='number';input.min='0.001';input.step='0.001';input.value=previous?.id===quantityTemplate.id&&previous.version===quantityTemplate.version?previous.values[index]:line.quantity;input.setAttribute('aria-label',`Actual quantity: ${line.description} (${index+1})`);label.append(input);row.append(label);
    const rule=document.createElement('small');rule.textContent=quantityTemplate.definition.mode==='itemized'||(quantityTemplate.definition.mode==='mixed'&&line.pricing==='itemized')?`$${Number(line.unit_price).toFixed(2)} per ${line.stock_unit||'unit'}`:`${line.included_quantity} included · ${!(line.charge_extra_units??Number(line.extra_price)>0)?'Additional units included':Number(line.extra_price)===0?'No charge for additional units':`$${Number(line.extra_price).toFixed(2)} per additional ${line.stock_unit||'unit'}`}`;
    row.append(rule);quantityArea.append(row);quantityInputs.push(input);input.addEventListener('input',previewQuantities);
   });previewQuantities();
  }
  select.onchange=renderQuantities;extras.addEventListener('input',previewQuantities);
  selectCategory(mode);
  actions.append(cancel,add);dialog.append(heading,categories,info,search,select,quantityArea,extras,quantityTotal,note,actions,catalogLink);
  document.body.append(dialog);
  dialog.addEventListener('close',()=>{
   pickerOpen=false;search.removeEventListener('input',filter);dialog.remove();
  },{once:true});
  add.onclick=async()=>{
   if(add.disabled||adding||!dialog.open||!select.value)return;
   adding=true;
   const id=select.value;
   add.disabled=search.disabled=select.disabled=extras.disabled=true;quantityInputs.forEach(input=>input.disabled=true);
   for(const [,category] of categoryButtons)category.disabled=true;
   note.textContent='Checking pricing and stocked parts…';
   try{
    const result=editingJob?{template:{...quantityTemplate,definition:adjustedDefinition(quantityTemplate)},quote:window.shopPrebuiltPricing.quote(adjustedDefinition(quantityTemplate),Number(editingJob.quote.rate||0))}:await quoteJob(id,adjustedDefinition);const {template,quote:baseQuote}=result;let quote=baseQuote;
    const extraValuesNow=extraValues(),extraLabor=extraValuesNow.extraLabor;quote=withExtraLabor(quote,extraValuesNow);
    const extraParts=[];for(const p of extraValuesNow.stockParts)extraParts.push(editingJob&&stockPreviewCache.has(p.number)?{...await stockPreviewCache.get(p.number),quantity:p.quantity}:await getExtraPart(p.number,p.quantity));
    if(!dialog.open)return;
    addJob(template,quote,extraParts,extraLabor,extraValuesNow.nonStockParts,editingJob,{base_definition:structuredClone(template.definition),labor_lines:extraValuesNow.laborLines});
    dialog.close();section.scrollIntoView({block:'nearest'});
   }catch(e){if(dialog.open)note.textContent=e.message;}
   finally{
    adding=false;
    if(dialog.open){
     add.disabled=search.disabled=select.disabled=extras.disabled=false;quantityInputs.forEach(input=>input.disabled=false);
     for(const [,category] of categoryButtons)category.disabled=false;
    }
   }
  };
  dialog.showModal();
  search.focus();
  try{
   let loaded;
   if(editingJob){
    const d=structuredClone(editingJob.application?.base_definition||editingJob.definition);
    let labor=[...(editingJob.application?.labor_lines||[])];
    if(d.labor_basis==='fixed'){
     const baseLabor=d.labor_lines||[{description:'Additional labor',charge:d.labor_charge,estimated_hours:0}];
     labor=[...baseLabor,...labor];
     d.expected_hours=Math.round(Math.max(0,Number(d.expected_hours)-baseLabor.reduce((n,l)=>n+Number(l.estimated_hours||0),0))*1000)/1000;d.labor_charge=0;d.labor_lines=[];
    }
    loaded=[{id:editingJob.template_id||editingJob.instance_id,version:editingJob.template_version,definition:d}];
    categories.hidden=search.hidden=select.hidden=catalogLink.hidden=true;
    // Set the saved selection before rendering; catalog edits never replace this copy.
    templates=loaded;select.value=loaded[0].id;loading=false;filter();
    for(const p of editingJob.application?.extra_parts||[])addonRow('stock',{number:p.part_number,quantity:p.quantity});
    for(const p of editingJob.application?.non_stock_parts||[])addonRow('nonstock',{description:p.description,total:p.total});
    for(const l of labor)addonRow('labor',{description:l.description,charge:l.charge,time:l.estimated_hours||0});
    if(!editingJob.application||editingJob.application.unlinked_legacy_addons)note.textContent='Editing this saved package. Earlier standalone part add-ons remain regular estimate entries.';
    previewQuantities();return;
   }
   loaded=await load();
   if(!dialog.open)return;
   templates=loaded;loading=false;
   filter();
   search.addEventListener('input',filter);
  }catch(e){note.textContent='Catalog unavailable: '+e.message;}
 };
 window.shopPrebuiltApply.openCurrent=()=>openPicker();
 button.onclick=window.shopPrebuiltApply.openCurrent;
 window.dispatchEvent(new CustomEvent('longshift:prebuilt-ready'));
}};
})();
