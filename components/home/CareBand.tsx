import { Sparkles } from "lucide-react";
import { ButtonLink } from "../Button";
import { Eyebrow } from "../SectionHeading";
import { BOOK_HREF } from "../site-links";

export default function CareBand() {
  return (
    <section className="bg-primary py-16 text-center text-primary-foreground lg:py-22">
      <div className="page-container flex flex-col items-center">
        <Sparkles className="mb-4 size-6 text-accent-light" strokeWidth={1.5} aria-hidden />
        <Eyebrow className="text-accent-light">لابتسامتك، كل يوم</Eyebrow>
        <h2 className="text-3xl sm:text-4xl">
          العناية الصغيرة اليوم،
          <br />
          تصنع فرقًا في الغد.
        </h2>
        <p className="mt-6 mb-8 text-sm leading-loose opacity-70 sm:text-base">
          تنظيف منتظم، عادات صحية، وفحص دوري.
          <br />
          خطوات بسيطة تمنح أسنانك الاهتمام الذي تستحقه.
        </p>
        <ButtonLink href={BOOK_HREF} variant="light" arrow>
          ابدأ بالعناية بابتسامتك
        </ButtonLink>
      </div>
    </section>
  );
}
