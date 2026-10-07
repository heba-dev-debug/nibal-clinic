import type { Metadata } from "next";
import CasesGallery from "@/components/CasesGallery";
import { ButtonLink } from "@/components/Button";
import { Eyebrow } from "@/components/SectionHeading";
import { BOOK_HREF } from "@/components/site-links";
import { getGallery } from "@/lib/mocks/gallery"; // MOCK until #32: then "@/lib/queries"

export const metadata: Metadata = {
  title: "حالاتنا | نبال محاسنة",
  description: "صور قبل وبعد لحالات من عيادة نبال محاسنة: تبييض، تلبيس، تقويم وغيرها، بموافقة المرضى.",
  alternates: { canonical: "/cases" },
};

// Task 2.6 (R-11, D-19).
export default async function CasesPage() {
  const items = await getGallery();
  return (
    <section className="page-container pt-28 pb-20 sm:pt-32">
      <Eyebrow>قبل وبعد</Eyebrow>
      <h1 className="text-4xl sm:text-5xl">حالاتنا</h1>
      <p className="mt-4 mb-10 max-w-xl text-muted-foreground">
        اسحب على الصورة لترى الفرق. كل الصور منشورة بموافقة أصحابها، والنتيجة تختلف من حالة لأخرى.
      </p>
      {items.length === 0 ? (
        <p className="rounded-card border border-border/70 bg-card p-8 text-center text-muted-foreground">قريبًا.</p>
      ) : (
        <CasesGallery items={items} />
      )}
      <div className="mt-14 rounded-card bg-secondary p-8 text-center">
        <h2 className="text-3xl">ابتسامتك القادمة؟</h2>
        <p className="mt-3 text-sm text-muted-foreground">نبدأ بفحص ونقاش هادئ للخيارات المناسبة لك.</p>
        <ButtonLink href={BOOK_HREF} arrow className="mt-6">احجز موعدك</ButtonLink>
      </div>
    </section>
  );
}
