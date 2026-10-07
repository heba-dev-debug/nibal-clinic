import type { Clinic } from "@/lib/mocks/types"; // MOCK until #80

/** ?clinic=<slug> → clinic id, or undefined for "الكل" (D-25). */
export function clinicIdFromParam(clinics: Clinic[], param: string | string[] | undefined): string | undefined {
  return typeof param === "string" ? clinics.find((c) => c.slug === param)?.id : undefined;
}
