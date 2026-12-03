-- 0009: domain workflows (Phase 7). Forward-only, additive. SIMULATED data only.
-- State changes that need a state machine, multi-row consistency or notifications go through SECURITY DEFINER functions that
-- re-check the caller (role, organization, status). Direct writes to those columns are revoked from `authenticated`.

-- ---- enums and columns --------------------------------------------------------------------------------------------------------
create type public.alert_severity as enum ('critical','warning','advisory','info');
create type public.request_priority as enum ('high','medium','low');
alter type public.request_status add value if not exists 'rejected';

alter table public.incidents
  add column severity public.severity_level not null default 'moderate',
  add column summary text check (char_length(summary) <= 1000),
  add column closed_at timestamptz;
create unique index incidents_one_active_uq on public.incidents ((true)) where status = 'active';   -- MVP: a single active incident

alter table public.alerts
  add column severity public.alert_severity not null default 'advisory',
  add column expires_at timestamptz,
  add constraint alerts_expiry_after_publish check (expires_at is null or published_at is null or expires_at > published_at);

alter table public.help_requests
  add column category text not null default 'Other' check (char_length(category) between 1 and 60),
  add column people_count int not null default 0 check (people_count between 0 and 500),
  add column location_text text not null default '' check (char_length(location_text) <= 200),
  add column priority public.request_priority not null default 'medium',
  add column decision_note text check (char_length(decision_note) <= 500),
  add column reviewed_by uuid references public.profiles(id) on delete set null,
  add column reviewed_at timestamptz,
  add constraint help_description_len check (char_length(description) between 10 and 2000) not valid;

alter table public.rescue_assignments
  add column priority public.request_priority not null default 'medium',
  add column instructions text not null default '' check (char_length(instructions) <= 1000),
  add column resources_needed text[] not null default '{}',
  add column request_summary text,            -- non-identifying snapshot (category, area, people) so responders can decide before contact details are shared
  add column accepted_at timestamptz,
  add column completed_at timestamptz;

alter table public.needs
  add column quantity_required int check (quantity_required > 0),
  add column quantity_unit text check (char_length(quantity_unit) <= 30),
  add column quantity_pledged int not null default 0 check (quantity_pledged >= 0),
  add column quantity_delivered int not null default 0 check (quantity_delivered >= 0),
  add constraint needs_pledged_within_required check (quantity_required is null or quantity_pledged <= quantity_required),
  add constraint needs_delivered_within_required check (quantity_required is null or quantity_delivered <= quantity_required);

alter table public.pledges
  add column quantity int check (quantity > 0),
  add column unit text check (char_length(unit) <= 30);
create unique index pledges_active_uq on public.pledges (donor_id, need_id) where status in ('pledged','acknowledged');   -- no duplicate commitments

alter table public.distributions add column quantity int check (quantity > 0);

alter table public.resources
  add column allocated int not null default 0 check (allocated >= 0),
  add constraint resources_allocated_within_quantity check (allocated <= quantity);

-- ---- new tables ---------------------------------------------------------------------------------------------------------------
create table public.status_events (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('help_request','assignment','distribution')),
  entity_id uuid not null,
  from_status text,
  to_status text not null,
  note text check (char_length(note) <= 500),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role public.app_role,
  created_at timestamptz not null default now(),
  simulated boolean not null default true
);
create index status_events_entity_idx on public.status_events (entity_type, entity_id, created_at);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('alert','request','assignment','recovery','pledge','shelter','system')),
  title text not null check (char_length(title) <= 120),
  body text not null check (char_length(body) <= 300),
  entity_type text,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  simulated boolean not null default true
);
create index notifications_recipient_idx on public.notifications (recipient_id, created_at desc);

create table public.field_reports (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.rescue_assignments(id),
  organization_id uuid not null references public.organizations(id),
  author_id uuid not null default auth.uid() references public.profiles(id),
  observation text not null check (char_length(observation) between 3 and 1000),
  created_at timestamptz not null default now(),
  simulated boolean not null default true
);
create index field_reports_assignment_idx on public.field_reports (assignment_id, created_at);

