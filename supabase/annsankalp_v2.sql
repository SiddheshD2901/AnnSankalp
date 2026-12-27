-- Run in the Supabase SQL Editor only on the existing AnnSankalp prototype.
-- Additive migration. Real-world operations are not enabled.
begin;
-- Existing database uses column-level INSERT grants.
alter table public.food_listings add column if not exists screening_context jsonb not null default '{}'::jsonb;
alter table public.food_listings add column if not exists donation_mode text not null default 'split';
grant insert (screening_context, donation_mode) on public.food_listings to authenticated;
-- Only the new fields are granted; status and quality status remain protected.
do $$ begin
 if not exists(select 1 from pg_constraint where conrelid='public.food_listings'::regclass and conname='v2_valid_donation_mode') then
  alter table public.food_listings add constraint v2_valid_donation_mode check (donation_mode in ('split','single'));
 end if;
end; $$;

create table if not exists public.food_quality_reports(
 food_id uuid primary key references public.food_listings(id) on delete cascade,
 donor_id uuid not null references public.profiles(id),
 level text not null check(level in ('green','yellow','red')),
 reasons jsonb not null,
 review text not null,
 ai_generated boolean not null default false,
 review_history jsonb not null default '[]'::jsonb,
 created_at timestamptz not null default now()
);
alter table public.food_quality_reports add column if not exists review_history jsonb not null default '[]'::jsonb;
alter table public.food_quality_reports enable row level security;
revoke all on public.food_quality_reports from public,anon,authenticated;
grant select on public.food_quality_reports to authenticated;
grant select,insert,update,delete on public.food_quality_reports to service_role;
create or replace function public.v2_can_read_report(p_food_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.food_listings f
 where f.id=p_food_id and (
  f.donor_id=auth.uid() or public.get_my_role()='admin'
  or (public.get_my_role()='ngo' and exists(select 1 from public.profiles p where p.id=auth.uid() and p.verified)
      and lower(trim(f.description)) like 'demo%' and
      ((f.expires_at>now() and f.status in ('available','partially_claimed')) or exists(select 1 from public.food_claims c where c.food_id=f.id and c.ngo_id=auth.uid())))
  or (public.get_my_role()='rescue' and exists(select 1 from public.profiles p where p.id=auth.uid() and p.verified)
      and exists(select 1 from public.food_claims c join public.rescue_deliveries d on d.claim_id=c.id where c.food_id=f.id and d.rescue_partner_id=auth.uid()))
 ));
$$;
revoke all on function public.v2_can_read_report(uuid) from public,anon;
grant execute on function public.v2_can_read_report(uuid) to authenticated;
drop policy if exists report_read on public.food_quality_reports;
create policy report_read on public.food_quality_reports for select to authenticated using(public.v2_can_read_report(food_id));
-- Donors and administrators retain their existing access. NGO browse is a verified, demo-only view.
drop policy if exists food_listing_read on public.food_listings;
create policy food_listing_read on public.food_listings for select to authenticated using (
 donor_id=auth.uid() or public.get_my_role()='admin'
 or (public.get_my_role()='ngo' and exists(select 1 from public.profiles p where p.id=auth.uid() and p.verified)
 and lower(trim(description)) like 'demo%' and status in ('available','partially_claimed')
 and quality_status='screened' and expires_at>now() and quantity_remaining>0)
);
-- Report hold preview contains no names, pickup addresses or personal data.
create or replace function public.v2_quality_holds()
returns table(id uuid,food_name text,quality_level text,expires_at timestamptz)
language sql stable security definer set search_path='' as $$
 select f.id,f.food_name::text,r.level,f.expires_at::timestamptz
 from public.food_listings f join public.food_quality_reports r on r.food_id=f.id
 where exists(select 1 from public.profiles p where p.id=auth.uid() and p.role::text='ngo' and p.verified)
 and r.level in ('yellow','red') and f.expires_at>now()
 and lower(trim(f.description)) like 'demo%';
