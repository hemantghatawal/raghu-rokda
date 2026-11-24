alter table public.profiles add column if not exists salary_day smallint not null default 1 check (salary_day between 1 and 31);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  name text not null check (char_length(trim(name)) between 1 and 120),
  amount numeric(12,2) not null check (amount > 0),
  category text not null check (char_length(trim(category)) between 1 and 60),
  payment_mode text not null check (char_length(trim(payment_mode)) between 1 and 60),
  details text check (char_length(details) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists expenses_user_date_idx on public.expenses(user_id, date desc);
alter table public.expenses enable row level security;
drop policy if exists expenses_owner on public.expenses;
create policy expenses_owner on public.expenses for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.expenses to authenticated;
