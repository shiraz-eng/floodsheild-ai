-- 0003: organizations, memberships, incident status, affected areas. SIMULATED data only. ADR-0018.
-- New tables must not be reachable by anon (Supabase grants default privileges to anon).
alter default privileges in schema public revoke all on tables from anon;

create type public.org_kind as enum ('government_agency','rescue_team','ngo');
create type public.org_role as enum ('member','coordinator');
create type public.incident_status as enum ('active','closed');
create type public.severity_level as enum ('low','moderate','high');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  kind public.org_kind not null,
  simulated boolean not null default true
);

create table public.memberships (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  org_role public.org_role not null default 'member',
  simulated boolean not null default true,
  primary key (profile_id, organization_id)
);
create index memberships_org_idx on public.memberships (organization_id);

alter table public.incidents
  add column status public.incident_status not null default 'active',
  add column started_at timestamptz not null default now();

create table public.affected_areas (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id),
  name text not null,
  geojson jsonb not null,                 -- simulated polygon, never real survey data
  severity public.severity_level not null default 'low',
  simulated boolean not null default true
);
create index affected_areas_incident_idx on public.affected_areas (incident_id);

-- membership check used by org-scoped policies (security definer avoids RLS recursion)
create function public.is_member_of(org uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.memberships where profile_id = auth.uid() and organization_id = org) $$;
revoke execute on function public.is_member_of(uuid) from public, anon;
grant execute on function public.is_member_of(uuid) to authenticated;

alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.affected_areas enable row level security;

create policy orgs_read on public.organizations for select to authenticated
  using (public.current_app_role() = 'government' or public.is_member_of(id));
create policy memberships_read on public.memberships for select to authenticated
  using (profile_id = auth.uid() or public.current_app_role() = 'government');
create policy areas_read on public.affected_areas for select to authenticated using (true);
-- no INSERT/UPDATE/DELETE policies: organizations, memberships, areas are written by service role/seed only.

revoke all on all tables in schema public from anon;
