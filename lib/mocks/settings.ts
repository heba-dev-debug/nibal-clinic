// MOCK until #25 — replace with getSettings() from @/lib/queries
import type { ClinicSettings } from "./types";

export const mockSettings: ClinicSettings = {
  name: "نبال محاسنة",
  phones: ["+970590000000"], // fake number
  whatsapp: "+970590000000", // fake number
  heroTitle: "ابتسامة صافية،",
  heroSubtitle: "في جوّ يبعث على الطمأنينة",
};

export async function getSettings(): Promise<ClinicSettings> {
  return mockSettings;
}
