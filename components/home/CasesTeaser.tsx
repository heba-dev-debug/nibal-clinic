import BeforeAfterSlider from "../BeforeAfterSlider";
import { ButtonLink } from "../Button";
import { Eyebrow } from "../SectionHeading";
import type { GalleryItem } from "@/lib/mocks/types"; // MOCK until #32

// R-11: a small invitation on the home page, not a full section. One case and a button to /cases.
export default function CasesTeaser({ item, count }: { item: GalleryItem | undefined; count: number }) {
  if (!item) return null;
  return (
    <section className="page-container pb-16 lg:pb-24">
      <div className="grid items-center gap-6 rounded-card border border-border/70 bg-card p-4 sm:p-6 md:grid-cols-[1fr_1.1fr] md:gap-10">
        <div className="px-2 md:order-2">
          <Eyebrow>قبل وبعد</Eyebrow>
          <h2 className="text-3xl">حالاتنا بالصور</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {count > 1 ? "عيّنة من حالات نشرتها الدكتورة بموافقة أصحابها." : "أول حالة نشرتها الدكتورة، والمزيد قريبًا."} اسحب على الصورة لترى الفرق.
          </p>
          <ButtonLink href="/cases" variant="outline" arrow className="mt-5">
            شوف كل حالاتنا
          </ButtonLink>
        </div>
        <BeforeAfterSlider before={item.beforeUrl} after={item.afterUrl} alt={item.title} className="md:order-1" />
      </div>
    </section>
  );
}
