import FinanceView from "@/components/admin/FinanceView";
import Cashbox from "@/components/admin/Cashbox";
import BillsPanel from "@/components/admin/BillsPanel";
import DebtorsList from "@/components/admin/DebtorsList";
import { clinicIdFromParam } from "@/components/admin/clinic-param";
// MOCK until A's lib/queries/admin (permission "finance", D-27)
import { getClinics } from "@/lib/mocks/clinics";
import { getExpenses, getFinance } from "@/lib/mocks/admin";
import { getCashbox, getDebtors } from "@/lib/mocks/admin-tools";
import { hebronToday } from "@/lib/mocks/dates";
import type { Bill, RecurringExpense } from "@/lib/queries/types";

export default async function FinancePreview({ searchParams }: PageProps<"/dev/admin-preview/finance">) {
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
      <BillsPanel bills={sampleBills(clinics)} recurring={sampleRecurring(clinics)} clinics={clinics} />
      {debtors.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-1 font-sans text-sm font-medium text-muted-foreground">المستحقات</h2>
          <p className="mb-4 text-xs text-muted-foreground">المرضى اللي عليهم مبالغ، مع رسالة تذكير لطيفة.</p>
          <DebtorsList debtors={debtors.map((p, n) => ({ ...p, owedSince: n === 0 ? "2026-08-20" : null, remindedAt: null, lastPaidAt: null }))} now={Date.parse(`${hebronToday()}T12:00:00Z`)} />
        </section>
      )}
    </div>
  );
}

// Sample fixed costs for the preview: one paid, one late, one waiting.
function sampleBills(clinics: { id: string; name: string }[]): Bill[] {
  const m = hebronToday().slice(0, 7);
  const [a, b] = [clinics[0], clinics[1] ?? clinics[0]];
  return [
    { id: "b1", clinicId: a.id, clinicName: a.name, title: "إيجار عيادة دير أبو ضعيف", category: "إيجار", amount: 1200, dueDate: `${m}-01`, state: "paid", expenseId: "e1" },
    { id: "b2", clinicId: b.id, clinicName: b.name, title: "إيجار عيادة المغيّر", category: "إيجار", amount: 900, dueDate: `${m}-05`, state: "late", expenseId: null },
    { id: "b3", clinicId: a.id, clinicName: a.name, title: "كهربا ونت", category: "فواتير", amount: 250, dueDate: `${m}-28`, state: "waiting", expenseId: null },
  ];
}
function sampleRecurring(clinics: { id: string; name: string }[]): RecurringExpense[] {
  return sampleBills(clinics).map((b, i) => ({ id: `r${i}`, clinicId: b.clinicId, clinicName: b.clinicName, title: b.title, category: b.category, amount: b.amount, dueDay: Number(b.dueDate.slice(8)), active: true }));
}
