(function(){
'use strict';
const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
function field(host,label,value,type='text'){const l=el('label',label),i=el('input');i.type=type;i.value=value??'';if(type==='number'){i.min=0;i.step='0.001';}l.append(i);host.append(l);return i;}
async function edit(template,{shopId,rate,readOnly=false}){
 const data=structuredClone(template.definition),dialog=el('dialog');dialog.className='prebuilt-dialog';
 dialog.append(el('h2',readOnly?'Review prebuilt job':template.version?'Edit prebuilt job':'Create prebuilt job'),el('p',readOnly?'Adjust quantities and parts for this estimate. Prices are before tax.':'Build a reusable package for your shop. Existing estimates keep their own copy.'));
 const form=el('form'),grid=el('div');grid.className='prebuilt-grid';form.append(grid);dialog.append(form);
 const section=el('h3','Job & pricing');section.className='prebuilt-section-title';form.prepend(section);
 const modes=el('div');modes.className='prebuilt-mode-switch';modes.setAttribute('role','group');modes.setAttribute('aria-label','Pricing mode');form.prepend(modes);
 const mode={value:data.mode},modeButtons=[];
 for(const [value,title] of [['flat','Flat'],['mixed','Mixed'],['itemized','Itemized']]){const button=el('button',title);button.type='button';button.onclick=()=>{mode.value=value;updateVisibility();invalidate();};modes.append(button);modeButtons.push({button,value});}
 const name=field(grid,'Job name',data.name);
 const base=field(grid,'Package price ($)',data.base_price,'number'),expected=field(grid,'Estimated labor time (hours)',data.expected_hours ?? data.labor_hours ?? 0,'number'),hours=field(grid,'Billable labor time (hours)',data.billable_hours ?? (data.mode==='itemized'?data.labor_hours:0) ?? 0,'number');
 const laborLabel=el('label','Additional labor'),labor=el('select');for(const [v,t] of [['included','None — included in package'],['hours','Add billable hours × RO labor rate']]){const o=el('option',t);o.value=v;labor.append(o);}labor.value=data.labor_pricing;laborLabel.append(labor);grid.append(laborLabel);
 const modeHint=el('p');modeHint.className='prebuilt-mode-hint';form.append(modeHint);
 const allocation=el('p');allocation.className='prebuilt-allocation';allocation.setAttribute('role','status');form.append(allocation);
 const help=el('details'),helpTitle=el('summary','Pricing & time guidance');help.append(helpTitle,el('p','Estimated time is for planning. Flat and mixed packages use included parts selling values to calculate their parts portion; the remainder is labor. Itemized jobs and mixed labor add-ons use the RO labor rate. No actual time worked is recorded here.'));help.className='prebuilt-pricing-help';form.append(help);
 const rows=el('div'),state=[];form.append(el('h3','Parts & materials'),rows);
 function row(value){
  const l={...value},box=el('fieldset'),head=el('legend','Part / material');box.append(head);rows.append(box);
  const desc=field(box,'Description',l.description),qty=field(box,'Actual quantity',l.quantity,'number'),included=field(box,'Quantity included in package',l.included_quantity,'number');
  const label=el('label','Pricing rule'),pricing=el('select');for(const [v,t] of [['included','Included; extras charged separately'],['difference','Charge difference above unit allowance'],['itemized','Itemized (mixed / itemized mode)']]){const o=el('option',t);o.value=v;pricing.append(o);}pricing.value=l.pricing;label.append(pricing);box.append(label);
  const price=field(box,'Selling price / unit ($)',l.unit_price,'number'),allowance=field(box,'Included allowance / unit ($)',l.allowance,'number'),extra=field(box,'Extra unit price ($)',l.extra_price,'number');
  const identity=el('p',l.item_id?`Stocked: ${l.part_number} · ${l.stock_unit}`:'Non-stocked part / material');box.append(identity);
  const stock=el('div');stock.className='prebuilt-stock-tools';box.append(stock);const search=field(stock,'Find / substitute stocked part','','search'),find=el('button','Search stock'),results=el('div');find.type='button';stock.append(find,results);results.className='prebuilt-stock-results';
  find.onclick=async()=>{find.disabled=true;results.replaceChildren();try{const r=await window.trackRightSupabase.rpc('shop_inventory_directory',{p_shop:shopId,p_search:search.value,p_filter:'active',p_page:0,p_size:25});if(r.error)throw r.error;
   for(const item of r.data.rows){const b=el('button',`${item.part_number} · ${item.description} · available ${item.available}`);b.type='button';b.onclick=()=>{Object.assign(l,{item_id:item.id,part_number:item.part_number,stock_unit:item.stock_unit});desc.value=item.description;price.value=item.sale_price;identity.textContent=`Stocked: ${item.part_number} · ${item.stock_unit}`;results.replaceChildren();};results.append(b);}
  }catch(e){status.textContent=e.message;}finally{find.disabled=false;}};
  const unlink=el('button','Use as non-stocked'),remove=el('button','Remove part');unlink.type=remove.type='button';stock.append(unlink,remove);unlink.onclick=()=>{l.item_id=null;l.part_number='';l.stock_unit='each';identity.textContent='Non-stocked part / material';};
  const entry={box,visibility:()=>{const itemized=mode.value==='itemized',difference=pricing.value==='difference';included.parentElement.hidden=itemized;label.hidden=mode.value!=='mixed';allowance.parentElement.hidden=itemized||!difference;extra.parentElement.hidden=itemized||pricing.value==='itemized';},read:()=>({...l,description:desc.value.trim(),quantity:qty.value,included_quantity:included.value,pricing:mode.value==='itemized'?'itemized':pricing.value,unit_price:price.value,allowance:allowance.value,extra_price:extra.value})};state.push(entry);entry.visibility();pricing.onchange=()=>{entry.visibility();invalidate();};remove.onclick=()=>{state.splice(state.indexOf(entry),1);box.remove();invalidate();};
 }
 data.lines.forEach(row);const add=el('button','Add part / material');add.className='prebuilt-add';add.type='button';add.onclick=()=>{row({description:'',quantity:1,included_quantity:1,pricing:'included',unit_price:0,allowance:0,extra_price:0,item_id:null,stock_unit:'each'});invalidate();};form.append(add);
 const status=el('p');status.setAttribute('role','status');form.append(status);const actions=el('div');actions.className='prebuilt-actions prebuilt-editor-actions';const review=el('button','Calculate review'),accept=el('button',readOnly?'Add to estimate':'Save template'),cancel=el('button','Cancel');review.type=cancel.type='button';accept.type='submit';accept.disabled=true;actions.append(review,accept,cancel);form.append(actions);
 let approved=null;const raw=()=>({name:name.value.trim(),mode:mode.value,base_price:base.value,labor_hours:hours.value,billable_hours:hours.value,expected_hours:expected.value,base_labor:0,base_parts:0,labor_pricing:labor.value,lines:state.map(e=>e.read())});
 const read=()=>window.shopPrebuiltPricing.allocatePackage(raw());
 function invalidate(){approved=null;accept.disabled=true;status.textContent='';updateAllocation();}
 function updateAllocation(){
  if(mode.value==='itemized'){allocation.hidden=true;return;}allocation.hidden=false;
  try{const d=read();allocation.textContent=`Package split: $${Number(d.base_parts).toFixed(2)} parts + $${Number(d.base_labor).toFixed(2)} labor = $${Number(d.base_price).toFixed(2)} before tax. Add-ons are priced separately.`;}
  catch(e){allocation.textContent=e.message;}
 }
 function updateVisibility(){
  const itemized=mode.value==='itemized';base.parentElement.hidden=itemized;laborLabel.hidden=mode.value!=='mixed';
  // Flat hours describe the included work; they never add an hourly charge.
  hours.parentElement.hidden=mode.value==='mixed'&&labor.value!=='hours';
  modeHint.textContent=({flat:'One package price. Billable time describes included labor and does not add a charge.',mixed:'A base package with optional part charges and additional hourly labor.',itemized:'Parts at selling price plus billable hours × the RO labor rate. The final total is calculated on the RO.'})[mode.value];
  for(const {button,value} of modeButtons)button.setAttribute('aria-pressed',String(mode.value===value));
  state.forEach(e=>e.visibility());updateAllocation();
 }
 form.oninput=invalidate;form.onchange=()=>{updateVisibility();invalidate();};
 updateVisibility();
 // Button-driven structural / stock changes also invalidate a prior review.
 form.addEventListener('click',e=>{if(e.target.tagName==='BUTTON'&&e.target!==review&&e.target!==accept){invalidate();}});
 review.onclick=()=>{try{approved=window.shopPrebuiltPricing.quote(read(),rate);status.textContent=!readOnly&&approved.laborHours>0?`Parts $${approved.parts.toFixed(2)} + included labor $${Number(approved.definition.base_labor).toFixed(2)} + ${approved.laborHours} billable hours at the RO labor rate. Final total is calculated on the RO. Estimated time: ${approved.expectedHours} h.`:`Labor $${approved.labor.toFixed(2)} + parts $${approved.parts.toFixed(2)} = $${approved.total.toFixed(2)} before tax. Estimated time: ${approved.expectedHours} h. ${approved.lines.map(l=>`${l.description}: ${l.quantity} ${l.stock_unit||'units'}, $${l.charge.toFixed(2)} extra`).join('; ')}`;accept.disabled=false;}catch(e){approved=null;accept.disabled=true;status.textContent=e.message;}};
 document.body.append(dialog);dialog.showModal();return new Promise(resolve=>{const done=value=>{dialog.close();dialog.remove();resolve(value);};cancel.onclick=()=>done(null);dialog.addEventListener('cancel',e=>{e.preventDefault();done(null);});form.onsubmit=e=>{e.preventDefault();if(approved)done(approved);};});
}
window.shopPrebuiltEditor={edit};
})();
