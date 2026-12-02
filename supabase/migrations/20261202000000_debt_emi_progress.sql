alter table public.debt_items
  add column if not exists original_principal numeric(12,2) check (original_principal > 0),
  add column if not exists emis_paid integer not null default 0 check (emis_paid between 0 and 1200);
