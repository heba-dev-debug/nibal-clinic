import AppointmentsCalendar from "@/components/admin/AppointmentsCalendar";
import { clinicIdFromParam } from "@/components/admin/clinic-param";
import { PREVIEW_BASE } from "../base";
// MOCK until A's lib/queries/admin
import { getClinics } from "@/lib/mocks/clinics";
import { getAppointments } from "@/lib/mocks/admin";
import { hebronToday } from "@/lib/mocks/booking";

export default async function CalendarPreview({ searchParams }: PageProps<"/dev/admin-preview/calendar">) {
  const { clinic } = await searchParams;
  const clinics = await getClinics();
  const clinicId = clinicIdFromParam(clinics, clinic);
  const qs = typeof clinic === "string" ? `?clinic=${clinic}` : "";
  const appointments = await getAppointments({ clinicId });

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-6 text-3xl">التقويم</h1>
      <AppointmentsCalendar
        appointments={appointments}
        today={hebronToday()}
        patientHref={`${PREVIEW_BASE}/patients/{id}${qs}`}
        showClinic={!clinicId}
      />
    </div>
  );
}
