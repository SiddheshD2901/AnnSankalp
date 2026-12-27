-- Add conditional claims for yellow demo listings without bypassing final safety checks.
begin;
create table if not exists public.food_inspection_requests(
 food_id uuid not null references public.food_listings(id) on delete cascade,
 ngo_id uuid not null references public.profiles(id) on delete cascade,
 inspection_by text not null check(inspection_by in ('ngo_worker','rescue_partner')),
 created_at timestamptz not null default now(),
 primary key(food_id,ngo_id)
);
alter table public.food_inspection_requests enable row level security;
revoke all on public.food_inspection_requests from public,anon,authenticated;
grant select on public.food_inspection_requests to authenticated;
drop policy if exists inspection_read on public.food_inspection_requests;
create policy inspection_read on public.food_inspection_requests for select to authenticated
using(ngo_id=auth.uid() or public.get_my_role()='admin');
create or replace function public.v2_request_inspection(p_food_id uuid,p_inspection_by text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='ngo' and p.verified) then
  raise exception 'Verified NGO account required';
 end if;
 if p_inspection_by is null or p_inspection_by not in ('ngo_worker','rescue_partner') then
  raise exception 'Choose a person to inspect';
 end if;
 if not exists(select 1 from public.food_listings f join public.food_quality_reports r on r.food_id=f.id
  where f.id=p_food_id and r.level='yellow' and f.quality_status='flagged'
  and f.status in ('available','partially_claimed') and f.quantity_remaining>0 and f.expires_at>now()
  and lower(trim(f.description)) like 'demo%') then
  raise exception 'This donation no longer accepts inspection requests';
 end if;
 insert into public.food_inspection_requests(food_id,ngo_id,inspection_by)
 values(p_food_id,auth.uid(),p_inspection_by)
 on conflict(food_id,ngo_id) do update set inspection_by=excluded.inspection_by;
end;
$$;
revoke all on function public.v2_request_inspection(uuid,text) from public,anon;
grant execute on function public.v2_request_inspection(uuid,text) to authenticated;
commit;
