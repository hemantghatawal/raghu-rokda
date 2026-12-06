"use server";

import { calculateLoanProgress } from "@/lib/loan-progress";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { parseOrThrow } from "@/lib/zod";
import {
  budgetCategorySchema,
  budgetItemPatchSchema,
  budgetItemSchema,
  categorySchema,
  debtItemPatchSchema,
  debtItemSchema,
  plannerKindSchema,
  profileSchema,
  uuidSchema,
  wishlistItemPatchSchema,
  wishlistItemSchema
} from "@/lib/validation";
import type { PlannerKind } from "@/lib/types";
import type { Database } from "@/lib/supabase/database.types";
import type { PostgrestError, SupabaseClient, User } from "@supabase/supabase-js";

type Supabase = SupabaseClient<Database>;
type AnyTable = "budget_items" | "debt_items" | "wishlist_items";

const TABLE_BY_KIND: Record<PlannerKind, AnyTable> = {
  budget: "budget_items",
  debt: "debt_items",
  wishlist: "wishlist_items"
};

async function requireUser(): Promise<{ supabase: Supabase; user: User }> {
  const supabase = await createClient();
  const {
    data: { user },
    error
  } = await supabase.auth.getUser();
  if (error || !user) throw new Error("You must be signed in.");
  return { supabase, user };
}

function readFields<K extends string>(formData: FormData, keys: readonly K[]) {
  return Object.fromEntries(keys.map((key) => [key, formData.get(key)])) as Record<K, FormDataEntryValue | null>;
}

function throwIfError(error: PostgrestError | null) {
  if (error) throw new Error(error.message);
}

const DEFAULT_EMOJIS: Record<PlannerKind, readonly string[]> = {
  budget: ["🏠", "🛒", "🧾", "💡", "🍚", "🥛", "🚿", "🪔", "🧺", "🍎", "🚌", "📱", "🧴", "🧹", "⚡", "🍳"],
  debt: ["💳", "🏦", "💸", "📉", "🧾", "💰", "📊", "🤝", "⏳", "🔁", "📋", "🪙"],
  wishlist: ["🎁", "✨", "🛍️", "🎧", "📷", "💻", "🚲", "⌚", "🪑", "🏖️", "🎮", "👟"]
};

function randomEmoji(kind: PlannerKind) {
  const pool = DEFAULT_EMOJIS[kind];
  return pool[Math.floor(Math.random() * pool.length)];
}

async function nextSortOrder(supabase: Supabase, table: AnyTable, userId: string, count = 1) {
  const prepend = table === "wishlist_items";
  const { data, error } = await supabase
    .from(table)
    .select("sort_order")
    .eq("user_id", userId)
    .order("sort_order", { ascending: prepend })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  // Reserve space before existing wishes while keeping bulk additions in input order.
  if (prepend) return (data?.sort_order ?? count) - count;
  return (data?.sort_order ?? -1) + 1;
}

async function ensureCategory(supabase: Supabase, name: string) {
  const { data, error } = await supabase.rpc("ensure_category", { p_name: name });
  throwIfError(error);
  if (!data) throw new Error("Could not create category.");
  return data;
}

export async function updateSalary(formData: FormData) {
  const { supabase, user } = await requireUser();
  const parsed = parseOrThrow(
    profileSchema,
    readFields(formData, ["salary_day", "monthly_salary", "working_days_per_month", "working_hours_per_day"])
  );

  const { error } = await supabase
    .from("profiles")
    .upsert(
      { user_id: user.id, ...parsed, currency: "INR" },
      { onConflict: "user_id" }
    );

  throwIfError(error);
  revalidatePath("/");
}

export async function createBudgetItem(formData: FormData) {
  const { supabase, user } = await requireUser();
  const parsed = parseOrThrow(
    budgetItemSchema,
    readFields(formData, ["name", "emoji", "amount", "category", "details"] as const)
  );
  const category_id = await ensureCategory(supabase, parsed.category);
  const budgetFields = {
    name: parsed.name,
    emoji: parsed.emoji,
    amount: parsed.amount,
    details: parsed.details
  };
  const sort_order = await nextSortOrder(supabase, "budget_items", user.id);
  const { error } = await supabase
    .from("budget_items")
    .insert({
      ...budgetFields,
      category_id,
      emoji: parsed.emoji ?? randomEmoji("budget"),
      user_id: user.id,
      sort_order
    });
  throwIfError(error);
  revalidatePath("/");
}

export async function updateBudgetItemCategory(id: string, category: string) {
  const { supabase, user } = await requireUser();
  const itemId = parseOrThrow(uuidSchema, id);
  const parsed = parseOrThrow(budgetCategorySchema, { category });
  const category_id = await ensureCategory(supabase, parsed.category);

  const { error } = await supabase
    .from("budget_items")
    .update({ category_id })
    .eq("id", itemId)
    .eq("user_id", user.id);
  throwIfError(error);
  revalidatePath("/");
}

