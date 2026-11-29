(function(){
'use strict';
const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
function field(host,label,value,type='text'){const l=el('label',label),i=el('input');i.type=type;i.value=value??'';if(type==='number'){i.min=0;i.step='0.001';}l.append(i);host.append(l);return i;}
async function edit(template,{shopId,rate,readOnly=false,catalog=[]}){
 const data=structuredClone(template.definition),dialog=el('dialog');dialog.className='prebuilt-dialog';
 dialog.append(el('h2',readOnly?'Review prebuilt job':template.version?'Edit prebuilt job':'Create prebuilt job'),el('p',readOnly?'Adjust quantities and parts for this estimate. Prices are before tax.':'Build a reusable package for your shop. Existing estimates keep their own copy.'));
 const form=el('form'),grid=el('div');grid.className='prebuilt-grid';form.append(grid);dialog.append(form);
 const section=el('h3','Job & pricing');section.className='prebuilt-section-title';form.prepend(section);
 const modes=el('div');modes.className='prebuilt-mode-switch';modes.setAttribute('role','group');modes.setAttribute('aria-label','Pricing mode');form.prepend(modes);
 const mode={value:data.mode},modeButtons=[];
 for(const [value,title] of [['flat','Flat'],['mixed','Mixed'],['itemized','Itemized']]){const button=el('button',title);button.type='button';button.onclick=()=>{mode.value=value;updateVisibility();invalidate();};modes.append(button);modeButtons.push({button,value});}
 const basePicker=el('div');basePicker.className='prebuilt-base-picker';const baseLabel=el('label','Start from an existing prebuilt'),baseSelect=el('select'),empty=el('option','Choose a base job');empty.value='';baseSelect.append(empty);
 for(const job of catalog){const option=el('option',job.definition.name);option.value=job.id;baseSelect.append(option);}baseLabel.append(baseSelect);const loadBase=el('button','Use base job');loadBase.type='button';basePicker.append(baseLabel,loadBase);modes.after(basePicker);
 let baseSnapshot=data.base_snapshot?structuredClone(data.base_snapshot):null,legacyHourly=data.labor_basis!=='fixed'&&(data.mode==='itemized'||data.labor_pricing==='hours');
 const baseNote=el('p');baseNote.className='prebuilt-base-note';basePicker.append(baseNote);
 const baseTime=copy=>copy.base_expected_hours??Math.max(0,Math.round((Number(copy.expected_hours??copy.labor_hours??0)-(copy.labor_lines||[]).reduce((sum,l)=>sum+Number(l.estimated_hours||0),0))*1000)/1000);
 const name=field(grid,'Job name',data.name);
 const base=field(grid,'Package price ($)',data.base_price,'number'),expected=field(grid,'Base estimated time (hours)',baseTime(data),'number');
 const modeHint=el('p');modeHint.className='prebuilt-mode-hint';form.append(modeHint);
 const allocation=el('section');allocation.className='prebuilt-allocation';allocation.setAttribute('role','status');form.append(allocation);
 const help=el('details'),helpTitle=el('summary','Pricing & time guidance');help.append(helpTitle,el('p','Estimated time is for planning. Flat and mixed packages use included parts selling values to calculate their parts portion; the remainder is labor. Itemized labor and mixed labor add-ons are direct dollar charges. The standard shop labor rate does not set prebuilt prices. No actual time worked is recorded here.'));help.className='prebuilt-pricing-help';form.append(help);
 const rows=el('div'),state=[],costs=new Map(),laborRows=el('div'),laborState=[];form.append(el('h3','Parts & labor'),rows,laborRows);
 function laborRow(value={description:'',charge:''}){
  const box=el('fieldset'),legend=el('legend','Labor');box.append(legend);laborRows.append(box);
  const description=field(box,'Labor description',value.description),charge=field(box,'Labor charge ($)',value.charge,'number'),time=field(box,'Additional time (hours)',value.estimated_hours??'','number'),remove=el('button','Remove labor');remove.type='button';box.append(remove);
  const entry={read:()=>({description:description.value.trim(),charge:charge.value,estimated_hours:time.value===''?0:time.value})};laborState.push(entry);remove.onclick=()=>{laborState.splice(laborState.indexOf(entry),1);box.remove();invalidate();};
 }
 function loadLabor(copy){laborState.length=0;laborRows.replaceChildren();if(copy.labor_lines?.length)copy.labor_lines.forEach(laborRow);else if(copy.labor_basis==='fixed'&&Number(copy.labor_charge)>0)laborRow({description:'Labor',charge:copy.labor_charge});else if(legacyHourly)laborRow({description:'Labor — enter intended fixed charge',charge:''});}
 loadLabor(data);
 function row(value){
  const l={...value},box=el('fieldset'),head=el('legend','Part / material');box.append(head);rows.append(box);
  const desc=field(box,'Description',l.description),qty=field(box,'Quantity',l.quantity,'number'),included=field(box,'Quantity included',l.included_quantity,'number');
  const label=el('label','Pricing rule'),pricing=el('select');for(const [v,t] of [['included','Included; extras charged separately'],['difference','Charge difference above unit allowance'],['itemized','Itemized (mixed / itemized mode)']]){const o=el('option',t);o.value=v;pricing.append(o);}pricing.value=l.pricing;label.append(pricing);box.append(label);
  const price=field(box,'Price per unit ($)',l.unit_price,'number'),allowance=field(box,'Included allowance / unit ($)',l.allowance,'number'),extra=field(box,'Additional unit price ($)',l.extra_price,'number');
  const extraLabel=el('label','Charge for additional units'),chargeExtra=el('input');chargeExtra.type='checkbox';chargeExtra.checked=l.charge_extra_units??Number(l.extra_price)>0;extraLabel.className='prebuilt-extra-toggle';extraLabel.append(chargeExtra);box.append(extraLabel);chargeExtra.onchange=()=>{entry.visibility();invalidate();};
  const costInput=field(box,'Estimated cost per unit ($)',l.estimated_unit_cost??'','number');costInput.step='0.0001';
  const identity=el('p',l.item_id?`Stocked: ${l.part_number} · ${l.stock_unit}`:'Non-stocked part / material');box.append(identity);
  const stockHelp=el('details'),stockSummary=el('summary','Find or change stocked part');stockHelp.className='prebuilt-stock-help';stockHelp.append(stockSummary);const stock=el('div');stock.className='prebuilt-stock-tools';stockHelp.append(stock);box.append(stockHelp);const search=field(stock,'Find / substitute stocked part','','search'),find=el('button','Search stock'),results=el('div');find.type='button';stock.append(find,results);results.className='prebuilt-stock-results';
  find.onclick=async()=>{find.disabled=true;results.replaceChildren();try{const r=await window.trackRightSupabase.rpc('shop_inventory_directory',{p_shop:shopId,p_search:search.value,p_filter:'active',p_page:0,p_size:25});if(r.error)throw r.error;
   for(const item of r.data.rows){const b=el('button',`${item.part_number} · ${item.description} · available ${item.available}`);b.type='button';b.onclick=()=>{Object.assign(l,{item_id:item.id,part_number:item.part_number,stock_unit:item.stock_unit});desc.value=item.description;price.value=item.sale_price;costs.set(item.id,item.last_unit_cost);identity.textContent=`Stocked: ${item.part_number} · ${item.stock_unit}`;results.replaceChildren();entry.visibility();invalidate();};results.append(b);}
  }catch(e){status.textContent=e.message;}finally{find.disabled=false;}};
  const unlink=el('button','Use as non-stocked'),remove=el('button','Remove part');unlink.type=remove.type='button';stock.append(unlink);box.append(remove);remove.className='prebuilt-remove-part';unlink.onclick=()=>{l.item_id=null;l.part_number='';l.stock_unit='each';identity.textContent='Non-stocked part / material';entry.visibility();invalidate();};
  const entry={box,visibility:()=>{const separate=mode.value==='itemized'||(mode.value==='mixed'&&pricing.value==='itemized'),difference=pricing.value==='difference';costInput.parentElement.hidden=!!l.item_id;qty.parentElement.hidden=!separate;included.parentElement.hidden=separate;label.hidden=mode.value!=='mixed';allowance.parentElement.hidden=separate||!difference;extraLabel.hidden=separate;extra.parentElement.hidden=separate||!chargeExtra.checked;},read:()=>{const separate=mode.value==='itemized'||(mode.value==='mixed'&&pricing.value==='itemized');return {...l,description:desc.value.trim(),quantity:separate?qty.value:included.value,included_quantity:included.value,pricing:mode.value==='itemized'?'itemized':pricing.value,unit_price:price.value,estimated_unit_cost:costInput.value===''?null:costInput.value,allowance:allowance.value,charge_extra_units:chargeExtra.checked,extra_price:chargeExtra.checked?extra.value:0};}};state.push(entry);entry.visibility();pricing.onchange=()=>{entry.visibility();invalidate();};remove.onclick=()=>{state.splice(state.indexOf(entry),1);box.remove();invalidate();};
 }
 data.lines.forEach(row);const add=el('button','Add part / material');add.className='prebuilt-add';add.type='button';add.onclick=()=>{row({description:'',quantity:1,included_quantity:mode.value==='flat'?1:0,pricing:mode.value==='flat'?'included':'itemized',unit_price:0,allowance:0,extra_price:0,item_id:null,stock_unit:'each'});invalidate();};const addLabor=el('button','Add labor');addLabor.type='button';addLabor.className='prebuilt-add';addLabor.onclick=()=>{laborRow();invalidate();};const addActions=el('div');addActions.className='prebuilt-actions';addActions.append(add,addLabor);form.append(addActions);
 const status=el('p');status.setAttribute('role','status');form.append(status);const actions=el('div');actions.className='prebuilt-actions prebuilt-editor-actions';const review=el('button','Calculate review'),accept=el('button',readOnly?'Add to estimate':'Save template'),cancel=el('button','Cancel');review.type=cancel.type='button';accept.type='submit';accept.disabled=true;actions.append(review,accept,cancel);form.append(actions);
 let approved=null;const raw=()=>({name:name.value.trim(),mode:mode.value,base_snapshot:mode.value==='mixed'?baseSnapshot:null,base_price:base.value,labor_basis:'fixed',labor_charge:mode.value==='flat'?0:Math.round(laborState.reduce((sum,e)=>sum+Number(e.read().charge),0)*100)/100,labor_lines:mode.value==='flat'?[]:laborState.map(e=>e.read()),labor_hours:0,billable_hours:0,base_expected_hours:expected.value,expected_hours:Math.round((Number(expected.value)+(mode.value==='flat'?0:laborState.reduce((sum,e)=>sum+Number(e.read().estimated_hours),0)))*1000)/1000,base_labor:0,base_parts:0,labor_pricing:'included',lines:state.map(e=>e.read())});
 const read=()=>window.shopPrebuiltPricing.allocatePackage(raw());
 function invalidate(){approved=null;accept.disabled=true;status.textContent='';updateAllocation();}
 const money=n=>Number(n).toLocaleString('en-US',{style:'currency',currency:'USD'});
 function metric(host,label,value){const line=el('div'),title=el('span',label),amount=el('strong',value);if(label==='Parts revenue')line.className='prebuilt-metric-parts';if(label==='Labor revenue')line.className='prebuilt-metric-labor';line.append(title,amount);host.append(line);}
 function updateAllocation(){
  allocation.hidden=false;allocation.replaceChildren();
  try{
   const d=read(),q=window.shopPrebuiltPricing.quote(d,0),hourly=false;
   const title=el('div',hourly?'Revenue preview · hourly labor added on the RO':'Revenue preview · before tax');title.className='prebuilt-revenue-title';allocation.append(title);
   const total=el('strong',`${money(q.total)}${hourly?` + ${q.laborHours} h × RO rate`:''}`);total.className='prebuilt-revenue-total';allocation.append(total);
   const bar=el('div');bar.className='prebuilt-revenue-bar';bar.setAttribute('aria-hidden','true');
   for(const [value,kind] of [[q.parts,'parts'],[q.labor,'labor']]){const segment=el('span');segment.className=kind;segment.style.width=`${q.total>0?value/q.total*100:0}%`;bar.append(segment);}allocation.append(bar);
   metric(allocation,'Parts revenue',money(q.parts));metric(allocation,'Labor revenue',`${money(q.labor)}${hourly?' + hourly labor':''}`);
   let cost=0,missing=0;for(const line of d.lines){const unit=line.item_id?costs.get(line.item_id):line.estimated_unit_cost;if(unit==null||unit===''||!Number.isFinite(Number(unit)))missing++;else cost+=Number(unit)*Number(line.quantity);}
   metric(allocation,'Estimated parts cost',missing?`Unavailable · ${missing} ${missing===1?'line':'lines'} missing cost`:money(cost));
   metric(allocation,'Revenue less parts cost',missing?'Unavailable':`${money(q.total-cost)}${hourly?' + hourly labor':''}`);
   metric(allocation,'Base estimated time',`${Number(d.base_expected_hours)} h`);metric(allocation,'Additional estimated time',`${Math.round((Number(d.expected_hours)-Number(d.base_expected_hours))*1000)/1000} h`);metric(allocation,'Total planned time',`${Number(d.expected_hours)} h`);
   metric(allocation,'Labor revenue / planned hour',Number(d.expected_hours)>0?`${money(q.labor/Number(d.expected_hours))}/h${hourly?' + hourly labor':''}`:'Set estimated time');
   allocation.append(el('small','Costs use latest recorded receipts or entered non-stock estimates. Excludes technician labor, overhead and taxes.'));
  }catch(e){allocation.append(el('p',e.message));}
 }
 async function refreshCosts(){
  const lines=state.map(e=>e.read());await Promise.all(lines.filter(l=>l.item_id&&l.part_number&&!costs.has(l.item_id)).map(async l=>{costs.set(l.item_id,null);try{const result=await window.trackRightSupabase.rpc('shop_inventory_directory',{p_shop:shopId,p_search:l.part_number,p_filter:'all',p_page:0,p_size:25});if(result.error)throw result.error;const item=result.data.rows.find(item=>item.id===l.item_id);if(item)costs.set(l.item_id,item.last_unit_cost);}catch{costs.delete(l.item_id);}}));
  if(dialog.open)updateAllocation();
 }
 loadBase.onclick=()=>{
  const job=catalog.find(j=>j.id===baseSelect.value);if(!job){status.textContent='Choose a base job first.';return;}
  if(state.length&&!window.confirm('Replace the current parts and pricing with a copy of this base job?'))return;
  const copy=structuredClone(job.definition);legacyHourly=copy.labor_basis!=='fixed'&&(copy.mode==='itemized'||copy.labor_pricing==='hours');if(copy.mode==='itemized'){copy.base_price=copy.base_parts=copy.base_labor=0;copy.labor_pricing='included';copy.lines=copy.lines.map(line=>({...line,pricing:'itemized'}));}baseSnapshot={name:copy.name,price:Number(copy.base_price),parts:Number(copy.base_parts||0),labor:Number(copy.base_labor||0)};
  base.value=copy.base_price;expected.value=baseTime(copy);loadLabor(copy);
  if(!name.value.trim())name.value=`${copy.name} + add-ons`;
  state.length=0;rows.replaceChildren();copy.lines.forEach(row);updateVisibility();invalidate();refreshCosts();
 };
 function updateVisibility(){
  const itemized=mode.value==='itemized';basePicker.hidden=mode.value==='flat';baseNote.textContent=baseSnapshot?`Copied from ${baseSnapshot.name}. This job is independent of the original.`:'Loads an independent copy of its parts, time and pricing.';base.readOnly=mode.value==='mixed'&&!!baseSnapshot;base.parentElement.hidden=itemized;laborRows.hidden=addLabor.hidden=mode.value==='flat';
  modeHint.textContent=({flat:'One package price. Estimated time is for planning only.',mixed:'A fixed base package plus separately priced parts and labor add-ons.',itemized:'Parts selling prices plus a direct labor charge. Estimated time does not change the price.'})[mode.value];
  if(legacyHourly&&mode.value!=='flat')modeHint.textContent+=' This older job used hourly labor. Enter its intended dollar charge before saving this revision.';
  for(const {button,value} of modeButtons)button.setAttribute('aria-pressed',String(mode.value===value));
  state.forEach(e=>e.visibility());updateAllocation();
 }
 form.oninput=invalidate;form.onchange=()=>{updateVisibility();invalidate();};
 updateVisibility();
 // Button-driven structural / stock changes also invalidate a prior review.
 form.addEventListener('click',e=>{if(e.target.tagName==='BUTTON'&&e.target!==review&&e.target!==accept){invalidate();}});
 review.onclick=()=>{try{approved=window.shopPrebuiltPricing.quote(read(),rate);status.textContent=!readOnly&&approved.laborHours>0?`Parts $${approved.parts.toFixed(2)} + included labor $${Number(approved.definition.base_labor).toFixed(2)} + ${approved.laborHours} billable hours at the RO labor rate. Final total is calculated on the RO. Estimated time: ${approved.expectedHours} h.`:`Labor $${approved.labor.toFixed(2)} + parts $${approved.parts.toFixed(2)} = $${approved.total.toFixed(2)} before tax. Estimated time: ${approved.expectedHours} h. ${approved.definition.labor_lines?.map(l=>`${l.description}: $${Number(l.charge).toFixed(2)} labor`).join('; ')||''} ${approved.lines.map(l=>`${l.description}: ${l.quantity} ${l.stock_unit||'units'}, $${l.charge.toFixed(2)} extra`).join('; ')}`;accept.disabled=false;}catch(e){approved=null;accept.disabled=true;status.textContent=e.message;}};
 document.body.append(dialog);dialog.showModal();refreshCosts();return new Promise(resolve=>{const done=value=>{dialog.close();dialog.remove();resolve(value);};cancel.onclick=()=>done(null);dialog.addEventListener('cancel',e=>{e.preventDefault();done(null);});form.onsubmit=e=>{e.preventDefault();if(approved)done(approved);};});
}
window.shopPrebuiltEditor={edit};
})();
