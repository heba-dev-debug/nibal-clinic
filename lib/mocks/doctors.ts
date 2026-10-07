// MOCK until #25 — replace with getDoctors() from @/lib/queries
import type { DoctorCard } from "./types";

export const mockDoctors: DoctorCard[] = [
  { id: "d1", slug: "nibal-mahasneh", name: "الدكتورة نبال محاسنة", title: "طبّ وتجميل الأسنان", photoUrl: null },
];

export async function getDoctors(): Promise<DoctorCard[]> {
  return mockDoctors;
}
