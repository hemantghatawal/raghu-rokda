"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { parseOrThrow } from "@/lib/zod";
import { budgetCategorySchema, expenseSchema, uuidSchema } from "@/lib/validation";

async function session() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("You must be signed in.");
  return { supabase, user };
}

async function sharedCategory(supabase: Awaited<ReturnType<typeof createClient>>, name: string) {
  const { data, error } = await supabase.rpc("ensure_category", { p_name: name });
  if (error || !data) throw new Error("Could not save the expense category.");
  return data;
}

export async function createExpenses(input: unknown) {
  const items = parseOrThrow(z.array(expenseSchema).min(1).max(25), input);
  const { supabase, user } = await session();
  const categories = new Map<string, string>();
  for (const item of items) {
    const key = item.category.toLowerCase();
    if (!categories.has(key)) categories.set(key, await sharedCategory(supabase, item.category));
  }
  // One statement: the entire reviewed batch succeeds or fails together.
  const { error } = await supabase.from("expenses").insert(items.map(item => ({ ...item, category_id: categories.get(item.category.toLowerCase()), user_id: user.id })));
  if (error) throw new Error(error.message);
  revalidatePath("/");
  return { inserted: items.length };
}

export async function updateExpense(id: string, input: unknown) {
  const itemId = uuidSchema.parse(id);
  const item = parseOrThrow(expenseSchema, input);
  const { supabase, user } = await session();
  const { error } = await supabase.from("expenses").update({ ...item, category_id: await sharedCategory(supabase, item.category) }).eq("id", itemId).eq("user_id", user.id).select("id").single();
  if (error) throw new Error(error.message);
  revalidatePath("/");
}

/** Patch only the edited property so parallel cell saves never overwrite other fields. */
export async function updateExpenseFields(id: string, input: unknown) {
  const itemId = uuidSchema.parse(id);
  const patch = parseOrThrow(expenseSchema.partial().strict(), input);
  if (Object.keys(patch).length === 0) throw new Error("No expense property to update.");
  const { supabase, user } = await session();
  const values = patch.category === undefined ? patch : { ...patch, category_id: await sharedCategory(supabase, patch.category) };
  const { error } = await supabase.from("expenses").update(values).eq("id", itemId).eq("user_id", user.id).select("id").single();
  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function deleteExpense(id: string) {
  const itemId = uuidSchema.parse(id);
  const { supabase, user } = await session();
  const { error } = await supabase.from("expenses").delete().eq("id", itemId).eq("user_id", user.id).select("id").single();
  if (error) throw new Error(error.message);
  revalidatePath("/");
}


export async function mapExpenseCategory(label: string, targetId: string) {
  parseOrThrow(budgetCategorySchema, { category: label });
  const id = parseOrThrow(uuidSchema, targetId);
  const { supabase, user } = await session();
  const { data: target, error: targetError } = await supabase.from("categories")
    .select("id,name").eq("user_id", user.id).eq("id", id).single();
  if (targetError || !target) throw new Error("Choose an existing category.");
  const { error } = await supabase.from("expenses").update({ category_id: target.id, category: target.name })
    .eq("user_id", user.id).is("category_id", null).eq("category", label);
  if (error) throw new Error("Could not move these expenses. Try again.");
  revalidatePath("/");
}
