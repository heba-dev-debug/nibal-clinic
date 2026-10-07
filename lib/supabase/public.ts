// Supabase client for public site content (clinics, services, free times): the visitor's role, no cookies.
// Reading cookies would make every page dynamic; public data doesn't depend on who is looking. Server only.
import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { supabasePublishableKey, supabaseUrl } from "./env";

export function createPublicClient() {
  return createClient<Database>(supabaseUrl(), supabasePublishableKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
