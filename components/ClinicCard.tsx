import { CalendarDays, Clock, MapPin, Phone } from "lucide-react";
import { ButtonLink } from "./Button";
import { formatDays } from "./format";
import { BOOK_HREF } from "./site-links";
import type { Clinic } from "@/lib/mocks/types"; // MOCK until #80: then "@/lib/queries/types"

// One clinic location: where, which days, which hours, and a direct way to book there (R-1).
export default function ClinicCard({ clinic }: { clinic: Clinic }) {
  return (
    <article className="flex flex-col rounded-card border border-border/70 bg-card p-7">
      <h3 className="text-2xl">{clinic.name}</h3>
      <dl className="mt-5 flex flex-1 flex-col gap-3 text-sm text-muted-foreground">
        <div className="flex items-start gap-3">
          <dt><MapPin className="mt-1 size-4 text-primary" strokeWidth={1.5} aria-label="المكان" /></dt>
          <dd>
            {clinic.area}
            {clinic.address && <span className="block">{clinic.address}</span>}
          </dd>
        </div>
        <div className="flex items-start gap-3">
          <dt><CalendarDays className="mt-1 size-4 text-primary" strokeWidth={1.5} aria-label="الأيام" /></dt>
          <dd className="text-foreground">{formatDays(clinic.days)}</dd>
        </div>
        <div className="flex items-start gap-3">
          <dt><Clock className="mt-1 size-4 text-primary" strokeWidth={1.5} aria-label="الساعات" /></dt>
          <dd>{clinic.hoursText}</dd>
        </div>
        {clinic.phone && (
          <div className="flex items-start gap-3">
            <dt><Phone className="mt-1 size-4 text-primary" strokeWidth={1.5} aria-label="الهاتف" /></dt>
            <dd><a href={`tel:${clinic.phone}`} dir="ltr" className="hover:text-foreground">{clinic.phone}</a></dd>
          </div>
        )}
      </dl>
      <div className="mt-7 flex flex-wrap items-center gap-4">
        <ButtonLink href={`${BOOK_HREF}?clinic=${clinic.slug}`} arrow>
          احجز بهذه العيادة
        </ButtonLink>
        {clinic.mapUrl && (
          <a href={clinic.mapUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline-offset-4 hover:underline">
            الموقع على الخريطة
          </a>
        )}
      </div>
    </article>
  );
}
