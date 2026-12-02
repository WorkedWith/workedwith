-- Early access sign ups, collected before the v4.2 platform opens.
create table if not exists public.early_access (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  business_name text not null,
  trade text not null,
  postcode text not null,
  email text not null,
  mobile text,
  is_limited_company text not null default 'not_sure' check (is_limited_company in ('yes', 'no', 'not_sure')),
  consent_to_email boolean not null default false,
  source text,
  created_at timestamptz not null default now()
);

create unique index if not exists early_access_email_key on public.early_access (lower(email));

-- Only the server (service role) reads or writes this table.
alter table public.early_access enable row level security;
