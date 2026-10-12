// Runs before every page: keeps the Supabase login session fresh.
// Edge middleware, not proxy.ts: OpenNext on Cloudflare supports only this one (D-08).
// It also sends visitors without a session from /admin to the one login page, /account/login (task 5.1).
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { missingPublicEnv, supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

let warnedMissingEnv = false;

export async function middleware(request: NextRequest) {
  // The /dev pages run on mocks for building and testing; the live site doesn't show them (7.0).
  const devPage = request.nextUrl.pathname === "/dev" || request.nextUrl.pathname.startsWith("/dev/");
  if (devPage && process.env.NODE_ENV === "production") return new NextResponse(null, { status: 404 });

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
  const { data } = await supabase.auth.getClaims();

  // Task 5.1: no session, no dashboard. Whether this account is staff is checked in app/admin (getStaff, D-27).
  const { pathname, search } = request.nextUrl;
  // "/admin" or "/admin/…" only: /admin-sw.js and /admin.webmanifest are public files that start the same way.
  const dashboard = pathname === "/admin" || pathname.startsWith("/admin/");
  if (dashboard && !pathname.startsWith("/admin/login") && !data?.claims) {
    const login = request.nextUrl.clone();
    login.pathname = "/account/login";
    login.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(login);
  }

  return response;
}

export const config = {
  matcher: [
    // Everything except Next.js internals and static files.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
