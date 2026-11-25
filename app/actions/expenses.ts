"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { parseOrThrow } from "@/lib/zod";
import { expenseSchema, uuidSchema } from "@/lib/validation";

async function session() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("You must be signed in.");
  return { supabase, user };
}

export async function createExpenses(input: unknown) {
  const items = parseOrThrow(z.array(expenseSchema).min(1).max(25), input);
  const { supabase, user } = await session();
  // One statement: the entire reviewed batch succeeds or fails together.
  const { error } = await supabase.from("expenses").insert(items.map(item => ({ ...item, user_id: user.id })));
  if (error) throw new Error(error.message);
  revalidatePath("/");
  return { inserted: items.length };
}

export async function updateExpense(id: string, input: unknown) {
  const itemId = uuidSchema.parse(id);
  const item = parseOrThrow(expenseSchema, input);
  const { supabase, user } = await session();
  const { error } = await supabase.from("expenses").update(item).eq("id", itemId).eq("user_id", user.id).select("id").single();
  if (error) throw new Error(error.message);
  revalidatePath("/");
}

/** Patch only the edited property so parallel cell saves never overwrite other fields. */
export async function updateExpenseFields(id: string, input: unknown) {
  const itemId = uuidSchema.parse(id);
  const patch = parseOrThrow(expenseSchema.partial().strict(), input);
  if (Object.keys(patch).length === 0) throw new Error("No expense property to update.");
  const { supabase, user } = await session();
  const { error } = await supabase.from("expenses").update(patch).eq("id", itemId).eq("user_id", user.id).select("id").single();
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
