-- Request a quote from a profile (replaces Email now). Requests land in the trade's Jobs with the client's
-- details, ready to quote. Seeded (unclaimed) listings get the request by email instead.
create table if not exists public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  trade_profile_id uuid references public.trade_profiles (id) on delete cascade,
  seeded_profile_id uuid references public.seeded_profiles (id) on delete cascade,
  client_name text not null check (char_length(client_name) between 1 and 120),
  client_mobile text not null check (char_length(client_mobile) between 6 and 20),
  client_email text not null check (char_length(client_email) between 3 and 200),
  job_address text not null check (char_length(job_address) between 1 and 300),
  job_postcode text check (job_postcode is null or char_length(job_postcode) <= 10),
  description text not null check (char_length(description) between 1 and 2000),
  status text not null default 'new' check (status in ('new', 'quoted', 'declined')),
  job_id uuid references public.jobs (id) on delete set null,
  requested_by_user_id uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (trade_profile_id is not null or seeded_profile_id is not null)
);
create index if not exists quote_requests_trade_idx on public.quote_requests (trade_profile_id, status, created_at desc);
create index if not exists quote_requests_seeded_idx on public.quote_requests (seeded_profile_id, created_at desc);
alter table public.quote_requests enable row level security;
-- Written and read by the server only
grant all on public.quote_requests to service_role;

-- Count requests in profile activity alongside the old Email now taps
alter table public.profile_contact_clicks drop constraint if exists profile_contact_clicks_kind_check;
alter table public.profile_contact_clicks add constraint profile_contact_clicks_kind_check check (kind in ('email_now', 'call', 'request'));
