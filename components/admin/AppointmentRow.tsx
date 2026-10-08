import Link from "next/link";
import { Phone } from "lucide-react";
import StatusBadge from "../account/StatusBadge";
import { formatClock, formatPhone } from "./admin-format";
import NotSentBadge from "./NotSentBadge";
import type { AdminAppointment } from "@/lib/queries/types";

// One line in "today" and in lists: time, patient, service, clinic, status. The patient name opens the file.
export default function AppointmentRow({ appointment: a, patientHref, showClinic }: { appointment: AdminAppointment; patientHref: string; showClinic?: boolean }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4">
      <span className="w-16 shrink-0 text-sm font-medium">{formatClock(a.startsAt)}</span>
      <span className="min-w-0 flex-1">
        <Link href={patientHref} className="block truncate text-[15px] hover:text-primary hover:underline">
          {a.patient.name}
        </Link>
        <span className="block truncate text-xs text-muted-foreground">
          {a.serviceName}
          {showClinic && ` · ${a.clinicName.replace("عيادة ", "")}`}
        </span>
      </span>
      <StatusBadge status={a.status} />
      {!a.patientNotified && <NotSentBadge />}
      <a href={`tel:${a.patient.phone}`} className="text-muted-foreground hover:text-primary" aria-label={`اتصل بـ ${a.patient.name} ${formatPhone(a.patient.phone)}`}>
        <Phone className="size-4" strokeWidth={1.5} aria-hidden />
      </a>
    </li>
  );
}
