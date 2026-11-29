import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../js/shop-number-inputs.js',import.meta.url),'utf8');
const events=new Map(),options=new Map();
const document={activeElement:null,addEventListener(name,handler,settings){events.set(name,handler);options.set(name,settings);}};
vm.runInNewContext(source,{document});
function field(type='number',extra={}){return {type,value:'100.25',min:'0',max:'200',step:'0.01',required:true,disabled:false,readOnly:false,selected:0,matches(selector){return selector==='input[type="number"]'&&this.type==='number';},select(){this.selected++;},...extra};}
function event(name,target,extra={}){const e={target,prevented:false,preventDefault(){this.prevented=true;},...extra};events.get(name)(e);return e;}
const input=field(),before=JSON.stringify(input);
event('focusin',input);event('click',input);assert.equal(input.selected,2,'tab/focus and click select the current value');
const after={...input,selected:0};assert.equal(JSON.stringify(after),before,'selection does not alter values, type or native validation constraints');
document.activeElement=input;assert.equal(event('wheel',input,{deltaY:120}).prevented,true);assert.equal(event('wheel',input,{deltaY:0}).prevented,false);
document.activeElement=null;assert.equal(event('wheel',input,{deltaY:120}).prevented,false,'unfocused fields do not block page scrolling');
for(const key of ['ArrowUp','ArrowDown'])assert.equal(event('keydown',input,{key}).prevented,true);
for(const key of ['ArrowLeft','ArrowRight','Tab','Backspace','5','Enter'])assert.equal(event('keydown',input,{key}).prevented,false,key);
for(const other of [field('text'),field('date'),field('number',{readOnly:true}),field('number',{disabled:true}),{}]){
 event('focusin',other);event('click',other);assert.equal(other.selected||0,0);assert.equal(event('keydown',other,{key:'ArrowUp'}).prevented,false);
 document.activeElement=other;assert.equal(event('wheel',other,{deltaY:120}).prevented,false);
}
const laterDialogInput=field();event('focusin',laterDialogInput);assert.equal(laterDialogInput.selected,1,'dynamically created dialog fields are covered without rescanning');
assert.equal(options.get('wheel').passive,false);
const pages=new URL('../pages/Shop/',import.meta.url);
for(const name of fs.readdirSync(pages).filter(name=>name.endsWith('.html'))){
 const html=fs.readFileSync(new URL(name,pages),'utf8');
 if(html.includes('shop-appearance.js')){assert.match(html,/shop-number-inputs\.js\?v=1/,name);assert.match(html,/shop-number-inputs\.css\?v=1/,name);}
}
console.log('Shop numeric inputs: click/tab replacement, focused-wheel and arrow stepping prevention, normal editing/scrolling, dynamic dialogs, unchanged native constraints and active-page coverage passed.');
