-- Applied to production on 8 Dec 2026 via the Supabase connector. Stripe pay by bank (PRD v4.3).
alter table public.payments drop constraint if exists payments_method_check;
alter table public.payments add constraint payments_method_check check (method in ('bank_transfer_matched', 'bank_transfer_marked_by_trade', 'paid_elsewhere_cash', 'paid_elsewhere_cheque', 'paid_elsewhere_other_account', 'card', 'wallet', 'pay_by_bank'));
