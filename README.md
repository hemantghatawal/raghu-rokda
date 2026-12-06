# Finance Planner

A Next.js + Supabase personal finance planner for monthly budget, debt payoff, and wishlist forecasting.

## Features

- Email/password and Google authentication through Supabase.
- Private per-user data with Supabase row-level security.
- Monthly salary and INR cashflow summary.
- Budget, debt, and wishlist CRUD forms.
- Drag-and-drop priority ordering plus sort-by-amount controls.
- Simple payoff forecast: monthly savings pays debts first, then wishlist items.
- Optional debt interest and tenure fields are stored for future richer calculations.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create the Supabase tables:

- Open your Supabase project dashboard.
- Go to SQL Editor -> New query.
- Paste the full contents of `supabase/schema.sql`.
- Click Run.
- Confirm Table Editor shows `profiles`, `budget_items`, `debt_items`, and `wishlist_items` under the `public` schema.

If the app says a table is missing from the schema cache, make sure your `.env.local` points to the same Supabase project where you ran the SQL, then rerun the final line from `supabase/schema.sql`:

```sql
notify pgrst, 'reload schema';
```

3. Add demo data, optional but useful while developing:

- Sign up once in the app so the user exists in Supabase Auth.
- Open `supabase/seed-demo-data.sql`.
- Replace `you@example.com` with that signed-up user's email.
- Run the full seed file in the Supabase SQL Editor.

This fills salary, budget items, debts, and wishlist items for that user.

4. Copy `.env.example` to `.env.local` and fill in:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

5. Enable Supabase Auth providers:

- Email/password
- Google OAuth, with the callback URL set to `http://localhost:3000/auth/callback`

6. Start the app:

```bash
npm run dev
```

## Checks

```bash
npm run typecheck
npm run test
npm run lint
```

### Expense tracker and salary cycles

The four planner tabs are **Expenses**, **Monthly Budget**, **Debt Management**,
and **Wishlist**, with Expenses selected by default. Actual transactions
are stored separately from recurring monthly budget allocations. Transactions
support date, name, amount (including paise), category, payment mode, and notes;
Expenses and Monthly Budget use shared categories. New categories added from either tab appear in both. Custom payment modes are offered again.
Use the profile settings to choose a salary day (1–31). Each budget cycle runs
from that day through the day before the next payday; short months clamp payday
to their last day. Dates default to Asia/Kolkata. Historical comparisons use the
current monthly budget plan, not a historical budget snapshot. The Expenses tab shows budgeted, spent, and remaining amounts by category. Older unmatched labels can be mapped across all cycles from the comparison panel.

For an existing database, apply
`supabase/migrations/20261124000000_expense_tracker.sql` before running this version.
Fresh installations can use the updated `supabase/schema.sql`. The migration adds
`profiles.salary_day` and the owner-protected `expenses` table without modifying
existing planner rows. Existing users default to salary day 1.

Open the **Expenses** tab and enable Insert mode in the assistant to describe
up to 25 purchases. Review or edit dates, amounts, categories, payment modes, and
notes, remove unwanted rows, then choose **Confirm & add**. Extraction performs
no writes; confirmation inserts the validated batch in one database statement.
Open **Monthly Budget** to add planned allocations through the assistant instead.

The Expenses tab uses a database-style table: click any property to edit it,
press Enter (Ctrl/Cmd+Enter for notes) or leave the cell to save, and press Escape
to cancel. Failed saves keep the draft available for correction or retry.
Use New to enter a transaction directly in the table; category and payment mode
accept both existing values and custom text. Search, property filters, and sort
controls change the visible rows and table sum, while salary-cycle totals always
include every expense in the period.

### EMI progress

Expand a debt row to set its original loan amount and number of regular EMIs
already paid. An interest rate (including 0%) and monthly EMI are required.
The detail panel shows installments paid/pending, total repaid, interest paid,
estimated outstanding principal, and future interest avoidable by paying off now.
Record an EMI increments the draft count for review before saving.

Tracked balances and payoff forecasts derive from the original principal, current
fixed rate, EMI and paid count. The balance cell becomes read-only; edit progress
to correct it. Existing untracked balances remain unchanged. Paid-off tracked
loans no longer contribute to total debt or monthly/daily EMI pressure. Recurring
budget allocations remain user-managed. Interest estimates assume monthly
reducing-balance interest and full regular payments, cap the final installment,
and exclude fees, historical prepayments, missed payments and rate changes.
The optional tenure field is not used to override the computed schedule.

Apply `supabase/migrations/20261202000000_debt_emi_progress.sql` for existing
installations before running this version. Fresh installs use `schema.sql`.

### Move items between Debt and Wishlist

Apply `supabase/migrations/20261205000000_transfer_planner_items.sql` to an existing
Supabase database before using the row's **Move to Wishlist / Move to Debt** action.
Fresh installations can use `supabase/schema.sql`.

Transfers are atomic and retain the item's ID, stored amount, name, emoji, notes,
and creation date. Debt-specific fields (interest, tenure, EMI, original principal,
and EMIs paid) are saved while in Wishlist and restored when moved back. The
Wishlist active/paused setting is likewise retained during a stay in Debt.
Shared fields use their latest edits; destination ordering is assigned anew, with
transferred wishes placed first. For tracked loans, the stored amount is retained;
the remaining balance is calculated from the preserved EMI progress in Debt.
