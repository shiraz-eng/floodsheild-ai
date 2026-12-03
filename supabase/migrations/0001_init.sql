-- FloodShield AI initial schema. ALL DATA IS SIMULATED (flag on every table). Proposed per ADR-0010.
create type public.app_role as enum ('citizen','government','rescue_ngo','donor');
create type public.verification_status as enum ('unverified','verified','rejected');
create type public.request_status as enum ('pending','received','under_review','verified','assigned','resolved');
create type public.need_type as enum ('relief','recovery');
create type public.assistance_status as enum ('reported','assessed','verified','assistance_planned','delivered');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null,
  display_name text not null,
  simulated boolean not null default true
);

create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  simulated boolean not null default true
);

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id),
  title text not null,
  body text not null,
  location text not null,
  source text not null,
  status text not null default 'draft' check (status in ('draft','published','withdrawn')),
  verification_status public.verification_status not null default 'unverified',
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  simulated boolean not null default true
);

create table public.shelters (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id),
  name text not null,
  location text not null,
  capacity int not null check (capacity >= 0),
  occupancy int not null default 0 check (occupancy >= 0),
  verification_status public.verification_status not null default 'unverified',
  updated_at timestamptz not null default now(),
  simulated boolean not null default true
);

create table public.help_requests (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id),
  requester_id uuid not null references public.profiles(id),
  idempotency_key text not null,
  description text not null,
  contact_info text,                      -- PII: citizen/government/ngo only
  status public.request_status not null default 'received',
  verification_status public.verification_status not null default 'unverified',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  simulated boolean not null default true,
  unique (requester_id, idempotency_key)
);

create table public.damage_reports (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id),
  reporter_id uuid not null references public.profiles(id),
  idempotency_key text not null,
  category text not null,
  description text not null,
  location text not null,
  contact_info text,                      -- PII
  verification_status public.verification_status not null default 'unverified',
  created_at timestamptz not null default now(),
  simulated boolean not null default true,
  unique (reporter_id, idempotency_key)
);

-- De-identified needs (no requester PII). type=recovery covers FR-10b/d/e.
create table public.needs (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id),
  type public.need_type not null,
  title text not null,
  description text not null,
  area text not null,
  source_report_id uuid references public.damage_reports(id),
  verification_status public.verification_status not null default 'unverified',
  assistance_status public.assistance_status not null default 'reported',
  updated_at timestamptz not null default now(),
  simulated boolean not null default true
);

create table public.pledges (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs(id),
  donor_id uuid not null references public.profiles(id),
  amount_label text not null,             -- free text, no real payments (excluded)
  created_at timestamptz not null default now(),
  simulated boolean not null default true
);

create table public.assistance_updates (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.needs(id),
  status public.assistance_status not null,
  note text not null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  simulated boolean not null default true
);

-- helper: caller's role (security definer avoids RLS recursion on profiles)
create function public.current_app_role() returns public.app_role
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;

-- only government may change verification status (server-side, TS-2/TS-5)
create function public.guard_verification() returns trigger
language plpgsql as $$
begin
  -- no JWT user (migrations/seed/service role) is administrative; end users always have auth.uid()
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then
    if new.verification_status <> 'unverified' and coalesce(public.current_app_role()::text,'') <> 'government' then
      raise exception 'only government may set verification status';
    end if;
  elsif new.verification_status is distinct from old.verification_status
        and coalesce(public.current_app_role()::text,'') <> 'government' then
    raise exception 'only government may change verification status';
  end if;
  return new;
end $$;

create trigger guard_alerts before insert or update on public.alerts for each row execute function public.guard_verification();
create trigger guard_shelters before insert or update on public.shelters for each row execute function public.guard_verification();
create trigger guard_help before insert or update on public.help_requests for each row execute function public.guard_verification();
create trigger guard_damage before insert or update on public.damage_reports for each row execute function public.guard_verification();
create trigger guard_needs before insert or update on public.needs for each row execute function public.guard_verification();

-- RLS
alter table public.profiles enable row level security;
alter table public.incidents enable row level security;
alter table public.alerts enable row level security;
alter table public.shelters enable row level security;
alter table public.help_requests enable row level security;
alter table public.damage_reports enable row level security;
alter table public.needs enable row level security;
alter table public.pledges enable row level security;
alter table public.assistance_updates enable row level security;

create policy profiles_self on public.profiles for select to authenticated using (id = auth.uid());
create policy incidents_read on public.incidents for select to authenticated using (true);

-- alerts: everyone reads published; government manages
create policy alerts_read on public.alerts for select to authenticated
  using (status = 'published' or public.current_app_role() = 'government');
create policy alerts_gov_write on public.alerts for all to authenticated
  using (public.current_app_role() = 'government') with check (public.current_app_role() = 'government');

-- shelters: citizens/donors see verified only (TS-6); gov/ngo see all
create policy shelters_read on public.shelters for select to authenticated
  using (verification_status = 'verified' or public.current_app_role() in ('government','rescue_ngo'));
create policy shelters_write on public.shelters for all to authenticated
  using (public.current_app_role() in ('government','rescue_ngo'))
  with check (public.current_app_role() in ('government','rescue_ngo'));

-- help requests: citizen own; gov/ngo all; donors none
create policy help_citizen_insert on public.help_requests for insert to authenticated
  with check (requester_id = auth.uid() and public.current_app_role() = 'citizen');
create policy help_read on public.help_requests for select to authenticated
  using (requester_id = auth.uid() or public.current_app_role() in ('government','rescue_ngo'));
create policy help_staff_update on public.help_requests for update to authenticated
  using (public.current_app_role() in ('government','rescue_ngo'))
  with check (public.current_app_role() in ('government','rescue_ngo'));

-- damage reports
create policy damage_insert on public.damage_reports for insert to authenticated
  with check (reporter_id = auth.uid() and public.current_app_role() in ('citizen','rescue_ngo'));
create policy damage_read on public.damage_reports for select to authenticated
  using (reporter_id = auth.uid() or public.current_app_role() in ('government','rescue_ngo'));
create policy damage_staff_update on public.damage_reports for update to authenticated
  using (public.current_app_role() in ('government','rescue_ngo'))
  with check (public.current_app_role() in ('government','rescue_ngo'));

-- needs: donors verified only; ngo creates/updates; gov verifies
create policy needs_read on public.needs for select to authenticated
  using (verification_status = 'verified' and public.current_app_role() in ('donor','citizen')
         or public.current_app_role() in ('government','rescue_ngo'));
create policy needs_write on public.needs for all to authenticated
  using (public.current_app_role() in ('government','rescue_ngo'))
  with check (public.current_app_role() in ('government','rescue_ngo'));

-- pledges: donors pledge only to verified needs, read own; gov/ngo read all
create policy pledges_insert on public.pledges for insert to authenticated
  with check (donor_id = auth.uid() and public.current_app_role() = 'donor'
              and exists (select 1 from public.needs n where n.id = need_id and n.verification_status = 'verified'));
create policy pledges_read on public.pledges for select to authenticated
  using (donor_id = auth.uid() or public.current_app_role() in ('government','rescue_ngo'));

-- assistance updates: ngo writes; gov reads; donors read updates for needs they pledged to
create policy assist_write on public.assistance_updates for insert to authenticated
  with check (public.current_app_role() = 'rescue_ngo');
create policy assist_read on public.assistance_updates for select to authenticated
  using (public.current_app_role() in ('government','rescue_ngo')
         or exists (select 1 from public.pledges p where p.need_id = assistance_updates.need_id and p.donor_id = auth.uid()));

-- least privilege: no anon access
revoke all on all tables in schema public from anon;
