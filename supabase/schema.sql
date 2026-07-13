-- ============================================================================
--  Nourish — full database setup for Supabase
--  Paste this whole file into Supabase → SQL Editor → New query → Run.
--  Safe to re-run: it drops and recreates policies but keeps your data.
-- ============================================================================

-- ---- Tables ----------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  calorie_goal integer not null default 1350,
  protein_goal integer not null default 75,
  units text not null default 'kg',
  created_at timestamptz not null default now()
);

create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade, -- null = shared/global food
  name text not null,
  serving text not null default '1',
  calories numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists foods_user_idx on public.foods(user_id);

create table if not exists public.logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  food_id uuid references public.foods(id) on delete set null,
  name text not null,
  meal text not null default 'Snack',
  log_date date not null,
  eaten_at text,
  servings numeric not null default 1,
  calories numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists logs_user_date_idx on public.logs(user_id, log_date);

create table if not exists public.weights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  weight_kg numeric not null,
  created_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  food_id uuid not null references public.foods(id) on delete cascade,
  unique (user_id, food_id)
);

-- ---- Row Level Security ----------------------------------------------------

alter table public.profiles  enable row level security;
alter table public.foods     enable row level security;
alter table public.logs      enable row level security;
alter table public.weights   enable row level security;
alter table public.favorites enable row level security;

-- profiles: each user owns their row
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- foods: read shared (null) + your own; write only your own
drop policy if exists "read foods" on public.foods;
create policy "read foods" on public.foods
  for select using (user_id is null or auth.uid() = user_id);
drop policy if exists "insert own foods" on public.foods;
create policy "insert own foods" on public.foods
  for insert with check (auth.uid() = user_id);
drop policy if exists "update own foods" on public.foods;
create policy "update own foods" on public.foods
  for update using (auth.uid() = user_id);
drop policy if exists "delete own foods" on public.foods;
create policy "delete own foods" on public.foods
  for delete using (auth.uid() = user_id);

-- logs / weights / favorites: fully private per user
drop policy if exists "own logs" on public.logs;
create policy "own logs" on public.logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own weights" on public.weights;
create policy "own weights" on public.weights
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own favorites" on public.favorites;
create policy "own favorites" on public.favorites
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---- Seed the shared food database (only once) -----------------------------

insert into public.foods (user_id, name, serving, calories, protein, carbs, fat)
select * from (values
  (null::uuid, 'Coffee (150 ml toned milk)', '1',         90,  4.8, 7,   4.5),
  (null::uuid, 'Soaked almonds',             '5',         35,  1.3, 1.3, 3),
  (null::uuid, 'Cucumber sandwich',          '1',         310, 8,   44,  12),
  (null::uuid, 'Grilled sandwich',           '1',         320, 8,   44,  13),
  (null::uuid, 'Besan cheela',               '70 g',      165, 9,   18,  6),
  (null::uuid, 'Oats cheela',                '100 g',     200, 9,   25,  6),
  (null::uuid, 'Oats cheela + paneer',       '1',         285, 17,  25,  12),
  (null::uuid, 'Veg Maggi',                  '230 g',     420, 9,   58,  16),
  (null::uuid, 'Namkeen oats',               '220 g',     265, 9,   38,  8),
  (null::uuid, 'Toned dahi',                 '150 g',     80,  5,   7,   3.5),
  (null::uuid, '2 rotis + ghee',             '1 serving', 275, 8.5, 43,  8),
  (null::uuid, 'Arhar dal',                  '200 g',     200, 11,  28,  5),
  (null::uuid, 'Masoor dal',                 '200 g',     190, 13,  26,  3),
  (null::uuid, 'Gatte ki sabzi',             '180 g',     275, 10,  22,  15),
  (null::uuid, 'Aloo gobi',                  '150 g',     145, 4,   18,  6),
  (null::uuid, 'Ghiya sabzi',                '150 g',     85,  2.5, 10,  4),
  (null::uuid, 'Tori sabzi',                 '150 g',     85,  2.5, 10,  4),
  (null::uuid, 'Ghiya chana dal',            '200 g',     200, 11,  25,  5),
  (null::uuid, 'Matar paneer',               '180 g',     220, 12,  13,  12),
  (null::uuid, 'Homemade shahi paneer',      '180 g',     260, 16,  10,  16),
  (null::uuid, 'Paneer bhurji',              '170 g',     300, 21,  10,  20),
  (null::uuid, 'Rajma',                      '150 g',     200, 12,  32,  3),
  (null::uuid, 'Chole',                      '150 g',     250, 11,  35,  8),
  (null::uuid, 'White rice',                 '200 g',     260, 5,   57,  0.5),
  (null::uuid, 'Namkeen dalia',              '220 g',     260, 9,   48,  4),
  (null::uuid, 'Vegetable khichdi',          '220 g',     270, 8,   45,  6),
  (null::uuid, 'Vegetable pulao',            '220 g',     330, 6,   55,  9),
  (null::uuid, 'Herb rice',                  '220 g',     300, 5,   54,  7),
  (null::uuid, 'Namkeen jave (vermicelli)',  '220 g',     330, 8,   54,  9),
  (null::uuid, 'Namkeen jave + paneer',      '220 g',     380, 13,  54,  13),
  (null::uuid, 'Mushroom matar',             '150 g',     155, 7,   14,  8),
  (null::uuid, 'Mixed sauteed vegetables',   '200 g',     110, 5,   16,  5),
  (null::uuid, 'ONN Whey Protein',           '1 scoop',   120, 24,  3,   1.5)
) as v(user_id, name, serving, calories, protein, carbs, fat)
where not exists (select 1 from public.foods where user_id is null);
