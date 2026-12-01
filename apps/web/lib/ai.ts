import { createClient } from "@/lib/supabase/server";

// Shape of POST /ai/plot-summary and /ai/farmer-message.
export type AiText = { text: string; is_fallback: boolean };

/** Calls an AI endpoint as the signed-in user. Null when the API is unreachable: the page
 * still renders, just without the text. The API itself falls back after eight seconds. */
export async function aiText(path: `/ai/${string}`): Promise<AiText | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${data.session.access_token}` },
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok ? ((await response.json()) as AiText) : null;
  } catch {
    return null;
  }
}
