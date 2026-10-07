import Image from "next/image";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { ButtonLink } from "../Button";
import { BOOK_HREF } from "../site-links";

type HeroProps = { name: string; title: string; subtitle: string };

// The design's hero: the clinic photo with a green wash, the name, and one clear button.
export default function Hero({ name, title, subtitle }: HeroProps) {
  return (
    <section id="home" className="relative isolate flex h-[92svh] min-h-[660px] max-h-[1000px] items-end overflow-hidden">
      <Image
        src="/images/clinic-interior.webp"
        alt="غرفة العلاج في عيادة نبال محاسنة"
        fill
        priority
        sizes="100vw"
        className="-z-10 object-cover object-[37%_center] sm:object-[center_60%]"
      />
      <div className="bg-hero-overlay absolute inset-0 -z-10" aria-hidden />

      <div className="page-container pb-28 text-primary-foreground sm:pb-36">
        <div className="max-w-[610px] animate-appear">
          <p className="mb-4 flex items-center gap-2.5 text-xs text-primary-foreground/85 sm:mb-5 sm:text-[13px]">
            <span className="h-px w-6 bg-current" aria-hidden />
            عناية أسنان هادئة ومطمئنة
          </p>
          <h1 className="text-[47px] leading-[1.4] lg:text-[56px] xl:text-[64px]">{name}</h1>
          <p className="mt-0.5 font-display text-[31px] leading-[1.6] lg:text-[36px] xl:text-[43px] xl:leading-[1.5]">
            {title}
            <br />
            {subtitle}
          </p>
          <p className="mt-5 text-base font-light leading-[1.9] opacity-90 sm:mt-6 sm:text-lg">
            عناية بأسنانك، واهتمام بكل تفصيل.
            <br />
            لأن راحتك هي البداية لابتسامة تثق بها.
          </p>
          <div className="mt-7 sm:mt-8">
            <ButtonLink href={BOOK_HREF} variant="light" arrow className="bg-primary-foreground/90">
              احجز موعدك الآن
            </ButtonLink>
          </div>
        </div>
      </div>

      <Link
        href="#services"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-xs text-muted-foreground hover:text-foreground sm:flex"
      >
        اكتشف العيادة
        <ArrowDown className="size-4" aria-hidden />
      </Link>
    </section>
  );
}