$$;
revoke all on function public.v2_quality_holds() from public,anon;
grant execute on function public.v2_quality_holds() to authenticated;
-- Server-side invariant: held reports cannot be made claimable by an older admin action.
create or replace function public.v2_hold_guard() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' then
  if auth.role() is distinct from 'service_role' and exists(select 1 from public.food_quality_reports r where r.food_id=new.id)
  and (new.screening_context is distinct from old.screening_context or new.storage_condition is distinct from old.storage_condition
  or new.prepared_at is distinct from old.prepared_at or new.expires_at is distinct from old.expires_at
  or new.allergens is distinct from old.allergens or new.food_category is distinct from old.food_category or new.donation_mode is distinct from old.donation_mode)
  then raise exception 'Screened food evidence is locked; request admin review'; end if;
 end if;
 if new.quality_status::text='screened' and (
 exists(select 1 from public.food_quality_reports r where r.food_id=new.id and r.level in ('yellow','red'))
 or (new.screening_context <> '{}'::jsonb and not exists(select 1 from public.food_quality_reports r where r.food_id=new.id and r.level='green'))
 ) then
   raise exception 'Food screening is on hold; evidence must be corrected and screened again.';
 end if;
 return new;
end;
$$;
drop trigger if exists v2_hold_guard on public.food_listings;
create trigger v2_hold_guard before insert or update on public.food_listings for each row execute function public.v2_hold_guard();
-- Lock listing before claims; preserve existing atomic claim RPC and full-quantity rule for individual donors.
create or replace function public.v2_claim_guard() returns trigger
language plpgsql security definer set search_path='' as $$
declare f public.food_listings%rowtype;
begin
 select * into f from public.food_listings where id=new.food_id for update;
 if not found or f.expires_at<=now() or f.quality_status::text<>'screened'
 or exists(select 1 from public.food_quality_reports r where r.food_id=new.food_id and r.level in ('yellow','red')) then
 raise exception 'Listing is not eligible for claim.';
 end if;
 if f.donation_mode='single' and (new.quantity_claimed<>f.quantity_total or exists(select 1 from public.food_claims c where c.food_id=new.food_id)) then
 raise exception 'Individual donation must be claimed as one complete batch.';
 end if;
 return new;
end;
$$;
drop trigger if exists v2_claim_guard on public.food_claims;
create trigger v2_claim_guard before insert on public.food_claims for each row execute function public.v2_claim_guard();
-- Atomically save the screening report and update the listing using the service role only.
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
  if not exists(select 1 from public.profiles p where p.id=p_reviewer and p.role::text='admin') then raise exception 'Admin review required'; end if;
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
 if p_level='green' then
  update public.food_listings set quality_status='screened' where id=p_food_id;
 else
  update public.food_listings set quality_status='flagged' where id=p_food_id;
 end if;
end;
$$;
revoke all on function public.v2_store_report(uuid,uuid,text,jsonb,text,boolean,text,jsonb,text,text,uuid) from public,anon,authenticated;
grant execute on function public.v2_store_report(uuid,uuid,text,jsonb,text,boolean,text,jsonb,text,text,uuid) to service_role;


