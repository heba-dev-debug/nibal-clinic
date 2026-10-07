import { ButtonLink } from "./Button";
import { BOOK_HREF } from "./site-links";

// Task 2.8: a calm 404 in Arabic, with the two ways forward a patient usually wants.
export default function NotFoundContent() {
  return (
    <section className="page-container flex flex-1 flex-col items-center justify-center py-32 text-center">
      <p className="mb-3 text-[13px] font-medium text-accent" dir="ltr">404</p>
      <h1 className="text-4xl sm:text-5xl">الصفحة غير موجودة</h1>
      <p className="mt-5 max-w-md text-muted-foreground">
        ربما تغيّر الرابط أو كُتب بشكل غير صحيح. يمكنك العودة للصفحة الرئيسية أو طلب موعد مباشرة.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/" variant="outline">
          الصفحة الرئيسية
        </ButtonLink>
        <ButtonLink href={BOOK_HREF} arrow>
          احجز موعدك
        </ButtonLink>
      </div>
    </section>
  );
}
