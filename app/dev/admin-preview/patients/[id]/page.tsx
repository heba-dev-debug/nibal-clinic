import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import PatientFileView from "@/components/admin/PatientFileView";
import { PREVIEW_BASE } from "../../base";
// MOCK until A's lib/queries/admin (getPatientFile logs medical access, D-13)
import { getPatientFile } from "@/lib/mocks/admin";
import { getServices } from "@/lib/mocks/services";

export default async function PatientFilePreview({ params, searchParams }: PageProps<"/dev/admin-preview/patients/[id]">) {
  const [{ id }, { clinic }] = await Promise.all([params, searchParams]);
  const [file, services] = await Promise.all([getPatientFile(id), getServices()]);
  if (!file) notFound();
  const qs = typeof clinic === "string" ? `?clinic=${clinic}` : "";

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`${PREVIEW_BASE}/patients${qs}`} className="mb-4 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
        <ChevronRight className="size-3.5" aria-hidden />
        المرضى
      </Link>
      <PatientFileView file={file} services={services.map((s) => ({ id: s.id, name: s.name.ar }))} />
    </div>
  );
}