create table if not exists public.sponsor_pledges_v2(
 id uuid primary key default gen_random_uuid(), sponsor_id uuid not null references public.profiles(id),
 category text not null check(category in ('Insulated delivery bags','Transportation support','Food thermometers','Hygiene kits','Other logistics support')),
 units integer not null check(units between 1 and 10000), note text not null default '' check(length(note)<=500),
 status text not null default 'pending' check(status in ('pending','acknowledged')), created_at timestamptz not null default now()
);
create table if not exists public.rescue_service_logs_v2(
 id uuid primary key default gen_random_uuid(), volunteer_id uuid not null references public.profiles(id), delivery_id uuid not null references public.rescue_deliveries(id),
 minutes integer not null check(minutes between 1 and 720), note text not null check(length(note) between 1 and 500),
 status text not null default 'pending' check(status in ('pending','approved','rejected')), created_at timestamptz not null default now(),
 unique(volunteer_id,delivery_id)
);
alter table public.sponsor_pledges_v2 enable row level security;
alter table public.rescue_service_logs_v2 enable row level security;
revoke all on public.sponsor_pledges_v2,public.rescue_service_logs_v2 from public,anon,authenticated;
grant select,insert on public.sponsor_pledges_v2,public.rescue_service_logs_v2 to authenticated;
grant update(status) on public.sponsor_pledges_v2,public.rescue_service_logs_v2 to authenticated;
drop policy if exists pledge_select on public.sponsor_pledges_v2;
create policy pledge_select on public.sponsor_pledges_v2 for select to authenticated using(sponsor_id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role::text='admin'));
drop policy if exists pledge_create on public.sponsor_pledges_v2;
create policy pledge_create on public.sponsor_pledges_v2 for insert to authenticated with check(sponsor_id=auth.uid() and status='pending' and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role::text='sponsor'));
drop policy if exists pledge_review on public.sponsor_pledges_v2;
create policy pledge_review on public.sponsor_pledges_v2 for update to authenticated using(exists(select 1 from public.profiles p where p.id=auth.uid() and p.role::text='admin')) with check(exists(select 1 from public.profiles p where p.id=auth.uid() and p.role::text='admin'));
drop policy if exists service_select on public.rescue_service_logs_v2;
create policy service_select on public.rescue_service_logs_v2 for select to authenticated using(volunteer_id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role::text='admin'));
drop policy if exists service_create on public.rescue_service_logs_v2;
create policy service_create on public.rescue_service_logs_v2 for insert to authenticated with check(volunteer_id=auth.uid() and status='pending' and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role::text='rescue' and p.verified));
-- Validate the original assigned and confirmed delivery even when called outside the UI.
create or replace function public.v2_validate_service_log() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.rescue_deliveries d join public.food_claims c on c.id=d.claim_id join public.food_listings f on f.id=c.food_id
 where d.id=new.delivery_id and d.rescue_partner_id=new.volunteer_id and d.delivery_status='delivered' and lower(trim(f.description)) like 'demo%') then
 raise exception 'Service report requires your confirmed demonstration delivery';
 end if;
 return new;
end;
$$;
drop trigger if exists v2_validate_service_log on public.rescue_service_logs_v2;
create trigger v2_validate_service_log before insert on public.rescue_service_logs_v2 for each row execute function public.v2_validate_service_log();
-- Automatically record elapsed job time for review, not GPS-tracked hours or college credit.
create or replace function public.v2_auto_service_log() returns trigger
language plpgsql security definer set search_path='' as $$
declare mins integer;
begin
 if old.delivery_status is distinct from 'delivered' and new.delivery_status='delivered'
 and new.rescue_partner_id is not null and new.accepted_at is not null and new.delivered_at is not null
 and exists(select 1 from public.food_claims c join public.food_listings f on f.id=c.food_id where c.id=new.claim_id and lower(trim(f.description)) like 'demo%') then
  mins=floor(extract(epoch from (new.delivered_at-new.accepted_at))/60)::integer;
  if mins between 1 and 720 then
   insert into public.rescue_service_logs_v2(volunteer_id,delivery_id,minutes,note)
   values(new.rescue_partner_id,new.id,mins,'System-recorded elapsed demo job time, from acceptance to NGO confirmation. Admin review required.')
   on conflict(volunteer_id,delivery_id) do nothing;
  end if;
 end if;
 return new;