export async function updateBudgetItem(id: string, patch: unknown) {
  const { supabase, user } = await requireUser();
  const itemId = parseOrThrow(uuidSchema, id);
  const parsed = parseOrThrow(budgetItemPatchSchema, patch);
  if (Object.keys(parsed).length === 0) return;
  const { category, ...budgetPatch } = parsed;
  const categoryPatch = category
    ? { category_id: await ensureCategory(supabase, category) }
    : {};

  const { error } = await supabase
    .from("budget_items")
    .update({ ...budgetPatch, ...categoryPatch })
    .eq("id", itemId)
    .eq("user_id", user.id);
  throwIfError(error);
  revalidatePath("/");
}

export async function updateDebtItem(id: string, patch: unknown) {
  const { supabase, user } = await requireUser();
  const itemId = parseOrThrow(uuidSchema, id);
  const parsed = parseOrThrow(debtItemPatchSchema, patch);
  if (Object.keys(parsed).length === 0) return;
  const { data: existing, error: loadError } = await supabase.from("debt_items").select("original_principal,emis_paid,interest_rate,monthly_emi").eq("id", itemId).eq("user_id", user.id).single();
  throwIfError(loadError);
  if (existing?.original_principal !== null && existing?.original_principal !== undefined) {
    if (parsed.amount !== undefined) throw new Error("This balance is calculated from EMI progress. Update the original amount or EMIs paid in the loan details.");
    const next = { ...existing, ...parsed };
    if (next.interest_rate === null || next.monthly_emi === null) throw new Error("Tracked loans need an interest rate and monthly EMI.");
    calculateLoanProgress(existing.original_principal, next.interest_rate, next.monthly_emi, next.emis_paid);
  }


  const { error } = await supabase
    .from("debt_items")
    .update(parsed)
    .eq("id", itemId)
    .eq("user_id", user.id);
  throwIfError(error);
  revalidatePath("/");
}

export async function updateWishlistItem(id: string, patch: unknown) {
  const { supabase, user } = await requireUser();
  const itemId = parseOrThrow(uuidSchema, id);
  const parsed = parseOrThrow(wishlistItemPatchSchema, patch);
  if (Object.keys(parsed).length === 0) return;

  const { error } = await supabase
    .from("wishlist_items")
    .update(parsed)
    .eq("id", itemId)
    .eq("user_id", user.id);
  throwIfError(error);
  revalidatePath("/");
}

export async function createDebtItem(formData: FormData) {
  const { supabase, user } = await requireUser();
  const parsed = parseOrThrow(
    debtItemSchema,
    readFields(
      formData,
      ["name", "emoji", "amount", "interest_rate", "tenure_months", "monthly_emi", "details"] as const
    )
  );
  const sort_order = await nextSortOrder(supabase, "debt_items", user.id);
  const { error } = await supabase
    .from("debt_items")
    .insert({
      ...parsed,
      emoji: parsed.emoji ?? randomEmoji("debt"),
      user_id: user.id,
      sort_order
    });
  throwIfError(error);
  revalidatePath("/");
}

export async function createWishlistItem(formData: FormData) {
  const { supabase, user } = await requireUser();
  const parsed = parseOrThrow(
    wishlistItemSchema,
    readFields(formData, ["name", "emoji", "amount", "details"] as const)
  );
  const sort_order = await nextSortOrder(supabase, "wishlist_items", user.id);
  const { error } = await supabase
    .from("wishlist_items")
    .insert({
      ...parsed,
      emoji: parsed.emoji ?? randomEmoji("wishlist"),
      user_id: user.id,
      sort_order
    });
  throwIfError(error);
  revalidatePath("/");
}

const MAX_BULK_ITEMS = 25;

/** Bulk-inserts assistant-extracted items after re-validating each one. */
export async function createPlannerItems(
  kind: PlannerKind,
  items: unknown
): Promise<{ inserted: number }> {
  const { supabase, user } = await requireUser();
  const parsedKind = parseOrThrow(plannerKindSchema, kind);
  if (!Array.isArray(items) || items.length === 0) return { inserted: 0 };
  const slice = items.slice(0, MAX_BULK_ITEMS);

  let sortOrder = await nextSortOrder(supabase, TABLE_BY_KIND[parsedKind], user.id, slice.length);

  if (parsedKind === "budget") {
    const rows = [];
    for (const item of slice) {
      const parsed = parseOrThrow(budgetItemSchema, item);
      const category_id = await ensureCategory(supabase, parsed.category);
      const budgetFields = {
        name: parsed.name,
        emoji: parsed.emoji,
        amount: parsed.amount,
        details: parsed.details
      };
      rows.push({
        ...budgetFields,
        category_id,
        emoji: parsed.emoji ?? randomEmoji("budget"),
        user_id: user.id,
        sort_order: sortOrder++
      });
    }
    throwIfError((await supabase.from("budget_items").insert(rows)).error);
  } else if (parsedKind === "debt") {
    const rows = slice.map((item) => {
      const parsed = parseOrThrow(debtItemSchema, item);
      return {
        ...parsed,
        emoji: parsed.emoji ?? randomEmoji("debt"),
        user_id: user.id,
        sort_order: sortOrder++
      };
    });
    throwIfError((await supabase.from("debt_items").insert(rows)).error);
  } else {
    const rows = slice.map((item) => {
      const parsed = parseOrThrow(wishlistItemSchema, item);
      return {
        ...parsed,
        emoji: parsed.emoji ?? randomEmoji("wishlist"),
        user_id: user.id,
        sort_order: sortOrder++
      };
    });
    throwIfError((await supabase.from("wishlist_items").insert(rows)).error);
  }

  revalidatePath("/");
  return { inserted: slice.length };
}

