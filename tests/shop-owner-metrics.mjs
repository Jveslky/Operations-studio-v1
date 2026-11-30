import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import {PGlite} from '@electric-sql/pglite';
const window={};vm.runInNewContext(fs.readFileSync(new URL('../pages/Shop/shop-owner-metrics.js',import.meta.url),'utf8'),{window});const model=window.shopOwnerMetricsModel;
const rows=[{day:'2026-11-01',sales:100,invoices:1},{day:'2026-11-02',sales:900,invoices:3}];assert.equal(model.aggregate(rows,'month')[0].average,250,'weighted average, not average of daily averages');assert.equal(model.aggregate([{day:'2026-11-01'}])[0].average,null);assert.equal(model.aggregate(rows,'week').length,2,'Monday-start weeks');assert.deepEqual(Array.from(model.indexed([0,20,40,null])),[0,100,200,null]);assert.deepEqual(Array.from(model.indexed([0,0])),[null,null]);assert.deepEqual(Array.from(model.indexed([-20,-40])),[100,200]);assert.equal(model.aggregate([{day:'2026-11-01',labor:null},{day:'2026-11-02',labor:15}],'month')[0].labor,null,'unknown revenue stays unknown');
assert.deepEqual(Array.from(model.axisTicks(0,10.5,'count')),[0,5,10,15]);assert.ok(model.axisTicks(-11.3,33.8,'$').every(n=>n%10===0));assert.equal(model.dateLabel('2026-11-09'),'Nov 9');assert.equal(model.dateLabel('2025-04'),'Apr 2025');assert.equal(model.hasChartValues([{values:[0,null,0]}]),false);assert.equal(model.hasChartValues([{values:[0,-2]}]),true);
const db=new PGlite(),A='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',U='11111111-1111-1111-1111-111111111111';
await db.exec(`create role authenticated;create role anon;create schema auth;create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.user',true),'')::uuid$$;
create table memberships(shop_id uuid,user_id uuid,role text);create function has_shop_role(s uuid,roles text[]) returns boolean language sql stable as $$select exists(select 1 from memberships where shop_id=s and user_id=auth.uid() and role=any(roles))$$;
create table shops(id uuid,timezone text);insert into shops values('${A}','America/New_York'),('${B}','UTC');insert into memberships values('${A}','${U}','owner');
create table shop_invoices(id integer,shop_id uuid,status text,created_at timestamptz,sent_at timestamptz,fee_snapshot jsonb,subtotal numeric,total numeric,tax_amount numeric,customer_id text,customer_name text,due_date date,balance_due numeric);
create table shop_invoice_payments(shop_id uuid,payment_date date,amount numeric,method text);
create table shop_repair_orders(shop_id uuid,created_at timestamptz,status text,archived boolean);
create table shop_accounts_payable(shop_id uuid,invoice_date date,created_at timestamptz,total numeric,status text,vendor text,due_date date);
create table shop_inventory_items(id uuid,shop_id uuid,archived boolean,reorder_point numeric);create function shop_stock_counts(uuid,uuid) returns table(on_hand numeric,on_hold numeric,available numeric) language sql as $$select 0::numeric,0::numeric,0::numeric$$;
create table shop_inventory_receipts(shop_id uuid,recorded_at timestamptz);
create table shop_inventory_movements(shop_id uuid,recorded_at timestamptz,kind text,quantity numeric,unit_cost numeric,item_id uuid);
create table shop_inspections(shop_id uuid,status text,completed_at timestamptz);
create table shop_estimate_approvals(shop_id uuid,recorded_at timestamptz);
select set_config('test.user','${U}',false);`);
const sql=fs.readFileSync(new URL('../supabase/shop-owner-metrics.sql',import.meta.url),'utf8');await db.exec(sql);await db.exec(sql);
const fees={laborTotal:50,prebuiltLaborTotal:20,partsTotal:40,prebuiltPartsTotal:10,laborHours:.5,supplements:[{labor_hours:.1,labor_rate:100,parts_total:5}],prebuiltJobs:[{definition:{name:'Oil package'},quote:{expectedHours:.75}}]};
await db.query("insert into shop_invoices values(1,$1,'Sent','2026-11-01T03:30:00Z',null,$2,120,127.2,7.2,'c','Customer','2026-10-01',77.2)",[A,JSON.stringify(fees)]);
await db.query("insert into shop_invoices values(2,$1,'Draft','2026-11-01',null,$2,999,999,0,'c','Customer',null,999)",[A,JSON.stringify(fees)]);
await db.query("insert into shop_invoices values(3,$1,'Paid','2026-11-01',null,$2,9999,9999,0,'b','Foreign',null,0)",[B,JSON.stringify(fees)]);
await db.exec(`insert into shop_invoice_payments values('${A}','2026-10-31',60,'cash'),('${A}','2026-10-31',-10,'cash'),('${B}','2026-10-31',9999,'cash');insert into shop_repair_orders values('${A}','2026-11-01T03:30Z','Waiting Parts',false),('${A}',now(),'Complete',false),('${B}',now(),'Open',false);`);
const get=async(shop=A,start='2026-10-31',end='2026-11-01')=>(await db.query('select shop_owner_metrics($1,$2,$3) result',[shop,start,end])).rows[0].result;
await db.exec('set role authenticated');const data=await get();assert.equal(data.daily.length,2);const d=data.daily[0];assert.equal(d.sales,120);assert.equal(d.billed,127.2);assert.equal(d.labor,80);assert.equal(d.parts,45);assert.equal(d.adjustments,-5);assert.equal(d.collections,50);assert.equal(d.new_ros,1);assert.equal(d.planned_hours,.75);assert.equal(d.billed_hours,.6);assert.equal(data.quality.invoice_date_fallbacks,1);assert.equal(data.balances.receivable,77.2);assert.equal(data.balances.draft_invoices,1);assert.equal(data.workload.length,1);assert.equal(data.customers.length,1);
await assert.rejects(get(B),/Owner access/);await assert.rejects(get(A,'2020-01-01','2026-01-01'),/731 days/);await assert.rejects(get(A,'2026-11-02','2026-11-01'),/731 days/);
await db.exec(`reset role;update memberships set role='service_writer';set role authenticated;`);await assert.rejects(get(),/Owner access/);await db.exec(`reset role;select set_config('test.user','',false);set role authenticated;`);await assert.rejects(get(),/Owner access/);
const acl=(await db.query("select has_function_privilege('anon','shop_owner_metrics(uuid,date,date)','EXECUTE') allowed")).rows[0];assert.equal(acl.allowed,false);
// Optional review fixture: local database only. Export aggregates, never shop transaction records.
if(process.env.OWNER_METRICS_SIMULATION){
 const C='cccccccc-cccc-cccc-cccc-cccccccccccc';
 await db.exec(`reset role;select set_config('test.user','${U}',false);insert into shops values('${C}','America/New_York');insert into memberships values('${C}','${U}','owner');`);
 // Freeze current snapshots to the end of the simulated year in this isolated database.
 await db.exec(sql.replaceAll('now()',"timestamptz '2025-12-31 23:00:00Z'"));
 await db.exec(`
 create temporary table simulated_jobs as
 select n, date '2025-01-01'+((n*73+n/7)%365)::int as day,
 round(((65+(n*37)%680)*(1+0.15*sin(n::numeric)))::numeric,2) labor,
 round(((20+(n*53)%560)*(1+0.2*cos(n::numeric)))::numeric,2) parts,
 case when n%9=0 then -15 else 5 end::numeric adjustment,
 ('Customer '||lpad((n%48+1)::text,2,'0')) customer,
 (array['Oil change','Brake service','Tire service','Inspection package'])[n%4+1] package
 from generate_series(1,1000)n;
 insert into shop_repair_orders select '${C}',day+time '14:00',case when n>975 then (array['Open','Waiting Parts','In Progress'])[n%3+1] else 'Complete' end,false from simulated_jobs;
 insert into shop_invoices
 select n+10000,'${C}',case when n%13=0 then 'Sent' else 'Paid' end,day+time '14:00',day+time '19:00',
 jsonb_build_object('laborTotal',labor,'partsTotal',parts,'laborHours',round(labor/120,2),'prebuiltLaborTotal',0,'prebuiltJobs',case when n%3=0 then jsonb_build_array(jsonb_build_object('definition',jsonb_build_object('name',package),'quote',jsonb_build_object('expectedHours',0.75))) else '[]'::jsonb end),
 labor+parts+adjustment,round((labor+parts+adjustment)*1.06,2),round((labor+parts+adjustment)*.06,2),customer,customer,day+30,
 case when n%13=0 then round((labor+parts+adjustment)*1.06,2) else 0 end from simulated_jobs;
 insert into shop_invoice_payments select '${C}',least(day+(n%6)::int,date '2025-12-31'),round((labor+parts+adjustment)*1.06,2),'cash' from simulated_jobs where n%13<>0;
 insert into shop_accounts_payable select '${C}',day,day+time '14:00',round(parts*.62,2),case when n%17=0 then 'Open' else 'Paid' end,(array['Northside Parts Supply','Fleet Parts Warehouse','Regional Tire Distributors','Local Auto Wholesale'])[n%4+1],day+30 from simulated_jobs where n%2=0;
 insert into shop_inventory_receipts select '${C}',day+time '14:00' from simulated_jobs where n%2=0;
 insert into shop_inventory_movements select '${C}',day+time '14:00','receipt',2,round(parts*.31,2),md5((n%120)::text)::uuid from simulated_jobs where n%2=0;
 insert into shop_inventory_items select md5(n::text)::uuid,'${C}',false,case when n%5=0 then 3 else -1 end from generate_series(0,119)n;
 insert into shop_inspections select '${C}','complete',day+time '16:00' from simulated_jobs where n%4<>0;
 insert into shop_estimate_approvals select '${C}',day+time '15:00' from simulated_jobs where n%7<>0;
 `);
 const year=await get(C,'2025-01-01','2025-12-31');
 const totals=year.daily.reduce((s,d)=>({ros:s.ros+d.new_ros,invoices:s.invoices+d.invoices,sales:s.sales+d.sales,parts:s.parts+d.parts,labor:s.labor+d.labor,adjustments:s.adjustments+d.adjustments}),{ros:0,invoices:0,sales:0,parts:0,labor:0,adjustments:0});
 assert.equal(totals.ros,1000);assert.equal(totals.invoices,1000);assert.equal(year.daily.length,365);assert.ok(Math.abs(totals.sales-totals.parts-totals.labor-totals.adjustments)<.01);
 const categories={};
 categories.customers=(await db.query('select day::text,label,sum(value)::float value from (select day,customer label,labor+parts+adjustment value from simulated_jobs)r group by day,label')).rows;
 categories.suppliers=(await db.query(`select invoice_date::text as day,vendor label,sum(total)::float value from shop_accounts_payable where shop_id=$1 group by invoice_date,vendor`,[C])).rows;
 categories.packages=(await db.query('select day::text,package label,count(*)::int value from simulated_jobs where n%3=0 group by day,package')).rows;
 year.period_categories=categories;year.simulation={repair_orders:1000,year:2025,fictitious:true};
 fs.writeFileSync(new URL('../pages/Shop/shop-owner-metrics-simulation.json',import.meta.url),JSON.stringify(year));
 console.log('Isolated simulated year reconciled:',totals);
}

await db.close();console.log('Owner metrics: weighted averages, missing values, indexing, timezone boundaries, drafts, prebuilt/supplement splits, fees/discount reconciliation, payment reversals, current snapshots, owner-only tenant isolation, anonymous denial, range bounds and rerunnable SQL passed.');
