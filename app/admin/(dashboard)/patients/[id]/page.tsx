import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import PatientFileView from "@/components/admin/PatientFileView";
import DeletePatientButton from "@/components/admin/DeletePatientButton";
import { pageAccess, staffOrLogin } from "../../access";
import { getPatientFile } from "@/lib/queries/admin";
import { getServices } from "@/lib/queries";

export default async function PatientFilePage({ params, searchParams }: PageProps<"/admin/patients/[id]">) {
  const denied = await pageAccess("patients");
  if (denied) return denied;
  const [{ id }, { clinic }] = await Promise.all([params, searchParams]);
  const [file, services, staff] = await Promise.all([getPatientFile(id), getServices(), staffOrLogin()]);
  if (!file) notFound();
  const qs = typeof clinic === "string" ? `?clinic=${clinic}` : "";

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/admin/patients${qs}`} className="mb-4 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
        <ChevronRight className="size-3.5" aria-hidden />
        المرضى
      </Link>
      <PatientFileView file={file} services={services.map((s) => ({ id: s.id, name: s.name.ar }))} />
      {staff.role === "owner" && (
        <div className="mt-12 border-t border-border pt-6">
          <DeletePatientButton id={id} name={file.patient.name} backHref={`/admin/patients${qs}`} />
        </div>
      )}
    </div>
  );
}
