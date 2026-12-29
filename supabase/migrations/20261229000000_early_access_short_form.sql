-- Early access form now asks only for a trading name, email and optional mobile.
-- The other details are collected at sign up.
alter table public.early_access alter column name drop not null;
alter table public.early_access alter column trade drop not null;
alter table public.early_access alter column postcode drop not null;
