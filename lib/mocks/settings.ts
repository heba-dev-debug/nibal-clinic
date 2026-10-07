// MOCK until #25 — replace with getSettings() from @/lib/queries
import type { ClinicSettings } from "./types";

export const mockSettings: ClinicSettings = {
  name: "نبال محاسنة",
  phones: ["+970590000000"], // fake number
  whatsapp: "+970590000000", // fake number
  address: "جنين – دير أبو ضعيف، وجنين – المغيّر",
  mapUrl: null,
  openingHoursText: "السبت – الخميس، 9:00 ص – 4:00 م",
  heroTitle: "ابتسامة صافية،",
  heroSubtitle: "في جوّ يبعث على الطمأنينة",
  bookingMode: "request",
};

export async function getSettings(): Promise<ClinicSettings> {
  return mockSettings;
}
