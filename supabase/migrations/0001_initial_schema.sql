-- =====================================================================
-- AgriSense AI - initial schema
-- Run in the Supabase SQL editor (or `supabase db push`).
--
-- Access model:
--   * The Next.js server uses the SERVICE ROLE key, which bypasses RLS,
--     for all writes. The key is never sent to the browser.
--   * RLS is enabled on every table. Public (anon) clients may only READ
--     market prices. Assessments and reports are private: when Supabase
--     Auth is used, signed-in users can read/write only their own rows.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- market_prices: daily snapshots of live data.gov.in / Agmarknet prices.
-- Populated automatically whenever live prices are fetched, so real
-- price history accumulates over time.
-- ---------------------------------------------------------------------
create table if not exists public.market_prices (
  id            bigint generated always as identity primary key,
  arrival_date  date        not null,
  state         text        not null,
  district      text        not null default '',
  market        text        not null,
  commodity     text        not null,
  variety       text        not null default 'Other',
  grade         text        not null default 'FAQ',
  min_price     numeric(12, 2) not null check (min_price >= 0),
  max_price     numeric(12, 2) not null check (max_price >= 0),
  modal_price   numeric(12, 2) not null check (modal_price > 0),
  source        text        not null default 'data.gov.in' check (source in ('data.gov.in', 'manual')),
  fetched_at    timestamptz not null default now(),
  constraint market_prices_unique_obs unique (arrival_date, state, district, market, commodity, variety, grade)
);

create index if not exists market_prices_commodity_date_idx on public.market_prices (lower(commodity), arrival_date desc);
create index if not exists market_prices_market_idx        on public.market_prices (lower(market), arrival_date desc);
create index if not exists market_prices_state_idx         on public.market_prices (lower(state), arrival_date desc);

comment on table public.market_prices is 'Daily mandi price snapshots from data.gov.in (Agmarknet). Prices in INR per quintal.';

-- ---------------------------------------------------------------------
-- risk_assessments: combined market + weather + logistics risk results.
-- ---------------------------------------------------------------------
create table if not exists public.risk_assessments (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  user_id         uuid references auth.users (id) on delete cascade,
  commodity       text not null,
  crop            text not null,
  location        text not null,
  state           text,
  market_risk     smallint not null check (market_risk between 0 and 100),
  weather_risk    smallint not null check (weather_risk between 0 and 100),
  logistics_risk  smallint not null check (logistics_risk between 0 and 100),
  combined_score  smallint not null check (combined_score between 0 and 100),
  risk_level      text not null check (risk_level in ('Low', 'Moderate', 'High', 'Severe')),
  details         jsonb not null default '{}'::jsonb
);

create index if not exists risk_assessments_created_idx on public.risk_assessments (created_at desc);
create index if not exists risk_assessments_user_idx    on public.risk_assessments (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- saved_reports: metadata of generated reports (parameters to re-run).
-- ---------------------------------------------------------------------
create table if not exists public.saved_reports (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  user_id      uuid references auth.users (id) on delete cascade,
  title        text not null check (char_length(title) <= 160),
  report_type  text not null check (report_type in ('prices', 'comparison', 'history')),
  params       jsonb not null default '{}'::jsonb,
  row_count    integer not null default 0 check (row_count >= 0)
);

create index if not exists saved_reports_created_idx on public.saved_reports (created_at desc);

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.market_prices    enable row level security;
alter table public.risk_assessments enable row level security;
alter table public.saved_reports    enable row level security;

-- Market prices are public open data: anyone may read, nobody but the
-- service role may write.
drop policy if exists "market_prices are readable by everyone" on public.market_prices;
create policy "market_prices are readable by everyone"
  on public.market_prices for select
  to anon, authenticated
  using (true);

-- Assessments: users can manage only their own rows (Supabase Auth, optional).
drop policy if exists "users read own assessments" on public.risk_assessments;
create policy "users read own assessments"
  on public.risk_assessments for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "users insert own assessments" on public.risk_assessments;
create policy "users insert own assessments"
  on public.risk_assessments for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "users delete own assessments" on public.risk_assessments;
create policy "users delete own assessments"
  on public.risk_assessments for delete
  to authenticated
  using (auth.uid() = user_id);

-- Reports: same ownership model.
drop policy if exists "users read own reports" on public.saved_reports;
create policy "users read own reports"
  on public.saved_reports for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "users insert own reports" on public.saved_reports;
create policy "users insert own reports"
  on public.saved_reports for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "users delete own reports" on public.saved_reports;
create policy "users delete own reports"
  on public.saved_reports for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- Convenience view: daily average modal price per commodity and state.
-- ---------------------------------------------------------------------
create or replace view public.daily_commodity_prices
with (security_invoker = true) as
select
  arrival_date,
  commodity,
  state,
  round(avg(modal_price), 2) as avg_modal_price,
  min(min_price)             as min_price,
  max(max_price)             as max_price,
  count(distinct market)     as market_count
from public.market_prices
group by arrival_date, commodity, state;
