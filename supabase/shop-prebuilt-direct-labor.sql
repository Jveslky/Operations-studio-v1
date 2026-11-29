-- Test first. Adds direct-dollar labor; existing definitions keep their pricing.
begin;
create or replace function public.shop_prebuilt_quote(d jsonb,p_rate numeric)
returns jsonb language plpgsql immutable set search_path=public,pg_temp as $$
declare mode text:=d->>'mode'; k text; n numeric; hours numeric; base_labor numeric; base_parts numeric; extras numeric:=0; l jsonb; qty numeric; included numeric; price numeric; charge numeric; labor numeric; parts numeric; line_labor numeric:=0;
begin
 if mode is null or mode not in ('flat','itemized','mixed') or coalesce(d->>'labor_pricing','') not in ('included','hours') or jsonb_typeof(d->'lines') is distinct from 'array' then raise exception 'Invalid prebuilt pricing definition.';end if;
 if p_rate is null or p_rate<0 or p_rate>9999999 or p_rate<>round(p_rate,2) then raise exception 'Invalid prebuilt labor rate.';end if;
 foreach k in array array['base_price','base_labor','base_parts','expected_hours','billable_hours'] loop
  if coalesce(d->>k,'')!~'^[0-9]+([.][0-9]{1,3})?$' then raise exception 'Enter expected time, billable hours and package allocations.';end if;
  n:=(d->>k)::numeric;if n>9999999 or (k in ('base_price','base_labor','base_parts') and n<>round(n,2)) then raise exception 'Invalid time or allocation.';end if;
 end loop;
 if mode<>'itemized' and (d->>'base_labor')::numeric+(d->>'base_parts')::numeric<>(d->>'base_price')::numeric then raise exception 'Labor and parts allocations must equal the package price.';end if;
 if d ? 'labor_basis' and d->>'labor_basis' is distinct from 'fixed' then raise exception 'Invalid prebuilt labor pricing.';end if;
 if d->>'labor_basis'='fixed' then
  if coalesce(d->>'labor_charge','')!~'^[0-9]+([.][0-9]{1,2})?$' or (d->>'labor_charge')::numeric>9999999 then raise exception 'Invalid prebuilt labor charge.';end if;
  if d ? 'labor_lines' then
   if jsonb_typeof(d->'labor_lines') is distinct from 'array' or jsonb_array_length(d->'labor_lines')>50 then raise exception 'Invalid labor lines.';end if;
   for l in select value from jsonb_array_elements(d->'labor_lines') loop
    if coalesce(length(trim(l->>'description')),0) not between 1 and 500 or coalesce(l->>'charge','')!~'^[0-9]+([.][0-9]{1,2})?$' then raise exception 'Invalid labor line.';end if;
    if (l->>'charge')::numeric>9999999 then raise exception 'Invalid labor line charge.';end if;
    line_labor:=line_labor+(l->>'charge')::numeric;
   end loop;
   if line_labor<>(d->>'labor_charge')::numeric then raise exception 'Labor lines do not match the labor charge.';end if;
  end if;
 end if;
 hours:=case when d->>'labor_basis'='fixed' then 0 when mode='itemized' or (mode='mixed' and d->>'labor_pricing'='hours') then (d->>'billable_hours')::numeric else 0 end;
 base_labor:=case when mode='itemized' then 0 else (d->>'base_labor')::numeric end;
 base_parts:=case when mode='itemized' then 0 else (d->>'base_parts')::numeric end;
 if jsonb_array_length(d->'lines')>50 then raise exception 'Too many prebuilt parts.';end if;
 for l in select value from jsonb_array_elements(d->'lines') loop
  if coalesce(l->>'pricing','') not in ('included','difference','itemized') then raise exception 'Invalid part pricing.';end if;
  foreach k in array array['quantity','included_quantity','unit_price','allowance','extra_price'] loop
   if coalesce(l->>k,'')!~'^[0-9]+([.][0-9]{1,3})?$' then raise exception 'Invalid prebuilt part price or quantity.';end if;
   n:=(l->>k)::numeric;if n>9999999 or (k='quantity' and n<=0) or (k in ('unit_price','allowance','extra_price') and n<>round(n,2)) then raise exception 'Invalid prebuilt part price or quantity.';end if;
  end loop;
  qty:=(l->>'quantity')::numeric;included:=least(qty,(l->>'included_quantity')::numeric);price:=(l->>'unit_price')::numeric;
  if mode='itemized' or (mode='mixed' and l->>'pricing'='itemized') then charge:=qty*price;
  else charge:=(qty-included)*(l->>'extra_price')::numeric+case when l->>'pricing'='difference' then included*greatest(0,price-(l->>'allowance')::numeric) else 0 end;end if;
  extras:=extras+round(charge,2);
 end loop;
 labor:=base_labor+case when d->>'labor_basis'='fixed' then (d->>'labor_charge')::numeric else round(hours*p_rate,2) end;parts:=base_parts+extras;
 if labor+parts>9999999 then raise exception 'Job price is too large.';end if;
 return jsonb_build_object('labor',labor,'parts',parts,'total',labor+parts,'expectedHours',(d->>'expected_hours')::numeric,'laborHours',hours);
end $$;
commit;
