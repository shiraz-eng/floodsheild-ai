-- 0005: planner run records and immutable audit events. SIMULATED data only. ADR-0022.
create type public.planner_mode as enum ('ai','fallback');
create type public.fallback_reason as enum ('no_key','timeout','rate_limit','provider_error','invalid_output','offline');

create table public.planner_runs (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id),
  requested_by uuid not null references public.profiles(id),
  role_view public.app_role not null,
  mode public.planner_mode not null,
  fallback_reason public.fallback_reason,
  provider text,
  model text,
  context_hash text,
  input_record_ids uuid[] not null default '{}',
  output jsonb not null,                  -- validated PlannerOutput; no raw prompt, no PII
  latency_ms int check (latency_ms >= 0),
  created_at timestamptz not null default now(),
  simulated boolean not null default true,
  check (mode = 'fallback' or fallback_reason is null)
);
create index planner_runs_user_idx on public.planner_runs (requested_by, created_at desc);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now(),
  simulated boolean not null default true
);
create index audit_events_entity_idx on public.audit_events (entity_type, entity_id, created_at desc);

alter table public.planner_runs enable row level security;
alter table public.audit_events enable row level security;

-- planner_runs are written by the server (service role) only; users read their own, government reads all
create policy planner_read on public.planner_runs for select to authenticated
  using (requested_by = auth.uid() or public.current_app_role() = 'government');
-- audit_events: government reads; written only by the SECURITY DEFINER trigger below; no update/delete policies (immutable)
create policy audit_read on public.audit_events for select to authenticated
  using (public.current_app_role() = 'government');

-- generic audit trigger; strips contact_info and free-text description so PII never reaches the log
create function public.audit_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_old jsonb; v_new jsonb; v_id uuid;
begin
  if tg_op = 'DELETE' then
    v_old := to_jsonb(old) - 'contact_info' - 'description'; v_id := old.id;
  elsif tg_op = 'INSERT' then
    v_new := to_jsonb(new) - 'contact_info' - 'description'; v_id := new.id;
  else
    v_old := to_jsonb(old) - 'contact_info' - 'description';
    v_new := to_jsonb(new) - 'contact_info' - 'description'; v_id := new.id;
  end if;
  insert into public.audit_events (actor_id, action, entity_type, entity_id, before, after)
  values (auth.uid(), tg_table_name || '.' || lower(tg_op), tg_table_name, v_id, v_old, v_new);
  return null;
end $$;
revoke execute on function public.audit_change() from public, anon, authenticated;

create trigger audit_alerts after insert or update or delete on public.alerts for each row execute function public.audit_change();
create trigger audit_shelters after insert or update or delete on public.shelters for each row execute function public.audit_change();
create trigger audit_help_requests after insert or update or delete on public.help_requests for each row execute function public.audit_change();
create trigger audit_damage_reports after insert or update or delete on public.damage_reports for each row execute function public.audit_change();
create trigger audit_needs after insert or update or delete on public.needs for each row execute function public.audit_change();
create trigger audit_pledges after insert or update or delete on public.pledges for each row execute function public.audit_change();
create trigger audit_assignments after insert or update or delete on public.rescue_assignments for each row execute function public.audit_change();
create trigger audit_distributions after insert or update or delete on public.distributions for each row execute function public.audit_change();

revoke all on all tables in schema public from anon;
