-- Product feedback routes from each shop to the platform owner's inbox.
-- No email delivery, operational-request changes, or public submission endpoint.
begin;
alter table public.shop_product_feedback drop constraint if exists shop_product_feedback_kind_check;
alter table public.shop_product_feedback add constraint shop_product_feedback_kind_check check(kind in ('bug','idea','usability','general','easier'));
alter policy feedback_read on public.shop_product_feedback using(public.is_platform_admin() or public.has_shop_role(shop_id,array['owner','admin']) or (submitted_by=(select auth.uid()) and public.has_shop_role(shop_id,array['owner','admin','foreman','service_writer','technician','read_only'])));
alter table public.shop_product_feedback add column if not exists severity text not null default 'normal' check(severity in ('low','normal','high','urgent'));
alter table public.shop_product_feedback add column if not exists updated_at timestamptz not null default now();
grant insert(severity) on public.shop_product_feedback to authenticated;
create index if not exists shop_product_feedback_triage on public.shop_product_feedback(status,severity,created_at desc);

create or replace function public.platform_feedback_inbox(p_status text default 'open',p_kind text default null,p_page text default null,p_severity text default null,p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path='' as $$
declare answer jsonb;
begin
 if auth.uid() is null or not public.is_platform_admin() then raise exception 'Platform feedback access required';end if;
 if p_offset is null or p_offset<0 or p_offset>100000 or (p_status is not null and p_status not in ('open','new','reviewing','planned','resolved')) or (p_kind is not null and p_kind not in ('bug','idea','usability','general','easier')) or (p_severity is not null and p_severity not in ('low','normal','high','urgent')) or length(coalesce(p_page,''))>200 then raise exception 'Invalid feedback filters';end if;
 with filtered as (
 select f.*,s.name as shop_name from public.shop_product_feedback f join public.shops s on s.id=f.shop_id
 where (p_status is null or (p_status='open' and f.status<>'resolved') or f.status=p_status)
 and (p_kind is null or f.kind=p_kind) and (p_page is null or f.page=p_page) and (p_severity is null or f.severity=p_severity)
 ), page_rows as (
 select id,shop_name,kind,page,message,severity,status,created_at,updated_at from filtered
 order by case severity when 'urgent' then 4 when 'high' then 3 when 'normal' then 2 else 1 end desc,created_at desc,id desc limit 20 offset p_offset
 )
 select jsonb_build_object(
 'total',(select count(*) from filtered),'rows',coalesce((select jsonb_agg(to_jsonb(r)) from page_rows r),'[]'::jsonb),
 'summary',(select jsonb_build_object('total',count(*),'open',count(*) filter(where status<>'resolved'),'urgent',count(*) filter(where severity='urgent' and status<>'resolved'),'new',count(*) filter(where status='new')) from public.shop_product_feedback),
 'by_type',coalesce((select jsonb_agg(to_jsonb(x)) from(select kind as label,count(*) as count from public.shop_product_feedback group by kind order by count(*) desc,kind)x),'[]'::jsonb),
 'by_page',coalesce((select jsonb_agg(to_jsonb(x)) from(select page as label,count(*) as count from public.shop_product_feedback group by page order by count(*) desc,page)x),'[]'::jsonb)
 ) into answer;
 return answer;
end $$;
revoke all on function public.platform_feedback_inbox(text,text,text,text,integer) from public,anon;
grant execute on function public.platform_feedback_inbox(text,text,text,text,integer) to authenticated;

create or replace function public.triage_shop_product_feedback(p_id uuid,p_status text,p_expected_updated_at timestamptz)
returns timestamptz language plpgsql security definer set search_path='' as $$
declare saved timestamptz;
begin
 if auth.uid() is null or not public.is_platform_admin() then raise exception 'Platform feedback access required';end if;
 if p_status is null or p_status not in ('new','reviewing','planned','resolved') then raise exception 'Invalid feedback status';end if;
 update public.shop_product_feedback set status=p_status,updated_at=clock_timestamp() where id=p_id and updated_at=p_expected_updated_at returning updated_at into saved;
 if saved is null then raise exception 'Feedback changed or is unavailable. Refresh before updating';end if;
 return saved;
end $$;
revoke all on function public.triage_shop_product_feedback(uuid,text,timestamptz) from public,anon;
grant execute on function public.triage_shop_product_feedback(uuid,text,timestamptz) to authenticated;
commit;
