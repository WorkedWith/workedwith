-- A trade whose work isn't in the list ticks Other and says what they do (shown on their profile).
alter table public.trade_profiles
  add column if not exists other_trade text check (other_trade is null or char_length(other_trade) <= 40);
