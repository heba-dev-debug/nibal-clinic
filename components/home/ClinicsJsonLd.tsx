import { SITE_URL } from "../site-links";
import type { Clinic, ClinicSettings } from "@/lib/mocks/types"; // MOCK until #25 / #80

const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Task 2.9: one schema.org `Dentist` per location, so each clinic can show up on Google Maps with its own days.
export default function ClinicsJsonLd({ settings, clinics }: { settings: ClinicSettings; clinics: Clinic[] }) {
  const data = clinics.map((clinic) => ({
    "@context": "https://schema.org",
    "@type": "Dentist",
    "@id": `${SITE_URL}/#${clinic.slug}`,
    name: `${settings.name} – ${clinic.name}`,
    url: `${SITE_URL}/`,
    image: `${SITE_URL}/images/clinic-interior.webp`,
    telephone: clinic.phone ?? settings.phones[0],
    address: {
      "@type": "PostalAddress",
      streetAddress: clinic.address ?? undefined,
      addressLocality: clinic.area,
      addressRegion: "جنين",
      addressCountry: "PS",
    },
    hasMap: clinic.mapUrl ?? undefined,
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: clinic.days.map((d) => DAY[d]), opens: clinic.opensAt, closes: clinic.closesAt },
    ],
  }));

  return (
    <script
      type="application/ld+json"
      // `<` escaped as the Next.js JSON-LD guide recommends
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
