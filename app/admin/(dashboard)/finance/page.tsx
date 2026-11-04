import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import FinanceView from "@/components/admin/FinanceView";
import BillsPanel from "@/components/admin/BillsPanel";
import Cashbox from "@/components/admin/Cashbox";
import DebtorsList from "@/components/admin/DebtorsList";
import { clinicIdFromParam } from "@/components/admin/clinic-param";
import { getClinics } from "@/lib/queries";
import { hebronToday } from "@/lib/queries/time";
import { pageAccess } from "../access";
import { getBills, getCashbox, getDebtors, getExpenses, getFinance, getRecurringExpenses } from "@/lib/queries/admin";
import { ltrDate } from "@/lib/ltr-date";

/** "2026-10" ± n months. */
function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}

// ?month=YYYY-MM moves through the months (the money of that month, its fixed costs); today's cashbox and who
// still owes are always "now".
export default async function FinancePage({ searchParams }: PageProps<"/admin/finance">) {
  const denied = await pageAccess("finance");
  if (denied) return denied;
  const { clinic, month: monthParam } = await searchParams;
  const thisMonth = hebronToday().slice(0, 7);
  const month = typeof monthParam === "string" && /^\d{4}-\d{2}$/.test(monthParam) ? monthParam : thisMonth;
  const clinics = await getClinics();
  const clinicId = clinicIdFromParam(clinics, clinic);
  const [summary, expenses, cashbox, debtors, bills, recurring] = await Promise.all([
    getFinance({ clinicId, month }), getExpenses({ clinicId, month }), getCashbox({ clinicId }), getDebtors({ clinicId }),
    getBills({ clinicId, month }), getRecurringExpenses(),
  ]);
  const label = ltrDate(new Intl.DateTimeFormat("ar-PS-u-nu-latn", { month: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-15T12:00:00Z`)));
  const href = (m: string) => `/admin/finance?${new URLSearchParams({ ...(typeof clinic === "string" ? { clinic } : {}), ...(m === thisMonth ? {} : { month: m }) })}`;
  const shownClinics = clinicId ? clinics.filter((c) => c.id === clinicId) : clinics;

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-3xl">المالية</h1>
      <nav aria-label="الشهر" className="mb-6 mt-1 flex items-center gap-3 text-sm">
        <Link href={href(shiftMonth(month, -1))} className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary">
          <ChevronRight className="size-4" aria-hidden />
          الشهر الماضي
        </Link>
        <span className="font-medium">{label}</span>
        {month < thisMonth && (
          <Link href={href(shiftMonth(month, 1))} className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary">
            الشهر الجاي
            <ChevronLeft className="size-4" aria-hidden />
          </Link>
        )}
        {month !== thisMonth && <Link href={href(thisMonth)} className="text-xs text-primary hover:underline">رجوع لهالشهر</Link>}
      </nav>
      {month === thisMonth && (
        <div className="mb-8">
          <Cashbox data={cashbox} />
        </div>
      )}
      {/* key: a new month starts the lists fresh */}
      <FinanceView key={`f-${month}`} summary={summary} expenses={expenses} clinics={shownClinics} monthLabel={label} />
      <BillsPanel key={`b-${month}`} bills={bills} recurring={recurring} clinics={shownClinics} />
      {debtors.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-1 font-sans text-sm font-medium text-muted-foreground">المستحقات</h2>
          <p className="mb-4 text-xs text-muted-foreground">المرضى اللي عليهم مبالغ، مع رسالة تذكير لطيفة. بالأحمر: صار إله أكثر من شهر بدون دفع.</p>
          <DebtorsList debtors={debtors} now={Date.parse(`${hebronToday()}T12:00:00Z`)} />
        </section>
      )}
    </div>
  );
}
