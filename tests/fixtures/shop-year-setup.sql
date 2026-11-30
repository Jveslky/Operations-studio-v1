-- Long Shift Test only. Fictitious full-site review shop, version 1.
-- Never run against Live. Additive fixture; aborts if the shop already exists.
begin;
set local statement_timeout='60s';
select set_config('request.jwt.claim.sub','f897373c-a775-4007-9a21-9d2e47ec54cc',true);
do $$begin
 if not exists(select 1 from shops where id='4a80499a-1d8b-4541-b4e7-a636dfd79d9e' and name='QA Shop C') then raise exception 'Test fixture sentinel missing';end if;
 if exists(select 1 from shops where id='73e2a002-2026-4000-8000-000000001000') then raise exception 'Simulation already exists; do not overwrite it';end if;
end$$;
insert into shops(id,name,created_by,created_at,request_notifications_enabled,default_labor_rate,timezone,default_taxable,default_tax_rate,city,region)
values('73e2a002-2026-4000-8000-000000001000','SIMULATION · Year One · 1,000 ROs','f897373c-a775-4007-9a21-9d2e47ec54cc','2025-11-30',false,125,'America/New_York',true,6,'Fictional Harbor','NJ');
insert into shop_members(shop_id,user_id,role) select '73e2a002-2026-4000-8000-000000001000',user_id,role from shop_members where shop_id='4a80499a-1d8b-4541-b4e7-a636dfd79d9e' and is_active and user_id in ('f897373c-a775-4007-9a21-9d2e47ec54cc','275cea01-6ce2-4839-9da0-3dbde9be21f4');
insert into shop_alert_rules(shop_id,event_type,enabled) select '73e2a002-2026-4000-8000-000000001000',v,false from unnest(array['ro_assigned','estimate_approved','stock_low','payment_recorded','team_document_shared','pto_requested'])v;
insert into shop_inspection_settings(shop_id,completion_notifications_enabled) values('73e2a002-2026-4000-8000-000000001000',false);
insert into "Customers"(id,shop_id,name,email,phone,address,notes,contact_name,created_at)
select md5('ls-year-v2:customer:'||n)::uuid,'73e2a002-2026-4000-8000-000000001000',
case when n%5=0 then (array['Harbor Fleet Services','Oak Ridge Landscaping','Riverbend Delivery','Pine Street Contractors','Bayview Plumbing'])[n%7%5+1]||' '||n else (array['Alex','Jordan','Casey','Morgan','Taylor','Sam','Riley','Avery'])[n%8+1]||' '||(array['Bennett','Carter','Ellis','Hayes','Parker','Reed','Turner','Walker'])[n%7%8+1]||' '||n end,
'customer'||n||'@example.invalid','202-555-'||lpad((100+n%100)::text,4,'0'),n||' Fictional Way · Simulation only','Fictitious review customer. No messages or real transactions.','Simulation contact '||n,'2025-11-30'::date
from generate_series(1,240)n;
insert into customer_units(id,shop_id,customer_id,name,year,make,model,serial,fuel_type,created_at)
select md5('ls-year-v2:unit:'||n)::uuid,'73e2a002-2026-4000-8000-000000001000',md5('ls-year-v2:customer:'||((n-1)%240+1))::uuid,
'Unit '||lpad(n::text,3,'0')||' · '||(array['F-250','Silverado 2500','Ram 3500','Transit','Civic','Camry','Cascadia','M2'])[n%8+1],(2012+n%14)::text,
(array['Ford','Chevrolet','Ram','Ford','Honda','Toyota','Freightliner','Freightliner'])[n%8+1],(array['F-250','Silverado 2500','3500','Transit','Civic','Camry','Cascadia','M2'])[n%8+1],
'SIM-UNIT-'||lpad(n::text,6,'0'),case when n%8 in (0,1,2,6,7) then 'Diesel' else 'Gasoline' end,'2025-11-30'::date
from generate_series(1,420)n;
insert into customer_billing_profiles(shop_id,customer_id,account_number,terms_days,credit_limit,po_required,billing_contact,billing_email,account_status)
select shop_id,id::text,'SIM-'||right(id::text,8),case when row_number() over(order by id)%3=0 then 60 else 30 end,15000,true,contact_name,email,'active' from "Customers" where shop_id='73e2a002-2026-4000-8000-000000001000' and name like '%Fleet%' or shop_id='73e2a002-2026-4000-8000-000000001000' and name like '%Contractors%';
insert into shop_inventory_items(id,shop_id,part_number,manufacturer,description,stock_unit,location,sale_price,reorder_point,category,created_by,created_at)
select md5('ls-year-v2:item:'||n)::uuid,'73e2a002-2026-4000-8000-000000001000','SIM-'||lpad(n::text,4,'0'),'Demo Supply',
(array['Oil filter','Air filter','Fuel filter','Brake pad set','Brake rotor','Serpentine belt','Coolant hose','Wheel bearing','Battery','Wiper blade','5W-40 engine oil','Fastener kit'])[n%12+1]||' · Fitment '||((n-1)/12+1),
case when n%12=10 then 'quart' else 'each' end,'A'||(n%8+1)||'-'||(n%4+1),10+n*2,case when n%7=0 then 150 else 10 end,
(array['Filters','Filters','Filters','Brakes','Brakes','Belts','Cooling','Drivetrain','Electrical','Wipers','Fluids','Hardware'])[n%12+1],
'f897373c-a775-4007-9a21-9d2e47ec54cc','2025-11-30' from generate_series(1,120)n;
insert into shop_inventory_category_icons(shop_id,category_key,preset) select '73e2a002-2026-4000-8000-000000001000',k,v from (values('filters','filters'),('brakes','brake-pads'),('belts','belts'),('cooling','cooling'),('drivetrain','drivetrain'),('electrical','electrical'),('wipers','wipers'),('fluids','fluids'),('hardware','hardware'))x(k,v);
-- Historical receiving and supplier costs are explicit fixture ledger entries, not fabricated aggregate charts.
insert into shop_inventory_receipts(id,shop_id,supplier,invoice_reference,delivery_reference,purchase_order,notes,recorded_by,recorded_by_email,recorded_at)
select md5('ls-year-v2:receipt:'||n)::uuid,'73e2a002-2026-4000-8000-000000001000',
(array['Harbor Parts Warehouse','Regional Truck Supply','Fleet Filter Depot','Bayview Brake Supply','Coastal Tire & Auto','Workshop Consumables'])[n%6+1],
'SIM-SI-'||lpad(n::text,4,'0'),'SIM-DEL-'||lpad(n::text,4,'0'),'SIM-PO-'||lpad(n::text,4,'0'),'Fictitious confirmed delivery for year-one review.',
'f897373c-a775-4007-9a21-9d2e47ec54cc','simulation@example.invalid',(case when n>240 then date '2025-11-30' else '2025-11-30'::date+floor((n-1)*364.0/239)::int end)+time '14:00'
from generate_series(1,242)n;
insert into shop_inventory_operations(id,shop_id,request_id,kind,payload,result,recorded_by,recorded_by_email,recorded_at)
select md5('ls-year-v2:operation:'||n)::uuid,r.shop_id,md5('ls-year-v2:request:'||n)::uuid,'receipt',jsonb_build_object('simulation',true),jsonb_build_object('receipt',to_jsonb(r),'line_count',5),r.recorded_by,r.recorded_by_email,r.recorded_at
from generate_series(1,242)n join shop_inventory_receipts r on r.id=md5('ls-year-v2:receipt:'||n)::uuid;
insert into shop_inventory_movements(id,shop_id,item_id,receipt_id,operation_id,kind,quantity,unit_cost,reason,recorded_by,recorded_by_email,recorded_at)
select md5('ls-year-v2:movement:'||n||':'||j)::uuid,r.shop_id,md5('ls-year-v2:item:'||(((n-1)*5+j-1)%114+1))::uuid,r.id,md5('ls-year-v2:operation:'||n)::uuid,'receipt',1+j%2,
round(i.sale_price*.58,2),'Simulation confirmed delivery',r.recorded_by,r.recorded_by_email,r.recorded_at
from generate_series(1,240)n cross join generate_series(1,5)j join shop_inventory_receipts r on r.id=md5('ls-year-v2:receipt:'||n)::uuid join shop_inventory_items i on i.id=md5('ls-year-v2:item:'||(((n-1)*5+j-1)%114+1))::uuid;
insert into shop_inventory_movements(id,shop_id,item_id,receipt_id,operation_id,kind,quantity,unit_cost,reason,recorded_by,recorded_by_email,recorded_at)
select md5('ls-year-v2:opening:'||j)::uuid,r.shop_id,i.id,r.id,md5('ls-year-v2:operation:'||(241+(j-1)/57))::uuid,'receipt',12,round(i.sale_price*.58,2),'Simulation opening-stock delivery',r.recorded_by,r.recorded_by_email,r.recorded_at
from generate_series(1,114)j join shop_inventory_receipts r on r.id=md5('ls-year-v2:receipt:'||(241+(j-1)/57))::uuid join shop_inventory_items i on i.id=md5('ls-year-v2:item:'||j)::uuid;
insert into shop_accounts_payable(id,shop_id,vendor,invoice_number,invoice_date,due_date,subtotal,tax,total,category,notes,status,created_by,created_at,updated_at,paid_at)
select md5('ls-year-v2:bill:'||n)::uuid,r.shop_id,r.supplier,r.invoice_reference,r.recorded_at::date,r.recorded_at::date+case when n%3=0 then 60 else 30 end,
sum(m.quantity*m.unit_cost),0,sum(m.quantity*m.unit_cost),'Parts','Simulated supplier invoice · linked physical delivery',
case when n between 216 and 240 or n<=240 and n%31=0 then 'open' else 'paid' end,r.recorded_by,r.recorded_at,r.recorded_at,case when n between 216 and 240 or n<=240 and n%31=0 then null else r.recorded_at+interval '20 days' end
from generate_series(1,242)n join shop_inventory_receipts r on r.id=md5('ls-year-v2:receipt:'||n)::uuid join shop_inventory_movements m on m.receipt_id=r.id group by n,r.id;
insert into shop_ap_stock_receipts(shop_id,bill_id,receipt_id,request_id,review,source_snapshot,recorded_by,recorded_at)
select b.shop_id,b.id,r.id,md5('ls-year-v2:ap-request:'||n)::uuid,jsonb_build_object('physical_check',true,'source_check',true,'delivery',r.delivery_reference,'purchase_order',r.purchase_order,'rows',(select jsonb_agg(jsonb_build_object('action','receive','item_id',m.item_id,'received',m.quantity,'pack',1,'supplier_cost',m.unit_cost,'description',i.description)) from shop_inventory_movements m join shop_inventory_items i on i.id=m.item_id where m.receipt_id=r.id)),to_jsonb(b),r.recorded_by,r.recorded_at
from generate_series(1,242)n join shop_inventory_receipts r on r.id=md5('ls-year-v2:receipt:'||n)::uuid join shop_accounts_payable b on b.id=md5('ls-year-v2:bill:'||n)::uuid where n%2=0;
-- Reusable packages include flat, mixed, and itemized examples, all direct-dollar labor.
insert into shop_prebuilt_jobs(id,shop_id,definition,updated_by,updated_at)
select md5('ls-year-v2:template:'||n)::uuid,'73e2a002-2026-4000-8000-000000001000',
jsonb_build_object('name',(array['5qt oil service','7qt diesel oil service','Tire rotation','Brake inspection','Air filter service','Battery service','Fleet PM inspection','Cooling system service'])[n],
'mode',case when n%3=0 then 'itemized' when n%3=1 then 'flat' else 'mixed' end,'base_price',case when n%3=0 then 0 else 80+n*15 end,'base_labor',case when n%3=0 then 0 else 40+n*5 end,'base_parts',case when n%3=0 then 0 else 40+n*10 end,
'expected_hours',round((.3+n*.1)::numeric,3),'base_expected_hours',round((.3+n*.1)::numeric,3),'billable_hours',0,'labor_hours',0,'labor_pricing','included','labor_basis','fixed','labor_charge',case when n%3=0 then 35 else 0 end,'labor_lines',case when n%3=0 then jsonb_build_array(jsonb_build_object('description','Service labor','charge',35,'estimated_hours',.2)) else '[]'::jsonb end,
'lines',jsonb_build_array(jsonb_build_object('description','Service materials','quantity',1,'included_quantity',1,'unit_price',case when n%3=0 then 20 else 40+n*10 end,'allowance',0,'extra_price',15,'estimated_unit_cost',12,'pricing',case when n%3=0 then 'itemized' else 'included' end))),
'f897373c-a775-4007-9a21-9d2e47ec54cc','2025-11-30' from generate_series(1,8)n;
insert into shop_inspection_templates(id,shop_id,name,description,created_by) values(md5('ls-year-v2:inspection-template')::uuid,'73e2a002-2026-4000-8000-000000001000','Simulation multipoint inspection','Fictitious year-one review template','f897373c-a775-4007-9a21-9d2e47ec54cc');
insert into shop_inspection_template_sections(id,shop_id,template_id,title) values(md5('ls-year-v2:inspection-section')::uuid,'73e2a002-2026-4000-8000-000000001000',md5('ls-year-v2:inspection-template')::uuid,'Vehicle condition');
insert into shop_inspection_template_items(id,shop_id,template_id,section_id,label,is_required,sort_order)
select md5('ls-year-v2:inspection-item:'||n)::uuid,'73e2a002-2026-4000-8000-000000001000',md5('ls-year-v2:inspection-template')::uuid,md5('ls-year-v2:inspection-section')::uuid,(array['Fluid levels','Brake condition','Tire condition','Lights and visibility','Leaks and hoses'])[n],n<4,n from generate_series(1,5)n;
commit;