end;
$$;
drop trigger if exists v2_auto_service_log on public.rescue_deliveries;
create trigger v2_auto_service_log after update of delivery_status on public.rescue_deliveries for each row execute function public.v2_auto_service_log();
drop policy if exists service_review on public.rescue_service_logs_v2;
create policy service_review on public.rescue_service_logs_v2 for update to authenticated using(exists(select 1 from public.profiles p where p.id=auth.uid() and p.role::text='admin')) with check(exists(select 1 from public.profiles p where p.id=auth.uid() and p.role::text='admin'));


create table if not exists public.ngo_match_preferences (
 ngo_id uuid primary key references public.profiles(id) on delete cascade,
 area text not null, quantity_needed integer not null check(quantity_needed>0),
 quantity_unit text not null default 'meals', latitude double precision, longitude double precision,
 needed_by timestamptz not null, updated_at timestamptz not null default now()
);
alter table public.ngo_match_preferences add column if not exists remaining_needed integer check(remaining_needed>=0);
alter table public.ngo_match_preferences enable row level security;
revoke all on public.ngo_match_preferences from public,anon;
grant select,insert,update on public.ngo_match_preferences to authenticated;
drop policy if exists v2_capacity_owner on public.ngo_match_preferences;
create policy v2_capacity_owner on public.ngo_match_preferences for all to authenticated using(ngo_id=auth.uid() and public.get_my_role()='ngo') with check(ngo_id=auth.uid() and public.get_my_role()='ngo');
drop policy if exists v2_capacity_restrict on public.ngo_match_preferences;
create policy v2_capacity_restrict on public.ngo_match_preferences as restrictive for all to authenticated using(ngo_id=auth.uid() and public.get_my_role()='ngo') with check(ngo_id=auth.uid() and public.get_my_role()='ngo');

-- Original claim_food signature and UUID return are preserved; capacity is now atomic
-- for both old and new clients. All claims serialize on the food row.
create or replace function public.claim_food(p_food_id uuid,p_quantity integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare f public.food_listings%rowtype; pref public.ngo_match_preferences%rowtype; remaining integer; claim_id uuid;
begin
 if not exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='ngo' and p.verified) then
  raise exception 'Verified NGO account required';
 end if;
 if p_quantity is null or p_quantity<=0 then raise exception 'Positive quantity required'; end if;
 select * into f from public.food_listings where id=p_food_id for update;
 if not found or f.expires_at<=now() or f.quality_status<>'screened'
 or f.status not in ('available','partially_claimed') or lower(trim(coalesce(f.description,''))) not like 'demo%'
 or f.quantity_remaining<p_quantity then raise exception 'Donation unavailable or insufficient quantity'; end if;
 if f.donation_mode='single' and p_quantity<>f.quantity_remaining then raise exception 'Claim the entire individual donation'; end if;
 if f.food_category<>'packaged' then
  select * into pref from public.ngo_match_preferences where ngo_id=auth.uid() and needed_by>now() for update;
  if found then
   remaining=coalesce(pref.remaining_needed,pref.quantity_needed)::integer;
   if p_quantity>remaining then raise exception 'Claim exceeds remaining meal need'; end if;
  end if;
 end if;
 insert into public.food_claims(food_id,ngo_id,quantity_claimed) values(p_food_id,auth.uid(),p_quantity) returning id into claim_id;
 update public.food_listings set quantity_remaining=quantity_remaining-p_quantity,
 status=case when quantity_remaining-p_quantity=0 then 'claimed' else 'partially_claimed' end where id=p_food_id;
 if remaining is not null then
  update public.ngo_match_preferences set remaining_needed=remaining-p_quantity,updated_at=now() where ngo_id=auth.uid();
 end if;
 insert into public.notifications(user_id,title,message) values(f.donor_id,'New Food Claim','An NGO has claimed part or all of your demonstration donation.');
 return claim_id;
