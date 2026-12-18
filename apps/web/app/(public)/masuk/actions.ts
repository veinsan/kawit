"use server";

import { redirect } from "next/navigation";
import { HOME, roleForPath, type Role } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { isUiPreview } from "@/lib/ui-preview";

export type SignInState = { error: string } | null;

// Demo accounts from supabase/seed.sql. The password stays on the server.
const DEMO_EMAIL: Record<Role, string> = {
  exporter: "eksportir@demo.kawit.test",
  farmer: "petani@demo.kawit.test",
};

async function signIn(email: string, password: string): Promise<SignInState> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Akun demo belum bisa masuk. Coba lagi sebentar." };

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

export async function signInDemo(_: SignInState, formData: FormData): Promise<SignInState> {
  const role = formData.get("role");
  if (role !== "exporter" && role !== "farmer") return { error: "Akun demo tidak dikenal." };
  if (isUiPreview()) redirect(HOME[role]);
  const password = process.env.DEMO_PASSWORD;
  if (!password) return { error: "Akun demo belum disiapkan di server." };
  return signIn(DEMO_EMAIL[role], password);
}

// Demo only: move between the demo exporter and the demo farmer without the sign-in page, so a
// judge can follow the story across both views. A real account never gets here.
export async function switchDemoRole(formData: FormData) {
  const role = formData.get("role");
  const next = String(formData.get("next") ?? "");
  if (isUiPreview() && (role === "exporter" || role === "farmer")) {
    redirect(roleForPath(next) === role && !next.includes("//") ? next : HOME[role]);
  }
  const password = process.env.DEMO_PASSWORD;
  if ((role !== "exporter" && role !== "farmer") || !password) redirect("/masuk");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!Object.values(DEMO_EMAIL).includes(data.user?.email ?? "")) redirect("/masuk");
  const { error } = await supabase.auth.signInWithPassword({ email: DEMO_EMAIL[role], password });
  if (error) redirect("/masuk");
  // Only a path inside the new role's own section, so the form cannot send the browser elsewhere.
  redirect(roleForPath(next) === role && !next.includes("//") ? next : HOME[role]);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/masuk");
}
