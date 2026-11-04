"use server";

// The patient file (task 5.11, D-13). Medical writing needs `medical`; the database logs every edit itself
// (log_medical_edit). Nothing is required: the doctor writes only what she wants, and an empty visit just
// records that the patient came.
import { requirePermission } from "@/lib/auth/staff";
import type { Visit } from "@/lib/queries/types";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../types";
import { fail, guarded } from "./shared";

export type ProcedureInput = { serviceId?: string; tooth?: string; description?: string; cost?: number; done: boolean };

const text = (s: string | null | undefined, max: number) => {
  const t = s?.trim();
  return t ? t.slice(0, max) : null;
};

/** FDI tooth number (11–48 adult, 51–85 child), or nothing. */
function toothOf(s: string | undefined): number | null | "bad" {
  const t = s?.trim();
  if (!t) return null;
  const n = Number(t);
  const ok = Number.isInteger(n) && n >= 11 && n <= 85 && n % 10 >= 1 && n % 10 <= 8 && (n < 50 || n % 10 <= 5) && Math.floor(n / 10) !== 9;
  return ok ? n : "bad";
}

/** A visit: diagnosis, notes, plan, and what was (or will be) done. Every field is optional. */
export async function saveVisit(input: {
  patientId: string;
  clinicId?: string;
  appointmentId?: string;
  diagnosis?: string;
  medicalNotes?: string;
  treatmentPlan?: string;
  procedures?: ProcedureInput[];
}): Promise<ActionResult<Visit>> {
  return guarded("save_visit", async () => {
    const staff = await requirePermission("medical");
    const procedures = input.procedures ?? [];
    for (const p of procedures) {
      if (toothOf(p.tooth) === "bad") return fail("invalid_input", "رقم السن غير صحيح (مثلًا 36، أو 11 لـ 48، و 51 لـ 85 للأطفال).");
      if (p.cost != null && !(p.cost >= 0)) return fail("invalid_input", "التكلفة غير صحيحة.");
    }

    const supabase = await createClient();
    const clinicId = input.clinicId ?? staff.clinicIds[0] ?? (await latestClinic(input.patientId));
    const doctorId = staff.doctorId ?? (await residentDoctor());
    if (!clinicId || !doctorId) return fail("invalid_input");

    const { data: visit, error } = await supabase
      .from("visits")
      .insert({
        patient_id: input.patientId,
        clinic_id: clinicId,
        doctor_id: doctorId,
        appointment_id: input.appointmentId ?? null,
        diagnosis: text(input.diagnosis, 2000),
        medical_notes: text(input.medicalNotes, 4000),
        treatment_plan: text(input.treatmentPlan, 2000),
      })
      .select("id, visit_date, clinics (name), doctors (name)")
      .single();
    if (error?.code === "23505") return fail("invalid_input", "هذا الموعد إله معاينة من قبل.");
    if (error) throw error;

    const names = await serviceNames(procedures.map((p) => p.serviceId).filter((x): x is string => !!x));
    const rows = procedures.map((p) => ({
      patient_id: input.patientId,
      visit_id: visit.id,
      service_id: p.serviceId ?? null,
      tooth: toothOf(p.tooth) as number | null,
      // the table needs a few words; without any, the service name says what it was
      description: text(p.description, 300) ?? (p.serviceId ? names.get(p.serviceId) : null) ?? "إجراء",
      cost: p.cost ?? 0,
      status: p.done ? ("done" as const) : ("planned" as const),
      done_on: p.done ? visit.visit_date : null,
    }));
    const saved = rows.length
      ? await supabase.from("procedures").insert(rows).select("id, tooth, description, cost, status, service_id")
      : { data: [], error: null };
    if (saved.error) throw saved.error;

    return {
      ok: true,
      data: {
        id: visit.id,
        date: visit.visit_date,
        clinicName: visit.clinics?.name ?? "",
        doctorName: visit.doctors?.name ?? "",
        diagnosis: text(input.diagnosis, 2000),
        medicalNotes: text(input.medicalNotes, 4000),
        treatmentPlan: text(input.treatmentPlan, 2000),
        procedures: (saved.data ?? []).map((p) => ({
          id: p.id,
          serviceName: (p.service_id && names.get(p.service_id)) || p.description,
          tooth: p.tooth == null ? null : String(p.tooth),
          description: p.description,
          cost: Number(p.cost),
          status: p.status,
        })),
      },
    };
  });
}

