-- Test first. Product feedback is separate from operational staff/PTO requests.
begin;
create table if not exists public.shop_product_feedback(
 id uuid primary key default gen_random_uuid(),
 shop_id uuid not null references public.shops(id),
 submitted_by uuid not null references auth.users(id),
 kind text not null check(kind in ('bug','idea','usability','general')),
 page text not null default '' check(length(page)<=200),
 message text not null check(length(btrim(message)) between 10 and 4000),
 status text not null default 'new' check(status in ('new','reviewing','planned','resolved')),
 created_at timestamptz not null default now()
);
create index if not exists shop_product_feedback_shop_created on public.shop_product_feedback(shop_id,created_at desc);
alter table public.shop_product_feedback enable row level security;
revoke all on public.shop_product_feedback from public,anon,authenticated;
grant select on public.shop_product_feedback to authenticated;
grant insert(id,shop_id,submitted_by,kind,page,message) on public.shop_product_feedback to authenticated;
drop policy if exists feedback_submit on public.shop_product_feedback;
create policy feedback_submit on public.shop_product_feedback for insert to authenticated with check(
 submitted_by=(select auth.uid()) and public.has_shop_role(shop_id,array['owner','admin','foreman','service_writer','technician','read_only'])
);
drop policy if exists feedback_read on public.shop_product_feedback;
create policy feedback_read on public.shop_product_feedback for select to authenticated using(
 public.has_shop_role(shop_id,array['owner','admin']) or (submitted_by=(select auth.uid()) and public.has_shop_role(shop_id,array['owner','admin','foreman','service_writer','technician','read_only']))
);
commit;
