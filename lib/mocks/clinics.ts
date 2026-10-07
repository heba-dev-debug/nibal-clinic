// MOCK until #80 — replace with getClinics() from @/lib/queries
// Days and hours are the real ones (docs/REQUIREMENTS.md R-1); addresses and phones are still unknown.
import type { Clinic } from "./types";

export const mockClinics: Clinic[] = [
  {
    id: "c1",
    slug: "deir-abu-daif",
    name: "عيادة دير أبو ضعيف",
    area: "جنين – دير أبو ضعيف",
    address: null,
    mapUrl: null,
    phone: null,
    days: [6, 1, 3],
    hoursText: "9:00 ص – 4:00 م",
    opensAt: "09:00",
    closesAt: "16:00",
  },
  {
    id: "c2",
    slug: "al-mughayyir",
    name: "عيادة المغيّر",
    area: "جنين – المغيّر",
    address: null,
    mapUrl: null,
    phone: null,
    days: [0, 2, 4],
    hoursText: "9:00 ص – 4:00 م",
    opensAt: "09:00",
    closesAt: "16:00",
  },
];

export async function getClinics(): Promise<Clinic[]> {
  return mockClinics;
}
