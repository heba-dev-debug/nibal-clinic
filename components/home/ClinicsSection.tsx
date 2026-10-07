import ClinicCard from "../ClinicCard";
import SectionHeading from "../SectionHeading";
import type { Clinic } from "@/lib/mocks/types"; // MOCK until #80

// Not in the home design: added for the two locations (R-1, D-25), in the same style as the services.
export default function ClinicsSection({ clinics }: { clinics: Clinic[] }) {
  if (clinics.length === 0) return null;
  return (
    <section id="clinics" className="page-container scroll-mt-20 pb-16 lg:pb-24">
      <SectionHeading
        eyebrow="أقرب إليك"
        title="عياداتنا"
        lead="عيادتان في جنين، بأيام مختلفة، لتختار الأقرب والأنسب لك."
      />
      <div className="grid gap-4 md:grid-cols-2 lg:gap-5">
        {clinics.map((clinic) => (
          <ClinicCard key={clinic.id} clinic={clinic} />
        ))}
      </div>
    </section>
  );
}
