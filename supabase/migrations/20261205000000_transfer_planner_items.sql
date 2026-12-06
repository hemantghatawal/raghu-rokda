-- Keep section-specific fields across round trips without exposing them as editable fields.
alter table public.debt_items
  add column if not exists transfer_data jsonb not null default '{}'::jsonb;
alter table public.wishlist_items
  add column if not exists transfer_data jsonb not null default '{}'::jsonb;

create or replace function public.transfer_planner_item(p_kind text, p_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_debt public.debt_items%rowtype;
  v_wish public.wishlist_items%rowtype;
  v_order integer;
begin
  if v_uid is null then
    raise exception 'You must be signed in.';
  end if;

  if p_kind = 'debt' then
    select * into v_debt from public.debt_items
      where id = p_id and user_id = v_uid for update;
    if not found then raise exception 'Debt item not found. Refresh and try again.'; end if;
    select coalesce(min(sort_order), 1) - 1 into v_order
      from public.wishlist_items where user_id = v_uid;
    insert into public.wishlist_items
      (id, user_id, name, emoji, amount, details, is_active, sort_order, created_at, transfer_data)
    values
      (v_debt.id, v_uid, v_debt.name, v_debt.emoji, v_debt.amount, v_debt.details,
       coalesce((v_debt.transfer_data->'wishlist'->>'is_active')::boolean, true),
       v_order, v_debt.created_at,
       v_debt.transfer_data || jsonb_build_object('debt', to_jsonb(v_debt) - 'transfer_data'));
    delete from public.debt_items where id = p_id and user_id = v_uid;
  elsif p_kind = 'wishlist' then
    select * into v_wish from public.wishlist_items
      where id = p_id and user_id = v_uid for update;
    if not found then raise exception 'Wishlist item not found. Refresh and try again.'; end if;
    v_debt := jsonb_populate_record(null::public.debt_items, coalesce(v_wish.transfer_data->'debt', '{}'::jsonb));
    select coalesce(max(sort_order), -1) + 1 into v_order
      from public.debt_items where user_id = v_uid;
    insert into public.debt_items
      (id, user_id, name, emoji, amount, details, interest_rate, tenure_months,
       monthly_emi, original_principal, emis_paid, sort_order, created_at, transfer_data)
    values
      (v_wish.id, v_uid, v_wish.name, v_wish.emoji, v_wish.amount, v_wish.details,
       v_debt.interest_rate, v_debt.tenure_months, v_debt.monthly_emi,
       v_debt.original_principal, coalesce(v_debt.emis_paid, 0), v_order, v_wish.created_at,
       v_wish.transfer_data || jsonb_build_object('wishlist', to_jsonb(v_wish) - 'transfer_data'));
    delete from public.wishlist_items where id = p_id and user_id = v_uid;
  else
    raise exception 'Only debt and wishlist items can be transferred.';
  end if;
end;
$$;

revoke all on function public.transfer_planner_item(text, uuid) from public;
grant execute on function public.transfer_planner_item(text, uuid) to authenticated;

notify pgrst, 'reload schema';
