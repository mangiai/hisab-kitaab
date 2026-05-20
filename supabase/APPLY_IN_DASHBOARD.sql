-- Hisab Kitaab: paste into Supabase → SQL Editor → Run once

-- Hisab Kitaab — initial schema
-- All user tables use RLS with auth.uid() = user_id

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.transaction_type as enum ('debit', 'credit');
create type public.category_source as enum ('rule', 'ai', 'manual', 'system');
create type public.import_status as enum ('pending', 'processing', 'completed', 'failed');

-- ---------------------------------------------------------------------------
-- Profiles (extends auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  city text,
  currency text not null default 'PKR',
  fixed_costs_monthly numeric(14, 2) not null default 0,
  emergency_buffer_min numeric(14, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  slug text not null,
  name_en text not null,
  name_ur text,
  icon text,
  is_income boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, slug)
);

alter table public.categories enable row level security;

create policy "Users can view system and own categories"
  on public.categories for select
  using (user_id is null or auth.uid() = user_id);

create policy "Users can insert own categories"
  on public.categories for insert
  with check (auth.uid() = user_id);

create policy "Users can update own categories"
  on public.categories for update
  using (auth.uid() = user_id);

create policy "Users can delete own categories"
  on public.categories for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Bank accounts
-- ---------------------------------------------------------------------------
create table public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  bank_code text not null default 'generic',
  account_last_four text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.bank_accounts enable row level security;

create policy "Users manage own bank accounts"
  on public.bank_accounts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- CSV imports
-- ---------------------------------------------------------------------------
create table public.imports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  bank_account_id uuid references public.bank_accounts (id) on delete set null,
  bank_code text not null,
  storage_path text,
  file_name text,
  status public.import_status not null default 'pending',
  row_count int not null default 0,
  error_message text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table public.imports enable row level security;

create policy "Users manage own imports"
  on public.imports for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Transactions
-- ---------------------------------------------------------------------------
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  bank_account_id uuid references public.bank_accounts (id) on delete set null,
  import_id uuid references public.imports (id) on delete set null,
  category_id uuid references public.categories (id) on delete set null,
  transaction_date date not null,
  description text not null,
  amount numeric(14, 2) not null check (amount > 0),
  type public.transaction_type not null,
  balance numeric(14, 2),
  category_source public.category_source not null default 'system',
  dedupe_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, dedupe_hash)
);

create index transactions_user_date_idx on public.transactions (user_id, transaction_date desc);
create index transactions_category_idx on public.transactions (user_id, category_id);

alter table public.transactions enable row level security;

create policy "Users manage own transactions"
  on public.transactions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Budgets
-- ---------------------------------------------------------------------------
create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  month date not null,
  limit_amount numeric(14, 2) not null check (limit_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category_id, month)
);

alter table public.budgets enable row level security;

create policy "Users manage own budgets"
  on public.budgets for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Goals
-- ---------------------------------------------------------------------------
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  target_amount numeric(14, 2) not null check (target_amount > 0),
  current_amount numeric(14, 2) not null default 0 check (current_amount >= 0),
  deadline date,
  icon text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.goals enable row level security;

create policy "Users manage own goals"
  on public.goals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Monthly snapshots (dashboard cache)
-- ---------------------------------------------------------------------------
create table public.monthly_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  month date not null,
  total_income numeric(14, 2) not null default 0,
  total_expenses numeric(14, 2) not null default 0,
  savings_rate numeric(5, 2),
  safe_to_invest_low numeric(14, 2),
  safe_to_invest_high numeric(14, 2),
  category_breakdown jsonb not null default '{}',
  computed_at timestamptz not null default now(),
  unique (user_id, month)
);

alter table public.monthly_snapshots enable row level security;

create policy "Users manage own snapshots"
  on public.monthly_snapshots for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Storage bucket for CSV statements
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'statements',
  'statements',
  false,
  10485760,
  array['text/csv', 'application/vnd.ms-excel', 'text/plain']
)
on conflict (id) do nothing;

