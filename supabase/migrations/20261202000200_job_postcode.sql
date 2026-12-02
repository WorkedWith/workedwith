-- The job's postcode, kept separately from the address (optional).
alter table public.quotes add column if not exists job_postcode text check (job_postcode is null or char_length(job_postcode) <= 10);
