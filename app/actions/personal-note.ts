"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { parseOrThrow } from "@/lib/zod";

export async function savePersonalNote(input: unknown) {
  const note = parseOrThrow(z.string().max(5000, "Keep your note within 5,000 characters."), input);
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("You must be signed in.");
  const { error } = await supabase.from("profiles").update({ dashboard_note: note }).eq("user_id", user.id).select("user_id").single();
  if (error) throw new Error("Could not save your note. Please try again.");
  revalidatePath("/");
  return note;
}
