-- Trade lifecycle emails: each is sent once, so each has a sent at.
alter table public.users
  add column if not exists signup_nudge_sent_at timestamptz;

alter table public.trade_profiles
  add column if not exists first_quote_nudge_sent_at timestamptz,
  add column if not exists trial_halfway_sent_at timestamptz,
  add column if not exists trial_ended_sent_at timestamptz;

alter table public.early_access
  add column if not exists launch_email_sent_at timestamptz;
