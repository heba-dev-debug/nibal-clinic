// MOCK until #25 (task 1.12) and #80: copied from docs/DATABASE.md with the same names and fields.
// Delete this file when lib/queries/types.ts exists, and import from "@/lib/queries/types".

export type LocalizedText = { ar: string; en?: string };

export type ClinicSettings = {
  name: string;
  phones: string[]; // with country code: "+970591234567"
  whatsapp: string; // the clinic's WhatsApp for patients
  heroTitle: string;
  heroSubtitle: string;
};

export type Clinic = {
  id: string;
  slug: string;
  name: string;
  area: string;
  address: string | null;
  mapUrl: string | null;
  phone: string | null;
  days: number[]; // 0 = Sunday … 6 = Saturday
  hoursText: string;
};

export type ServiceCard = {
  id: string;
  slug: string;
  name: LocalizedText;
  category: string;
  icon: string | null; // lucide icon name
  shortDescription: string;
  durationMin: number;
  priceFrom: number | null;
  showPrice: boolean;
  clinicIds: string[];
};

export type ServiceDetail = ServiceCard & { description: string };

export type Faq = { id: string; question: string; answer: string };
