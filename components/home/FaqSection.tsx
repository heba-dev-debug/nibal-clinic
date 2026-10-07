import { ChevronDown } from "lucide-react";
import { Eyebrow } from "../SectionHeading";
import type { Faq } from "@/lib/mocks/types"; // MOCK until #25

// Native <details name="faq">: one question open at a time, keyboard friendly, no JavaScript.
export default function FaqSection({ faqs }: { faqs: Faq[] }) {
  if (faqs.length === 0) return null;
  return (
    <section className="page-container grid gap-8 py-16 lg:grid-cols-[1fr_1.5fr] lg:gap-20 lg:py-24">
      <div>
        <Eyebrow>نجيب باهتمام</Eyebrow>
        <h2 className="text-3xl sm:text-4xl">
          أسئلتك،
          <br className="hidden lg:block" />
          {" "}بكل وضوح.
        </h2>
        <p className="mt-5 text-[15px] text-muted-foreground">بعض الإجابات التي تساعدك على الاطمئنان قبل زيارتك.</p>
        <p className="mt-4 text-xs text-muted-foreground">المعلومات عامة ولا تغني عن الفحص الطبي.</p>
      </div>

      <div className="border-t border-border">
        {faqs.map((faq) => (
          <details key={faq.id} name="faq" className="group border-b border-border">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-display text-lg [&::-webkit-details-marker]:hidden">
              {faq.question}
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <p className="pb-5 text-sm leading-[1.95] text-muted-foreground">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
