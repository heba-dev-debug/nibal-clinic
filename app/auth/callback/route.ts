// Where the links in Supabase's emails land (task 4.1): "new password" for now. It swaps the code in the link for
// a session cookie, then goes on to `next` (a path on this site only).
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/account";
  const safeNext = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/account";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext, origin));
    console.error("auth callback failed", error);
  }
  // an old or already used link: back to "forgot password" to ask for a new one
  return NextResponse.redirect(new URL("/account/reset-password?expired=1", origin));
}
