import { z } from "zod";

export const uuidSchema = z.string().uuid();
export const plannerKindSchema = z.enum(["budget", "debt", "wishlist"]);

const money = z.coerce.number().finite().positive("Amount must be greater than zero");

// Zod's `z.preprocess` infers `unknown`, and chained transforms don't propagate
// their output through `z.object` field inference. The `z.ZodType` annotation
// pins the public input/output so consumers see `number | null` after parsing.
const optionalNonNegativeNumber: z.ZodType<number | null, z.ZodTypeDef, unknown> = z
  .preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : v),
    z.union([z.null(), z.coerce.number().finite().nonnegative()])
  );

const optionalPositiveInteger: z.ZodType<number | null, z.ZodTypeDef, unknown> = z
  .preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : v),
    z.union([z.null(), z.coerce.number().int().positive()])
  );

const optionalPositiveNumber: z.ZodType<number | null, z.ZodTypeDef, unknown> = z
  .preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : v),
    z.union([z.null(), z.coerce.number().finite().positive()])
  );

const nameField = z.string().trim().min(1, "Name is required").max(120, "Name is too long");
const detailsField = z
  .string()
  .trim()
  .max(500, "Details are too long")
  .nullable()
  .optional()
  .transform((v): string | null => (v === undefined || v === null || v === "" ? null : v));
const categoryField = z
  .string()
  .trim()
  .min(1, "Category is required")
  .max(60, "Category is too long");
const emojiField: z.ZodType<string | null, z.ZodTypeDef, unknown> = z
  .string()
  .trim()
  .max(16, "Emoji is too long")
  .nullable()
  .optional()
  .transform((v): string | null => (v === undefined || v === null || v === "" ? null : v));

export type ProfileInput = {
  salary_day: number;
  monthly_salary: number;
  working_days_per_month: number;
  working_hours_per_day: number;
};
export type BudgetItemInput = {
  name: string;
  emoji: string | null;
  amount: number;
  category: string;
  details: string | null;
};
export type BudgetCategoryInput = {
  category: string;
};
export type CategoryInput = {
  name: string;
  emoji: string | null;
  color: string;
};
export type DebtItemInput = {
  name: string;
  emoji: string | null;
  amount: number;
  interest_rate: number | null;
  tenure_months: number | null;
  monthly_emi: number | null;
  details: string | null;
};
export type WishlistItemInput = {
  name: string;
  emoji: string | null;
  amount: number;
  details: string | null;
};

export const profileSchema: z.ZodType<ProfileInput, z.ZodTypeDef, unknown> = z.object({
  salary_day: z.coerce.number().int().min(1).max(31).default(1),
  monthly_salary: z.coerce.number().finite().min(0, "Salary cannot be negative"),
  working_days_per_month: z.coerce
    .number()
    .int("Working days must be a whole number")
    .min(1, "Working days must be at least 1")
    .max(31, "Working days cannot exceed 31")
    .default(22),
  working_hours_per_day: z.coerce
    .number()
    .finite()
    .positive("Working hours must be greater than zero")
    .max(24, "Working hours cannot exceed 24")
    .default(8)
});

export const budgetItemSchema: z.ZodType<BudgetItemInput, z.ZodTypeDef, unknown> = z.object({
  name: nameField,
  emoji: emojiField,
  amount: money,
  category: categoryField,
  details: detailsField
});

export const budgetCategorySchema: z.ZodType<BudgetCategoryInput, z.ZodTypeDef, unknown> = z.object({
  category: categoryField
});

export const categorySchema: z.ZodType<CategoryInput, z.ZodTypeDef, unknown> = z.object({
  name: categoryField,
  emoji: emojiField,
  color: z.enum(["gray", "brown", "blue", "green", "yellow", "orange", "red", "pink", "purple"])
});

export const debtItemSchema: z.ZodType<DebtItemInput, z.ZodTypeDef, unknown> = z.object({
  name: nameField,
  emoji: emojiField,
  amount: money,
  interest_rate: optionalNonNegativeNumber,
  tenure_months: optionalPositiveInteger,
  monthly_emi: optionalPositiveNumber,
  details: detailsField
});

export const wishlistItemSchema: z.ZodType<WishlistItemInput, z.ZodTypeDef, unknown> = z.object({
  name: nameField,
  emoji: emojiField,
  amount: money,
  details: detailsField
});

export type BudgetItemPatch = Partial<BudgetItemInput>;
export type DebtItemPatch = Partial<DebtItemInput>;
export type WishlistItemPatch = Partial<WishlistItemInput & { is_active: boolean }>;

export const budgetItemPatchSchema: z.ZodType<BudgetItemPatch, z.ZodTypeDef, unknown> = z
  .object({
    name: nameField,
    emoji: emojiField,
    amount: money,
    category: categoryField,
    details: detailsField
  })
  .partial();

export const debtItemPatchSchema: z.ZodType<DebtItemPatch, z.ZodTypeDef, unknown> = z
  .object({
    name: nameField,
    emoji: emojiField,
    amount: money,
    interest_rate: optionalNonNegativeNumber,
    tenure_months: optionalPositiveInteger,
    monthly_emi: optionalPositiveNumber,
    details: detailsField
  })
  .partial();

export const wishlistItemPatchSchema: z.ZodType<WishlistItemPatch, z.ZodTypeDef, unknown> = z
  .object({
    name: nameField,
    emoji: emojiField,
    amount: money,
    details: detailsField,
    is_active: z.boolean()
  })
  .partial();

export const expenseSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date").refine(value => {
    const date = new Date(value + "T00:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Use a valid calendar date"),
  name: nameField,
  amount: money.max(9999999999.99).multipleOf(0.01),
  category: categoryField,
  payment_mode: z.string().trim().min(1, "Payment mode is required").max(60),
  details: detailsField
});
export type ExpenseInput = z.infer<typeof expenseSchema>;
export const assistantKindSchema = z.enum(["expense", "budget", "debt", "wishlist"]);