create policy "Users upload own statements"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'statements'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users read own statements"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'statements'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users delete own statements"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'statements'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users update own statements"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'statements'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- Seed system categories (user_id null = global)
-- ---------------------------------------------------------------------------
insert into public.categories (user_id, slug, name_en, name_ur, is_income, sort_order) values
  (null, 'salary', 'Salary', 'تنخواہ', true, 1),
  (null, 'remittance', 'Remittance', 'ترسیلات زر', true, 2),
  (null, 'other-income', 'Other Income', 'دیگر آمدنی', true, 3),
  (null, 'food', 'Food & Groceries', 'خوراک', false, 10),
  (null, 'fuel', 'Fuel & Transport', 'ایندھن و سفر', false, 11),
  (null, 'bills', 'Bills & Utilities', 'بلز', false, 12),
  (null, 'shopping', 'Shopping', 'خریداری', false, 13),
  (null, 'health', 'Health', 'صحت', false, 14),
  (null, 'education', 'Education', 'تعلیم', false, 15),
  (null, 'entertainment', 'Entertainment', 'تفریح', false, 16),
  (null, 'transfer', 'Transfer', 'منتقلی', false, 17),
  (null, 'fees', 'Bank Fees', 'بینک فیس', false, 18),
  (null, 'other', 'Other', 'دیگر', false, 99);

-- ---------------------------------------------------------------------------
-- Updated_at trigger helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger bank_accounts_updated_at before update on public.bank_accounts
  for each row execute function public.set_updated_at();

create trigger transactions_updated_at before update on public.transactions
  for each row execute function public.set_updated_at();

create trigger budgets_updated_at before update on public.budgets
  for each row execute function public.set_updated_at();

create trigger goals_updated_at before update on public.goals
  for each row execute function public.set_updated_at();

-- Auth onboarding, default account, import period, richer transactions

alter table public.profiles
  add column if not exists onboarding_completed boolean not null default false;

alter table public.bank_accounts
  add column if not exists is_default boolean not null default false;

create type public.import_period as enum (
  'last_month',
  'last_6_months',
  'last_year',
  'all_available'
);

alter table public.imports
  add column if not exists import_period public.import_period not null default 'all_available';

alter table public.transactions
  add column if not exists payment_type text,
  add column if not exists payment_label text,
  add column if not exists simplified_description text,
  add column if not exists category_slug text,
  add column if not exists is_trackable boolean not null default true;

create index if not exists transactions_category_slug_idx
  on public.transactions (user_id, category_slug);

create index if not exists bank_accounts_default_idx
  on public.bank_accounts (user_id, is_default);

-- System categories (Kepto-style + Hisab Kitaab slugs)
insert into public.categories (user_id, slug, name_en, icon, is_income, sort_order)
select v.*
from (
  values
    (null::uuid, 'family-support', 'Family Support', '🏠', false, 10),
    (null::uuid, 'food', 'Food & Dining', '🍔', false, 20),
    (null::uuid, 'fuel', 'Transport', '🚗', false, 30),
    (null::uuid, 'bills', 'Utilities', '💡', false, 40),
    (null::uuid, 'health', 'Health', '🏥', false, 50),
    (null::uuid, 'education', 'Learning', '📚', false, 60),
    (null::uuid, 'entertainment', 'Entertainment', '🎬', false, 70),
    (null::uuid, 'charity', 'Charity', '🤲', false, 80),
    (null::uuid, 'fees', 'Bank Charges', '🏦', false, 90),
    (null::uuid, 'investment', 'Savings & Investments', '📈', false, 100),
    (null::uuid, 'shopping', 'Shopping', '🛍️', false, 110),
    (null::uuid, 'transfer', 'Personal Transfers', '↔️', false, 120),
    (null::uuid, 'other', 'Miscellaneous', '📦', false, 130),
    (null::uuid, 'salary', 'Salary', '💰', true, 200),
    (null::uuid, 'remittance', 'Remittance', '✈️', true, 210),
    (null::uuid, 'other-income', 'Other Income', '💵', true, 220)
) as v(user_id, slug, name_en, icon, is_income, sort_order)
where not exists (
  select 1 from public.categories c where c.user_id is null and c.slug = v.slug
);

-- Backfill profiles for users who signed up before migrations existed
insert into public.profiles (id, display_name)
select
  id,
  coalesce(
    raw_user_meta_data ->> 'full_name',
    raw_user_meta_data ->> 'name',
    split_part(email, '@', 1)
  )
from auth.users
on conflict (id) do nothing;