end;
$$;
revoke all on function public.claim_food(uuid,integer) from public,anon,authenticated;
grant execute on function public.claim_food(uuid,integer) to authenticated;
create or replace function public.v2_claim_with_capacity(p_food_id uuid,p_quantity integer)
returns void language plpgsql security invoker set search_path='' as $$
begin perform public.claim_food(p_food_id,p_quantity); end;
$$;
revoke all on function public.v2_claim_with_capacity(uuid,integer) from public,anon;
grant execute on function public.v2_claim_with_capacity(uuid,integer) to authenticated;

-- Area matching is approximate, not a GPS route or ETA.
create or replace function public.v2_find_matching_ngos(p_food_id uuid)
returns table(ngo_name text,area text,quantity_needed integer,suggested_quantity integer,quantity_unit text,distance_km numeric,needed_by timestamptz,match_score integer)
language plpgsql stable security definer set search_path='' as $$
declare f public.food_listings%rowtype; r text;
begin
 select p.role::text into r from public.profiles p where p.id=auth.uid();
 select * into f from public.food_listings where id=p_food_id;
 if not found or r is null or r not in ('donor','admin') or (r='donor' and f.donor_id<>auth.uid()) or f.quality_status::text<>'screened'
 or f.expires_at<=now() or f.food_category::text='packaged' or f.quantity_remaining<=0 or lower(trim(coalesce(f.description,''))) not like 'demo%' then
 raise exception 'Choose an eligible demo meal donation';
 end if;
 return query
 select p.full_name::text,n.area::text,coalesce(n.remaining_needed,n.quantity_needed)::integer,
 least(coalesce(n.remaining_needed,n.quantity_needed),f.quantity_remaining)::integer,
 'meals'::text,
 case when f.latitude is not null and f.longitude is not null and n.latitude is not null and n.longitude is not null
 then round((6371*acos(least(1.0,greatest(-1.0,sin(radians(f.latitude))*sin(radians(n.latitude))+cos(radians(f.latitude))*cos(radians(n.latitude))*cos(radians(n.longitude-f.longitude)))) )::numeric,2)
 else null::numeric end,
 n.needed_by::timestamptz,
 (case when position(lower(n.area::text) in lower(f.pickup_address::text))>0 then 60 else 0 end + least(40,round(40*least(coalesce(n.remaining_needed,n.quantity_needed),f.quantity_remaining)::numeric/greatest(1,f.quantity_remaining))::integer))::integer
 from public.ngo_match_preferences n join public.profiles p on p.id=n.ngo_id
 where p.role::text='ngo' and p.verified and n.needed_by>now() and coalesce(n.remaining_needed,n.quantity_needed)>0 and n.quantity_unit::text in ('meals','servings')
 order by 8 desc, 7;
end;
$$;
revoke all on function public.v2_find_matching_ngos(uuid) from public,anon;
grant execute on function public.v2_find_matching_ngos(uuid) to authenticated;
-- A helper for the optional rescue dashboard update.
create or replace function public.v2_rescue_report_foods()
returns table(delivery_id uuid,food_id uuid) language sql stable security definer set search_path='' as $$
 select d.id,c.food_id from public.rescue_deliveries d join public.food_claims c on c.id=d.claim_id
 where d.rescue_partner_id=auth.uid() and public.get_my_role()='rescue'
 and exists(select 1 from public.profiles p where p.id=auth.uid() and p.verified);
$$;
revoke all on function public.v2_rescue_report_foods() from public,anon;
grant execute on function public.v2_rescue_report_foods() to authenticated;
-- The copied editor history omitted the NGO delivery RPCs. Restore only
-- missing signatures; never overwrite versions that still exist in Supabase.
do $outer$
begin
 if to_regprocedure('public.get_ngo_rescue_deliveries()') is null then
  execute $definition$
   create function public.get_ngo_rescue_deliveries()
   returns table(claim_id uuid,delivery_id uuid,food_name text,quantity integer,claim_status text,delivery_status text,expires_at timestamptz)
   language sql stable security definer set search_path='' as $body$
    select c.id,d.id,f.food_name,c.quantity_claimed,c.status,d.delivery_status,f.expires_at
    from public.food_claims c join public.food_listings f on f.id=c.food_id
    left join public.rescue_deliveries d on d.claim_id=c.id
    where c.ngo_id=auth.uid() and public.get_my_role()='ngo'
    and lower(trim(f.description)) like 'demo%'
    order by c.claimed_at desc
   $body$
  $definition$;
  revoke all on function public.get_ngo_rescue_deliveries() from public,anon;
  grant execute on function public.get_ngo_rescue_deliveries() to authenticated;
 end if;
 if to_regprocedure('public.request_rescue_delivery(uuid,text)') is null then
  execute $definition$
   create function public.request_rescue_delivery(p_claim_id uuid,p_dropoff_address text)
   returns void language plpgsql security definer set search_path='' as $body$
   begin
    if not exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='ngo' and p.verified) then raise exception 'Verified NGO required'; end if;
    if p_dropoff_address is null or length(trim(p_dropoff_address)) not between 5 and 500 then raise exception 'Valid demo destination required'; end if;
    insert into public.rescue_deliveries(claim_id,pickup_address,dropoff_address,packaging_required)
    select c.id,f.pickup_address,trim(p_dropoff_address),f.packaging_required
    from public.food_claims c join public.food_listings f on f.id=c.food_id
    where c.id=p_claim_id and c.ngo_id=auth.uid() and c.status='claimed' and f.quality_status='screened'
    and f.expires_at>now() and lower(trim(f.description)) like 'demo%'
    on conflict(claim_id) do nothing;
    if not found then raise exception 'Claim not eligible or delivery already requested'; end if;
   end;
   $body$
  $definition$;
  revoke all on function public.request_rescue_delivery(uuid,text) from public,anon;
  grant execute on function public.request_rescue_delivery(uuid,text) to authenticated;
 end if;
 if to_regprocedure('public.confirm_rescue_delivery(uuid)') is null then
  execute $definition$
   create function public.confirm_rescue_delivery(p_delivery_id uuid)
   returns void language plpgsql security definer set search_path='' as $body$
   declare claim_ref uuid; listing_ref uuid;
   begin
    if not exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='ngo' and p.verified) then raise exception 'Verified NGO account required'; end if;
    update public.rescue_deliveries d set delivery_status='delivered',delivered_at=now()
    from public.food_claims c,public.food_listings f
    where d.id=p_delivery_id and d.claim_id=c.id and c.food_id=f.id and c.ngo_id=auth.uid()
    and d.delivery_status='awaiting_confirmation' and lower(trim(f.description)) like 'demo%'
    and f.expires_at>now() and f.quality_status='screened'
    returning d.claim_id,c.food_id into claim_ref,listing_ref;
    if not found then raise exception 'Delivery not eligible for confirmation'; end if;
    update public.food_claims set status='collected',collected_at=now() where id=claim_ref;
    update public.food_listings f set status='collected' where f.id=listing_ref and f.quantity_remaining=0
    and not exists(select 1 from public.food_claims c where c.food_id=f.id and c.status not in ('collected','cancelled'));
   end;
   $body$
  $definition$;
  revoke all on function public.confirm_rescue_delivery(uuid) from public,anon;
  grant execute on function public.confirm_rescue_delivery(uuid) to authenticated;
 end if;
