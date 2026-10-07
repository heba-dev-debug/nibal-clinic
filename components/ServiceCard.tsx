import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ServiceIcon from "./ServiceIcon";
import type { ServiceCard as ServiceCardData } from "@/lib/mocks/types"; // MOCK until #25: then "@/lib/queries/types"

// The design's service card: number, icon, category, name, description and "استفسر عن الخدمة".
export default function ServiceCard({ service, index }: { service: ServiceCardData; index: number }) {
  return (
    <article className="group relative flex flex-col rounded-card border border-border/70 bg-card/65 p-7 transition-colors hover:border-primary/30 hover:bg-card">
      <div className="mb-7 flex items-center justify-between">
        <ServiceIcon name={service.icon} className="size-6 text-primary" />
        <span className="text-xs text-muted-foreground/60" dir="ltr">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>
      <p className="text-xs text-accent">{service.category}</p>
      <h3 className="mt-2.5 mb-3 text-2xl">{service.name.ar}</h3>
      <p className="flex-1 text-sm leading-[1.95] text-muted-foreground">{service.shortDescription}</p>
      <Link
        href={`/services/${service.slug}`}
        className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary after:absolute after:inset-0 after:rounded-card"
      >
        استفسر عن الخدمة
        <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" aria-hidden />
      </Link>
    </article>
  );
}
