-- 0004: rescue assignments, resources, distributions; shelter org link; pledge lifecycle. SIMULATED data only.
create type public.assignment_status as enum ('proposed','accepted','en_route','completed','declined');
create type public.resource_kind as enum ('volunteer','vehicle','supply');
create type public.resource_status as enum ('available','deployed','unavailable');
create type public.distribution_status as enum ('planned','in_transit','delivered');
create type public.pledge_status as enum ('pledged','acknowledged','fulfilled','withdrawn');

create table public.rescue_assignments (
  id uuid primary key default gen_random_uuid(),
  help_request_id uuid not null references public.help_requests(id),
  organization_id uuid not null references public.organizations(id),
  assigned_by uuid not null references public.profiles(id),   -- a human decision (TS-4); the planner never assigns
  status public.assignment_status not null default 'proposed',
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  simulated boolean not null default true
);
-- at most one active assignment per request
create unique index rescue_assignments_active_uq on public.rescue_assignments (help_request_id)
  where status in ('proposed','accepted','en_route');
create index rescue_assignments_org_idx on public.rescue_assignments (organization_id, status);

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  kind public.resource_kind not null,
  label text not null,                    -- label only; no volunteer personal data
  quantity int not null default 1 check (quantity >= 0),
  status public.resource_status not null default 'available',
  updated_at timestamptz not null default now(),
  simulated boolean not null default true
);
create index resources_org_idx on public.resources (organization_id);

alter table public.shelters add column organization_id uuid references public.organizations(id);
alter table public.shelters add constraint shelters_occupancy_le_capacity check (occupancy <= capacity);

alter table public.pledges
  add column status public.pledge_status not null default 'pledged',
  add column updated_at timestamptz not null default now();

create table public.distributions (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs(id),
  pledge_id uuid references public.pledges(id),     -- traceability pledge -> need -> distribution (SM-4)
  organization_id uuid not null references public.organizations(id),
  quantity_label text not null,
  status public.distribution_status not null default 'planned',
  delivered_at timestamptz,
  created_by uuid references public.profiles(id) default auth.uid(),
  created_at timestamptz not null default now(),
  simulated boolean not null default true
);
create index distributions_need_idx on public.distributions (need_id);
create index distributions_pledge_idx on public.distributions (pledge_id);

alter table public.rescue_assignments enable row level security;
alter table public.resources enable row level security;
alter table public.distributions enable row level security;

-- assignments: government decides; org members read/update their own org's rows. Citizens see request.status, not assignment rows.
create policy assign_read on public.rescue_assignments for select to authenticated
  using (public.current_app_role() = 'government' or public.is_member_of(organization_id));
create policy assign_insert on public.rescue_assignments for insert to authenticated
  with check (public.current_app_role() = 'government' and assigned_by = auth.uid());
create policy assign_update on public.rescue_assignments for update to authenticated
  using (public.current_app_role() = 'government' or public.is_member_of(organization_id))
  with check (public.current_app_role() = 'government' or public.is_member_of(organization_id));

-- resources: org members (rescue_ngo) manage their own org; government reads
create policy resources_read on public.resources for select to authenticated
  using (public.current_app_role() = 'government' or public.is_member_of(organization_id));
create policy resources_insert on public.resources for insert to authenticated
  with check (public.current_app_role() = 'rescue_ngo' and public.is_member_of(organization_id));
create policy resources_update on public.resources for update to authenticated
  using (public.current_app_role() = 'rescue_ngo' and public.is_member_of(organization_id))
  with check (public.current_app_role() = 'rescue_ngo' and public.is_member_of(organization_id));

-- distributions: NGO writes for own org; government reads; donors read rows linked to their own pledges
create policy dist_read on public.distributions for select to authenticated
  using (public.current_app_role() = 'government' or public.is_member_of(organization_id)
         or exists (select 1 from public.pledges p where p.id = distributions.pledge_id and p.donor_id = auth.uid()));
create policy dist_insert on public.distributions for insert to authenticated
  with check (public.current_app_role() = 'rescue_ngo' and public.is_member_of(organization_id));
create policy dist_update on public.distributions for update to authenticated
  using (public.current_app_role() = 'rescue_ngo' and public.is_member_of(organization_id))
  with check (public.current_app_role() = 'rescue_ngo' and public.is_member_of(organization_id));

-- pledges: donor may only withdraw own; staff may acknowledge/fulfil
create policy pledges_withdraw on public.pledges for update to authenticated
  using (donor_id = auth.uid() and public.current_app_role() = 'donor')
  with check (donor_id = auth.uid() and status = 'withdrawn');
create policy pledges_staff_update on public.pledges for update to authenticated
  using (public.current_app_role() in ('government','rescue_ngo'))
  with check (public.current_app_role() in ('government','rescue_ngo'));

revoke all on all tables in schema public from anon;
