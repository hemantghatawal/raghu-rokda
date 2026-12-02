"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { safeRedirectPath } from "@/lib/redirects";
import { createClient } from "@/lib/supabase/server";

type RedirectTarget = Parameters<typeof redirect>[0];

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  password: z.string().min(6, "Password must be at least 6 characters.")
});

const GENERIC_AUTH_ERROR = "Invalid email or password.";
const GENERIC_SIGNUP_ERROR = "Could not create account. Please try again.";
const GENERIC_OAUTH_ERROR = "Google sign-in failed. Please try again.";

function loginRedirect(message: string, next: string): never {
  redirect(`/login?${new URLSearchParams({ message, next })}`);
}

function returnPath(formData: FormData) {
  const next = formData.get("next");
  return safeRedirectPath(typeof next === "string" ? next : null);
}

function callbackUrl(origin: string, next: string) {
  const callback = new URL("/auth/callback", origin);
  if (next !== "/") callback.searchParams.set("next", next);
  return callback.toString();
}

function parseCredentials(formData: FormData) {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password")
  });
  if (!parsed.success) {
    loginRedirect(parsed.error.issues[0]?.message ?? "Invalid email or password.", returnPath(formData));
  }
  return parsed.data;
}

// Resolve the site origin for OAuth callbacks. Prefer the configured
// NEXT_PUBLIC_SITE_URL (production), fall back to the proxy-aware Host header
// (local dev), and finally to localhost.
async function getSiteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  if (host) {
    const proto = headerList.get("x-forwarded-proto") ?? "https";
    return `${proto}://${host}`;
  }
  return "http://localhost:3000";
}

export async function signInWithPassword(formData: FormData) {
  const { email, password } = parseCredentials(formData);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) loginRedirect(GENERIC_AUTH_ERROR, returnPath(formData));
  redirect(returnPath(formData) as RedirectTarget);
}

export async function signUpWithPassword(formData: FormData) {
  const { email, password } = parseCredentials(formData);
  const supabase = await createClient();
  const origin = await getSiteOrigin();

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: callbackUrl(origin, returnPath(formData)) }
  });

  if (error) loginRedirect(GENERIC_SIGNUP_ERROR, returnPath(formData));
  loginRedirect("Check your email to confirm your account.", returnPath(formData));
}

export async function signInWithGoogle(formData: FormData) {
  const origin = await getSiteOrigin();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(origin, returnPath(formData)) }
  });

  if (error || !data.url) loginRedirect(GENERIC_OAUTH_ERROR, returnPath(formData));
  redirect(data.url as RedirectTarget);
}
