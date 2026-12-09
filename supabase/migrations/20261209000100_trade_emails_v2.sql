-- Trade emails after sign up, v2: founding trial on every route, tips setting, one sent at column per email.
alter table public.trade_profiles
  add column if not exists founding_offer boolean not null default false,
  add column if not exists trial_7_days_sent_at timestamptz,
  add column if not exists trial_last_day_sent_at timestamptz,
  add column if not exists first_accepted_email_sent_at timestamptz,
  add column if not exists first_paid_email_sent_at timestamptz;

alter table public.users
  add column if not exists tips_emails boolean not null default true;

-- Early access members sent the launch email with the founding line are honoured even after the 50
alter table public.early_access
  add column if not exists launch_founding boolean not null default false;
