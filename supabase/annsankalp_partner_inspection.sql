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

alter table public.food_inspection_requests add column if not exists assigned_rescue_id uuid references public.profiles(id);
alter table public.food_inspection_requests add column if not exists decision text not null default 'pending' check(decision in ('pending','cleared','suspended'));
alter table public.food_inspection_requests add column if not exists reviewed_at timestamptz;
drop policy if exists inspection_read on public.food_inspection_requests;
create policy inspection_read on public.food_inspection_requests for select to authenticated
using(ngo_id=auth.uid() or assigned_rescue_id=auth.uid() or public.get_my_role()='admin');

create or replace function public.v2_request_inspection(p_food_id uuid,p_inspection_by text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='ngo' and p.verified) then raise exception 'Verified demo NGO account required'; end if;
 if p_inspection_by is null or p_inspection_by not in ('ngo_worker','rescue_partner') then raise exception 'Choose inspector'; end if;
 if not exists(select 1 from public.food_listings f join public.food_quality_reports r on r.food_id=f.id
 where f.id=p_food_id and r.level='yellow' and f.quality_status='flagged' and f.status='available'
 and f.quantity_remaining>0 and f.expires_at>now() and lower(trim(f.description)) like 'demo%') then raise exception 'Donation is no longer eligible for inspection'; end if;
 insert into public.food_inspection_requests(food_id,ngo_id,inspection_by) values(p_food_id,auth.uid(),p_inspection_by)
 on conflict(food_id,ngo_id) do update set inspection_by=excluded.inspection_by
 where food_inspection_requests.assigned_rescue_id is null and food_inspection_requests.decision='pending';
 if not found then raise exception 'Inspection is already assigned or completed'; end if;
end;
$$;
revoke all on function public.v2_request_inspection(uuid,text) from public,anon;
grant execute on function public.v2_request_inspection(uuid,text) to authenticated;

create or replace function public.v2_get_rescue_inspections()
returns table(food_id uuid,ngo_id uuid,food_name text,pickup_address text,expires_at timestamptz,assigned boolean)
language sql stable security definer set search_path='' as $$
 select i.food_id,i.ngo_id,f.food_name::text,
 case when i.assigned_rescue_id=auth.uid() then f.pickup_address::text else 'Pickup address available after acceptance' end,
 f.expires_at,(i.assigned_rescue_id=auth.uid()) is true
 from public.food_inspection_requests i join public.food_listings f on f.id=i.food_id
 join public.food_quality_reports r on r.food_id=f.id
 where exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='rescue' and p.verified)
 and i.inspection_by='rescue_partner' and i.decision='pending' and (i.assigned_rescue_id is null or i.assigned_rescue_id=auth.uid())
 and r.level='yellow' and f.status='available' and f.expires_at>now() and lower(trim(f.description)) like 'demo%'
 order by f.expires_at;
$$;
revoke all on function public.v2_get_rescue_inspections() from public,anon;
grant execute on function public.v2_get_rescue_inspections() to authenticated;

create or replace function public.v2_accept_inspection(p_food_id uuid,p_ngo_id uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='rescue' and p.verified) then raise exception 'Verified demo rescue account required'; end if;
 update public.food_inspection_requests i set assigned_rescue_id=auth.uid()
 from public.food_listings f,public.food_quality_reports r
 where i.food_id=p_food_id and i.ngo_id=p_ngo_id and i.food_id=f.id and r.food_id=f.id
 and i.inspection_by='rescue_partner' and i.decision='pending' and i.assigned_rescue_id is null
 and r.level='yellow' and f.status='available' and f.expires_at>now() and lower(trim(f.description)) like 'demo%';
 if not found then raise exception 'Inspection already assigned or no longer open'; end if;
end;
$$;
revoke all on function public.v2_accept_inspection(uuid,uuid) from public,anon;
grant execute on function public.v2_accept_inspection(uuid,uuid) to authenticated;

create or replace function public.v2_can_inspect(p_food_id uuid,p_user_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.food_inspection_requests i join public.profiles p on p.id=p_user_id
 join public.food_listings f on f.id=i.food_id join public.food_quality_reports r on r.food_id=f.id
 where i.food_id=p_food_id and i.decision='pending' and r.level='yellow'
 and f.status='available' and f.expires_at>now() and lower(trim(f.description)) like 'demo%'
 and p.verified and ((p.role='ngo' and i.ngo_id=p_user_id and i.inspection_by='ngo_worker')
 or (p.role='rescue' and i.assigned_rescue_id=p_user_id and i.inspection_by='rescue_partner')));
