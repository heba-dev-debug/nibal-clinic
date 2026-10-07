import type { Metadata } from "next";
import AppointmentLinkView from "@/components/account/AppointmentLinkView";
import { ButtonLink } from "@/components/Button";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import { WHATSAPP_GREETING, whatsappUrl } from "@/components/site-links";
// MOCK until 3.9 / #25: then getAppointmentByToken() and getSettings() from "@/lib/queries"
import { getAppointmentByToken } from "@/lib/mocks/account";
import { getSettings } from "@/lib/mocks/settings";

export const metadata: Metadata = { title: "موعدك | نبال محاسنة", robots: { index: false } };

// Task 3.9 (D-33): the private link at the end of every WhatsApp message to the patient.
export default async function AppointmentLinkPage({ params }: PageProps<"/a/[token]">) {
  const { token } = await params;
  const [appointment, settings] = await Promise.all([getAppointmentByToken(token), getSettings()]);

  return (
    <section className="page-container max-w-xl pt-28 pb-20 sm:pt-32">
      {appointment ? (
        <AppointmentLinkView token={token} appointment={appointment} />
      ) : (
        <div>
          <h1 className="text-4xl">هذا الرابط غير صالح</h1>
          <p className="mt-4 text-muted-foreground">ربما انتهت صلاحيته بعد الموعد، أو نُسخ بشكل ناقص. تواصل معنا ونساعدك.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={whatsappUrl(settings.whatsapp, WHATSAPP_GREETING)} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary-deep">
              <WhatsAppIcon className="size-4" />
              تواصل عبر واتساب
            </a>
            <ButtonLink href="/book" variant="outline">احجز موعدًا</ButtonLink>
          </div>
        </div>
      )}
    </section>
  );
}
