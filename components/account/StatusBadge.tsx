import { APPOINTMENT_STATUS_LABEL, type AppointmentStatus } from "@/lib/mocks/types"; // MOCK until #25: then "@/lib/queries/types"

// Small colored dot + label (brand/README.md: status colors are dots, never big fills).
const DOT: Record<AppointmentStatus, string> = {
  requested: "bg-status-pending",
  proposed: "bg-status-pending",
  confirmed: "bg-status-confirmed",
  arrived: "bg-status-confirmed",
  completed: "bg-status-completed",
  no_show: "bg-status-cancelled",
  rejected: "bg-status-cancelled",
  cancelled: "bg-status-cancelled",
};

export default function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs">
      <span className={`size-2 rounded-full ${DOT[status]}`} aria-hidden />
      {APPOINTMENT_STATUS_LABEL[status]}
    </span>
  );
}
