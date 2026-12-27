-- Run after the V2 and partner-inspection migrations. Fictional demo only.
begin;
alter table public.food_inspection_requests add column if not exists requested_quantity integer;
alter table public.food_inspection_requests add column if not exists destination text;
alter table public.food_inspection_requests add column if not exists journey_stage text not null default 'requested';
alter table public.food_inspection_requests add column if not exists delivery_id uuid references public.rescue_deliveries(id);
alter table public.food_inspection_requests add column if not exists accepted_at timestamptz;

create or replace function public.v3_quality_holds()
returns table(id uuid,food_name text,quality_level text,expires_at timestamptz,quantity_remaining integer,food_category text,donation_mode text)
language sql stable security definer set search_path='' as $$
 select f.id,f.food_name::text,r.level,f.expires_at,f.quantity_remaining,f.food_category::text,f.donation_mode::text
 from public.food_listings f join public.food_quality_reports r on r.food_id=f.id
 where exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='ngo' and p.verified)
 and r.level in ('yellow','red') and f.expires_at>now() and f.status in ('available','partially_claimed')
 and f.quantity_remaining>0 and lower(trim(f.description)) like 'demo%';
$$;
revoke all on function public.v3_quality_holds() from public,anon;
grant execute on function public.v3_quality_holds() to authenticated;

create or replace function public.v3_request_rescue(p_food_id uuid,p_quantity integer,p_destination text)
returns void language plpgsql security definer set search_path='' as $$
declare f public.food_listings%rowtype; pref public.ngo_match_preferences%rowtype;
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and role='ngo' and verified) then raise exception 'Verified demo NGO required'; end if;
 select * into f from public.food_listings where id=p_food_id for update;
 if not found or f.expires_at<=now() or f.status not in ('available','partially_claimed') or lower(trim(coalesce(f.description,''))) not like 'demo%' or not exists(select 1 from public.food_quality_reports where food_id=p_food_id and level in ('green','yellow')) then raise exception 'Donation not available'; end if;
 if p_quantity is null or p_quantity<1 or p_quantity>f.quantity_remaining or (f.donation_mode='single' and p_quantity<>f.quantity_remaining) then raise exception 'Choose valid quantity (entire batch for individual donations)'; end if;
 if p_destination is null or length(trim(p_destination)) not between 5 and 500 then raise exception 'Enter NGO address'; end if;
 if f.food_category<>'packaged' then
 select * into pref from public.ngo_match_preferences where ngo_id=auth.uid() and needed_by>now();
 if found and p_quantity>coalesce(pref.remaining_needed,pref.quantity_needed) then raise exception 'Quantity exceeds remaining meal need'; end if;
 end if;
 insert into public.food_inspection_requests(food_id,ngo_id,inspection_by,requested_quantity,destination)
 values(p_food_id,auth.uid(),'rescue_partner',p_quantity,trim(p_destination))
 on conflict(food_id,ngo_id) do update set requested_quantity=excluded.requested_quantity,destination=excluded.destination,inspection_by='rescue_partner',journey_stage=case when food_inspection_requests.assigned_rescue_id is null then 'requested' else 'accepted' end,accepted_at=case when food_inspection_requests.assigned_rescue_id is not null then now() else null end
 where food_inspection_requests.decision='pending' and food_inspection_requests.requested_quantity is null;
 if not found then raise exception 'A rescue request already exists'; end if;
end; $$;

create or replace function public.v3_rescue_jobs()
returns table(food_id uuid,ngo_id uuid,food_name text,donor_name text,ngo_name text,pickup_address text,destination text,quantity integer,packaging boolean,stage text,delivery_id uuid,expires_at timestamptz)
language sql stable security definer set search_path='' as $$
 select i.food_id,i.ngo_id,f.food_name::text,
 case when i.assigned_rescue_id=auth.uid() then p.full_name::text else null end,n.full_name::text,
 case when i.assigned_rescue_id=auth.uid() then f.pickup_address::text else null end,
 case when i.assigned_rescue_id=auth.uid() then i.destination else null end,i.requested_quantity,f.packaging_required,
 coalesce(d.delivery_status,case when i.decision='pending' and (r.level='red' or f.expires_at<=now()) then 'suspended' else i.journey_stage end),i.delivery_id,f.expires_at
 from public.food_inspection_requests i join public.food_listings f on f.id=i.food_id
 join public.profiles p on p.id=f.donor_id join public.profiles n on n.id=i.ngo_id
 left join public.rescue_deliveries d on d.id=i.delivery_id
 join public.food_quality_reports r on r.food_id=f.id
 where exists(select 1 from public.profiles x where x.id=auth.uid() and x.role='rescue' and x.verified)
 and i.inspection_by='rescue_partner' and i.requested_quantity is not null and lower(trim(f.description)) like 'demo%'
 and (i.assigned_rescue_id=auth.uid() or (i.assigned_rescue_id is null and i.decision='pending' and f.expires_at>now() and f.status in ('available','partially_claimed') and exists(select 1 from public.food_quality_reports q where q.food_id=f.id and q.level in ('green','yellow'))))
 order by i.created_at desc;
