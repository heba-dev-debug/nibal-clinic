import SectionHeading from "../SectionHeading";
import ServiceCard from "../ServiceCard";
import type { ServiceCard as ServiceCardData } from "@/lib/mocks/types"; // MOCK until #25

export default function ServicesSection({ services }: { services: ServiceCardData[] }) {
  if (services.length === 0) return null;
  return (
    <section id="services" className="page-container scroll-mt-20 py-16 lg:py-24">
      <SectionHeading
        eyebrow="عناية تبدأ بك"
        title="خدمات العيادة"
        aside={
          <>
            رعاية شاملة لأسنانك،
            <br />
            مصمّمة لتبقى بسيطة ومريحة.
          </>
        }
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {services.map((service, i) => (
          <ServiceCard key={service.id} service={service} index={i} />
        ))}
      </div>
    </section>
  );
}
