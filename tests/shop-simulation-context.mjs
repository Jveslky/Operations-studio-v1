import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('../js/auth.js',import.meta.url),'utf8');
const shop='73e2a002-2026-4000-8000-000000001000',host='test-pilot-offline-candidate.long-shift-test.pages.dev';
async function run({hostname=host,search='',storage=new Map(),allowed=true}={}){
 const queries=[],redirects=[];let selected;
 const client={auth:{getSession:async()=>({data:{session:{user:{id:'fixture-owner',user_metadata:{}}}}}),onAuthStateChange(){}},from(table){const filters=[];const q={select(){return q},eq(k,v){filters.push(['eq',k,v]);return q},neq(k,v){filters.push(['neq',k,v]);return q},limit(){return q},async maybeSingle(){queries.push({table,filters});if(table==='platform_users')return {data:null};selected=filters.some(([op,k,v])=>op==='eq'&&k==='shop_id'&&v===shop);return {data:selected&&!allowed?null:{shop_id:selected?shop:'qa-shop',role:'owner',shops:{name:'Fixture'}}}}};return q;}};
 const window={trackRightSupabase:client,location:{hostname,search,pathname:'/pages/Shop/shop-dashboard',replace:v=>redirects.push(v)}};
 const document={body:{style:{}},documentElement:{dataset:{loginPath:'../../login.html'}},querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null};
 vm.runInNewContext(source,{window,document,URLSearchParams,console,sessionStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k),removeItem:k=>storage.delete(k)}});
 const ctx=await window.trackRightAuthReady;return {ctx,queries,redirects,storage};
}
const normal=await run();assert.equal(normal.ctx.shopId,'qa-shop');assert.ok(normal.queries[1].filters.some(x=>x[0]==='neq'&&x[2]===shop));
const sim=await run({search:'?shopSimulation=year'});assert.equal(sim.ctx.shopId,shop);assert.equal(sim.ctx.isSimulationShop,true);
assert.equal((await run({storage:sim.storage})).ctx.shopId,shop,'simulation selection survives navigation in the same tab');
assert.equal((await run({search:'?shopSimulation=off',storage:sim.storage})).ctx.shopId,'qa-shop','explicit exit returns to QA');
assert.equal((await run({hostname:'long-shift.pages.dev',search:'?shopSimulation=year'})).ctx.shopId,'qa-shop','Live never enters the Test simulation');
const denied=await run({search:'?shopSimulation=year',allowed:false});assert.equal(denied.ctx,null);assert.match(denied.redirects[0],/shopSimulation=off/);assert.equal(denied.storage.size,0,'missing membership cannot fall through into a fixture');
console.log('Simulation context: explicit entry, persistent navigation, explicit exit, normal shop exclusion, Live gating and missing membership denial passed.');