create table public.resource_allocations (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources(id),
  quantity int not null check (quantity > 0),
  assignment_id uuid references public.rescue_assignments(id),
  need_id uuid references public.needs(id),
  note text check (char_length(note) <= 300),
  allocated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  released_at timestamptz,
  simulated boolean not null default true
);
create index resource_allocations_resource_idx on public.resource_allocations (resource_id, created_at desc);

create table public.shelter_updates (
  id uuid primary key default gen_random_uuid(),
  shelter_id uuid not null references public.shelters(id) on delete cascade,
  capacity int not null,
  occupancy int not null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  simulated boolean not null default true
);
create index shelter_updates_shelter_idx on public.shelter_updates (shelter_id, created_at desc);

-- ---- internal helpers (callable only from other SECURITY DEFINER functions/triggers) -----------------------------------------
create function public.internal_notify(p_recipient uuid, p_kind text, p_title text, p_body text, p_type text, p_id uuid) returns void
language sql security definer set search_path = public as $$
  insert into public.notifications (recipient_id, kind, title, body, entity_type, entity_id)
  select p_recipient, p_kind, left(p_title, 120), left(p_body, 300), p_type, p_id where p_recipient is not null
$$;
create function public.internal_event(p_type text, p_id uuid, p_from text, p_to text, p_note text) returns void
language sql security definer set search_path = public as $$
  insert into public.status_events (entity_type, entity_id, from_status, to_status, note, actor_id, actor_role)
  values (p_type, p_id, p_from, p_to, left(p_note, 500), auth.uid(), (select role from public.profiles where id = auth.uid()))
$$;
revoke execute on function public.internal_notify(uuid, text, text, text, text, uuid), public.internal_event(text, uuid, text, text, text) from public, anon, authenticated;

-- ---- triggers -----------------------------------------------------------------------------------------------------------------
create function public.help_request_created() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.internal_event('help_request', new.id, null, new.status::text, 'Received by the server');
  return null;
end $$;
revoke execute on function public.help_request_created() from public, anon, authenticated;
create trigger help_requests_created after insert on public.help_requests for each row execute function public.help_request_created();

-- legal help-request transitions (applies to every non-service-role writer)
create function public.guard_help_request_status() returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is null or new.status = old.status then return new; end if;
  if not ((old.status = 'received' and new.status in ('under_review','verified','rejected'))
       or (old.status = 'under_review' and new.status in ('verified','rejected'))
       or (old.status = 'verified' and new.status in ('assigned','resolved'))
       or (old.status = 'assigned' and new.status in ('verified','resolved'))) then
    raise exception 'invalid status transition';
  end if;
  return new;
end $$;
create trigger guard_help_status before update of status on public.help_requests for each row execute function public.guard_help_request_status();

create function public.shelter_history() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.occupancy is distinct from old.occupancy or new.capacity is distinct from old.capacity then
    insert into public.shelter_updates (shelter_id, capacity, occupancy, updated_by) values (new.id, new.capacity, new.occupancy, auth.uid());
  end if;
  return null;
end $$;
revoke execute on function public.shelter_history() from public, anon, authenticated;
create trigger shelters_history after insert or update on public.shelters for each row execute function public.shelter_history();

create function public.notify_damage_verification() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.verification_status is distinct from old.verification_status then
    perform public.internal_notify(new.reporter_id, 'recovery', 'Damage report ' || new.verification_status, 'Authorized staff reviewed your damage report.', 'damage_report', new.id);
  end if;
  return null;
end $$;
create function public.notify_need_progress() returns trigger language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  if new.source_report_id is not null and (new.verification_status is distinct from old.verification_status or new.assistance_status is distinct from old.assistance_status) then
    select reporter_id into v_owner from public.damage_reports where id = new.source_report_id;
    perform public.internal_notify(v_owner, 'recovery', 'Recovery update: ' || new.title, 'Status: ' || new.assistance_status::text || ', verification: ' || new.verification_status::text, 'need', new.id);
  end if;
  return null;
end $$;
revoke execute on function public.notify_damage_verification(), public.notify_need_progress() from public, anon, authenticated;
create trigger damage_notify after update on public.damage_reports for each row execute function public.notify_damage_verification();
create trigger needs_notify after update on public.needs for each row execute function public.notify_need_progress();

