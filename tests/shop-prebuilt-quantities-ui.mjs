import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
function node(tag='div'){return {tagName:tag.toUpperCase(),children:[],value:'',events:{},attributes:{},append(...a){this.children.push(...a);for(const x of a)x.parentElement=this;if(this.tagName==='SELECT'&&a.length&&!this.value)this.value=a[0].value;},replaceChildren(){this.children=[];if(this.tagName==='SELECT')this.value=''},setAttribute(k,v){this.attributes[k]=v},before(n){this.previous=n},cloneNode(){return node(this.tagName)},focus(){},scrollIntoView(){},addEventListener(k,f){this.events[k]=f},removeEventListener(k){delete this.events[k]},showModal(){this.open=true},close(){this.open=false;this.events.close?.()},remove(){}};}
const body=node(),root=node(),fields=Object.fromEntries(['parts','hours','rate','notes'].map(k=>[k,node('input')]));fields.parts.value='0';fields.hours.value='1';fields.rate.value='150';
const template={id:'job',version:1,definition:{name:'Oil service',mode:'flat',labor_basis:'fixed',labor_charge:0,labor_lines:[],base_price:100,base_labor:50,base_parts:50,billable_hours:0,expected_hours:.5,labor_pricing:'included',lines:[{description:'Oil',part_number:'OIL',item_id:'oil',stock_unit:'quart',quantity:5,included_quantity:5,pricing:'included',unit_price:10,extra_price:10,allowance:0}]}};
let latest=template;const stock=[];let writes=0;
const client={from(){return {select(){return this},eq(){return this},order(){return this},limit:async()=>({data:[template]}),single:async()=>({data:latest})}},rpc:async(name)=>{assert.equal(name,'shop_inventory_directory');return {data:{rows:[{id:'oil',part_number:'OIL',description:'Oil',stock_unit:'quart',sale_price:999},{id:'fuel',part_number:'FUEL',description:'Fuel filter',stock_unit:'each',sale_price:25}]}}}};
const order={estimatePrebuiltJobs:[],prebuiltAllocationsAvailable:true},window={trackRightAuthReady:Promise.resolve({role:'owner',shopId:'shop'}),trackRightCan:()=>true,trackRightSupabase:client,dispatchEvent(){}};
const context={window,document:{body,createElement:node,getElementById:()=>root},structuredClone,crypto,CustomEvent:function(){}};
for(const f of ['shop-prebuilt-pricing.js','shop-prebuilt-apply.js'])vm.runInNewContext(fs.readFileSync(new URL('../pages/Shop/'+f,import.meta.url),'utf8'),context);
await window.shopPrebuiltApply.mount({order,stockEditor:{addLines:lines=>stock.push(...lines)},fields,changed(){writes++}});
await window.shopPrebuiltApply.openCurrent();let dialog=body.children.at(-1);const area=dialog.children[5],qty=area.children[2].children[0].children[0];
qty.value='-1';qty.events.input();assert.equal(dialog.children.at(-2).children[1].disabled,true);
qty.value='7';qty.events.input();assert.match(dialog.children[7].textContent,/\$120.00/);assert.match(dialog.children[7].textContent,/parts \$70.00.*labor \$50.00/);
await dialog.children.at(-2).children[1].onclick();assert.equal(stock[0].quantity,7);assert.equal(order.estimatePrebuiltJobs[0].quote.total,120);assert.equal(fields.parts.value,'70.00');assert.equal(fields.hours.value,'1');assert.equal(template.definition.lines[0].quantity,5);assert.equal(order.estimatePrebuiltJobs[0].definition.lines[0].unit_price,10,'inventory selling-price changes do not reprice the template');
await window.shopPrebuiltApply.openCurrent();dialog=body.children.at(-1);dialog.children[5].children[2].children[0].children[0].value='8';dialog.children.at(-2).children[0].onclick();assert.equal(stock.length,1);assert.equal(writes,1,'cancel has no effect');
await window.shopPrebuiltApply.openCurrent();dialog=body.children.at(-1);dialog.children[1].children[1].onclick();
const extras=dialog.children[6];extras.children[2].children[0].onclick();extras.children[2].children[1].onclick();extras.children[2].children[2].onclick();
const [stockRow,nonstockRow,laborRow]=extras.children[1].children;
stockRow.children[1].children[0].value='FUEL';stockRow.children[2].children[0].value='2';
nonstockRow.children[1].children[0].value='Seal';nonstockRow.children[2].children[0].value='12.50';
laborRow.children[1].children[0].value='Filter install';laborRow.children[2].children[0].value='5';laborRow.children[3].children[0].value='.1';
await extras.events.input();assert.match(dialog.children[7].textContent,/Total to add: \$167.50/);assert.match(dialog.children[7].textContent,/planned time 0.6 h/);
await dialog.children.at(-2).children[1].onclick();assert.equal(fields.parts.value,'182.50','70 existing parts +50 package parts +50 stocked add-on +12.50 non-stock');assert.equal(order.estimatePrebuiltJobs.at(-1).quote.labor,55);assert.equal(order.estimatePrebuiltJobs.at(-1).quote.expectedHours,.6);
// Multiple optional lines retain their descriptions and aggregate charges/time.
await window.shopPrebuiltApply.openCurrent();dialog=body.children.at(-1);dialog.children[1].children[1].onclick();
const multi=dialog.children[6];
for(let n=0;n<2;n++){
 multi.children[2].children[0].onclick();multi.children[2].children[1].onclick();multi.children[2].children[2].onclick();
 const [a,b,c]=multi.children[1].children.slice(n*3,n*3+3);
 a.children[1].children[0].value='FUEL';a.children[2].children[0].value='1';
 b.children[1].children[0].value='Seal '+n;b.children[2].children[0].value='2';
 c.children[1].children[0].value='Install '+n;c.children[2].children[0].value='5';c.children[3].children[0].value='.1';
}
await multi.events.input();assert.match(dialog.children[7].textContent,/Total to add: \$164.00.*planned time 0.7 h/);
await dialog.children.at(-2).children[1].onclick();assert.equal(order.estimatePrebuiltJobs.at(-1).quote.labor,60);assert.equal(order.estimatePrebuiltJobs.at(-1).definition.labor_lines[1].description,'Install 1');assert.match(fields.notes.value,/Seal 1/);
// Distinguish disabled pricing from an intentional zero price.
for(const enabled of [false,true]){template.definition.lines[0].charge_extra_units=enabled;template.definition.lines[0].extra_price=0;await window.shopPrebuiltApply.openCurrent();dialog=body.children.at(-1);assert.match(dialog.children[5].children[2].children[1].textContent,enabled?/No charge for additional units/:/Additional units included/);dialog.close();}
const beforeStale=stock.length;
await window.shopPrebuiltApply.openCurrent();dialog=body.children.at(-1);latest={...template,version:2};await dialog.children.at(-2).children[1].onclick();assert.equal(stock.length,beforeStale);assert.match(dialog.children.at(-3).textContent,/changed in the catalog/);dialog.close();
console.log('RO quantities: 5 included → 7 actual adds $20 parts, stocks 7, preserves base labor/template prices, rejects invalid/stale drafts, cancel, and final preview including stocked/non-stock/labor/time add-ons.');
