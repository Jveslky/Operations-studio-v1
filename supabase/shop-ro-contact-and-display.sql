begin;
alter table public.shop_product_feedback drop constraint if exists shop_product_feedback_kind_check;
alter table public.shop_product_feedback add constraint shop_product_feedback_kind_check check(kind in ('bug','idea','usability','general','easier'));
alter policy feedback_read on public.shop_product_feedback using(public.is_platform_admin() or public.has_shop_role(shop_id,array['owner','admin']) or (submitted_by=(select auth.uid()) and public.has_shop_role(shop_id,array['owner','admin','foreman','service_writer','technician','read_only'])));
create table if not exists public.shop_estimate_display_settings(
 shop_id uuid primary key references public.shops(id),
 visible_fees text[] not null default array['supplies','environmental','misc','discount'] check(visible_fees <@ array['supplies','environmental','misc','discount']::text[])
);
alter table public.shop_estimate_display_settings enable row level security;
revoke all on public.shop_estimate_display_settings from public,anon,authenticated;
grant select,insert on public.shop_estimate_display_settings to authenticated;
grant update(visible_fees) on public.shop_estimate_display_settings to authenticated;
create policy estimate_display_read on public.shop_estimate_display_settings for select to authenticated using(public.is_shop_member(shop_id));
create policy estimate_display_insert on public.shop_estimate_display_settings for insert to authenticated with check(public.has_shop_role(shop_id,array['owner','admin']));
create policy estimate_display_update on public.shop_estimate_display_settings for update to authenticated using(public.has_shop_role(shop_id,array['owner','admin'])) with check(public.has_shop_role(shop_id,array['owner','admin']));
create or replace function public.update_shop_ro_contact(p_ro uuid,p_ro_updated timestamptz,p_customer_updated timestamptz,p_unit_updated timestamptz,p_customer jsonb,p_unit jsonb)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare r shop_repair_orders;c "Customers";u customer_units;
begin
 select * into r from shop_repair_orders where id=p_ro for update;
 if r.id is null or auth.uid() is null or not has_shop_role(r.shop_id,array['owner','admin','service_writer']) or not shop_has_permission(r.shop_id,'customers.write') or not shop_has_permission(r.shop_id,'repair_orders.write') then raise exception 'Office customer and repair-order access required';end if;
 if r.updated_at is distinct from p_ro_updated then raise exception 'Repair order changed. Reload before editing contact details';end if;
 select * into c from "Customers" where id::text=r.customer_id and shop_id=r.shop_id for update;
 select * into u from customer_units where id::text=r.unit_id and shop_id=r.shop_id and customer_id=c.id for update;
 if c.id is null or u.id is null or c.archived or u.archived then raise exception 'Linked customer or vehicle is unavailable';end if;
 if c.updated_at is distinct from p_customer_updated or u.updated_at is distinct from p_unit_updated then raise exception 'Customer or vehicle changed. Reopen this panel before saving';end if;
 if length(btrim(coalesce(p_customer->>'name',''))) not between 1 and 200 or length(coalesce(p_customer->>'contact_name',''))>200 or length(coalesce(p_customer->>'phone',''))>100 or length(coalesce(p_customer->>'email',''))>254 or length(btrim(coalesce(p_unit->>'name',''))) not between 1 and 300 or length(coalesce(p_unit->>'serial',''))>100 or length(coalesce(p_unit->>'year',''))>10 or length(coalesce(p_unit->>'make',''))>100 or length(coalesce(p_unit->>'model',''))>100 then raise exception 'Check customer and vehicle field lengths';end if;
 update "Customers" set name=btrim(p_customer->>'name'),contact_name=btrim(p_customer->>'contact_name'),phone=btrim(p_customer->>'phone'),email=btrim(p_customer->>'email'),updated_at=now() where id=c.id and shop_id=r.shop_id;
 update customer_units set name=btrim(p_unit->>'name'),serial=btrim(p_unit->>'serial'),year=btrim(p_unit->>'year'),make=btrim(p_unit->>'make'),model=btrim(p_unit->>'model'),updated_at=now() where id=u.id and shop_id=r.shop_id;
 update shop_repair_orders set customer_name=btrim(p_customer->>'name'),unit_name=btrim(p_unit->>'name') where id=r.id and shop_id=r.shop_id returning * into r;
 return jsonb_build_object('customer_name',r.customer_name,'unit_name',r.unit_name,'updated_at',r.updated_at);
end$$;
revoke all on function public.update_shop_ro_contact(uuid,timestamptz,timestamptz,timestamptz,jsonb,jsonb) from public,anon;
grant execute on function public.update_shop_ro_contact(uuid,timestamptz,timestamptz,timestamptz,jsonb,jsonb) to authenticated;
commit;
