-- Read-only, shop-scoped owner analytics. Does not change transaction tables.
begin;
create or replace function public.shop_owner_metrics(p_shop uuid,p_start date,p_end date)
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare result jsonb; tz text;
begin
 if auth.uid() is null or not public.has_shop_role(p_shop,array['owner']) then raise exception 'Owner access required';end if;
 if p_start is null or p_end is null or p_end<p_start or p_end-p_start>730 then raise exception 'Choose a date range of at most 731 days';end if;
 select coalesce(timezone,'UTC') into tz from shops where id=p_shop;
 with invoices as (
  select i.*,coalesce(sent_at,created_at) at time zone tz as reporting_at from shop_invoices i where shop_id=p_shop and status in ('Sent','Paid')
 ), component as (
  select i.*,
   coalesce((fee_snapshot->>'laborTotal')::numeric,0)+coalesce((fee_snapshot->>'prebuiltLaborTotal')::numeric,0)+coalesce((select sum(round((s->>'labor_hours')::numeric*(s->>'labor_rate')::numeric,2)) from jsonb_array_elements(coalesce(fee_snapshot->'supplements','[]'))s),0) labor,
   coalesce((fee_snapshot->>'partsTotal')::numeric,0)+coalesce((select sum((s->>'parts_total')::numeric) from jsonb_array_elements(coalesce(fee_snapshot->'supplements','[]'))s),0) parts,
   coalesce((fee_snapshot->>'laborHours')::numeric,0)+coalesce((select sum((s->>'labor_hours')::numeric) from jsonb_array_elements(coalesce(fee_snapshot->'supplements','[]'))s),0) billed_hours,
   coalesce((fee_snapshot->>'prebuiltLaborTotal')::numeric,0) package_labor,
   coalesce((select sum((j->'quote'->>'expectedHours')::numeric) from jsonb_array_elements(coalesce(fee_snapshot->'prebuiltJobs','[]'))j),0) planned_hours
  from invoices i
 ), invoice_daily as (
 select reporting_at::date as day,sum(subtotal) sales,sum(total) billed,
 case when count(*) filter(where fee_snapshot is null)>0 then null else sum(labor) end labor,
 case when count(*) filter(where fee_snapshot is null)>0 then null else sum(parts) end parts,
 case when count(*) filter(where fee_snapshot is null)>0 then null else sum(subtotal-labor-parts) end adjustments,
 sum(tax_amount) tax,count(*) invoices,sum(package_labor) package_labor,sum(billed_hours) billed_hours,sum(planned_hours) planned_hours
 from component where reporting_at::date between p_start and p_end group by 1
 ), payment_daily as (select payment_date as day,sum(amount) collections from shop_invoice_payments where shop_id=p_shop and payment_date between p_start and p_end group by 1),
 ro_daily as (select (created_at at time zone tz)::date as day,count(*) new_ros from shop_repair_orders where shop_id=p_shop and (created_at at time zone tz)::date between p_start and p_end group by 1),
 ap_daily as (select coalesce(invoice_date,(created_at at time zone tz)::date) as day,sum(total) purchases from shop_accounts_payable where shop_id=p_shop and coalesce(invoice_date,(created_at at time zone tz)::date) between p_start and p_end group by 1),
 receipt_daily as (select (recorded_at at time zone tz)::date as day,count(*) receipts from shop_inventory_receipts where shop_id=p_shop and (recorded_at at time zone tz)::date between p_start and p_end group by 1),
 movement_daily as (select (recorded_at at time zone tz)::date as day,sum(quantity*unit_cost) received_cost from shop_inventory_movements where shop_id=p_shop and kind='receipt' and (recorded_at at time zone tz)::date between p_start and p_end group by 1),
 inspection_daily as (select (completed_at at time zone tz)::date as day,count(*) inspections from shop_inspections where shop_id=p_shop and status='complete' and (completed_at at time zone tz)::date between p_start and p_end group by 1),
 approval_daily as (select (recorded_at at time zone tz)::date as day,count(*) authorizations from shop_estimate_approvals where shop_id=p_shop and (recorded_at at time zone tz)::date between p_start and p_end group by 1),
 daily as (
 select bucket_day::date as day,coalesce(i.sales,0) sales,coalesce(i.billed,0) billed,
 case when i.invoices is null then 0 else i.labor end labor,case when i.invoices is null then 0 else i.parts end parts,case when i.invoices is null then 0 else i.adjustments end adjustments,
 coalesce(i.tax,0) tax,coalesce(i.invoices,0) invoices,coalesce(i.package_labor,0) package_labor,coalesce(i.billed_hours,0) billed_hours,coalesce(i.planned_hours,0) planned_hours,
 coalesce(p.collections,0) collections,coalesce(r.new_ros,0) new_ros,coalesce(a.purchases,0) purchases,coalesce(rc.receipts,0) receipts,coalesce(m.received_cost,0) received_cost,coalesce(ins.inspections,0) inspections,coalesce(ap.authorizations,0) authorizations
 from generate_series(p_start::timestamp,p_end::timestamp,'1 day') as buckets(bucket_day)
 left join invoice_daily i on i.day=bucket_day::date left join payment_daily p on p.day=bucket_day::date left join ro_daily r on r.day=bucket_day::date left join ap_daily a on a.day=bucket_day::date left join receipt_daily rc on rc.day=bucket_day::date left join movement_daily m on m.day=bucket_day::date left join inspection_daily ins on ins.day=bucket_day::date left join approval_daily ap on ap.day=bucket_day::date
 )
 select jsonb_build_object(
  'today',(now() at time zone tz)::date,'timezone',tz,'start',p_start,'end',p_end,'as_of',now(),
  'daily',(select jsonb_agg(to_jsonb(d) order by day) from daily d),
  'quality',jsonb_build_object('invoice_date_fallbacks',(select count(*) from component where sent_at is null and reporting_at::date between p_start and p_end),'missing_revenue_breakdowns',(select count(*) from component where fee_snapshot is null and reporting_at::date between p_start and p_end),'legacy_payments',(select count(*) from shop_invoice_payments where shop_id=p_shop and method='legacy' and payment_date between p_start and p_end)),
  'balances',jsonb_build_object('receivable',(select coalesce(sum(balance_due),0) from invoices where status='Sent'),'payable',(select coalesce(sum(total),0) from shop_accounts_payable where shop_id=p_shop and lower(status)<>'paid'),'draft_invoices',(select count(*) from shop_invoices where shop_id=p_shop and status='Draft')),
  'workload',(select coalesce(jsonb_agg(x),'[]') from(select status label,count(*) value from shop_repair_orders where shop_id=p_shop and not archived and status not in ('Complete','Closed') group by status order by status)x),
  'aging',(select coalesce(jsonb_agg(x),'[]') from(select case when due_date is null then 'No due date' when due_date>=(now() at time zone tz)::date then 'Not overdue' when (now() at time zone tz)::date-due_date<=30 then '1–30 days' when (now() at time zone tz)::date-due_date<=60 then '31–60 days' when (now() at time zone tz)::date-due_date<=90 then '61–90 days' else '90+ days' end label,sum(balance_due) value from invoices where status='Sent' and balance_due>0 group by 1 order by 1)x),
  'customers',(select coalesce(jsonb_agg(x),'[]') from(select customer_id,label,sum(subtotal) value from(select customer_id,customer_name label,subtotal from component where reporting_at::date between p_start and p_end)c group by customer_id,label order by value desc limit 10)x),
  'suppliers',(select coalesce(jsonb_agg(x),'[]') from(select vendor label,sum(total) value from shop_accounts_payable where shop_id=p_shop and coalesce(invoice_date,(created_at at time zone tz)::date) between p_start and p_end group by vendor order by value desc limit 10)x),
  'inventory',(select jsonb_build_array(jsonb_build_object('label','Low-stock items','value',count(*) filter(where c.available<=i.reorder_point)),jsonb_build_object('label','Items with holds','value',count(*) filter(where c.on_hold>0)),jsonb_build_object('label','Items missing receipt cost','value',count(*) filter(where not exists(select 1 from shop_inventory_movements m where m.shop_id=p_shop and m.item_id=i.id and m.kind='receipt')))) from shop_inventory_items i cross join lateral shop_stock_counts(p_shop,i.id)c where i.shop_id=p_shop and not i.archived),
  'payable_aging',(select coalesce(jsonb_agg(x),'[]') from(select case when due_date is null then 'No due date' when due_date>=(now() at time zone tz)::date then 'Not overdue' when (now() at time zone tz)::date-due_date<=30 then '1–30 days' when (now() at time zone tz)::date-due_date<=60 then '31–60 days' when (now() at time zone tz)::date-due_date<=90 then '61–90 days' else '90+ days' end label,sum(total) value from shop_accounts_payable where shop_id=p_shop and lower(status)<>'paid' group by 1 order by 1)x),
  'packages',(select coalesce(jsonb_agg(x),'[]') from(select coalesce(j->'definition'->>'name','Prebuilt job') label,count(*) value from component cross join lateral jsonb_array_elements(coalesce(fee_snapshot->'prebuiltJobs','[]'))j where reporting_at::date between p_start and p_end group by 1 order by value desc limit 10)x)
 ) into result;
 return result;
end $$;
revoke all on function public.shop_owner_metrics(uuid,date,date) from public,anon;
grant execute on function public.shop_owner_metrics(uuid,date,date) to authenticated;
commit;
