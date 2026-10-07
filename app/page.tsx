import Image from "next/image";

// Temporary page until B builds the real home page (task 2.3) in app/(site)/page.tsx.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-5 bg-background p-6 text-center">
      <Image src="/brand/logo-mark.svg" alt="" width={96} height={96} priority />
      <div>
        <h1 className="font-display text-4xl text-primary">نبال محاسنة</h1>
        <p className="text-sm text-muted-foreground">طبّ وتجميل الأسنان</p>
      </div>
      <p className="text-sm font-medium text-accent">الموقع قيد الإنشاء، قريبًا.</p>
    </main>
  );
}
