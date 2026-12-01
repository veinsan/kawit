"use server";

import { redirect } from "next/navigation";
import { HOME, type Role } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

export type SignInState = { error: string } | null;

// Demo accounts from supabase/seed.sql. The password stays on the server.
const DEMO_EMAIL: Record<Role, string> = {
  exporter: "eksportir@demo.kawit.test",
  farmer: "petani@demo.kawit.test",
};

async function signIn(email: string, password: string): Promise<SignInState> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Email atau kata sandi salah." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle<{ role: Role }>();
  if (!profile) {
    await supabase.auth.signOut();
    return { error: "Akun ini belum terdaftar sebagai eksportir atau petani." };
  }
  redirect(HOME[profile.role]);
}

export async function signInWithEmail(_: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Isi email dan kata sandi." };
  return signIn(email, password);
}

export async function signInDemo(_: SignInState, formData: FormData): Promise<SignInState> {
  const role = formData.get("role");
  if (role !== "exporter" && role !== "farmer") return { error: "Akun demo tidak dikenal." };
  const password = process.env.DEMO_PASSWORD;
  if (!password) return { error: "Akun demo belum disiapkan di server." };
  return signIn(DEMO_EMAIL[role], password);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/masuk");
}
