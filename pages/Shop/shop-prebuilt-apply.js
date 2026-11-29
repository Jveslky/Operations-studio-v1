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
    amount.textContent=`$${job.quote.total.toFixed(2)} before tax`;
    item.append(amount);
   }
   jobs.append(item);
  }
 }
 renderJobs();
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
 function addJob(template,q,extraParts,extraLabor,nonStockParts){
  if(q.laborHours>0&&Number(fields.rate.value||0)<=0)throw Error('Enter the estimate labor rate before adding itemized labor.');
  if(q.lines.some(l=>l.item_id)&&!stockEditor)throw Error('Stock editor unavailable. No job added.');
  if(order.estimatePrebuiltJobs.length>=100)throw Error('At most 100 prebuilt instances per estimate.');
  if(extraParts.length&&!stockEditor)throw Error('Stock editor unavailable. No job added.');
  const extraCharge=extraParts.reduce((sum,p)=>sum+Math.round(p.quantity*p.unit_price*100)/100,0);
  const oldParts=Number(fields.parts.value||0);
  // Existing line value is preserved when adding a second use of the same part.
  // Package billing is carried by the estimate totals, not charged twice here.
  const stockLines=q.lines.filter(l=>l.item_id).map(l=>({item_id:l.item_id,part_number:l.part_number,description:l.description,stock_unit:l.stock_unit,quantity:l.quantity,unit_price:0}));
  // The add-on charge is included in Parts Total even when it shares a stock line with the package.
  stockLines.push(...extraParts);
  if(stockEditor)stockEditor.addLines(stockLines);
  fields.parts.value=(oldParts+q.parts+extraCharge+nonStockParts.reduce((sum,p)=>sum+p.total,0)).toFixed(2);

  const summary=`${q.definition.name} (${q.definition.mode}): prebuilt labor $${q.labor.toFixed(2)}, prebuilt parts $${q.parts.toFixed(2)}, expected job time ${q.expectedHours} h.${q.definition.labor_basis==='fixed'?' Direct package pricing.':` Legacy hourly labor: ${q.laborHours} h × $${q.rate.toFixed(2)}.`} ${q.definition.labor_lines?.map(l=>`${l.description}: $${Number(l.charge).toFixed(2)} labor`).join('; ')||''} ${q.lines.map(l=>`${l.part_number||l.description}: ${l.quantity} ${l.stock_unit||'units'}, charge $${l.charge.toFixed(2)}`).join('; ')}`;
  fields.notes.value=[fields.notes.value,summary,
   ...extraParts.map(p=>`Add-on part: ${p.part_number} · ${p.quantity} ${p.stock_unit} · $${(p.quantity*p.unit_price).toFixed(2)}`),
   ...nonStockParts.map(p=>`Non-stock part: ${p.description} · $${p.total.toFixed(2)}`),
   extraLabor&&`Add-on labor: $${extraLabor.toFixed(2)}`].filter(Boolean).join('\n');
  order.estimatePrebuiltJobs.push({schema_version:2,instance_id:crypto.randomUUID(),template_id:template.id,template_version:template.version,added_at:new Date().toISOString(),definition:q.definition,quote:q,summary});
  Object.assign(order,{estimatePrebuiltLaborTotal:window.shopPrebuiltPricing.totals(order.estimatePrebuiltJobs).labor,estimatePrebuiltPartsTotal:window.shopPrebuiltPricing.totals(order.estimatePrebuiltJobs).parts});
  renderJobs();changed();status.textContent='Job added. Save the repair order to keep it.';
 }
 window.shopPrebuiltApply.openCurrent=async()=>{
  if(pickerOpen)return;
  pickerOpen=true;
  search.value='';select.replaceChildren();templates=[];
  const dialog=document.createElement('dialog');
  dialog.className='prebuilt-dialog ro-prebuilt-dialog';
  dialog.setAttribute('aria-label','Add prebuilt job');
  const heading=document.createElement('h2');heading.textContent='Add prebuilt job';
  const info=document.createElement('p');info.textContent=`Current repair order${order.customer?' · '+order.customer:''} · Prebuilt prices are set separately from the shop labor rate`;
  const note=document.createElement('p');note.setAttribute('role','status');note.textContent='Loading active jobs…';
  const actions=document.createElement('div');actions.className='prebuilt-actions';
  const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>dialog.close();
  const add=document.createElement('button');add.type='button';add.textContent='Add to estimate';add.disabled=true;
  const catalogLink=link.cloneNode(true);
  const categories=document.createElement('div');categories.className='ro-prebuilt-categories';
  categories.setAttribute('role','group');categories.setAttribute('aria-label','Pricing type');
  let mode='flat',loading=true,adding=false;
  const filter=()=>{renderOptions(add,note,mode);if(add.disabled){++previewSequence;quantityTemplate=null;quantityInputs=[];quantityArea.hidden=true;quantityArea.replaceChildren();}else renderQuantities();};
  const extras=document.createElement('fieldset');extras.hidden=true;
  const legend=document.createElement('legend');legend.textContent='Optional add-ons';extras.append(legend);
  const addonRows=[];
  const rowList=document.createElement('div');rowList.className='ro-addon-list';extras.append(rowList);
  function addonRow(type){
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
    const extras=extraValues(),q=withExtraLabor(window.shopPrebuiltPricing.quote(adjustedDefinition(quantityTemplate),Number(fields.rate.value||0)),extras);
    const extraParts=[];
    for(const part of extras.stockParts){
     quantityTotal.textContent='Checking add-on part prices…';const number=part.number;
     if(!stockPreviewCache.has(number))stockPreviewCache.set(number,getExtraPart(number,1).catch(e=>{stockPreviewCache.delete(number);throw e;}));
     extraParts.push({...await stockPreviewCache.get(number),quantity:part.quantity});
    }
    if(sequence!==previewSequence)return;
    const parts=Math.round((q.parts+extraParts.reduce((sum,p)=>sum+Math.round(p.quantity*p.unit_price*100)/100,0)+extras.nonStockParts.reduce((sum,p)=>sum+p.total,0))*100)/100,total=Math.round((q.labor+parts)*100)/100;
    quantityTotal.textContent=`Total to add: $${total.toFixed(2)} before tax · parts $${parts.toFixed(2)} · labor $${q.labor.toFixed(2)} · planned time ${q.expectedHours} h`;add.disabled=false;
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
    const {template,quote:baseQuote}=await quoteJob(id,adjustedDefinition);let quote=baseQuote;
    const extraValuesNow=extraValues(),extraLabor=extraValuesNow.extraLabor;quote=withExtraLabor(quote,extraValuesNow);
    const extraParts=[];for(const p of extraValuesNow.stockParts)extraParts.push(await getExtraPart(p.number,p.quantity));
    if(!dialog.open)return;
    addJob(template,quote,extraParts,extraLabor,extraValuesNow.nonStockParts);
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
   const loaded=await load();
   if(!dialog.open)return;
   templates=loaded;loading=false;
   filter();
   search.addEventListener('input',filter);
  }catch(e){note.textContent='Catalog unavailable: '+e.message;}
 };
 button.onclick=window.shopPrebuiltApply.openCurrent;
 window.dispatchEvent(new CustomEvent('longshift:prebuilt-ready'));
}};
})();
