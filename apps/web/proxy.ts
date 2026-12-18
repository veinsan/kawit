import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { HOME, type Role, roleForPath } from "@/lib/roles";
import { isUiPreview } from "@/lib/ui-preview";

// Refreshes the Supabase session cookie and keeps each role in its own section.
// Data access is still enforced by RLS; this only routes people to the right screens.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (isUiPreview()) return response;
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet, headers) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const needed = roleForPath(request.nextUrl.pathname);
  if (!needed) return response;

  const userId = data?.claims.sub;
  if (!userId) return redirectTo(request, response, "/masuk");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle<{ role: Role }>();
  if (!profile) return redirectTo(request, response, "/masuk");
  if (profile.role !== needed) return redirectTo(request, response, HOME[profile.role]);
  return response;
}

// Carry refreshed session cookies onto the redirect.
function redirectTo(request: NextRequest, from: NextResponse, path: string) {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|webp|ico|woff2?)$).*)"],
};