-- ---- workflow functions (all re-check the caller; none trusts client state) ----------------------------------------------------
create function public.publish_alert(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare a public.alerts;
begin
  if public.current_app_role() is distinct from 'government' then raise exception 'not authorized'; end if;
  select * into a from public.alerts where id = p_id for update;
  if a.id is null then raise exception 'alert not available'; end if;
  if a.status <> 'draft' then raise exception 'only drafts can be published'; end if;
  update public.alerts set status = 'published', published_at = now(), updated_at = now(), verification_status = 'verified', verified_by = auth.uid(), verified_at = now() where id = p_id;
  insert into public.notifications (recipient_id, kind, title, body, entity_type, entity_id)
  select p.id, 'alert', left('Official alert: ' || a.title, 120), left(a.body, 300), 'alert', a.id from public.profiles p where p.account_status = 'approved';
end $$;

create function public.withdraw_alert(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare a public.alerts;
begin
  if public.current_app_role() is distinct from 'government' then raise exception 'not authorized'; end if;
  select * into a from public.alerts where id = p_id for update;
  if a.id is null or a.status <> 'published' then raise exception 'alert not available'; end if;
  update public.alerts set status = 'withdrawn', updated_at = now() where id = p_id;
end $$;

-- decision: review | verify | reject | clarify
create function public.review_help_request(p_id uuid, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare r public.help_requests; v_new public.request_status; v_ver public.verification_status; v_note text := nullif(btrim(p_note), '');
begin
  if public.current_app_role() is distinct from 'government' then raise exception 'not authorized'; end if;
  select * into r from public.help_requests where id = p_id for update;
  if r.id is null then raise exception 'request not available'; end if;
  if p_decision = 'review' then v_new := 'under_review'; v_ver := r.verification_status;
  elsif p_decision = 'verify' then v_new := 'verified'; v_ver := 'verified';
  elsif p_decision = 'reject' then
    if v_note is null or char_length(v_note) < 5 then raise exception 'a reason is required'; end if;
    v_new := 'rejected'; v_ver := 'rejected';
  elsif p_decision = 'clarify' then
    if v_note is null or char_length(v_note) < 5 then raise exception 'a clarification request is required'; end if;
    v_new := 'under_review'; v_ver := r.verification_status;
  else raise exception 'invalid decision'; end if;
  if p_decision = 'review' and r.status <> 'received' then raise exception 'invalid status transition'; end if;
  if p_decision = 'clarify' and r.status not in ('received','under_review') then raise exception 'invalid status transition'; end if;
  update public.help_requests set status = v_new, verification_status = v_ver, decision_note = coalesce(v_note, decision_note),
         reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now() where id = p_id;
  perform public.internal_event('help_request', p_id, r.status::text, v_new::text, coalesce(v_note, p_decision));
  perform public.internal_notify(r.requester_id, 'request',
    case p_decision when 'verify' then 'Request verified' when 'reject' then 'Request not verified' when 'clarify' then 'More information requested' else 'Request under review' end,
    case p_decision when 'verify' then 'Authorized staff verified your request. Verification does not guarantee dispatch or a response time.'
                    when 'reject' then 'Your request was not verified.' when 'clarify' then 'More information was requested.' else 'Your request is being reviewed.' end,
    'help_request', p_id);
end $$;

create function public.create_assignment(p_request uuid, p_org uuid, p_priority public.request_priority, p_instructions text, p_resources text[] default '{}') returns uuid
language plpgsql security definer set search_path = public as $$
declare r public.help_requests; o public.organizations; v_id uuid; v_area text; m record;
begin
  if public.current_app_role() is distinct from 'government' then raise exception 'not authorized'; end if;
  if p_instructions is null or char_length(btrim(p_instructions)) < 10 then raise exception 'instructions are required'; end if;
  select * into r from public.help_requests where id = p_request for update;
  if r.id is null then raise exception 'request not available'; end if;
  if r.status <> 'verified' then raise exception 'only verified requests can be assigned'; end if;
  select * into o from public.organizations where id = p_org;
  if o.id is null or o.kind not in ('rescue_team','ngo') then raise exception 'organization cannot take assignments'; end if;
  select name into v_area from public.affected_areas where id = r.area_id;
  insert into public.rescue_assignments (help_request_id, organization_id, assigned_by, status, priority, instructions, resources_needed, request_summary)
  values (p_request, p_org, auth.uid(), 'proposed', p_priority, left(btrim(p_instructions), 1000), coalesce(p_resources, '{}'),
          r.category || ' · ' || coalesce(v_area, 'area not set') || ' · ' || r.people_count || ' people')
  returning id into v_id;
  update public.help_requests set status = 'assigned', updated_at = now() where id = p_request;
  perform public.internal_event('assignment', v_id, null, 'proposed', 'Authorized by a human coordinator');
  perform public.internal_event('help_request', p_request, r.status::text, 'assigned', 'Assigned to a response team');
  for m in select profile_id from public.memberships where organization_id = p_org and status = 'active' loop
    perform public.internal_notify(m.profile_id, 'assignment', 'New assignment', 'A request was assigned to your organization.', 'assignment', v_id);
  end loop;
  perform public.internal_notify(r.requester_id, 'request', 'Request assigned', 'Your request was assigned to a response team. This does not guarantee a response time.', 'help_request', p_request);
  return v_id;
end $$;

create function public.update_assignment_status(p_id uuid, p_status public.assignment_status, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare a public.rescue_assignments; r public.help_requests;
begin
  select * into a from public.rescue_assignments where id = p_id for update;
  if a.id is null then raise exception 'assignment not available'; end if;
  if not public.is_member_of(a.organization_id) or public.current_app_role() is distinct from 'rescue_ngo' then raise exception 'not authorized'; end if;
  if not ((a.status = 'proposed' and p_status in ('accepted','declined'))
       or (a.status = 'accepted' and p_status = 'en_route')
       or (a.status = 'en_route' and p_status = 'completed')) then raise exception 'invalid status transition'; end if;
  update public.rescue_assignments set status = p_status, updated_at = now(),
         accepted_at = case when p_status = 'accepted' then now() else accepted_at end,
         completed_at = case when p_status = 'completed' then now() else completed_at end where id = p_id;
  select * into r from public.help_requests where id = a.help_request_id for update;
  if p_status = 'declined' and r.status = 'assigned' then
    update public.help_requests set status = 'verified', updated_at = now() where id = r.id;
    perform public.internal_event('help_request', r.id, 'assigned', 'verified', 'Assignment declined; awaiting reassignment');
  elsif p_status = 'completed' and r.status = 'assigned' then
    update public.help_requests set status = 'resolved', updated_at = now() where id = r.id;
    perform public.internal_event('help_request', r.id, 'assigned', 'resolved', 'Response completed');
  end if;
  perform public.internal_event('assignment', p_id, a.status::text, p_status::text, p_note);
  perform public.internal_notify(a.assigned_by, 'assignment', 'Assignment ' || replace(p_status::text, '_', ' '), 'Status updated by the assigned team.', 'assignment', p_id);
  if p_status in ('en_route','completed') then
    perform public.internal_notify(r.requester_id, 'request', case when p_status = 'en_route' then 'Responders are en route' else 'Response completed' end,
      'Status updated by the assigned team.', 'help_request', r.id);
  end if;
end $$;

create function public.allocate_resource(p_resource uuid, p_quantity int, p_assignment uuid default null, p_need uuid default null, p_note text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare r public.resources; v_id uuid; v_role public.app_role := public.current_app_role();
begin
  select * into r from public.resources where id = p_resource for update;     -- row lock serializes concurrent allocations
  if r.id is null then raise exception 'resource not available'; end if;
  if not (v_role = 'government' or (v_role = 'rescue_ngo' and public.is_member_of(r.organization_id))) then raise exception 'not authorized'; end if;
  if p_quantity is null or p_quantity <= 0 then raise exception 'quantity must be positive'; end if;
  if r.allocated + p_quantity > r.quantity then raise exception 'insufficient availability'; end if;
  insert into public.resource_allocations (resource_id, quantity, assignment_id, need_id, note, allocated_by)
  values (p_resource, p_quantity, p_assignment, p_need, left(p_note, 300), auth.uid()) returning id into v_id;
  update public.resources set allocated = allocated + p_quantity, updated_at = now() where id = p_resource;
  return v_id;
end $$;

create function public.release_allocation(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare al public.resource_allocations; r public.resources; v_role public.app_role := public.current_app_role();
begin
  select * into al from public.resource_allocations where id = p_id for update;
  if al.id is null or al.released_at is not null then raise exception 'allocation not available'; end if;
  select * into r from public.resources where id = al.resource_id for update;
  if not (v_role = 'government' or (v_role = 'rescue_ngo' and public.is_member_of(r.organization_id))) then raise exception 'not authorized'; end if;
  update public.resource_allocations set released_at = now() where id = p_id;
  update public.resources set allocated = allocated - al.quantity, updated_at = now() where id = r.id;
end $$;

create function public.create_pledge(p_need uuid, p_quantity int, p_unit text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare n public.needs; v_id uuid; v_unit text;
begin
  if public.current_app_role() is distinct from 'donor' then raise exception 'not authorized'; end if;
  select * into n from public.needs where id = p_need for update;
  if n.id is null or n.verification_status <> 'verified' then raise exception 'need not available'; end if;
  if p_quantity is null or p_quantity <= 0 then raise exception 'quantity must be positive'; end if;
  if n.quantity_required is not null and n.quantity_pledged + p_quantity > n.quantity_required then raise exception 'pledge exceeds the remaining requirement'; end if;
  v_unit := coalesce(nullif(btrim(p_unit), ''), n.quantity_unit, 'units');
  if n.quantity_unit is not null and v_unit <> n.quantity_unit then raise exception 'unit does not match the need'; end if;
  insert into public.pledges (need_id, donor_id, amount_label, quantity, unit, status) values (p_need, auth.uid(), p_quantity || ' ' || v_unit, p_quantity, v_unit, 'pledged') returning id into v_id;
  update public.needs set quantity_pledged = quantity_pledged + p_quantity where id = p_need;
  return v_id;
end $$;

create function public.withdraw_pledge(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare p public.pledges;
begin
  select * into p from public.pledges where id = p_id for update;
  if p.id is null or p.donor_id <> auth.uid() or public.current_app_role() is distinct from 'donor' then raise exception 'pledge not available'; end if;
  if p.status <> 'pledged' then raise exception 'only unacknowledged pledges can be withdrawn'; end if;
  update public.pledges set status = 'withdrawn', updated_at = now() where id = p_id;
  update public.needs set quantity_pledged = greatest(0, quantity_pledged - coalesce(p.quantity, 0)) where id = p.need_id;
end $$;

create function public.record_distribution(p_need uuid, p_org uuid, p_quantity int, p_unit text, p_status public.distribution_status default 'planned', p_pledge uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare n public.needs; pl public.pledges; v_id uuid;
begin
  if public.current_app_role() is distinct from 'rescue_ngo' or not public.is_member_of(p_org) then raise exception 'not authorized'; end if;
  select * into n from public.needs where id = p_need for update;
  if n.id is null or n.verification_status <> 'verified' then raise exception 'need not available'; end if;
  if p_quantity is null or p_quantity <= 0 then raise exception 'quantity must be positive'; end if;
  if p_pledge is not null then
    select * into pl from public.pledges where id = p_pledge for update;
    if pl.id is null or pl.need_id <> p_need or pl.status not in ('pledged','acknowledged') then raise exception 'pledge not available'; end if;
    if pl.status = 'pledged' then update public.pledges set status = 'acknowledged', updated_at = now() where id = pl.id; end if;
  end if;
  insert into public.distributions (need_id, pledge_id, organization_id, quantity, quantity_label, status, delivered_at, created_by)
  values (p_need, p_pledge, p_org, p_quantity, p_quantity || ' ' || coalesce(nullif(btrim(p_unit), ''), n.quantity_unit, 'units'), p_status,
          case when p_status = 'delivered' then now() end, auth.uid()) returning id into v_id;
  perform public.internal_event('distribution', v_id, null, p_status::text, null);
  if p_status = 'delivered' then perform public.apply_delivery(v_id); end if;
  return v_id;
end $$;

create function public.apply_delivery(p_dist uuid) returns void language plpgsql security definer set search_path = public as $$
declare d public.distributions; pl public.pledges; v_sum int;
begin
  select * into d from public.distributions where id = p_dist;
  update public.needs set quantity_delivered = quantity_delivered + d.quantity where id = d.need_id;   -- CHECK keeps it within the requirement
  if d.pledge_id is not null then
    select * into pl from public.pledges where id = d.pledge_id;
    select coalesce(sum(quantity), 0) into v_sum from public.distributions where pledge_id = d.pledge_id and status = 'delivered';
    if pl.quantity is not null and v_sum >= pl.quantity then update public.pledges set status = 'fulfilled', updated_at = now() where id = pl.id; end if;
    perform public.internal_notify(pl.donor_id, 'pledge', 'Delivery recorded', 'A delivery linked to your pledge was recorded.', 'pledge', pl.id);
  end if;
end $$;
revoke execute on function public.apply_delivery(uuid) from public, anon, authenticated;

create function public.update_distribution_status(p_id uuid, p_status public.distribution_status) returns void
language plpgsql security definer set search_path = public as $$
declare d public.distributions;
begin
  select * into d from public.distributions where id = p_id for update;
  if d.id is null then raise exception 'distribution not available'; end if;
  if public.current_app_role() is distinct from 'rescue_ngo' or not public.is_member_of(d.organization_id) then raise exception 'not authorized'; end if;
  if not ((d.status = 'planned' and p_status in ('in_transit','delivered')) or (d.status = 'in_transit' and p_status = 'delivered')) then raise exception 'invalid status transition'; end if;
  update public.distributions set status = p_status, delivered_at = case when p_status = 'delivered' then now() else delivered_at end where id = p_id;
  perform public.internal_event('distribution', p_id, d.status::text, p_status::text, null);
  if p_status = 'delivered' then perform public.apply_delivery(p_id); end if;
end $$;

revoke execute on function public.publish_alert(uuid), public.withdraw_alert(uuid), public.review_help_request(uuid, text, text),
  public.create_assignment(uuid, uuid, public.request_priority, text, text[]), public.update_assignment_status(uuid, public.assignment_status, text),
  public.allocate_resource(uuid, int, uuid, uuid, text), public.release_allocation(uuid), public.create_pledge(uuid, int, text), public.withdraw_pledge(uuid),
  public.record_distribution(uuid, uuid, int, text, public.distribution_status, uuid), public.update_distribution_status(uuid, public.distribution_status) from public, anon;
grant execute on function public.publish_alert(uuid), public.withdraw_alert(uuid), public.review_help_request(uuid, text, text),
  public.create_assignment(uuid, uuid, public.request_priority, text, text[]), public.update_assignment_status(uuid, public.assignment_status, text),
  public.allocate_resource(uuid, int, uuid, uuid, text), public.release_allocation(uuid), public.create_pledge(uuid, int, text), public.withdraw_pledge(uuid),
  public.record_distribution(uuid, uuid, int, text, public.distribution_status, uuid), public.update_distribution_status(uuid, public.distribution_status) to authenticated;

-- ---- RLS and privileges -------------------------------------------------------------------------------------------------------
alter table public.status_events enable row level security;
alter table public.notifications enable row level security;
alter table public.field_reports enable row level security;
alter table public.resource_allocations enable row level security;
alter table public.shelter_updates enable row level security;
revoke insert, update, delete on public.status_events, public.notifications, public.field_reports, public.resource_allocations, public.shelter_updates from authenticated;
revoke all on public.status_events, public.notifications, public.field_reports, public.resource_allocations, public.shelter_updates from anon;

-- events are visible exactly when the underlying record is (the subquery runs under the caller's RLS)
create policy status_events_select on public.status_events for select to authenticated using (
  case entity_type
    when 'help_request' then exists (select 1 from public.help_requests h where h.id = entity_id)
    when 'assignment' then exists (select 1 from public.rescue_assignments a where a.id = entity_id)
    when 'distribution' then exists (select 1 from public.distributions x where x.id = entity_id)
    else false end);
create policy notifications_select on public.notifications for select to authenticated using (recipient_id = auth.uid() and public.current_app_role() is not null);
create policy notifications_update on public.notifications for update to authenticated using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());
grant update (read_at) on public.notifications to authenticated;
create policy shelter_updates_select on public.shelter_updates for select to authenticated using (exists (select 1 from public.shelters s where s.id = shelter_id));
create policy field_reports_select on public.field_reports for select to authenticated using (public.current_app_role() = 'government' or public.is_member_of(organization_id));
create policy field_reports_insert on public.field_reports for insert to authenticated
  with check (public.current_app_role() = 'rescue_ngo' and author_id = auth.uid() and public.is_member_of(organization_id)
              and exists (select 1 from public.rescue_assignments a where a.id = assignment_id and a.organization_id = field_reports.organization_id));
grant insert on public.field_reports to authenticated;
create policy resource_allocations_select on public.resource_allocations for select to authenticated using (exists (select 1 from public.resources r where r.id = resource_id));

-- help requests: citizens insert/read own; government reads all; responders read only requests assigned to (and accepted by) their organization.
-- Staff status changes only through review_help_request / create_assignment / update_assignment_status.
drop policy help_staff_update on public.help_requests;
revoke update on public.help_requests from authenticated;
drop policy help_read on public.help_requests;
create policy help_read on public.help_requests for select to authenticated using (
  public.current_app_role() is not null and (
    requester_id = auth.uid()
    or public.current_app_role() = 'government'
    or (public.current_app_role() = 'rescue_ngo' and exists (
         select 1 from public.rescue_assignments a
         where a.help_request_id = help_requests.id and a.status in ('accepted','en_route','completed') and public.is_member_of(a.organization_id)))));

-- assignments / pledges / distributions: writes only through functions
drop policy assign_insert on public.rescue_assignments;
drop policy assign_update on public.rescue_assignments;
revoke insert, update on public.rescue_assignments from authenticated;
drop policy pledges_insert on public.pledges;
drop policy pledges_withdraw on public.pledges;
drop policy pledges_staff_update on public.pledges;
revoke insert, update on public.pledges from authenticated;
drop policy dist_insert on public.distributions;
drop policy dist_update on public.distributions;
revoke insert, update on public.distributions from authenticated;

-- alerts: government drafts and edits text/severity/expiry directly; status/publication only through functions
drop policy alerts_insert on public.alerts;
create policy alerts_insert on public.alerts for insert to authenticated
  with check (public.current_app_role() = 'government' and status = 'draft' and verification_status = 'unverified' and published_at is null and created_by = auth.uid());
drop policy alerts_update on public.alerts;
create policy alerts_update on public.alerts for update to authenticated
  using (public.current_app_role() = 'government' and status in ('draft','published')) with check (public.current_app_role() = 'government' and status in ('draft','published'));
revoke update on public.alerts from authenticated;
grant update (title, body, location, source, severity, expires_at, affected_area_id) on public.alerts to authenticated;

-- needs: counters are maintained only by functions
drop policy needs_insert on public.needs;
create policy needs_insert on public.needs for insert to authenticated
  with check (public.current_app_role() = 'rescue_ngo' and created_by = auth.uid() and quantity_pledged = 0 and quantity_delivered = 0);
revoke update on public.needs from authenticated;
grant update (title, description, area, area_id, type, verification_status, assistance_status, quantity_required, quantity_unit) on public.needs to authenticated;

-- resources: `allocated` only through allocate_resource / release_allocation
drop policy resources_insert on public.resources;
create policy resources_insert on public.resources for insert to authenticated
  with check (public.current_app_role() = 'rescue_ngo' and public.is_member_of(organization_id) and allocated = 0);
revoke update on public.resources from authenticated;
grant update (label, quantity, status) on public.resources to authenticated;

-- incidents: government manages (single active incident enforced by a unique index)
create policy incidents_insert on public.incidents for insert to authenticated with check (public.current_app_role() = 'government');
create policy incidents_update on public.incidents for update to authenticated using (public.current_app_role() = 'government') with check (public.current_app_role() = 'government');
revoke update on public.incidents from authenticated;
grant update (name, status, severity, summary, closed_at) on public.incidents to authenticated;

-- audit the new operational tables
create trigger audit_incidents after insert or update or delete on public.incidents for each row execute function public.audit_change();
create trigger audit_resource_allocations after insert or update on public.resource_allocations for each row execute function public.audit_change();

revoke all on all tables in schema public from anon;