$$;
revoke all on function public.v2_can_inspect(uuid,uuid) from public,anon,authenticated;
grant execute on function public.v2_can_inspect(uuid,uuid) to service_role;
create or replace function public.v2_can_read_report(p_food_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.food_listings f
 where f.id=p_food_id and (
  f.donor_id=auth.uid() or public.get_my_role()='admin'
  or (public.get_my_role()='ngo' and exists(select 1 from public.profiles p where p.id=auth.uid() and p.verified)
      and lower(trim(f.description)) like 'demo%' and
      ((f.expires_at>now() and f.status in ('available','partially_claimed')) or exists(select 1 from public.food_claims c where c.food_id=f.id and c.ngo_id=auth.uid())))
  or (public.get_my_role()='rescue' and exists(select 1 from public.profiles p where p.id=auth.uid() and p.verified)
      and (exists(select 1 from public.food_claims c join public.rescue_deliveries d on d.claim_id=c.id where c.food_id=f.id and d.rescue_partner_id=auth.uid()) or exists(select 1 from public.food_inspection_requests i where i.food_id=f.id and i.assigned_rescue_id=auth.uid())))
 ));
$$;
revoke all on function public.v2_can_read_report(uuid) from public,anon;
grant execute on function public.v2_can_read_report(uuid) to authenticated;
create or replace function public.v2_store_report(p_food_id uuid,p_donor_id uuid,p_level text,p_reasons jsonb,p_review text,p_ai boolean,p_evidence text,p_context jsonb,p_storage text,p_allergens text,p_reviewer uuid)
returns void language plpgsql security definer set search_path='' as $$
declare f public.food_listings%rowtype; old_report public.food_quality_reports%rowtype;
begin
 select * into f from public.food_listings where id=p_food_id for update;
 if not found or f.donor_id<>p_donor_id or lower(trim(coalesce(f.description,''))) not like 'demo%' or f.status::text<>'available'
 or f.quality_status::text not in ('pending','flagged') then raise exception 'Donation cannot be screened'; end if;
 if p_evidence is null then
  insert into public.food_quality_reports(food_id,donor_id,level,reasons,review,ai_generated) values(p_food_id,p_donor_id,p_level,p_reasons,p_review,p_ai);
 else
  if not public.v2_can_inspect(p_food_id,p_reviewer) then raise exception 'An assigned NGO worker or rescue partner must submit inspection evidence'; end if;
  select * into old_report from public.food_quality_reports where food_id=p_food_id for update;
  if not found or old_report.level<>'yellow' then raise exception 'Only a yellow report can be re-screened'; end if;
  update public.food_quality_reports set level=p_level,reasons=p_reasons,review=p_review,ai_generated=p_ai,
  review_history=review_history||jsonb_build_array(jsonb_build_object('previous_level',old_report.level,'previous_reasons',old_report.reasons,'evidence',p_evidence,'reviewer',p_reviewer,'reviewed_at',now()))
  where food_id=p_food_id;
  -- Existing schema confirms storage_condition is TEXT.
  update public.food_listings set screening_context=p_context,
    storage_condition=p_storage,
    allergens=p_allergens where id=p_food_id;
 end if;
 if p_evidence is not null and p_level in ('green','red') then
  update public.food_inspection_requests set decision=case when p_level='green' then 'cleared' else 'suspended' end,reviewed_at=now() where food_id=p_food_id and decision='pending';
 end if;
 if p_level='green' then
  update public.food_listings set quality_status='screened' where id=p_food_id;
 else
  update public.food_listings set quality_status='flagged' where id=p_food_id;
 end if;
end;
$$;
revoke all on function public.v2_store_report(uuid,uuid,text,jsonb,text,boolean,text,jsonb,text,text,uuid) from public,anon,authenticated;
grant execute on function public.v2_store_report(uuid,uuid,text,jsonb,text,boolean,text,jsonb,text,text,uuid) to service_role;



notify pgrst, 'reload schema';
commit;
