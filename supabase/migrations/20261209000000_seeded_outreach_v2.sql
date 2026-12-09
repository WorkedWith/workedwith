-- Seeded outreach v2: six step sequence, real visits, stop rules, founding offer.
alter table public.seeded_profiles
  add column if not exists day2_sent_at timestamptz,
  add column if not exists day14_sent_at timestamptz,
  add column if not exists outreach_stopped boolean not null default false,
  add column if not exists outreach_stopped_reason text,
  add column if not exists founding_offer_claimed boolean not null default false;

-- Real visits from a browser (not server renders), counted for the activity line and the day 2 email
create table if not exists public.seeded_profile_visits (
  id uuid primary key default gen_random_uuid(),
  seeded_profile_id uuid not null references public.seeded_profiles (id) on delete cascade,
  page text not null check (page in ('profile', 'claim')),
  created_at timestamptz not null default now()
);
create index if not exists seeded_profile_visits_profile_idx on public.seeded_profile_visits (seeded_profile_id, page, created_at desc);
alter table public.seeded_profile_visits enable row level security;
grant all on public.seeded_profile_visits to service_role;
