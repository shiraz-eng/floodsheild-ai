-- 0007: authentication foundation (Phase 6). Forward-only, non-destructive. SIMULATED data only.
-- Adds account status, reliable profile creation, access requests and the narrow approval functions.
-- Authorization NEVER reads auth.users.raw_user_meta_data (user-editable). Roles come only from public.profiles,
-- written by (a) the signup trigger (always 'citizen'), (b) the SECURITY DEFINER functions below, (c) the service role.

create type public.account_status as enum ('pending','approved','rejected','suspended','revoked');
create type public.membership_status as enum ('active','suspended','revoked');
create type public.access_request_status as enum ('pending','approved','rejected','withdrawn');

-- profiles: status + provenance of privileged roles
alter table public.profiles
  add column account_status public.account_status not null default 'approved',
  add column status_reason text check (char_length(status_reason) <= 500),
  add column status_changed_by uuid references public.profiles(id) on delete set null,
  add column status_changed_at timestamptz,
  add column role_granted_by uuid references public.profiles(id) on delete set null,
  add column role_granted_at timestamptz,
  add column created_at timestamptz not null default now(),
  add column updated_at timestamptz not null default now();
alter table public.profiles alter column account_status set default 'pending';   -- deny by default for any future insert
-- existing privileged profiles (seed/demo) are marked as granted by the migration (no human grantor recorded)
update public.profiles set role_granted_at = now() where role in ('government','rescue_ngo');
alter table public.profiles add constraint profiles_privileged_role_granted
  check (role in ('citizen','donor') or role_granted_at is not null);
alter table public.profiles add constraint profiles_display_name_len check (char_length(display_name) between 1 and 80);

-- memberships: lifecycle
alter table public.memberships
  add column status public.membership_status not null default 'active',
  add column approved_by uuid references public.profiles(id) on delete set null,
  add column approved_at timestamptz,
  add column updated_at timestamptz not null default now();
update public.memberships set approved_at = now() where approved_at is null;

create function public.set_updated_at() returns trigger language plpgsql set search_path = public as
$$ begin new.updated_at := now(); return new; end $$;
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger memberships_updated before update on public.memberships for each row execute function public.set_updated_at();

-- Reliable profile creation: every new auth user becomes a restricted, approved CITIZEN. Nothing user-supplied can raise this.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_name text;
begin
  v_name := left(coalesce(nullif(btrim(new.raw_user_meta_data->>'display_name'), ''), nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'User'), 80);
  insert into public.profiles (id, role, display_name, account_status)
  values (new.id, 'citizen', v_name, 'approved')
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Authorization helpers. A role only counts while the account is approved, and staff roles also need an active membership.
create or replace function public.current_app_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select p.role from public.profiles p
  where p.id = auth.uid() and p.account_status = 'approved'
    and (p.role in ('citizen','donor')
         or exists (select 1 from public.memberships m where m.profile_id = p.id and m.status = 'active'))
$$;

create or replace function public.is_member_of(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_app_role() in ('government','rescue_ngo'), false)
     and exists (select 1 from public.memberships m where m.profile_id = auth.uid() and m.organization_id = org and m.status = 'active')
$$;

create or replace function public.current_home_area() returns uuid
language sql stable security definer set search_path = public as
$$ select home_area_id from public.profiles where id = auth.uid() and account_status = 'approved' $$;

-- true when the caller is an approved government user holding an active coordinator membership (in `org`, or in any org when null)
create function public.is_gov_coordinator(org uuid default null) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p join public.memberships m on m.profile_id = p.id
    where p.id = auth.uid() and p.account_status = 'approved' and p.role = 'government'
      and m.status = 'active' and m.org_role = 'coordinator' and (org is null or m.organization_id = org))
$$;

