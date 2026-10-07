// MOCK until #25 (task 1.12): copied from docs/DATABASE.md with the same names and fields.
// Delete this file when lib/queries/types.ts exists, and import from "@/lib/queries/types".

export type ClinicSettings = {
  name: string;
  phones: string[]; // with country code: "+970591234567"
  whatsapp: string; // with country code
  address: string;
  mapUrl: string | null;
  openingHoursText: string;
  heroTitle: string;
  heroSubtitle: string;
  bookingMode: "request" | "instant"; // D-10
};
