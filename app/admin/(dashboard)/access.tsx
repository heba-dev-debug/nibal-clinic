// Who may open which dashboard page (task 5.1, D-27). The queries check again and the database checks with RLS;
// this only shows a clear Arabic page instead of an error when a permission is missing.
import "server-only";
import { redirect } from "next/navigation";
import { can, getStaff } from "@/lib/auth/staff";
import { createClient } from "@/lib/supabase/server";
import type { Permission, Staff } from "@/lib/queries/types";
import { BRAND } from "@/lib/brand";

/** The signed-in staff member; a visitor goes to the login, and a patient to their own appointments. */
export async function staffOrLogin(next = "/admin"): Promise<Staff> {
  const staff = await getStaff();
  if (staff) return staff;
  const { data } = await (await createClient()).auth.getClaims();
  redirect(data?.claims ? "/account" : `/account/login?next=${encodeURIComponent(next)}`);
}

/** null = allowed; otherwise the page to show instead. */
export async function pageAccess(p: Permission | "owner"): Promise<React.ReactNode | null> {
  const staff = await getStaff();
  const ok = !!staff && (p === "owner" ? staff.role === "owner" : can(staff, p));
  return ok ? null : <NoAccess />;
}

export function NoAccess() {
  return (
    <div className="mx-auto max-w-xl rounded-card border border-border/70 bg-card p-8 text-center">
      <h1 className="mb-2 text-2xl">ما عندك صلاحية لهذه الصفحة</h1>
      <p className="text-sm text-muted-foreground">اطلبيها من {BRAND.doctorShort} من الإعدادات ← الموظفين والصلاحيات.</p>
    </div>
  );
}
