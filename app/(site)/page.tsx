import Hero from "@/components/home/Hero";
import ServicesSection from "@/components/home/ServicesSection";
import ClinicsSection from "@/components/home/ClinicsSection";
import AboutSection from "@/components/home/AboutSection";
import JourneySteps from "@/components/home/JourneySteps";
import CareBand from "@/components/home/CareBand";
import FaqSection from "@/components/home/FaqSection";
import ContactSection from "@/components/home/ContactSection";
import ClinicsJsonLd from "@/components/home/ClinicsJsonLd";
import CasesTeaser from "@/components/home/CasesTeaser";
// MOCK until #25 and #80: then all from "@/lib/queries"
import { getSettings } from "@/lib/mocks/settings";
import { getServices } from "@/lib/mocks/services";
import { getClinics } from "@/lib/mocks/clinics";
import { getFaqs } from "@/lib/mocks/faqs";
import { getSiteContent } from "@/lib/mocks/admin-tools";
import { getGallery } from "@/lib/mocks/gallery";

export default async function HomePage() {
  const [settings, services, clinics, faqs, content, cases] = await Promise.all([getSettings(), getServices(), getClinics(), getFaqs(), getSiteContent(), getGallery()]);

  return (
    <>
      <ClinicsJsonLd settings={settings} clinics={clinics} />
      <Hero name={settings.name} title={content.heroTitle} subtitle={content.heroSubtitle} text={content.heroText} />
      <ServicesSection services={services} />
      <ClinicsSection clinics={clinics} />
      <AboutSection name={settings.name} title={content.aboutTitle} text={content.aboutText} />
      <JourneySteps />
      <CasesTeaser item={cases[0]} count={cases.length} />
      <CareBand />
      <FaqSection faqs={faqs} />
      <ContactSection name={settings.name} whatsapp={settings.whatsapp} phone={settings.phones[0]} />
    </>
  );
}
