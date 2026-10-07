// Runs before every page: keeps the Supabase login session fresh.
// Edge middleware, not proxy.ts: OpenNext on Cloudflare supports only this one (D-08).
// /admin protection is added in task 5.1.
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { missingPublicEnv, supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

let warnedMissingEnv = false;

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  // Missing keys must not take the whole site down with an English error (task 0.11):
  // skip the session refresh and say clearly, once, what is missing.
  const missing = missingPublicEnv();
  if (missing.length > 0) {
    if (!warnedMissingEnv) {
      console.error(`Missing ${missing.join(", ")}. Copy .env.example to .env.local and fill it in (A has the values).`);
      warnedMissingEnv = true;
    }
    return response;
  }

  const supabase = createServerClient(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Refreshes the session cookie if it expired. Keep this right after createServerClient.
  await supabase.auth.getClaims();

  return response;
}

export const config = {
  matcher: [
    // Everything except Next.js internals and static files.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