end;
$outer$;


-- Restore role-scoped map access for rescue partners.
CREATE OR REPLACE FUNCTION public.get_operations_data()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_role TEXT;
BEGIN

    v_role := public.get_my_role();

    IF auth.uid() IS NULL
        OR v_role IS NULL
        OR v_role NOT IN ('admin', 'donor', 'ngo', 'rescue')
    THEN
        RAISE EXCEPTION 'Access denied';
    END IF;

    RETURN jsonb_build_object(

        'role', v_role,

        'foods', (
            SELECT COALESCE(jsonb_agg(x), '[]'::JSONB)
            FROM (
                SELECT
                    f.id,
                    f.food_name,
                    f.quantity_total,
                    f.quantity_remaining,
                    f.quantity_unit,
                    f.status,
                    f.quality_status,
                    f.expires_at,
                    f.created_at,

                    CASE
                        WHEN lower(trim(f.description)) LIKE 'demo%'
                        THEN f.latitude
                        ELSE NULL
                    END AS latitude,

                    CASE
                        WHEN lower(trim(f.description)) LIKE 'demo%'
                        THEN f.longitude
                        ELSE NULL
                    END AS longitude,

                    COALESCE(
                        lower(trim(f.description)) LIKE 'demo%',
                        false
                    ) AS is_demo

                FROM public.food_listings f

                WHERE
                    v_role = 'admin'
                    OR (
                        v_role = 'donor'
                        AND f.donor_id = auth.uid()
                    )
                    OR (
                        v_role = 'ngo'
                        AND EXISTS(select 1 from public.profiles p where p.id=auth.uid() and p.verified)
                        AND f.status IN (
                            'available',
                            'partially_claimed'
                        )
                        AND f.quality_status = 'screened'
                        AND f.expires_at > now()
                        AND lower(trim(f.description)) LIKE 'demo%'
                    )

                    OR (
                      v_role='rescue' AND lower(trim(f.description)) like 'demo%'
                      AND EXISTS (select 1 from public.food_claims c join public.rescue_deliveries d on d.claim_id=c.id
                      where c.food_id=f.id and d.rescue_partner_id=auth.uid())
                    )
                ORDER BY f.created_at DESC

            ) x
        ),

        'claims', (
            SELECT COALESCE(jsonb_agg(y), '[]'::JSONB)
            FROM (
                SELECT
                    c.id,
                    f.food_name,
                    c.quantity_claimed,
                    f.quantity_unit,
                    c.status,
                    c.claimed_at,

                    COALESCE(
                        lower(trim(f.description)) LIKE 'demo%',
                        false
                    ) AS is_demo,

                    EXISTS (
                        SELECT 1
                        FROM public.rescue_deliveries d
                        WHERE d.claim_id = c.id
                        AND d.delivery_status <> 'cancelled'
                    ) AS rescue_assigned

                FROM public.food_claims c

                JOIN public.food_listings f
                    ON f.id = c.food_id

                WHERE
                    v_role = 'admin'
                    OR (
                        v_role = 'donor'
                        AND f.donor_id = auth.uid()
                    )
                    OR (
                        v_role = 'ngo'
                        AND c.ngo_id = auth.uid()
                    )

                    OR (
                      v_role='rescue' AND lower(trim(f.description)) like 'demo%'
                      AND EXISTS (select 1 from public.rescue_deliveries d where d.claim_id=c.id and d.rescue_partner_id=auth.uid())
                    )
                ORDER BY c.claimed_at DESC

            ) y
        )
    );

END;
$$;
revoke all on function public.get_operations_data() from public,anon;
grant execute on function public.get_operations_data() to authenticated;

-- Explicit admin action for the isolated hackathon demo; does not verify email
-- or certify any real-world organization.
create or replace function public.v2_set_demo_partner_verification(p_user_id uuid,p_verified boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 if public.get_my_role() is distinct from 'admin' then raise exception 'Admin required'; end if;
 if p_verified is null then raise exception 'Choose verification status'; end if;
 update public.profiles set verified=p_verified where id=p_user_id and role in ('ngo','rescue');
 if not found then raise exception 'Choose an NGO or rescue partner'; end if;
end;
$$;
revoke all on function public.v2_set_demo_partner_verification(uuid,boolean) from public,anon;
grant execute on function public.v2_set_demo_partner_verification(uuid,boolean) to authenticated;
commit;
