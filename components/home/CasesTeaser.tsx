import Link from "next/link";
import { ArrowLeft, Images } from "lucide-react";

// R-11: no photos on the home page, just an eye-catching invitation to /cases, right under the hero (the doctor
// wants results seen first). Hidden when nothing is published.
export default function CasesTeaser({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <section className="page-container pt-12 lg:pt-16">
      <Link
        href="/cases"
        className="group relative flex flex-col items-center gap-5 overflow-hidden rounded-card bg-primary-deep px-6 py-8 text-center text-primary-foreground transition-transform hover:-translate-y-0.5 sm:flex-row sm:px-10 sm:text-start"
      >
        {/* soft sand glow behind the icon */}
        <span className="pointer-events-none absolute -top-16 start-[-3rem] size-56 rounded-full bg-accent/25 blur-3xl" aria-hidden />

        <span className="relative grid size-16 shrink-0 place-items-center rounded-full border border-accent-light/50 bg-primary-foreground/5">
          <Images className="size-7 text-accent-light" strokeWidth={1.5} aria-hidden />
        </span>

        <span className="relative flex-1">
          <span className="block text-[13px] font-medium text-accent-light">قبل وبعد</span>
          <span className="mt-1 block font-display text-2xl sm:text-3xl">شوف نتائج حقيقية من عيادتنا</span>
          <span className="mt-1 block text-sm opacity-75">حالات منشورة بموافقة أصحابها.</span>
        </span>

        <span className="relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-full bg-primary-foreground px-7 text-[15px] font-medium text-primary shadow-lg transition-colors group-hover:bg-secondary">
          شوف حالاتنا
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" aria-hidden />
          {/* a light sweep across the button every few seconds */}
          <span className="animate-shine pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/70 to-transparent" aria-hidden />
        </span>
      </Link>
    </section>
  );
}
