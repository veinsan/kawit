import { createBrowserClient } from "@supabase/ssr";

// Client Components: photo uploads and Realtime. Runs as the signed-in user under RLS.
export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
