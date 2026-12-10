-- One payment record per Stripe payment, so the return page and the webhook can't both record it (applied 10 Dec 2026)
create unique index if not exists payments_stripe_payment_intent_unique on public.payments (stripe_payment_intent_id) where stripe_payment_intent_id is not null;
