-- Review questions agreed 10 Dec 2026 (applied via the Supabase connector)
alter table public.reviews
  add column if not exists timekeeping_score integer check (timekeeping_score between 1 and 5),
  add column if not exists tidiness_score integer check (tidiness_score between 1 and 5),
  add column if not exists stuck_to_quote_score integer check (stuck_to_quote_score between 1 and 5),
  add column if not exists kept_to_job_score integer check (kept_to_job_score between 1 and 5);
