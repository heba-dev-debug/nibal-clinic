import PatientsTable from "@/components/admin/PatientsTable";
import { clinicIdFromParam } from "@/components/admin/clinic-param";
import { pageAccess } from "../access";
import { getClinics } from "@/lib/queries";
import { getPatients } from "@/lib/queries/admin";

export default async function PatientsPage({ searchParams }: PageProps<"/admin/patients">) {
  const denied = await pageAccess("patients");
  if (denied) return denied;
  const { clinic } = await searchParams;
  const clinics = await getClinics();
  const qs = typeof clinic === "string" ? `?clinic=${clinic}` : "";
  const patients = await getPatients({ clinicId: clinicIdFromParam(clinics, clinic) });

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-6 text-3xl">المرضى</h1>
      <PatientsTable patients={patients} patientHref={`/admin/patients/{id}${qs}`} />
    </div>
  );
}
