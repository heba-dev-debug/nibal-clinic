import { Phone } from "lucide-react";
import { Eyebrow } from "../SectionHeading";
import WhatsAppIcon from "../WhatsAppIcon";
import QuickRequestForm from "./QuickRequestForm";
import { WHATSAPP_GREETING, whatsappUrl } from "../site-links";

type ContactSectionProps = { name: string; whatsapp: string; phone: string | undefined };

export default function ContactSection({ name, whatsapp, phone }: ContactSectionProps) {
  return (
    <section id="contact" className="scroll-mt-20 bg-primary-deep py-16 text-primary-foreground lg:py-20">
      <div className="page-container grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <Eyebrow className="text-accent-light">يسعدنا الاهتمام بك</Eyebrow>
          <h2 className="text-3xl sm:text-4xl">لنبدأ رحلة ابتسامتك</h2>
          <p className="mt-5 leading-loose opacity-70">
            خطوتك الأولى نحو عناية أهدأ،
            <br />
            وابتسامة تشبهك.
          </p>

          <div className="mt-7 flex flex-wrap gap-3 text-sm">
            <a
              href={whatsappUrl(whatsapp, WHATSAPP_GREETING)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-primary-foreground/20 px-5 hover:bg-primary-foreground/10"
            >
              <WhatsAppIcon className="size-4" />
              تواصل عبر واتساب
            </a>
            {phone && (
              <a
                href={`tel:${phone}`}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-primary-foreground/20 px-5 hover:bg-primary-foreground/10"
              >
                <Phone className="size-4" strokeWidth={1.5} aria-hidden />
                اتصل بالعيادة
              </a>
            )}
          </div>

          <p className="mt-10 font-display text-2xl">{name}</p>
          <p className="text-xs opacity-70">طبّ وتجميل الأسنان</p>
        </div>

        <QuickRequestForm />
      </div>
    </section>
  );
}
