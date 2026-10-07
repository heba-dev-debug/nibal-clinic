// Temporary page until B builds the real home page (task 2.3).
// The dark block stands in for the hero so the transparent header can be checked.
export default function Home() {
  return (
    <>
      <section id="home" className="flex min-h-[80svh] items-end bg-primary-deep text-primary-foreground">
        <div className="page-container animate-appear pb-24">
          <p className="mb-4 text-xs text-primary-foreground/80">عناية أسنان هادئة ومطمئنة</p>
          <h1 className="text-5xl sm:text-6xl">نبال محاسنة</h1>
          <p className="mt-6 max-w-md text-primary-foreground/85">الموقع قيد الإنشاء، قريبًا.</p>
        </div>
      </section>
      <section className="page-container min-h-[60svh] py-24 text-muted-foreground">
        <p className="text-sm font-medium text-accent">الأقسام الجاية</p>
        <p className="mt-3">الخدمات، عياداتنا، من نحن، رحلتك، الأسئلة الشائعة، والتواصل (مهمة 2.3).</p>
      </section>
    </>
  );
}
