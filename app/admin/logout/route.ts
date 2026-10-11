// "خروج" from the dashboard (task 5.1): a link or form to /admin/logout ends the session and goes back to the login (/account/login).
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function logout(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/account/login", request.nextUrl.origin), { status: 303 });
}

export const GET = logout;
export const POST = logout;
