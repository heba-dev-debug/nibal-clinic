import Hero from "@/components/home/Hero";
import ServicesSection from "@/components/home/ServicesSection";
import ClinicsSection from "@/components/home/ClinicsSection";
import AboutSection from "@/components/home/AboutSection";
import JourneySteps from "@/components/home/JourneySteps";
import ClinicsJsonLd from "@/components/home/ClinicsJsonLd";
import CasesTeaser from "@/components/home/CasesTeaser";
import { getClinics, getGallery, getServices, getSettings, getSiteContent } from "@/lib/queries";

export default async function HomePage() {
  const [settings, services, clinics, content, cases] = await Promise.all([getSettings(), getServices(), getClinics(), getSiteContent(), getGallery()]);

  return (
    <>
      <ClinicsJsonLd settings={settings} clinics={clinics} />
      <Hero name={settings.name} title={content.heroTitle} subtitle={content.heroSubtitle} text={content.heroText} />
      <ServicesSection services={services} />
      <ClinicsSection clinics={clinics} />
      <AboutSection name={settings.name} title={content.aboutTitle} text={content.aboutText} />
      <JourneySteps />
      <CasesTeaser show={cases.length > 0} />
    </>
  );
}
