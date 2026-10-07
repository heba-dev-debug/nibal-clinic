import RequestCard from "@/components/admin/RequestCard";
import { clinicIdFromParam } from "@/components/admin/clinic-param";
import { PREVIEW_BASE } from "../base";
// MOCK until A's lib/queries/admin
import { getClinics } from "@/lib/mocks/clinics";
import { getRequests } from "@/lib/mocks/admin";

// Task 5.3: every request waiting for the doctor, oldest appointment first; proposals waiting for patients below.
export default async function RequestsPreview({ searchParams }: PageProps<"/dev/admin-preview/requests">) {
  const { clinic } = await searchParams;
  const clinics = await getClinics();
  const qs = typeof clinic === "string" ? `?clinic=${clinic}` : "";
  const requests = (await getRequests({ clinicId: clinicIdFromParam(clinics, clinic) })).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const open = requests.filter((r) => r.status === "requested");
  const waiting = requests.filter((r) => r.status === "proposed");
  const href = (id: string) => `${PREVIEW_BASE}/patients/${id}${qs}`;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-3xl">طلبات الحجز</h1>
      <p className="mb-6 text-sm text-muted-foreground">اقبلي الطلب، أو اقترحي وقتًا آخر، أو ارفضيه. وبعدها أرسلي الرسالة الجاهزة للمريض.</p>

      {open.length === 0 ? (
        <p className="rounded-card border border-border/70 bg-card p-6 text-sm text-muted-foreground">لا توجد طلبات جديدة.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {open.map((r) => (
            <RequestCard key={r.id} request={r} patientHref={href(r.patient.id)} />
          ))}
        </div>
      )}

      {waiting.length > 0 && (
        <>
          <h2 className="mt-10 mb-3 font-sans text-sm font-medium text-muted-foreground">بانتظار رد المريض</h2>
          <div className="flex flex-col gap-4">
            {waiting.map((r) => (
              <RequestCard key={r.id} request={r} patientHref={href(r.patient.id)} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