export async function createCategory(input: unknown) {
  const { supabase, user } = await requireUser();
  const parsed = parseOrThrow(categorySchema, input);
  const { data: last } = await supabase
    .from("categories")
    .select("sort_order")
    .eq("user_id", user.id)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase.from("categories").insert({
    ...parsed,
    user_id: user.id,
    sort_order: (last?.sort_order ?? -1) + 1
  });
  throwIfError(error);
  revalidatePath("/");
}

export async function updateCategory(id: string, input: unknown) {
  const { supabase, user } = await requireUser();
  const categoryId = parseOrThrow(uuidSchema, id);
  const parsed = parseOrThrow(categorySchema, input);
  const { data: current, error: readError } = await supabase
    .from("categories")
    .select("name")
    .eq("id", categoryId)
    .eq("user_id", user.id)
    .single();
  throwIfError(readError);
  if (!current) throw new Error("Category not found.");
  if (current.name.toLowerCase() === "other" && parsed.name.toLowerCase() !== "other") {
    throw new Error("The Other category cannot be renamed.");
  }
  const { error } = await supabase
    .from("categories")
    .update(parsed)
    .eq("id", categoryId)
    .eq("user_id", user.id);
  throwIfError(error);
  revalidatePath("/");
}

export async function deleteCategory(id: string) {
  const { supabase } = await requireUser();
  const categoryId = parseOrThrow(uuidSchema, id);
  throwIfError((await supabase.rpc("delete_category", { p_category_id: categoryId })).error);
  revalidatePath("/");
}

export async function reorderCategories(ids: string[]) {
  const { supabase } = await requireUser();
  const parsedIds = parseOrThrow(z.array(uuidSchema), ids);
  if (parsedIds.length === 0) return;
  throwIfError((await supabase.rpc("reorder_categories", { p_ids: parsedIds })).error);
  revalidatePath("/");
}

export async function deleteItem(kind: PlannerKind, id: string) {
  const { supabase, user } = await requireUser();
  const parsedKind = parseOrThrow(plannerKindSchema, kind);
  const itemId = parseOrThrow(uuidSchema, id);

  const { error } = await supabase
    .from(TABLE_BY_KIND[parsedKind])
    .delete()
    .eq("id", itemId)
    .eq("user_id", user.id);
  throwIfError(error);
  revalidatePath("/");
}

export async function transferPlannerItem(kind: "debt" | "wishlist", id: string) {
  const { supabase } = await requireUser();
  const parsedKind = parseOrThrow(z.enum(["debt", "wishlist"]), kind);
  const itemId = parseOrThrow(uuidSchema, id);
  throwIfError((await supabase.rpc("transfer_planner_item", {
    p_kind: parsedKind,
    p_id: itemId
  })).error);
  revalidatePath("/");
}

export async function reorderItems(kind: PlannerKind, orderedIds: string[]) {
  const { supabase } = await requireUser();
  const parsedKind = parseOrThrow(plannerKindSchema, kind);
  const parsedIds = parseOrThrow(z.array(uuidSchema), orderedIds);
  if (parsedIds.length === 0) return;

  const { error } = await supabase.rpc("reorder_items", {
    p_kind: parsedKind,
    p_ids: parsedIds
  });
  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function updateDebtProgress(id: string, input: unknown) {
  const { supabase, user } = await requireUser();
  const itemId = parseOrThrow(uuidSchema, id);
  const parsed = parseOrThrow(z.object({
    original_principal: z.coerce.number().finite().positive().max(9999999999.99).multipleOf(0.01),
    emis_paid: z.coerce.number().int().min(0).max(1200)
  }).strict(), input);
  const { data: debt, error: loadError } = await supabase.from("debt_items").select("interest_rate,monthly_emi").eq("id", itemId).eq("user_id", user.id).single();
  throwIfError(loadError);
  if (!debt || debt.interest_rate === null || debt.monthly_emi === null) throw new Error("Set an interest rate (0 for interest-free loans) and monthly EMI first.");
  calculateLoanProgress(parsed.original_principal, Number(debt.interest_rate), Number(debt.monthly_emi), parsed.emis_paid);
  const { error } = await supabase.from("debt_items").update(parsed).eq("id", itemId).eq("user_id", user.id).select("id").single();
  throwIfError(error);
  revalidatePath("/");
}