-- Who may decide a request: government access -> coordinator of that same organization; responder access -> any government coordinator.
create function public.can_decide_access_request(p_role public.app_role, p_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case when p_role = 'government' then public.is_gov_coordinator(p_org)
              when p_role = 'rescue_ngo' then public.is_gov_coordinator(null)
              else false end
$$;

-- access requests (public users ask for staff access to an organization; approval is a separate, audited human action)
create table public.access_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  requested_role public.app_role not null check (requested_role in ('government','rescue_ngo')),
  organization_id uuid not null references public.organizations(id),
  applicant_name text not null,            -- snapshot, so approvers do not need read access to profiles
  organization_name text not null,         -- snapshot, so approvers do not need read access to organizations
  justification text not null check (char_length(justification) between 10 and 1000),
  status public.access_request_status not null default 'pending',
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  decision_note text check (char_length(decision_note) <= 500),
  created_at timestamptz not null default now(),
  simulated boolean not null default true
);
create unique index access_requests_open_uq on public.access_requests (user_id, organization_id) where status = 'pending';
create index access_requests_org_status_idx on public.access_requests (organization_id, status);

create function public.access_request_prepare() returns trigger
language plpgsql security definer set search_path = public as $$
declare o public.organizations; p public.profiles;
begin
  select * into o from public.organizations where id = new.organization_id;
  select * into p from public.profiles where id = new.user_id;
  if o.id is null or p.id is null then raise exception 'invalid request'; end if;
  if new.requested_role = 'government' and o.kind <> 'government_agency' then raise exception 'organization type does not match requested role'; end if;
  if new.requested_role = 'rescue_ngo' and o.kind not in ('rescue_team','ngo') then raise exception 'organization type does not match requested role'; end if;
  new.applicant_name := p.display_name;
  new.organization_name := o.name;
  return new;
end $$;
revoke execute on function public.access_request_prepare() from public, anon, authenticated;
create trigger access_requests_prepare before insert on public.access_requests for each row execute function public.access_request_prepare();

-- Organization directory for the request form (id, name, kind only; the organizations table itself stays member-only).
create function public.list_requestable_organizations() returns table (id uuid, name text, kind public.org_kind)
language sql stable security definer set search_path = public as $$
  select o.id, o.name, o.kind from public.organizations o where public.current_app_role() in ('citizen','donor') order by o.name
$$;

