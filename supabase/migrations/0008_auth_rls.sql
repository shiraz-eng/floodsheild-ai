-- 0008: RLS, privileges and audit for the authentication foundation (Phase 6). Forward-only, non-destructive.

alter table public.access_requests enable row level security;

-- access_requests: users create/read their own pending requests; deciders read the ones they may decide. No update/delete policies:
-- every state change goes through the SECURITY DEFINER functions in 0007.
create policy access_requests_select on public.access_requests for select to authenticated
  using (user_id = auth.uid() or public.can_decide_access_request(requested_role, organization_id));
create policy access_requests_insert on public.access_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and decided_by is null and decided_at is null and decision_note is null
              and public.current_app_role() in ('citizen','donor'));

-- profiles: users may update ONLY display_name and home_area_id of their own row (column privileges), never role or status.
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on public.profiles from authenticated;
grant update (display_name, home_area_id) on public.profiles to authenticated;

-- Public-read tables must also require an approved account: pending/suspended/revoked users read nothing but their own profile.
drop policy alerts_read on public.alerts;
create policy alerts_read on public.alerts for select to authenticated
  using (public.current_app_role() is not null and (status = 'published' or public.current_app_role() = 'government'));
drop policy incidents_read on public.incidents;
create policy incidents_read on public.incidents for select to authenticated using (public.current_app_role() is not null);
drop policy areas_read on public.affected_areas;
create policy areas_read on public.affected_areas for select to authenticated using (public.current_app_role() is not null);

-- memberships: own rows, or (for government) rows of organizations the caller belongs to. No unrestricted cross-organization read.
drop policy memberships_read on public.memberships;
create policy memberships_read on public.memberships for select to authenticated
  using (profile_id = auth.uid() or (public.current_app_role() = 'government' and public.is_member_of(organization_id)));

-- Ownership alone is not enough: owner-readable tables also require an approved account (a suspended user's own rows are denied).
drop policy help_read on public.help_requests;
create policy help_read on public.help_requests for select to authenticated
  using (public.current_app_role() is not null and (requester_id = auth.uid() or public.current_app_role() in ('government','rescue_ngo')));
drop policy damage_read on public.damage_reports;
create policy damage_read on public.damage_reports for select to authenticated
  using (public.current_app_role() is not null and (reporter_id = auth.uid() or public.current_app_role() in ('government','rescue_ngo')));
drop policy pledges_read on public.pledges;
create policy pledges_read on public.pledges for select to authenticated
  using (public.current_app_role() is not null and (donor_id = auth.uid() or public.current_app_role() in ('government','rescue_ngo')));
drop policy planner_read on public.planner_runs;
create policy planner_read on public.planner_runs for select to authenticated
  using (public.current_app_role() is not null and (requested_by = auth.uid() or public.current_app_role() = 'government'));
drop policy dist_read on public.distributions;
create policy dist_read on public.distributions for select to authenticated
  using (public.current_app_role() = 'government' or public.is_member_of(organization_id)
         or (public.current_app_role() = 'donor'
             and exists (select 1 from public.pledges p where p.id = distributions.pledge_id and p.donor_id = auth.uid())));
drop policy assist_read on public.assistance_updates;
create policy assist_read on public.assistance_updates for select to authenticated
  using (public.current_app_role() in ('government','rescue_ngo')
         or (public.current_app_role() = 'donor'
             and exists (select 1 from public.pledges p where p.need_id = assistance_updates.need_id and p.donor_id = auth.uid())));

-- defense in depth: tables with no write policy also lose write privileges for end users
revoke insert, update, delete on public.memberships, public.organizations, public.affected_areas, public.audit_events, public.planner_runs from authenticated;
revoke update, delete on public.access_requests from authenticated;

-- audit: security events, with outcome and organization context
alter table public.audit_events
  add column outcome text not null default 'success' check (outcome in ('success','denied','failure')),
  add column organization_id uuid references public.organizations(id) on delete set null;
create index audit_events_org_idx on public.audit_events (organization_id, created_at desc);

-- government reads events with no organization or in organizations they belong to (no unrestricted cross-organization read)
drop policy audit_read on public.audit_events;
create policy audit_read on public.audit_events for select to authenticated
  using (public.current_app_role() = 'government' and (organization_id is null or public.is_member_of(organization_id)));

-- Security audit trigger. Records ids, roles, statuses and decisions only: no justification text, tokens, passwords or metadata.
create function public.audit_security_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_entity uuid; v_org uuid; v_old jsonb; v_new jsonb;
begin
  if tg_table_name = 'profiles' then
    if tg_op = 'UPDATE' and new.role is not distinct from old.role and new.account_status is not distinct from old.account_status then return null; end if;
    v_entity := new.id;
    v_new := jsonb_build_object('role', new.role, 'account_status', new.account_status, 'status_reason', new.status_reason);
    if tg_op = 'UPDATE' then v_old := jsonb_build_object('role', old.role, 'account_status', old.account_status); end if;
  elsif tg_table_name = 'memberships' then
    v_entity := new.profile_id; v_org := new.organization_id;
    v_new := jsonb_build_object('org_role', new.org_role, 'status', new.status);
    if tg_op = 'UPDATE' then v_old := jsonb_build_object('org_role', old.org_role, 'status', old.status); end if;
  else
    v_entity := new.id; v_org := new.organization_id;
    v_new := jsonb_build_object('requested_role', new.requested_role, 'status', new.status, 'user_id', new.user_id, 'decided_by', new.decided_by);
    if tg_op = 'UPDATE' then v_old := jsonb_build_object('status', old.status); end if;
  end if;
  insert into public.audit_events (actor_id, action, entity_type, entity_id, before, after, organization_id)
  values (auth.uid(), tg_table_name || '.' || lower(tg_op), tg_table_name, v_entity, v_old, v_new, v_org);
  return null;
end $$;
revoke execute on function public.audit_security_change() from public, anon, authenticated;
create trigger audit_profiles after insert or update on public.profiles for each row execute function public.audit_security_change();
create trigger audit_memberships after insert or update on public.memberships for each row execute function public.audit_security_change();
create trigger audit_access_requests after insert or update on public.access_requests for each row execute function public.audit_security_change();

revoke all on all tables in schema public from anon;
