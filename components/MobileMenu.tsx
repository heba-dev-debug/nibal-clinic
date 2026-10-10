"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Menu, X } from "lucide-react";
import { BOOK_HREF, NAV_LINKS } from "./site-links";

// The design's mobile menu: a dark green panel under the header with one link per row.
export default function MobileMenu({ overlay }: { overlay: boolean }) {
  const [open, setOpen] = useState(false);

  // Links close the menu on click; Esc closes it too.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
        className={`grid size-11 place-items-center rounded-full transition-colors ${
          overlay ? "bg-primary-foreground/15 hover:bg-primary-foreground/25" : "hover:bg-muted"
        }`}
      >
        {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
      </button>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="القائمة"
          className="absolute inset-x-0 top-full bg-primary-deep text-primary-foreground shadow-lg"
        >
          <ul className="page-container py-2">
            {[...NAV_LINKS, { href: BOOK_HREF, label: "حجز موعد" }, { href: "/account", label: "حسابي ومواعيدي" }].map((link) => (
              <li key={link.href} className="border-b border-primary-foreground/10 last:border-0">
                <Link
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="flex h-13 items-center justify-between text-[15px]"
                >
                  {link.label}
                  <ArrowLeft className="size-4 opacity-70" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
