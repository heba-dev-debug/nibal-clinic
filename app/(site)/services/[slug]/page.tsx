import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronLeft, Clock, MapPin, Wallet } from "lucide-react";
import { ButtonLink } from "@/components/Button";
import Price from "@/components/Price";
import ServiceCard from "@/components/ServiceCard";
import ServiceIcon from "@/components/ServiceIcon";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import { Eyebrow } from "@/components/SectionHeading";
import { formatDate, formatDays } from "@/components/format";
import { BOOK_HREF, whatsappUrl } from "@/components/site-links";
// MOCK until #25 and #80: then all from "@/lib/queries"
import { getService, getServices } from "@/lib/mocks/services";
import { getClinics } from "@/lib/mocks/clinics";
import { getSettings } from "@/lib/mocks/settings";
import { getVisitingDays } from "@/lib/mocks/doctors";

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const service = await getService(slug);
  if (!service) return {};
  return {
    title: `${service.name.ar} | نبال محاسنة`,
    description: service.shortDescription,
    alternates: { canonical: `/services/${service.slug}` },
  };
}

export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const service = await getService(slug);
  if (!service) notFound();

  const [clinics, services, settings, visiting] = await Promise.all([getClinics(), getServices(), getSettings(), getVisitingDays({ serviceId: service.id })]);
  const availableAt = clinics.filter((c) => service.clinicIds.includes(c.id));
  const others = services.filter((s) => s.id !== service.id).slice(0, 3);

  return (
    <>
      <section className="page-container pt-28 pb-14 sm:pt-32 lg:pb-20">
        <nav aria-label="مسار الصفحة" className="mb-8 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">الرئيسية</Link>
          <ChevronLeft className="size-3.5" aria-hidden />
          <Link href="/#services" className="hover:text-foreground">الخدمات</Link>
          <ChevronLeft className="size-3.5" aria-hidden />
          <span className="text-foreground">{service.name.ar}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
          <div>
            <ServiceIcon name={service.icon} className="mb-6 size-8 text-primary" />
            <Eyebrow>{service.category}</Eyebrow>
            <h1 className="text-4xl sm:text-5xl">{service.name.ar}</h1>
            <p className="mt-6 text-base leading-[2.1] text-muted-foreground">{service.description}</p>
            <p className="mt-6 text-xs text-muted-foreground">المعلومات عامة ولا تغني عن الفحص الطبي.</p>
          </div>

          <aside className="h-fit rounded-card border border-border/70 bg-card p-7">
            <dl className="flex flex-col gap-4 text-sm">
              <div className="flex items-center gap-3">
                <dt><Clock className="size-4 text-primary" strokeWidth={1.5} aria-label="المدة" /></dt>
                <dd>حوالي {service.durationMin} دقيقة</dd>
              </div>
              <div className="flex items-center gap-3">
                <dt><Wallet className="size-4 text-primary" strokeWidth={1.5} aria-label="السعر" /></dt>
                <dd><Price priceFrom={service.priceFrom} showPrice={service.showPrice} /></dd>
              </div>
              {visiting.length > 0 ? (
                <div className="border-t border-border pt-4">
                  <dt className="mb-2 flex items-center gap-2 text-foreground">
                    <CalendarDays className="size-4 text-primary" strokeWidth={1.5} aria-hidden />
                    أيام زيارة {visiting[0].doctorName} القادمة
                  </dt>
                  {visiting.map((v) => (
                    <dd key={`${v.date}-${v.clinicId}`} className="text-muted-foreground">
                      {formatDate(`${v.date}T12:00:00Z`)} · {v.clinicName.replace("عيادة ", "")} · <span dir="ltr">{v.starts}–{v.ends}</span>
                    </dd>
                  ))}
                </div>
              ) : availableAt.map((clinic) => (
                <div key={clinic.id} className="flex items-start gap-3 border-t border-border pt-4">
                  <dt><MapPin className="mt-1 size-4 text-primary" strokeWidth={1.5} aria-label="العيادة" /></dt>
                  <dd>
                    <span className="block text-foreground">{clinic.name}</span>
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <CalendarDays className="size-3.5" strokeWidth={1.5} aria-hidden />
                      {formatDays(clinic.days)}، {clinic.hoursText}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
            <ButtonLink href={`${BOOK_HREF}?service=${service.slug}`} arrow size="lg" className="mt-7 w-full">
              احجز هذه الخدمة
            </ButtonLink>
            <a
              href={whatsappUrl(settings.whatsapp, `مرحبًا، عندي استفسار عن خدمة: ${service.name.ar}`)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex items-center justify-center gap-2 text-sm text-primary hover:underline"
            >
              <WhatsAppIcon className="size-4" />
              استفسر عبر واتساب
            </a>
          </aside>
        </div>
      </section>

      {others.length > 0 && (
        <section className="bg-secondary py-14 lg:py-20">
          <div className="page-container">
            <Eyebrow>قد يهمّك أيضًا</Eyebrow>
            <h2 className="mb-10 text-3xl">خدمات أخرى</h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {others.map((s) => (
                <ServiceCard key={s.id} service={s} index={services.indexOf(s)} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
