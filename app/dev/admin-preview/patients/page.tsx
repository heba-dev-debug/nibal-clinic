import PatientsTable from "@/components/admin/PatientsTable";
import { clinicIdFromParam } from "@/components/admin/clinic-param";
import { PREVIEW_BASE } from "../base";
// MOCK until A's lib/queries/admin
import { getClinics } from "@/lib/mocks/clinics";
import { getPatients } from "@/lib/mocks/admin";

export default async function PatientsPreview({ searchParams }: PageProps<"/dev/admin-preview/patients">) {
  const { clinic } = await searchParams;
  const clinics = await getClinics();
  const qs = typeof clinic === "string" ? `?clinic=${clinic}` : "";
  const patients = await getPatients({ clinicId: clinicIdFromParam(clinics, clinic) });

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-6 text-3xl">المرضى</h1>
      <PatientsTable patients={patients} patientHref={`${PREVIEW_BASE}/patients/{id}${qs}`} />
    </div>
  );
}
