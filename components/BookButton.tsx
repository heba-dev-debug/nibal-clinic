"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import WhatsAppIcon from "./WhatsAppIcon";
import { BOOK_HREF, WHATSAPP_GREETING, whatsappUrl } from "./site-links";

// Phone-only bottom bar: "حجز موعد" and WhatsApp, always one thumb away.
// It shows after the patient scrolls a little (the hero already has its own button) and hides inside the booking flow.
export default function BookButton({ whatsapp }: { whatsapp: string }) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.5);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (pathname.startsWith(BOOK_HREF)) return null;

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-4 py-3 backdrop-blur transition-transform duration-300 md:hidden ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
      aria-hidden={!visible}
    >
      <div className="flex items-center gap-3">
        <Link
          href={BOOK_HREF}
          tabIndex={visible ? 0 : -1}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-medium text-primary-foreground"
        >
          حجز موعد
          <ArrowLeft className="size-4" aria-hidden />
        </Link>
        <a
          href={whatsappUrl(whatsapp, WHATSAPP_GREETING)}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={visible ? 0 : -1}
          aria-label="تواصل معنا عبر واتساب"
          className="grid size-12 place-items-center rounded-full border border-border text-primary"
        >
          <WhatsAppIcon className="size-6" />
        </a>
      </div>
    </div>
  );
}
