import FinanceView from "@/components/admin/FinanceView";
import Cashbox from "@/components/admin/Cashbox";
import MessageList from "@/components/admin/MessageList";
import { formatMoney } from "@/components/admin/admin-format";
import { clinicIdFromParam } from "@/components/admin/clinic-param";
import { getClinics } from "@/lib/queries";
import { debtText } from "@/lib/messages";
import { pageAccess } from "../access";
import { getCashbox, getDebtors, getExpenses, getFinance } from "@/lib/queries/admin";

export default async function FinancePage({ searchParams }: PageProps<"/admin/finance">) {
  const denied = await pageAccess("finance");
  if (denied) return denied;
  const { clinic } = await searchParams;
  const clinics = await getClinics();
  const clinicId = clinicIdFromParam(clinics, clinic);
  const [summary, expenses, cashbox, debtors] = await Promise.all([getFinance({ clinicId }), getExpenses({ clinicId }), getCashbox({ clinicId }), getDebtors({ clinicId })]);
  const month = new Intl.DateTimeFormat("ar-PS-u-nu-latn", { month: "long", year: "numeric", timeZone: "Asia/Hebron" }).format(new Date());

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-3xl">المالية</h1>
      <p className="mb-6 text-sm text-muted-foreground">{month}</p>
      <div className="mb-8">
        <Cashbox data={cashbox} />
      </div>
      <FinanceView summary={summary} expenses={expenses} clinics={clinicId ? clinics.filter((c) => c.id === clinicId) : clinics} />
      {debtors.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-1 font-sans text-sm font-medium text-muted-foreground">المستحقات</h2>
          <p className="mb-4 text-xs text-muted-foreground">المرضى اللي عليهم مبالغ، مع رسالة تذكير لطيفة.</p>
          <MessageList items={debtors.map((p) => ({ id: p.id, name: p.name, phone: p.phone, detail: `متبقي ${formatMoney(p.balance ?? 0)}`, text: debtText(p) }))} />
        </section>
      )}
    </div>
  );
}
