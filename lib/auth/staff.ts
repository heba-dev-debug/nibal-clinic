// Who is using the dashboard, and may they do this (D-27). Server only.
// The database checks every permission again through RLS; this only gives a clean "forbidden" early.
import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Permission, Staff } from "@/lib/queries/types";

const ALL: Permission[] = ["appointments", "patients", "medical", "finance", "settings"];

/** The signed-in, active staff member, or null (a patient, a visitor, or switched off). Once per request. */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return null;
  const { data } = await supabase
    .from("staff")
    .select("id, user_id, name, role, permissions, doctor_id, clinic_ids")
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    userId: data.user_id,
    name: data.name,
    role: data.role,
    permissions: data.role === "owner" ? ALL : (data.permissions as Permission[]),
    doctorId: data.doctor_id,
    clinicIds: data.clinic_ids,
  };
});

export function can(staff: Staff | null, p: Permission): boolean {
  return !!staff && (staff.role === "owner" || staff.permissions.includes(p));
}

export class ForbiddenError extends Error {
  constructor() {
    super("forbidden");
  }
}

/** First line of every dashboard query and action. Throws ForbiddenError without the permission. */
export async function requirePermission(p: Permission | "owner"): Promise<Staff> {
  const staff = await getStaff();
  if (!staff || (p === "owner" ? staff.role !== "owner" : !can(staff, p))) throw new ForbiddenError();
  return staff;
}
