-- 0006: sync/verification columns and RLS gap fixes (see docs/RBAC_MATRIX.md section 4). SIMULATED data only.

-- 1. columns: sync metadata, verification provenance, areas
alter table public.profiles add column home_area_id uuid references public.affected_areas(id);

alter table public.alerts
  add column affected_area_id uuid references public.affected_areas(id),
  add column verified_by uuid references public.profiles(id),
  add column verified_at timestamptz;
alter table public.shelters
  add column verified_by uuid references public.profiles(id),
  add column verified_at timestamptz;
alter table public.help_requests
  add column client_created_at timestamptz,
  add column received_at timestamptz not null default now(),
  add column area_id uuid references public.affected_areas(id),
  add column verified_by uuid references public.profiles(id),
  add column verified_at timestamptz;
alter table public.damage_reports
  add column client_created_at timestamptz,
  add column received_at timestamptz not null default now(),
  add column area_id uuid references public.affected_areas(id),
  add column verified_by uuid references public.profiles(id),
  add column verified_at timestamptz;
alter table public.needs
  add column area_id uuid references public.affected_areas(id),
  add column verified_by uuid references public.profiles(id),
  add column verified_at timestamptz,
  add column created_by uuid references public.profiles(id) default auth.uid();
alter table public.alerts alter column created_by set default auth.uid();

-- 2. verification guard now also stamps who/when and prevents forging verified_by/at
create or replace function public.guard_verification() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;   -- service role / seed
  if tg_op = 'INSERT' then
    if new.verification_status <> 'unverified' then
      if coalesce(public.current_app_role()::text,'') <> 'government' then
        raise exception 'only government may set verification status';
      end if;
      new.verified_by := auth.uid(); new.verified_at := now();
    else
      new.verified_by := null; new.verified_at := null;
    end if;
  else
    if new.verification_status is distinct from old.verification_status then
      if coalesce(public.current_app_role()::text,'') <> 'government' then
        raise exception 'only government may change verification status';
      end if;
      new.verified_by := auth.uid(); new.verified_at := now();
    else
      new.verified_by := old.verified_by; new.verified_at := old.verified_at;
    end if;
  end if;
  return new;
end $$;

-- 3. needs: government may only verify; assistance status moves forward and needs verification
create function public.guard_needs_gov_cols() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is null or tg_op <> 'UPDATE' then return new; end if;
  if public.current_app_role() = 'government'
     and (to_jsonb(new) - 'verification_status' - 'verified_by' - 'verified_at' - 'updated_at')
         is distinct from
         (to_jsonb(old) - 'verification_status' - 'verified_by' - 'verified_at' - 'updated_at') then
    raise exception 'government may only change verification on needs';
  end if;
  return new;
end $$;

create function public.guard_needs_transition() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.assistance_status is not distinct from old.assistance_status then return new; end if;
  if tg_op = 'UPDATE' and new.assistance_status < old.assistance_status then
    raise exception 'assistance status cannot move backwards';
  end if;
  if new.assistance_status >= 'verified' and new.verification_status <> 'verified' then
    raise exception 'assistance status requires a verified need';
  end if;
  return new;
end $$;
revoke execute on function public.guard_needs_gov_cols() from public, anon, authenticated;
revoke execute on function public.guard_needs_transition() from public, anon, authenticated;
create trigger guard_needs_gov_cols before update on public.needs for each row execute function public.guard_needs_gov_cols();
create trigger guard_needs_transition before insert or update on public.needs for each row execute function public.guard_needs_transition();

-- 4. helpers
create function public.current_home_area() returns uuid
language sql stable security definer set search_path = public as
$$ select home_area_id from public.profiles where id = auth.uid() $$;

-- government may update any request; NGO only unassigned ones or ones assigned to its organization
create function public.can_update_request(rid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when public.current_app_role() = 'government' then true
    when public.current_app_role() = 'rescue_ngo' then
      not exists (select 1 from public.rescue_assignments a
                  where a.help_request_id = rid and a.status in ('proposed','accepted','en_route'))
      or exists (select 1 from public.rescue_assignments a
                 where a.help_request_id = rid and a.status in ('proposed','accepted','en_route')
                   and public.is_member_of(a.organization_id))
    else false end
$$;
revoke execute on function public.current_home_area() from public, anon;
revoke execute on function public.can_update_request(uuid) from public, anon;
grant execute on function public.current_home_area() to authenticated;
grant execute on function public.can_update_request(uuid) to authenticated;

-- 5. policy fixes
-- needs: replace FOR ALL with per-command policies
drop policy needs_write on public.needs;
create policy needs_insert on public.needs for insert to authenticated
  with check (public.current_app_role() = 'rescue_ngo' and created_by = auth.uid());
create policy needs_update on public.needs for update to authenticated
  using (public.current_app_role() in ('government','rescue_ngo'))
  with check (public.current_app_role() in ('government','rescue_ngo'));
-- citizens read de-identified recovery needs (any verification state, shown as such) in their own area
create policy needs_read_citizen_area on public.needs for select to authenticated
  using (type = 'recovery' and area_id is not null and area_id = public.current_home_area()
         and public.current_app_role() = 'citizen');

-- alerts: no DELETE (withdraw instead)
drop policy alerts_gov_write on public.alerts;
create policy alerts_insert on public.alerts for insert to authenticated
  with check (public.current_app_role() = 'government');
create policy alerts_update on public.alerts for update to authenticated
  using (public.current_app_role() = 'government') with check (public.current_app_role() = 'government');

-- shelters: NGO limited to own organization (or unowned shelters); only government deletes
drop policy shelters_write on public.shelters;
create policy shelters_insert on public.shelters for insert to authenticated
  with check (public.current_app_role() = 'government'
              or (public.current_app_role() = 'rescue_ngo' and (organization_id is null or public.is_member_of(organization_id))));
create policy shelters_update on public.shelters for update to authenticated
  using (public.current_app_role() = 'government'
         or (public.current_app_role() = 'rescue_ngo' and (organization_id is null or public.is_member_of(organization_id))))
  with check (public.current_app_role() = 'government'
              or (public.current_app_role() = 'rescue_ngo' and (organization_id is null or public.is_member_of(organization_id))));
create policy shelters_delete on public.shelters for delete to authenticated
  using (public.current_app_role() = 'government');

-- help requests: staff updates scoped by assignment
drop policy help_staff_update on public.help_requests;
create policy help_staff_update on public.help_requests for update to authenticated
  using (public.can_update_request(id)) with check (public.can_update_request(id));

revoke all on all tables in schema public from anon;
