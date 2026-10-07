import Link from "next/link";
import { ArrowUp } from "lucide-react";

// The design's footer: the name, the rights line and "back to top". Addresses and hours live in "عياداتنا".
export default function Footer({ name }: { name: string }) {
  // Arabic-Indic digits like the design (٢٠٢٦)
  const year = new Intl.DateTimeFormat("ar-u-nu-arab", { year: "numeric", timeZone: "Asia/Hebron" }).format(new Date());

  return (
    <footer className="border-t border-border pb-24 md:pb-0">
      {/* md:pe-20 keeps "back to top" clear of the floating WhatsApp button */}
      <div className="page-container flex flex-col items-center gap-3 py-7 text-sm text-muted-foreground sm:flex-row sm:justify-between md:pe-20">
        <span className="font-display text-xl text-primary">{name}</span>
        <span>© {year} جميع الحقوق محفوظة</span>
        <Link href="/account" className="hover:text-foreground">
          مواعيدي
        </Link>
        <Link href="/#home" className="inline-flex items-center gap-2 hover:text-foreground">
          العودة للأعلى
          <ArrowUp className="size-4" aria-hidden />
        </Link>
      </div>
    </footer>
  );
}
