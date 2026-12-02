-- Explicit demo fixture. Run on the intended project after applying its schema.
-- Reruns preserve existing demo users and their planner data. These records cannot sign in.
begin;

select pg_advisory_xact_lock(hashtext('raghu-demo-cohort-v1'));

-- The UUID suffix alone exceeds Gmail's 30-character username limit.
update auth.users
set email = split_part(email, '@', 1) || '.' || replace(id::text, '-', '') || '@gmail.com',
    updated_at = now()
where raw_app_meta_data->>'demo_seed' = 'raghu-demo-cohort-v1'
  and raw_app_meta_data->>'is_demo' = 'true'
  and banned_until > now()
  and encrypted_password is null
  and split_part(email, '@', 2) = 'raghu-demo.invalid';

create temporary table raghu_new_demo_users on commit drop as
with names as (
  select
    n,
    (array['Ananya', 'Aarav', 'Diya', 'Kabir', 'Meera', 'Arjun', 'Isha',
           'Rohan', 'Kavya', 'Aditya', 'Nisha', 'Vikram', 'Tara', 'Rahul',
           'Aditi', 'Dev', 'Maya', 'Riya', 'Ishaan', 'Neha'])[1 + (n - 1) % 20] as first_name,
    (array['Rao', 'Menon', 'Shah', 'Verma', 'Iyer', 'Das', 'Kulkarni'])[1 + (n - 1) / 20] as last_name
  from generate_series(1, 140) as numbers(n)
), cohort as (
  select n, md5('raghu-demo-cohort-v1:' || n)::uuid as id,
         first_name || ' ' || last_name as full_name,
         lower(first_name || '.' || last_name) || '.'
           || md5('raghu-demo-cohort-v1:' || n) || '@gmail.com' as email,
         28000 + ((n * 619) % 197) * 500 as salary
  from names
)
select cohort.*
from cohort
where not exists (
  select 1 from auth.users existing
  where existing.id = cohort.id
    and existing.raw_app_meta_data->>'demo_seed' = 'raghu-demo-cohort-v1'
    and existing.email = cohort.email
);

-- Raghu Rokda's auth.users insert trigger initializes each planner.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, banned_until,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated',
       email, null, now() + interval '100 years',
       '{"provider":"email","providers":[],"is_demo":true,"demo_seed":"raghu-demo-cohort-v1"}'::jsonb,
       jsonb_build_object('full_name', full_name), now(), now(), '', '', '', ''
from raghu_new_demo_users;

update public.profiles profile
set monthly_salary = demo.salary,
    salary_day = (array[1, 5, 10, 15, 25, 28])[1 + demo.n % 6],
    working_days_per_month = (array[20, 22, 24, 26])[1 + demo.n % 4],
    working_hours_per_day = (array[7.5, 8, 8.5, 9])[1 + demo.n % 4],
    dashboard_note = (array[
      'Build a three-month emergency fund.',
      'Set aside money for a family trip.',
      'Review subscriptions at the next payday.',
      'Put a little extra toward the loan.',
      ''
    ])[1 + demo.n % 5]
from raghu_new_demo_users demo
where profile.user_id = demo.id;

update public.budget_items budget
set amount = greatest(250, round(demo.salary * allocation.share / 50) * 50)
from raghu_new_demo_users demo
cross join (values
  (0, 0.31), (1, 0.13), (2, 0.06), (3, 0.02), (4, 0.04), (5, 0.12)
) as allocation(position, share)
where budget.user_id = demo.id and budget.sort_order = allocation.position;

-- Drop the starter debt for newly seeded planners whose scenario is debt free.
delete from public.debt_items debt
using raghu_new_demo_users demo
where debt.user_id = demo.id and demo.n % 5 = 0;

update public.debt_items debt
set name = (array['Laptop EMI', 'Personal loan', 'Scooter loan', 'Phone EMI'])[1 + demo.n % 4],
    emoji = (array['💻', '🧾', '🛵', '📱'])[1 + demo.n % 4],
    amount = (6 + demo.n % 13) * (1500 + demo.n % 10 * 350),
    monthly_emi = 1500 + demo.n % 10 * 350,
    interest_rate = (array[0, 9.5, 11.75, 15.5])[1 + demo.n % 4],
    tenure_months = 6 + demo.n % 13
from raghu_new_demo_users demo
where debt.user_id = demo.id;

update public.wishlist_items wish
set amount = round(wish.amount * (0.65 + demo.n % 19 * 0.05) / 500) * 500,
    is_active = (demo.n + wish.sort_order) % 7 <> 0
from raghu_new_demo_users demo
where wish.user_id = demo.id;

insert into public.expenses (user_id, date, name, amount, category, category_id, payment_mode)
select demo.id,
       (now() at time zone 'Asia/Kolkata')::date - ((entry.n * 5 + demo.n * 3) % 72),
       sample.name,
       round(sample.amount * (0.65 + (demo.n * 11 + entry.n * 7) % 23 * 0.055), 2),
       category.name,
       category.id,
       (array['UPI', 'UPI', 'Debit card', 'Cash', 'Credit card'])[1 + (demo.n + entry.n * 2) % 5]
from raghu_new_demo_users demo
cross join lateral generate_series(1, 12 + demo.n % 19) as entry(n)
join (values
  (0, 'Vegetables and fruit', 'Food & Groceries', 360.00),
  (1, 'Metro top-up', 'Transportation', 300.00),
  (2, 'Weekend groceries', 'Food & Groceries', 1240.00),
  (3, 'Mobile recharge', 'Bills & Utilities', 349.00),
  (4, 'Dinner with friends', 'Entertainment', 950.00),
  (5, 'Pharmacy', 'Healthcare', 430.00),
  (6, 'Cab ride', 'Transportation', 275.00),
  (7, 'Household supplies', 'Shopping', 650.00),
  (8, 'Electricity bill', 'Bills & Utilities', 1150.00),
  (9, 'Coffee and snacks', 'Food & Groceries', 175.00),
  (10, 'Movie tickets', 'Entertainment', 510.00)
) as sample(position, name, category, amount) on sample.position = (entry.n + demo.n) % 11
join public.categories category on category.user_id = demo.id
  and lower(category.name) = lower(sample.category);

do $$
begin
  if (select count(*) from public.profiles profile
      join auth.users account on account.id = profile.user_id
      where account.raw_app_meta_data->>'demo_seed' = 'raghu-demo-cohort-v1'
        and split_part(account.email, '@', 2) = 'gmail.com'
        and char_length(replace(split_part(account.email, '@', 1), '.', '')) > 30
        and account.banned_until > now()
        and account.encrypted_password is null) <> 140
     or exists (
        select 1 from raghu_new_demo_users demo
        where not exists (select 1 from public.expenses expense where expense.user_id = demo.id)
     ) then
    raise exception 'Demo fixture verification failed; no changes committed.';
  end if;
end;
$$;

commit;
