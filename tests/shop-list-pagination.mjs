import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
for(const [file,exportName,number]of [['shop-repair-orders-data.js','trackRightRepairOrders','ro_number'],['shop-invoices-data.js','trackRightInvoices','invoice_number']]){
 const rows=Array.from({length:1002},(_,i)=>({id:`00000000-0000-0000-0000-${String(i).padStart(12,'0')}`,[number]:1002-i,shop_id:'shop-a',total:20,legacy_local_id:i===1001?'legacy-last':null}));let queries=[];
 const client={from(table){const filters=[],query={table,filters};queries.push(query);return{select(){return this},eq(k,v){filters.push([k,v]);return this},order(){return this},range(a,b){query.range=[a,b];return Promise.resolve({data:rows.filter(r=>filters.every(([k,v])=>String(r[k])===String(v))).slice(a,b+1)})},maybeSingle(){query.single=true;return Promise.resolve({data:rows.find(r=>filters.every(([k,v])=>String(r[k])===String(v)))||null})}};}};
 const window={trackRightSupabase:client,trackRightAuthReady:Promise.resolve({shopId:'shop-a',user:{id:'actor'}})};vm.runInNewContext(fs.readFileSync(new URL('../pages/Shop/'+file,import.meta.url),'utf8'),{window,console,localStorage:{},sessionStorage:{}});
 const adapter=window[exportName];assert.equal((await adapter.list()).length,1002);assert.equal(queries.length,3);assert.deepEqual(queries[2].range,[1000,1499]);queries=[];
 assert.equal((await adapter.get(1)).recordId,rows[1001].id);assert.equal(queries.length,1);assert.equal(queries[0].single,true);assert.ok(queries[0].filters.some(([k,v])=>k==='shop_id'&&v==='shop-a'));queries=[];
 assert.equal((await adapter.get(rows[1001].id)).id,'1');assert.equal(queries.length,1);assert.equal((await adapter.get('legacy-last')).id,'1');assert.equal(await adapter.get('unknown'),null);
}
console.log('RO/invoice reads: >1,000 records complete, detail lookup fetches one scoped row, UUID/number/legacy routing passed.');
