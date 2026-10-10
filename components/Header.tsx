"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Megaphone, UserRound } from "lucide-react";
import Logo from "./Logo";
import MobileMenu from "./MobileMenu";
import { BOOK_HREF, NAV_LINKS } from "./site-links";

// Transparent with white text over the home hero (design), solid once the patient scrolls or on other pages.
// announcement: the notice the doctor writes in the dashboard (D-29), shown as a thin bar on top.
export default function Header({ name, announcement }: { name: string; announcement?: string | null }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const overlay = pathname === "/" && !scrolled;
  // Inside the booking flow the button would only send the patient back to step 1.
  const showBook = !pathname.startsWith(BOOK_HREF);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-30 transition-colors duration-300 ${
        overlay
          ? "bg-transparent text-primary-foreground"
          : "border-b border-border bg-background/95 text-foreground backdrop-blur"
      }`}
    >
      {announcement && (
        <p role="status" className="flex items-center justify-center gap-2 bg-accent px-4 py-2 text-center text-xs text-primary-foreground sm:text-sm">
          <Megaphone className="size-4 shrink-0" strokeWidth={1.5} aria-hidden />
          {announcement}
        </p>
      )}
      <div className={`page-container flex items-center justify-between gap-6 transition-[height] duration-300 ${overlay ? "h-24" : "h-18"}`}>
        <Logo name={name} tone={overlay ? "light" : "dark"} />

        <nav aria-label="القائمة الرئيسية" className="hidden md:block">
          <ul className="flex items-center gap-9 text-[15px]">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={`transition-opacity hover:opacity-100 ${overlay ? "opacity-85" : "opacity-80"}`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {/* "حسابي": a visitor lands on the login (with "create an account"), a patient on their appointments */}
          <Link
            href="/account"
            aria-label="حسابي"
            title="حسابي"
            className={`grid size-11 place-items-center rounded-full transition-colors md:size-10 ${
              overlay ? "bg-primary-foreground/15 hover:bg-primary-foreground/25" : "hover:bg-muted"
            }`}
          >
            <UserRound className="size-5" strokeWidth={1.5} aria-hidden />
          </Link>
          {showBook && (
            <Link
              href={BOOK_HREF}
              className={`hidden h-10 items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors sm:inline-flex ${
                overlay
                  ? "bg-primary-foreground/80 text-primary hover:bg-primary-foreground"
                  : "bg-primary text-primary-foreground hover:bg-primary-deep"
              }`}
            >
              حجز موعد
              <ArrowLeft className="size-4" aria-hidden />
            </Link>
          )}
          <MobileMenu overlay={overlay} />
        </div>
      </div>
    </header>
  );
}
