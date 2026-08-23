-- Ridgeline Ops schema
-- Run this once in the Supabase SQL Editor (Project -> SQL Editor -> New query -> paste -> Run).
-- Safe to re-run: every statement is guarded with IF NOT EXISTS / OR REPLACE / DROP..CREATE.

-- ============================================================================
-- profiles: one row per authorized human. Populated automatically when a user
-- accepts a Supabase Auth invite (see the trigger at the bottom of this file).
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'staff' check (role in ('owner','admin','staff')),
  created_at timestamptz not null default now()
);

-- ============================================================================
-- company_settings: singleton row (id is always 1) holding company-wide fields.
-- ============================================================================
create table if not exists public.company_settings (
  id int primary key default 1 check (id = 1),
  name text,
  phone text,
  service_area text,
  notes text,
  review_link_google text,
  review_link_facebook text,
  review_link_other text,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
insert into public.company_settings (id) values (1) on conflict (id) do nothing;

-- ============================================================================
-- jobs: one row per customer/job record.
-- ============================================================================
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),

  status text not null default 'new_lead'
    check (status in ('new_lead','bid_sent','follow_up','won','lost')),

  -- contact & bid
  contact_name text not null default '',
  contact_phone text,
  contact_email text,
  address text,
  lead_source text check (lead_source in ('referral','google','facebook','door','repeat','other')),
  job_type text check (job_type in ('replacement','repair','insurance','new_construction','gutters','other')),
  bid_amount numeric(10,2),
  bid_sent_date date,
  next_followup_date date,
  notes text,

  -- insurance claim details (only meaningful when job_type = 'insurance')
  claim_number text,
  deductible numeric(10,2),
  adjuster_name text,
  adjuster_phone text,

  -- payment tracking
  contract_link text,
  contract_total numeric(10,2),
  deposit_amount numeric(10,2),
  deposit_received boolean not null default false,
  progress_amount numeric(10,2),
  progress_received boolean not null default false,
  final_amount numeric(10,2),
  final_received boolean not null default false,
  balance_due numeric(10,2) generated always as (
    greatest(
      coalesce(contract_total,0)
      - case when deposit_received then coalesce(deposit_amount,0) else 0 end
      - case when progress_received then coalesce(progress_amount,0) else 0 end
      - case when final_received then coalesce(final_amount,0) else 0 end,
      0
    )
  ) stored,

  -- review tracking
  review_requested boolean not null default false,
  review_requested_date date,
  review_platform text check (review_platform in ('google','facebook','other')),
  review_received boolean not null default false,
  review_rating smallint check (review_rating between 1 and 5),
  review_note text,

  -- job progress
  scheduled_start_date date,
  scheduled_end_date date,
  crew_assigned text,
  checklist_permit_pulled boolean not null default false,
  checklist_materials_ordered boolean not null default false,
  checklist_dumpster_scheduled boolean not null default false,
  checklist_final_walkthrough boolean not null default false
);

create index if not exists jobs_status_idx on public.jobs (status);
create index if not exists jobs_next_followup_idx on public.jobs (next_followup_date);
create index if not exists jobs_job_type_idx on public.jobs (job_type);

-- keep updated_at current on every write
create or replace function public.set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists jobs_set_updated_at on public.jobs;
create trigger jobs_set_updated_at before update on public.jobs
  for each row execute procedure public.set_updated_at();

-- ============================================================================
-- job_communications: repeatable comm-log entries per job.
-- ============================================================================
create table if not exists public.job_communications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  type text not null check (type in ('call','text','email','visit','voicemail')),
  occurred_at date not null default current_date,
  note text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists job_communications_job_idx on public.job_communications (job_id, occurred_at desc);

-- ============================================================================
-- job_materials: repeatable materials-order entries per job.
-- ============================================================================
create table if not exists public.job_materials (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  status text not null default 'needed' check (status in ('needed','ordered','delivered')),
  supplier text,
  description text,
  order_date date,
  delivery_date date,
  cost numeric(10,2),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists job_materials_job_idx on public.job_materials (job_id);

drop trigger if exists job_materials_set_updated_at on public.job_materials;
create trigger job_materials_set_updated_at before update on public.job_materials
  for each row execute procedure public.set_updated_at();

-- ============================================================================
-- job_photos: repeatable photo-link entries per job.
-- ============================================================================
create table if not exists public.job_photos (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  type text not null check (type in ('before','during','after','damage','other')),
  link text not null,
  caption text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists job_photos_job_idx on public.job_photos (job_id);

-- ============================================================================
-- auth.users -> profiles: auto-create a profile row when someone accepts an invite.
-- ============================================================================
create or replace function public.handle_new_user() returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================================
-- Row Level Security: any authenticated user with a profiles row may read/write
-- everything (single-company allowlist model — matches the original tool's
-- "everyone on the team sees and edits everything" behavior).
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.company_settings enable row level security;
alter table public.jobs enable row level security;
alter table public.job_communications enable row level security;
alter table public.job_materials enable row level security;
alter table public.job_photos enable row level security;

drop policy if exists "profiles_select_authorized" on public.profiles;
create policy "profiles_select_authorized" on public.profiles for select
  using (exists (select 1 from public.profiles p where p.id = auth.uid()));

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "company_settings_rw_authorized" on public.company_settings;
create policy "company_settings_rw_authorized" on public.company_settings for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid()))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid()));

drop policy if exists "jobs_rw_authorized" on public.jobs;
create policy "jobs_rw_authorized" on public.jobs for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid()))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid()));

drop policy if exists "job_communications_rw_authorized" on public.job_communications;
create policy "job_communications_rw_authorized" on public.job_communications for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid()))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid()));

drop policy if exists "job_materials_rw_authorized" on public.job_materials;
create policy "job_materials_rw_authorized" on public.job_materials for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid()))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid()));

drop policy if exists "job_photos_rw_authorized" on public.job_photos;
create policy "job_photos_rw_authorized" on public.job_photos for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid()))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid()));

-- Explicit grants alongside RLS (Supabase requires these separately for new projects).
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.company_settings to authenticated;
grant select, insert, update, delete on public.jobs to authenticated;
grant select, insert, update, delete on public.job_communications to authenticated;
grant select, insert, update, delete on public.job_materials to authenticated;
grant select, insert, update, delete on public.job_photos to authenticated;

-- ============================================================================
-- Realtime: broadcast changes on the data tables so open tabs update live.
-- ============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'jobs'
  ) then
    alter publication supabase_realtime add table
      public.jobs, public.job_communications, public.job_materials, public.job_photos, public.company_settings;
  end if;
end $$;
