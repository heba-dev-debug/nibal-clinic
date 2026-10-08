import AppointmentsCalendar from "@/components/admin/AppointmentsCalendar";
import { clinicIdFromParam } from "@/components/admin/clinic-param";
import { pageAccess } from "../access";
import { getClinics } from "@/lib/queries";
import { getAppointments } from "@/lib/queries/admin";
import { hebronToday } from "@/lib/queries/time";

export default async function CalendarPage({ searchParams }: PageProps<"/admin/calendar">) {
  const denied = await pageAccess("appointments");
  if (denied) return denied;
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
        patientHref={`/admin/patients/{id}${qs}`}
        showClinic={!clinicId}
      />
    </div>
  );
}
