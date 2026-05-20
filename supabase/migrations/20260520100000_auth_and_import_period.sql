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
