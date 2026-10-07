import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProposalResponse from "@/components/account/ProposalResponse";
import { ButtonLink } from "@/components/Button";
import { Eyebrow } from "@/components/SectionHeading";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import { BOOK_HREF, whatsappUrl } from "@/components/site-links";
// MOCK until #80: then getProposal() and getSettings() from "@/lib/queries"
import { getProposal } from "@/lib/mocks/account";
import { getSettings } from "@/lib/mocks/settings";

export const metadata: Metadata = { title: "وقت مقترح لموعدك | نبال محاسنة", robots: { index: false } };

// Task 3.8: the link in the doctor's WhatsApp message (D-26). No login needed: the token is the key.
export default async function ProposalPage({ params }: PageProps<"/book/proposal/[token]">) {
  const { token } = await params;
  const [proposal, settings] = await Promise.all([getProposal(token), getSettings()]);
  if (!proposal) notFound();

  return (
    <section className="page-container max-w-xl pt-28 pb-20 sm:pt-32">
      <Eyebrow>طلب رقم <span dir="ltr">#{proposal.appointmentNumber}</span></Eyebrow>
      <h1 className="text-4xl">
        {proposal.state === "open" ? "اقترحت الدكتورة وقتًا آخر" : "انتهت صلاحية هذا الرابط"}
      </h1>

      {proposal.state === "open" ? (
        <>
          <p className="mt-3 mb-8 text-sm text-muted-foreground">
            الوقت الذي طلبته لموعد {proposal.serviceName} لم يكن متاحًا، فاقترحت الدكتورة الوقت التالي.
          </p>
          <div className="rounded-card border border-accent/60 bg-card p-6 sm:p-8">
            <ProposalResponse
              token={token}
              clinicName={proposal.clinicName}
              requestedStartsAt={proposal.requestedStartsAt}
              proposedStartsAt={proposal.proposedStartsAt}
            />
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 mb-8 text-muted-foreground">
            {proposal.state === "expired"
              ? "مرّت المهلة المحددة للرد على هذا الوقت. يسعدنا اختيار وقت جديد لك."
              : "تمّ الرد على هذا الاقتراح من قبل. تفاصيل موعدك في رسالة واتساب أو في مواعيدي."}
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={BOOK_HREF} arrow>
              اختر وقتًا جديدًا
            </ButtonLink>
            <a
              href={whatsappUrl(settings.whatsapp, `مرحبًا، بخصوص طلب الموعد رقم ${proposal.appointmentNumber}`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-6 text-sm text-primary hover:bg-muted"
            >
              <WhatsAppIcon className="size-4" />
              تواصل عبر واتساب
            </a>
          </div>
        </>
      )}
    </section>
  );
}