-- Approval functions. Each re-checks the caller; none can create an unrestricted administrator.
create function public.approve_access_request(p_id uuid, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare r public.access_requests;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  select * into r from public.access_requests where id = p_id for update;
  if r.id is null or r.status <> 'pending' then raise exception 'request not available'; end if;
  if r.user_id = auth.uid() then raise exception 'cannot decide own request'; end if;
  if not public.can_decide_access_request(r.requested_role, r.organization_id) then raise exception 'not authorized'; end if;
  update public.profiles set role = r.requested_role, role_granted_by = auth.uid(), role_granted_at = now(),
         account_status = 'approved', status_changed_by = auth.uid(), status_changed_at = now()
   where id = r.user_id and role in ('citizen','donor') and account_status in ('approved','pending');
  if not found then raise exception 'applicant not eligible'; end if;
  insert into public.memberships (profile_id, organization_id, org_role, status, approved_by, approved_at)
  values (r.user_id, r.organization_id, 'member', 'active', auth.uid(), now())
  on conflict (profile_id, organization_id) do update set status = 'active', org_role = 'member', approved_by = auth.uid(), approved_at = now();
  update public.access_requests set status = 'approved', decided_by = auth.uid(), decided_at = now(), decision_note = left(p_note, 500) where id = p_id;
end $$;

create function public.reject_access_request(p_id uuid, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare r public.access_requests;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  select * into r from public.access_requests where id = p_id for update;
  if r.id is null or r.status <> 'pending' then raise exception 'request not available'; end if;
  if r.user_id = auth.uid() then raise exception 'cannot decide own request'; end if;
  if not public.can_decide_access_request(r.requested_role, r.organization_id) then raise exception 'not authorized'; end if;
  update public.access_requests set status = 'rejected', decided_by = auth.uid(), decided_at = now(), decision_note = left(p_note, 500) where id = p_id;
end $$;

create function public.withdraw_access_request(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.access_requests set status = 'withdrawn', decided_at = now() where id = p_id and user_id = auth.uid() and status = 'pending';
  if not found then raise exception 'request not available'; end if;
end $$;

-- Coordinator actions on accounts. Status only; roles are never changed here except by revoke_membership (demotion to citizen).
create function public.set_account_status(p_user uuid, p_status public.account_status, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
declare t public.profiles;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if p_status not in ('approved','suspended','revoked') then raise exception 'invalid status'; end if;
  if p_user = auth.uid() then raise exception 'cannot change own status'; end if;
  select * into t from public.profiles where id = p_user;
  if t.id is null then raise exception 'user not available'; end if;
  if not (exists (select 1 from public.memberships m where m.profile_id = p_user and public.is_gov_coordinator(m.organization_id))
          or (t.role = 'rescue_ngo' and public.is_gov_coordinator(null))) then
    raise exception 'not authorized';
  end if;
  update public.profiles set account_status = p_status, status_reason = left(p_reason, 500), status_changed_by = auth.uid(), status_changed_at = now() where id = p_user;
  if p_status = 'revoked' then update public.memberships set status = 'revoked' where profile_id = p_user; end if;
end $$;

create function public.revoke_membership(p_user uuid, p_org uuid) returns void
language plpgsql security definer set search_path = public as $$
declare k public.org_kind;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if p_user = auth.uid() then raise exception 'cannot revoke own membership'; end if;
  select kind into k from public.organizations where id = p_org;
  if not exists (select 1 from public.memberships where profile_id = p_user and organization_id = p_org) then raise exception 'membership not available'; end if;
  if not (public.is_gov_coordinator(p_org) or (k in ('rescue_team','ngo') and public.is_gov_coordinator(null))) then raise exception 'not authorized'; end if;
  update public.memberships set status = 'revoked' where profile_id = p_user and organization_id = p_org;
  if not exists (select 1 from public.memberships where profile_id = p_user and status = 'active') then
    update public.profiles set role = 'citizen', role_granted_by = null, role_granted_at = null,
           status_changed_by = auth.uid(), status_changed_at = now() where id = p_user and role in ('government','rescue_ngo');
  end if;
end $$;

-- A signed-in citizen may choose the restricted public donor role (one-way, only without staff membership or citizen records).
create function public.choose_donor_role() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if exists (select 1 from public.memberships where profile_id = auth.uid())
     or exists (select 1 from public.help_requests where requester_id = auth.uid())
     or exists (select 1 from public.damage_reports where reporter_id = auth.uid()) then
    raise exception 'role change not allowed';
  end if;
  update public.profiles set role = 'donor' where id = auth.uid() and role = 'citizen' and account_status = 'approved';
  if not found then raise exception 'role change not allowed'; end if;
end $$;

-- Execution: only signed-in users may call these; anon and PUBLIC may not. Helpers are needed by policies.
revoke execute on function public.current_app_role(), public.is_member_of(uuid), public.current_home_area(),
  public.is_gov_coordinator(uuid), public.can_decide_access_request(public.app_role, uuid), public.list_requestable_organizations(),
  public.approve_access_request(uuid, text), public.reject_access_request(uuid, text), public.withdraw_access_request(uuid),
  public.set_account_status(uuid, public.account_status, text), public.revoke_membership(uuid, uuid), public.choose_donor_role()
  from public, anon;
grant execute on function public.current_app_role(), public.is_member_of(uuid), public.current_home_area(),
  public.is_gov_coordinator(uuid), public.can_decide_access_request(public.app_role, uuid), public.list_requestable_organizations(),
  public.approve_access_request(uuid, text), public.reject_access_request(uuid, text), public.withdraw_access_request(uuid),
  public.set_account_status(uuid, public.account_status, text), public.revoke_membership(uuid, uuid), public.choose_donor_role()
  to authenticated;

revoke all on all tables in schema public from anon;
