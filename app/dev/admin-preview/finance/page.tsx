import FinanceView from "@/components/admin/FinanceView";
import { clinicIdFromParam } from "@/components/admin/clinic-param";
// MOCK until A's lib/queries/admin (permission "finance", D-27)
import { getClinics } from "@/lib/mocks/clinics";
import { getExpenses, getFinance } from "@/lib/mocks/admin";

export default async function FinancePreview({ searchParams }: PageProps<"/dev/admin-preview/finance">) {
  const { clinic } = await searchParams;
  const clinics = await getClinics();
  const clinicId = clinicIdFromParam(clinics, clinic);
  const [summary, expenses] = await Promise.all([getFinance({ clinicId }), getExpenses({ clinicId })]);
  const month = new Intl.DateTimeFormat("ar-PS-u-nu-latn", { month: "long", year: "numeric", timeZone: "Asia/Hebron" }).format(new Date());

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-3xl">المالية</h1>
      <p className="mb-6 text-sm text-muted-foreground">{month}</p>
      <FinanceView summary={summary} expenses={expenses} clinics={clinicId ? clinics.filter((c) => c.id === clinicId) : clinics} />
    </div>
  );
}
