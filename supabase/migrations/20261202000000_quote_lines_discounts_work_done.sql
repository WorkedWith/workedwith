-- PRD v4.3: line types, quantities, discounts on labour, materials and the whole job,
-- quotes for work already done (accept and pay in one go), and saved items remembered automatically.

alter table public.quote_lines
  add column if not exists kind text not null default 'other' check (kind in ('labour', 'materials', 'other')),
  add column if not exists quantity numeric(10, 2) not null default 1 check (quantity > 0);

comment on column public.quote_lines.price_pence is 'Unit price. The line total is quantity times this, rounded to the penny.';

alter table public.quotes
  add column if not exists labour_discount_mode text check (labour_discount_mode in ('amount', 'percent')),
  add column if not exists labour_discount_value numeric(12, 2),
  add column if not exists materials_discount_mode text check (materials_discount_mode in ('amount', 'percent')),
  add column if not exists materials_discount_value numeric(12, 2),
  add column if not exists job_discount_mode text check (job_discount_mode in ('amount', 'percent')),
  add column if not exists job_discount_value numeric(12, 2),
  add column if not exists discount_pence integer not null default 0 check (discount_pence >= 0),
  add column if not exists work_done boolean not null default false;

alter table public.saved_items
  add column if not exists kind text not null default 'other' check (kind in ('labour', 'materials', 'other')),
  add column if not exists starred boolean not null default false,
  add column if not exists use_count integer not null default 0,
  add column if not exists last_used_at timestamptz;

-- One saved item per description per trade, so lines are remembered rather than duplicated.
delete from public.saved_items a using public.saved_items b
  where a.trade_id = b.trade_id and lower(a.description) = lower(b.description) and a.created_at < b.created_at;
create unique index if not exists saved_items_trade_description_key on public.saved_items (trade_id, lower(description));
