alter table public.profiles
  add column if not exists dashboard_note text not null default ''
  check (char_length(dashboard_note) <= 5000);
