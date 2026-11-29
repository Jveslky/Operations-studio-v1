(function(){
'use strict';
const cents=n=>Math.round((n+Number.EPSILON)*100)/100;
function number(value,name,precision=2){const n=Number(value);if(value===''||value==null||!Number.isFinite(n)||n<0||n>9999999||Math.abs(n*10**precision-Math.round(n*10**precision))>.00001)throw Error(`Invalid ${name}.`);return n;}
function validate(input){
 const d=structuredClone(input);
 if(!d||!['flat','itemized','mixed'].includes(d.mode)||typeof d.name!=='string'||!d.name.trim()||d.name.length>150)throw Error('Name and pricing mode are required.');
 d.name=d.name.trim();d.base_price=number(d.base_price,'package price');d.expected_hours=number(d.expected_hours ?? d.labor_hours ?? 0,'expected job time',3);
 d.billable_hours=number(d.billable_hours ?? (d.mode==='itemized'?d.labor_hours:0) ?? 0,'billable hours',3);
 d.base_labor=number(d.base_labor ?? 0,'prebuilt labor allocation');d.base_parts=number(d.base_parts ?? 0,'prebuilt parts allocation');
 if(d.mode!=='itemized'&&cents(d.base_labor+d.base_parts)!==d.base_price)throw Error('Prebuilt labor and parts allocations must add up to the package price.');
 if('labor_basis' in d&&d.labor_basis!=='fixed')throw Error('Invalid prebuilt labor pricing.');
 if(d.labor_basis==='fixed'){
  d.labor_charge=number(d.labor_charge,'labor charge');
  if(d.labor_lines!=null){
   if(!Array.isArray(d.labor_lines)||d.labor_lines.length>50)throw Error('Use at most 50 labor lines.');
   let total=0;d.labor_lines=d.labor_lines.map(l=>{if(!l.description?.trim()||l.description.length>500)throw Error('Describe each labor line.');const charge=number(l.charge,'labor line charge');if(l.estimated_hours!=null)number(l.estimated_hours,'additional estimated time',3);total=cents(total+charge);return {...l,description:l.description.trim(),charge};});
   if(total!==d.labor_charge)throw Error('Labor lines do not match the labor charge.');
  }
 }
 if(d.base_expected_hours!=null)number(d.base_expected_hours,'base estimated time',3);
 d.labor_hours=d.billable_hours;
 if(!['included','hours'].includes(d.labor_pricing))throw Error('Choose labor pricing.');
 if(!Array.isArray(d.lines)||d.lines.length>50)throw Error('Use at most 50 parts.');
 d.lines=d.lines.map(l=>{
  if(!l.description?.trim()||l.description.length>500||!['included','difference','itemized'].includes(l.pricing))throw Error('Describe each part and choose its pricing.');
  const r={...l};for(const k of ['unit_price','allowance','extra_price'])r[k]=number(l[k],k);for(const k of ['quantity','included_quantity'])r[k]=number(l[k],k,3);
  if(r.estimated_unit_cost!=null)r.estimated_unit_cost=number(r.estimated_unit_cost,'estimated unit cost',4);
  if(!r.quantity)throw Error('Part quantity must be positive.');return r;
 });return d;
}
function quote(input,rate){
 const d=validate(input);rate=number(rate,'shop labor rate');
 const laborHours=d.labor_basis==='fixed'?0:d.mode==='itemized'||(d.mode==='mixed'&&d.labor_pricing==='hours')?d.billable_hours:0;
 const packagePrice=d.mode==='itemized'?0:d.base_price;
 const lines=d.lines.map(l=>{
  const included=Math.min(l.quantity,l.included_quantity),extra=Math.max(0,l.quantity-l.included_quantity);
  const price=d.mode==='itemized'||(d.mode==='mixed'&&l.pricing==='itemized')?l.quantity*l.unit_price:
   extra*l.extra_price+(l.pricing==='difference'?included*Math.max(0,l.unit_price-l.allowance):0);
  return {...l,charge:cents(price)};
 });
 const extras=cents(lines.reduce((s,l)=>s+l.charge,0));
 const labor=cents((d.mode==='itemized'?0:d.base_labor)+(d.labor_basis==='fixed'?d.labor_charge:laborHours*rate));
 const parts=cents((d.mode==='itemized'?0:d.base_parts)+extras);
 if(labor+parts>9999999)throw Error('Job price is too large.');
 return {definition:d,packagePrice,laborHours,expectedHours:d.expected_hours,rate,labor,parts,extras,lines,total:cents(labor+parts)};
}
// Builder-only calculation. Saved estimates retain their reviewed allocations.
function allocatePackage(input){
 const d=structuredClone(input);
 if(d.mode==='itemized')return {...d,base_price:0,base_labor:0,base_parts:0};
 const base=number(d.base_price,'package price');
 const parts=cents(d.lines.reduce((sum,l)=>{
  if(d.mode==='mixed'&&l.pricing==='itemized')return sum;
  const qty=Math.min(number(l.quantity,'part quantity',3),number(l.included_quantity,'included quantity',3));
  const price=number(l.pricing==='difference'?l.allowance:l.unit_price,'included part selling price');
  return sum+cents(qty*price);
 },0));
 if(parts>base)throw Error('Included parts exceed the package price. Increase the package price or adjust the included parts.');
 return {...d,base_parts:parts,base_labor:cents(base-parts)};
}
function totals(jobs=[]){return jobs.filter(j=>j.schema_version===2).reduce((s,j)=>({labor:cents(s.labor+j.quote.labor),parts:cents(s.parts+j.quote.parts),expectedHours:Math.round((s.expectedHours+j.quote.expectedHours)*1000)/1000}),{labor:0,parts:0,expectedHours:0});}
function revenue(fees={}){const prebuiltLabor=Number(fees.prebuiltLaborTotal||0),prebuiltParts=Number(fees.prebuiltPartsTotal||0),regularLabor=Number(fees.laborTotal||0),regularParts=cents(Number(fees.partsTotal||0)-prebuiltParts);return {regularLabor,prebuiltLabor,regularParts,prebuiltParts,totalLabor:cents(regularLabor+prebuiltLabor),totalParts:cents(regularParts+prebuiltParts)};}
window.shopPrebuiltPricing={validate,quote,allocatePackage,totals,revenue};
})();