$$;

create or replace function public.v3_ngo_rescue_jobs()
returns table(food_id uuid,food_name text,quantity integer,stage text,delivery_id uuid,rescuer text)
language sql stable security definer set search_path='' as $$
 select i.food_id,f.food_name::text,i.requested_quantity,coalesce(d.delivery_status,i.journey_stage),i.delivery_id,p.full_name::text
 from public.food_inspection_requests i join public.food_listings f on f.id=i.food_id
 left join public.rescue_deliveries d on d.id=i.delivery_id left join public.profiles p on p.id=i.assigned_rescue_id
 where i.ngo_id=auth.uid() and i.requested_quantity is not null and public.get_my_role()='ngo'
 order by i.created_at desc;
$$;

create or replace function public.v3_rescue_step(p_food_id uuid,p_ngo_id uuid,p_action text)
returns void language plpgsql security definer set search_path='' as $$
declare f public.food_listings%rowtype; i public.food_inspection_requests%rowtype; r public.food_quality_reports%rowtype; pref public.ngo_match_preferences%rowtype; remaining integer; cid uuid; did uuid; expiry timestamptz;
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and role='rescue' and verified) then raise exception 'Verified demo rescuer required'; end if;
 select * into f from public.food_listings where id=p_food_id for update;
 if not found or lower(trim(coalesce(f.description,''))) not like 'demo%' then raise exception 'Demo listing missing'; end if;
 select * into i from public.food_inspection_requests where food_id=p_food_id and ngo_id=p_ngo_id for update;
 if not found or i.requested_quantity is null or i.inspection_by<>'rescue_partner' then raise exception 'NGO must submit the new rescue request first'; end if;
 select * into r from public.food_quality_reports where food_id=p_food_id for update;
 if not found then raise exception 'Screening report missing'; end if;
 if p_action='accept' then
 if i.assigned_rescue_id is not null or i.decision<>'pending' or r.level not in ('green','yellow') or f.expires_at<=now() or f.status not in ('available','partially_claimed') then raise exception 'Job no longer available'; end if;
 update public.food_inspection_requests set assigned_rescue_id=auth.uid(),accepted_at=now(),journey_stage='accepted' where food_id=p_food_id and ngo_id=p_ngo_id; return;
 end if;
 if i.assigned_rescue_id is distinct from auth.uid() then raise exception 'This job belongs to another rescuer'; end if;
 if p_action='reject' and i.journey_stage in ('accepted','containers_collected','at_donor') and i.decision='pending' then
 update public.food_quality_reports set level='red',reasons=jsonb_build_array('Assigned partner rejected this fictional batch.'),review_history=review_history||jsonb_build_array(jsonb_build_object('previous_level',r.level,'previous_reasons',r.reasons,'previous_review',r.review,'reviewer',auth.uid(),'reviewed_at',now())),review='Partner inspection: Not OK. Donation suspended.',ai_generated=false where food_id=p_food_id;
 update public.food_listings set quality_status='flagged' where id=p_food_id;
 update public.food_inspection_requests set decision='suspended',journey_stage='suspended',reviewed_at=now() where food_id=p_food_id and decision='pending'; return;
 end if;
 if r.level not in ('green','yellow') or f.expires_at<=now() then raise exception 'Donation suspended or pickup deadline passed'; end if;
 if p_action='containers' and i.journey_stage='accepted' and f.packaging_required then
 update public.food_inspection_requests set journey_stage='containers_collected' where food_id=p_food_id and ngo_id=p_ngo_id; return;
 elsif p_action='arrive' and (i.journey_stage='containers_collected' or (i.journey_stage='accepted' and not coalesce(f.packaging_required,false))) then
 update public.food_inspection_requests set journey_stage='at_donor' where food_id=p_food_id and ngo_id=p_ngo_id; return;
 elsif p_action='ok' and i.journey_stage='at_donor' and i.decision='pending' then
 -- Preserve hard safety limits; the button attests documented checks, not just visual inspection.
 if f.prepared_at is null or f.prepared_at>now() or f.expires_at<=f.prepared_at then raise exception 'Invalid food timing; choose Not OK'; end if;
 if f.food_category='packaged' then
 begin expiry=(f.screening_context->>'label_expiry')::timestamptz; exception when others then expiry=null; end;
 if expiry is null or expiry<=now() or f.expires_at>expiry or f.storage_condition<>'sealed_packaged' then raise exception 'Label expiry or storage not verified; choose Not OK'; end if;
 else
 if f.storage_condition is null or f.storage_condition not in ('room_temperature','outside','refrigerated') then raise exception 'Storage missing; choose Not OK or create corrected demo listing'; end if;
 if (f.storage_condition='room_temperature' and f.expires_at-f.prepared_at>=interval '2 hours') or (f.storage_condition='outside' and f.expires_at-f.prepared_at>=interval '1 hour') then raise exception 'Reported pickup window exceeds demo limit; choose Not OK or create corrected listing'; end if;
 end if;
 if not exists(select 1 from public.profiles where id=p_ngo_id and role='ngo' and verified) or f.status not in ('available','partially_claimed') or f.quantity_remaining<i.requested_quantity or (f.donation_mode='single' and f.quantity_remaining<>i.requested_quantity) then raise exception 'Quantity no longer available'; end if;
 if f.food_category<>'packaged' then
 select * into pref from public.ngo_match_preferences where ngo_id=p_ngo_id and needed_by>now() for update;
 if found then remaining=coalesce(pref.remaining_needed,pref.quantity_needed); if remaining<i.requested_quantity then raise exception 'NGO meal need already fulfilled'; end if; end if; end if;
 update public.food_quality_reports set level='green',reasons=jsonb_build_array('Assigned partner recorded OK after documented demo handling and storage checks.'),review_history=review_history||jsonb_build_array(jsonb_build_object('previous_level',r.level,'previous_reasons',r.reasons,'previous_review',r.review,'reviewer',auth.uid(),'reviewed_at',now())),review='PARTNER INSPECTION: OK (fictional demo). Proceed to pickup and NGO hand-off. Original AI report retained in audit history.',ai_generated=false where food_id=p_food_id;
 update public.food_listings set quality_status='screened' where id=p_food_id;
 insert into public.food_claims(food_id,ngo_id,quantity_claimed) values(p_food_id,p_ngo_id,i.requested_quantity) returning id into cid;
 update public.food_listings set quantity_remaining=quantity_remaining-i.requested_quantity,status=case when quantity_remaining-i.requested_quantity=0 then 'claimed' else 'partially_claimed' end where id=p_food_id;
 if remaining is not null then update public.ngo_match_preferences set remaining_needed=remaining-i.requested_quantity,updated_at=now() where ngo_id=p_ngo_id; end if;
 update public.food_inspection_requests set decision='cleared',reviewed_at=now(),journey_stage='cleared' where food_id=p_food_id and ngo_id=p_ngo_id;
 insert into public.rescue_deliveries(claim_id,rescue_partner_id,pickup_address,dropoff_address,packaging_required,delivery_status,accepted_at) values(cid,auth.uid(),f.pickup_address,i.destination,f.packaging_required,'assigned',coalesce(i.accepted_at,now())) returning id into did;
 update public.food_inspection_requests set delivery_id=did where food_id=p_food_id and ngo_id=p_ngo_id;
 insert into public.notifications(user_id,title,message) values(f.donor_id,'Rescue assigned','NGO claim and pickup confirmed for your demonstration listing.');
 return;
 elsif p_action='pickup' and i.delivery_id is not null and i.decision='cleared' then
 perform public.update_rescue_status(i.delivery_id,'picked_up'); perform public.update_rescue_status(i.delivery_id,'in_transit'); return;
 elsif p_action='dropoff' and i.delivery_id is not null and i.decision='cleared' then
 perform public.update_rescue_status(i.delivery_id,'awaiting_confirmation'); return;
 end if;
 raise exception 'Invalid job step; refresh and try again';
end; $$;
revoke all on function public.v3_request_rescue(uuid,integer,text),public.v3_rescue_jobs(),public.v3_ngo_rescue_jobs(),public.v3_rescue_step(uuid,uuid,text) from public,anon;
grant execute on function public.v3_request_rescue(uuid,integer,text),public.v3_rescue_jobs(),public.v3_ngo_rescue_jobs(),public.v3_rescue_step(uuid,uuid,text) to authenticated;
notify pgrst,'reload schema';
commit;
