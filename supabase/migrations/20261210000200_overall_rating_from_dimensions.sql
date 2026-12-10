-- The overall rating is no longer its own question: it's the average of the detailed ratings (applied 10 Dec 2026)
alter table public.reviews alter column overall_rating type numeric(2,1) using overall_rating::numeric(2,1);
-- Existing reviews and profile averages were recalculated from the detailed ratings at the same time.
