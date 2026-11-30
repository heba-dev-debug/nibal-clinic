import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@/lib/brand";

type LogoProps = {
  name: string;
  /** "light" on dark backgrounds (hero, green bands), "dark" on light ones. */
  tone?: "light" | "dark";
  /** Show "طبّ وتجميل الأسنان" under the name. */
  withTagline?: boolean;
};

// The clinic mark replaces the "ن" circle of the design; the name stays as text next to it (brand/README.md).
export default function Logo({ name, tone = "dark", withTagline = true }: LogoProps) {
  const light = tone === "light";
  return (
    <Link href="/#home" className="flex items-center gap-3" aria-label={`${name}، الصفحة الرئيسية`}>
      <Image
        src={light ? BRAND.logoLight : BRAND.logo}
        alt=""
        width={48}
        height={48}
        className="size-11 sm:size-12"
        priority
      />
      <span className="flex flex-col leading-tight">
        <span className={`font-display text-xl sm:text-2xl ${light ? "text-primary-foreground" : "text-primary"}`}>
          {name}
        </span>
        {withTagline && (
          <span className={`text-[11px] ${light ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
            طبّ وتجميل الأسنان
          </span>
        )}
      </span>
    </Link>
  );
}
