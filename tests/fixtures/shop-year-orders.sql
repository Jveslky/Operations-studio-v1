-- Render __FIRST__ and __LAST__ as integers. Each batch is atomic and additive.
begin;
set local statement_timeout='60s';
select set_config('request.jwt.claim.sub','f897373c-a775-4007-9a21-9d2e47ec54cc',true);
do $$
declare n integer; s constant uuid:='73e2a002-2026-4000-8000-000000001000'; actor constant uuid:='f897373c-a775-4007-9a21-9d2e47ec54cc';
 r shop_repair_orders; inv shop_invoices; item shop_inventory_items; cust "Customers"; unit customer_units; template shop_prebuilt_jobs; ins uuid; sup uuid;
 day date; final_stage text; hours numeric; part_total numeric; base numeric; tax numeric; total numeric; supplement numeric; qty numeric; jobs jsonb; q jsonb; line jsonb; tech text; billing jsonb; approval jsonb; summary jsonb;
begin
 if not exists(select 1 from shops where id=s and name='SIMULATION · Year One · 1,000 ROs') then raise exception 'Simulation shop missing';end if;
 tech:='Unassigned'; -- Fixture uses no personal technician identifiers.
 for n in __FIRST__..__LAST__ loop
  if exists(select 1 from shop_repair_orders where id=md5('ls-year-v2:ro:'||n)::uuid and shop_id=s) then continue;end if;
  day:=case when n<=820 then date '2025-11-30'+floor((n-1)*326.0/819)::int else date '2026-10-23'+floor((n-821)*37.0/179)::int end;
  final_stage:=case when n<=820 then 'Complete' when n<=850 then 'Ready for Pickup' when n<=875 then 'Ready for Payment' when n<=910 then 'In Progress' when n<=935 then 'Waiting Parts' when n<=960 then 'Waiting Approval' when n<=980 then 'Open' when n<=990 then 'Scheduled' else 'Cancelled' end;
  select * into unit from customer_units where id=md5('ls-year-v2:unit:'||((n-1)%420+1))::uuid and shop_id=s;
  select * into cust from "Customers" where id=unit.customer_id and shop_id=s;
  select * into item from shop_inventory_items where id=md5('ls-year-v2:item:'||((n-1)%100+1))::uuid and shop_id=s;
  qty:=1+n%3;hours:=round((.4+(n*7%35)*.1)::numeric,2);part_total:=qty*item.sale_price+15+n%9*10;jobs:='[]';
  if n%4=0 then
   select * into template from shop_prebuilt_jobs where id=md5('ls-year-v2:template:'||(n/4%8+1))::uuid and shop_id=s;
   q:=shop_prebuilt_quote(template.definition,0)||jsonb_build_object('rate',0,'definition',template.definition);
   jobs:=jsonb_build_array(jsonb_build_object('schema_version',2,'instance_id',md5('ls-year-v2:instance:'||n)::uuid,'template_id',template.id,'template_version',template.version,'added_at',day+time '15:00','definition',template.definition,'quote',q,'summary',template.definition->>'name','application',jsonb_build_object('extra_parts','[]'::jsonb,'non_stock_parts','[]'::jsonb)));
   part_total:=part_total+(q->>'parts')::numeric;
  end if;
  insert into shop_repair_orders(id,shop_id,ro_number,customer_id,unit_id,customer_name,unit_name,status,priority,technician,complaint,customer_notes,technician_notes,labor_hours,estimate_labor_hours,estimate_labor_rate,estimate_parts_total,estimate_shop_supplies,estimate_discount,estimate_approval_status,created_by,created_at,updated_at)
  values(md5('ls-year-v2:ro:'||n)::uuid,s,1000+n,cust.id::text,unit.id::text,cust.name,unit.name,'Open',case when n%9=0 then 'High' else 'Medium' end,case when n%4=0 then 'Unassigned' else tech end,
  (array['Scheduled maintenance and oil service','Brake noise under load','Intermittent starting concern','Coolant loss inspection','Front suspension vibration','Tire wear and alignment check','Engine warning lamp diagnosis','Fleet preventive maintenance'])[n%8+1],
  'FICTITIOUS YEAR-ONE REVIEW · No real customer. Visit '||n,case when n<=875 then 'Simulated diagnosis and repair completed; road test documented.' else 'Simulated work staged for workflow review.' end,
  case when n<=875 then round(hours*(.8+n%5*.1),2) else 0 end,hours,125,part_total,10,case when n%13=0 then 15 else 0 end,'Draft',actor,day+time '13:00',day+time '13:00') returning * into r;
  line:=jsonb_build_array(jsonb_build_object('item_id',item.id,'part_number',item.part_number,'description',item.description,'stock_unit',item.stock_unit,'quantity',qty,'unit_price',item.sale_price));
  update shop_repair_orders set estimate_stock_lines=line,stock_lines_expected=estimate_stock_lines,estimate_prebuilt_jobs=jobs,prebuilt_expected_updated_at=updated_at where id=r.id returning * into r;
  base:=round(hours*125,2)+part_total+r.estimate_prebuilt_labor_total+10-r.estimate_discount;
  update shop_repair_orders set estimate_total=base where id=r.id returning * into r;
  if n<=935 then
   summary:=shop_estimate_authorization_totals(to_jsonb(r));
   approval:=jsonb_build_object('id',md5('ls-year-v2:approval:'||n)::uuid,'expected_updated_at',r.updated_at,'expected_version',r.estimate_version,'expected_estimate_total',summary->'total','method','written','customer_contact',cust.contact_name,'notes','SIMULATION · Fictitious customer authorization for workflow review.','approval_scope','entire','authorization_relationship','initial');
   update shop_repair_orders set estimate_approval_status='Approved',approval_request=approval where id=r.id returning * into r;
   update shop_estimate_approvals set recorded_at=day+time '16:00' where id=md5('ls-year-v2:approval:'||n)::uuid and shop_id=s;
  elsif n<=960 then update shop_repair_orders set estimate_approval_status='Sent' where id=r.id returning * into r;
  elsif n>990 then update shop_repair_orders set estimate_approval_status='Declined' where id=r.id returning * into r;
  end if;
  supplement:=0;
  if n%11=0 and n<=820 then
   sup:=md5('ls-year-v2:supplement:'||n)::uuid;supplement:=97.5;
   insert into shop_supplemental_estimates(id,shop_id,repair_order_id,supplement_number,description,labor_hours,labor_rate,parts_total,total,notes,status,created_by,created_at,updated_at)
   values(sup,s,r.id,1,'Additional belt inspection and replacement',.5,125,35,supplement,'SIMULATION · Additional work approved after inspection.','Approved',actor,day+time '17:00',day+time '17:00');
   insert into shop_supplement_authorizations(shop_id,repair_order_id,supplement_id,revision,estimate_snapshot,authorized_amount,method,customer_contact,notes,recorded_by,recorded_by_email,recorded_at)
   values(s,r.id,sup,1,(select to_jsonb(x) from shop_supplemental_estimates x where id=sup),round(supplement*1.06,2),'written',cust.contact_name,'SIMULATION · Fictitious supplemental approval.',actor,'simulation@example.invalid',day+time '17:30');
  elsif n%7=0 and n between 876 and 935 then
   insert into shop_supplemental_estimates(id,shop_id,repair_order_id,supplement_number,description,labor_hours,labor_rate,parts_total,total,status,created_by,created_at,updated_at)
   values(md5('ls-year-v2:supplement:'||n)::uuid,s,r.id,1,'Additional work pending customer review',.5,125,35,97.5,case when n%2=0 then 'Draft' else 'Sent' end,actor,day+time '17:00',day+time '17:00');
  end if;
  if n<=875 then
   total:=base+supplement;tax:=(summary->>'tax')::numeric+round(supplement*.06,2);
   billing:=shop_customer_billing_snapshot(s,cust.id::text)||jsonb_build_object('termsDays',case when n%17=0 then 30 else 0 end,'accountStatus','active');
   insert into shop_invoices(id,shop_id,invoice_number,repair_order_id,repair_order_number,source_type,customer_id,unit_id,customer_name,customer_email,customer_phone,unit_name,complaint,subtotal,tax_amount,total,tax_snapshot,fee_snapshot,billing_snapshot,status,due_date,purchase_order,notes,sent_at,created_by,created_at,updated_at)
   values(md5('ls-year-v2:invoice:'||n)::uuid,s,1000+n,r.id,r.ro_number,'repair-order',cust.id::text,unit.id::text,cust.name,cust.email,cust.phone,unit.name,r.complaint,total,tax,total+tax,
   jsonb_build_object('taxable',true,'rate',6,'taxableBase',total-10,'customerTaxStatus','inherit','capturedAt',day+time '18:00'),
   jsonb_build_object('laborHours',hours,'laborRate',125,'laborTotal',round(hours*125,2),'partsTotal',part_total,'prebuiltPartsTotal',r.estimate_prebuilt_parts_total,'prebuiltLaborTotal',r.estimate_prebuilt_labor_total,'shopSupplies',10,'discount',r.estimate_discount,'grossSubtotal',base+r.estimate_discount,'originalSubtotal',base,'subtotal',total,'supplementSubtotal',supplement,'supplements',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from shop_supplemental_estimates x where repair_order_id=r.id and status='Approved')),
   billing,case when n between 871 and 875 then 'Draft' else 'Sent' end,day+case when n%17=0 then 30 else 0 end,'SIM-CPO-'||n,'SIMULATION · Not a real invoice.',case when n between 871 and 875 then null else day+time '18:00' end,actor,day+time '18:00',day+time '18:00') returning * into inv;
   if n<=850 then
    perform record_shop_invoice_payment(inv.id,md5('ls-year-v2:payment:'||n)::uuid,case when n%17=0 then round(inv.total*.5,2) else inv.total end,(array['cash','check','card','bank_transfer'])[n%4+1],least(day+1,date '2026-11-29'),'SIM-PAY-'||n,'SIMULATION · Recorded payment; no processor transaction.');
   elsif n<=870 and n%2=0 then
    perform record_shop_invoice_payment(inv.id,md5('ls-year-v2:payment:'||n)::uuid,round(inv.total*.25,2),'cash',least(day+1,date '2026-11-29'),'SIM-DEP-'||n,'SIMULATION · Partial deposit.');
   end if;
   insert into shop_ro_stock_confirmations(repair_order_id,user_id,lines) values(r.id,actor,r.estimate_stock_lines);
   update shop_repair_orders set status='Ready for Payment' where id=r.id returning * into r;
   if n<=820 then update shop_repair_orders set status='Complete' where id=r.id;end if;
   update shop_invoices set paid_at=case when status='Paid' then (day+1)+time '18:00' else null end where id=inv.id;
  else update shop_repair_orders set status=final_stage,parts_needed=case when final_stage='Waiting Parts' then 'Supplier delivery pending · SIM-PO-'||n else '' end where id=r.id;
  end if;
  if n%2=0 and n<=960 then
   ins:=md5('ls-year-v2:inspection:'||n)::uuid;
   insert into shop_inspections(id,shop_id,repair_order_id,template_id,title,created_by,created_at,updated_at)
   values(ins,s,r.ro_number::text,md5('ls-year-v2:inspection-template')::uuid,'Multipoint condition review',actor,day+time '14:00',day+time '14:00');
   insert into shop_inspection_items(id,shop_id,inspection_id,template_item_id,section_title,item_label,is_required,sort_order,response,notes,updated_by,updated_at)
   select md5('ls-year-v2:inspection-result:'||n||':'||t.sort_order)::uuid,s,ins,t.id,'Vehicle condition',t.label,t.is_required,t.sort_order,
   case when n>910 then 'unanswered' when (n+t.sort_order)%13=0 then 'fail' when (n+t.sort_order)%7=0 then 'attention' else 'pass' end,
   'SIMULATION · Fictitious condition observation.',actor,day+time '15:00' from shop_inspection_template_items t where template_id=md5('ls-year-v2:inspection-template')::uuid;
   if n<=910 then update shop_inspections set status='complete',completed_by=actor,completed_at=day+time '15:30',updated_at=day+time '15:30' where id=ins;end if;
  end if;
  if n%3=0 or n>960 then
   insert into shop_appointments(id,shop_id,customer,unit,scheduled_on,start_time,end_time,technician,appointment_type,status,description,created_by,updated_by,created_at,updated_at)
   values(md5('ls-year-v2:appointment:'||n)::uuid,s,cust.name,unit.name,case when n between 961 and 990 then date '2026-11-30'+(n%7) else day end,time '08:00'+(n%7)*interval '1 hour',time '09:00'+(n%7)*interval '1 hour',case when n%4=0 then 'Unassigned' else tech end,
   case when n%9=0 then 'Mobile' else 'Shop' end,case when n<=875 then 'Completed' when n>990 then 'Cancelled' when n between 961 and 990 then 'Confirmed' else 'Scheduled' end,'SIMULATION · '||r.complaint,actor,actor,day+time '12:00',day+time '12:00');
  end if;
 end loop;
end$$;
commit;
