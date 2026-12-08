-- Applied to production on 8 Dec 2026 via the Supabase connector.
-- Supabase blocks a DELETE with no WHERE clause, so the nightly refresh failed every night.
create or replace function public.refresh_category_averages()
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  delete from public.category_rating_averages where true;

  insert into public.category_rating_averages (trade_type, avg_rating, review_count)
  select '*',
         round((sum(average_rating * total_reviews) / nullif(sum(total_reviews), 0))::numeric, 3),
         sum(total_reviews)::int
  from public.trade_profiles
  where total_reviews > 0
  having sum(total_reviews) > 0;

  insert into public.category_rating_averages (trade_type, avg_rating, review_count)
  select t.trade_type,
         round((sum(tp.average_rating * tp.total_reviews) / nullif(sum(tp.total_reviews), 0))::numeric, 3),
         sum(tp.total_reviews)::int
  from public.trade_profiles tp, unnest(tp.trade_types) as t(trade_type)
  where tp.total_reviews > 0
  group by t.trade_type;
end $function$;
