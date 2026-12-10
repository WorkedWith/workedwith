-- One payment can be spread across several stages (client pays towards the job), so one record per payment per stage (10 Dec 2026)
drop index if exists public.payments_stripe_payment_intent_unique;
create unique index if not exists payments_stripe_pi_stage_unique on public.payments (stripe_payment_intent_id, stage_id) where stripe_payment_intent_id is not null;
