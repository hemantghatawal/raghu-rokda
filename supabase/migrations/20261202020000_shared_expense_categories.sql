alter table public.expenses add column if not exists category_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.expenses'::regclass and conname = 'expenses_category_user_fkey'
  ) then
    alter table public.expenses add constraint expenses_category_user_fkey
      foreign key (category_id, user_id) references public.categories(id, user_id);
  end if;
end;
$$;

create index if not exists expenses_category_user_idx on public.expenses(category_id, user_id);

-- Preserve unmatched labels so their owners can review them before reassigning.
update public.expenses as expense
set category_id = category.id
from public.categories as category
where expense.category_id is null and expense.user_id = category.user_id
  and lower(trim(expense.category)) = lower(trim(category.name));

create or replace function public.delete_category(p_category_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
  v_other_id uuid;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  select name into v_name from public.categories
  where id = p_category_id and user_id = v_uid for update;
  if v_name is null then raise exception 'category not found'; end if;
  if lower(v_name) = 'other' then raise exception 'the Other category cannot be deleted'; end if;
  v_other_id := public.ensure_category('Other');
  update public.budget_items set category_id = v_other_id
  where user_id = v_uid and category_id = p_category_id;
  update public.expenses set category_id = v_other_id, category = 'Other'
  where user_id = v_uid and category_id = p_category_id;
  delete from public.categories where id = p_category_id and user_id = v_uid;
end;
$$;