/** A planned procedure was done today: it now counts in what the patient owes. */
export async function markProcedureDone(id: string): Promise<ActionResult<{ id: string }>> {
  return guarded("mark_procedure_done", async () => {
    await requirePermission("medical");
    const supabase = await createClient();
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Hebron" }).format(new Date());
    const { error, count } = await supabase.from("procedures").update({ status: "done", done_on: today }, { count: "exact" })
      .eq("id", id).eq("status", "planned");
    if (error) throw error;
    return count ? { ok: true, data: { id } } : fail("invalid_input");
  });
}

/** Basic details (not medical): name, phone, birth date, general notes. Empty = cleared. */
export async function updatePatient(input: {
  id: string; name: string; phone: string; birthDate?: string | null; generalNotes?: string | null;
}): Promise<ActionResult<{ id: string }>> {
  return guarded("update_patient", async () => {
    await requirePermission("patients");
    const name = input.name.trim();
    const phone = input.phone.replace(/[\s-]/g, "");
    if (name.length < 2) return fail("invalid_input", "اكتبي اسم المريض.");
    if (!/^\+[0-9]{8,15}$/.test(phone)) return fail("invalid_phone");
    if (input.birthDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.birthDate)) return fail("invalid_input", "تاريخ الميلاد غير صحيح.");
    const supabase = await createClient();
    const { error, count } = await supabase
      .from("patients")
      .update({ full_name: name, phone, birth_date: input.birthDate || null, general_notes: text(input.generalNotes, 1000) }, { count: "exact" })
      .eq("id", input.id);
    if (error?.code === "23505") return fail("phone_taken", "هذا الرقم لمريض ثاني.");
    if (error) throw error;
    return count ? { ok: true, data: { id: input.id } } : fail("invalid_input");
  });
}

async function latestClinic(patientId: string): Promise<string | undefined> {
  const supabase = await createClient();
  const { data } = await supabase.from("appointments").select("clinic_id").eq("patient_id", patientId)
    .order("starts_at", { ascending: false }).limit(1).maybeSingle();
  if (data) return data.clinic_id;
  return (await supabase.from("clinics").select("id").order("sort").limit(1).maybeSingle()).data?.id;
}

async function residentDoctor(): Promise<string | undefined> {
  const supabase = await createClient();
  return (await supabase.from("doctors").select("id").eq("is_visiting", false).order("sort").limit(1).maybeSingle()).data?.id;
}

async function serviceNames(ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const supabase = await createClient();
  const { data } = await supabase.from("services").select("id, name").in("id", ids);
  return new Map((data ?? []).map((s) => [s.id, (s.name as { ar: string }).ar]));
}

/**
 * Deletes a patient completely (owner only): the file, appointments, visits, procedures and payments, in one go
 * (delete_patient() in the database). Their sign-in account, if they made one, stays; it just has no file any more.
 */
export async function deletePatient(id: string): Promise<ActionResult<{ id: string }>> {
  return guarded("delete_patient", async () => {
    await requirePermission("owner");
    const supabase = await createClient();
    // not in the generated types until they are regenerated after the migration
    const { data, error } = await supabase.rpc("delete_patient" as never, { p_id: id } as never);
    if (error) throw error;
    const answer = data as unknown as { ok: true } | { ok: false; error: "forbidden" | "invalid_input" };
    if (!answer.ok) return fail(answer.error, answer.error === "forbidden" ? "الحذف للمالكة فقط." : "المريض غير موجود.");
    return { ok: true, data: { id } };
  });
}
