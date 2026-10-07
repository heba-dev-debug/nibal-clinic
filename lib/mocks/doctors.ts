// MOCK until #25 / #90 — replace with getDoctors() and getVisitingDays() from @/lib/queries
// Dr. Nibal works the clinics' weekly hours. The orthodontist visits on specific dates only (D-20, D-28).
import { mockClinics } from "./clinics";
import { addDays, hebronToday } from "./dates";
import type { DoctorCard, VisitingDay } from "./types";

export const mockDoctors: DoctorCard[] = [
  { id: "d1", slug: "nibal-mahasneh", name: "الدكتورة نبال محاسنة", title: "طبّ وتجميل الأسنان", photoUrl: null },
  { id: "d2", slug: "orthodontist", name: "أخصائية التقويم", title: "تقويم الأسنان", photoUrl: null },
];

/** Which doctor does a service. Everything not listed is Dr. Nibal's. */
export const SERVICE_DOCTOR: Record<string, string> = { s7: "d2" };

export const VISITING_DOCTOR_IDS = ["d2"];

/** The orthodontist's visits: a few dates ahead, at either clinic (sample). */
export function mockSessions(): (VisitingDay & { doctorId: string })[] {
  const today = hebronToday();
  return [
    { offset: 1, clinicId: "c2", starts: "10:00", ends: "15:00" },
    { offset: 8, clinicId: "c1", starts: "10:00", ends: "14:00" },
    { offset: 15, clinicId: "c2", starts: "10:00", ends: "15:00" },
  ].map((s) => ({
    date: addDays(today, s.offset),
    clinicId: s.clinicId,
    clinicName: mockClinics.find((c) => c.id === s.clinicId)!.name,
    doctorId: "d2",
    doctorName: "أخصائية التقويم",
    starts: s.starts,
    ends: s.ends,
  }));
}

export async function getDoctors(): Promise<DoctorCard[]> {
  return mockDoctors;
}

export async function getVisitingDays(opts: { serviceId: string }): Promise<VisitingDay[]> {
  const doctorId = SERVICE_DOCTOR[opts.serviceId];
  if (!doctorId) return [];
  return mockSessions().filter((s) => s.doctorId === doctorId);
}
