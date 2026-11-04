import Link from "next/link";
import { BellRing, CalendarCheck, CalendarDays, Inbox, Users, Wallet } from "lucide-react";
import StatCard from "@/components/admin/StatCard";
import TodayBoard from "@/components/admin/TodayBoard";
import RequestCard from "@/components/admin/RequestCard";
import { clinicIdFromParam } from "@/components/admin/clinic-param";
import { formatDay, formatMoney } from "@/components/admin/admin-format";
import { can, getStaff } from "@/lib/auth/staff";
import { pageAccess } from "./access";
import { getClinics } from "@/lib/queries";
import { getBills, getDashboard, getRequests, getTomorrowReminders } from "@/lib/queries/admin";

const BASE = "/admin";

// Task 5.2: what the doctor needs first thing: today, new requests, and the numbers (R-6).
export default async function AdminHome({ searchParams }: PageProps<"/admin">) {
  const denied = await pageAccess("appointments");
  if (denied) return denied;
  const [{ clinic }, staff] = await Promise.all([searchParams, getStaff()]);
  const clinics = await getClinics();
  const clinicId = clinicIdFromParam(clinics, clinic);
  const qs = typeof clinic === "string" ? `?clinic=${clinic}` : "";
  const [stats, requests, tomorrow, bills] = await Promise.all([
    getDashboard({ clinicId }), getRequests({ clinicId }), getTomorrowReminders({ clinicId }),
    can(staff, "finance") ? getBills({ clinicId }) : Promise.resolve([]),
  ]);
  const unpaid = bills.filter((b) => b.state !== "paid");
  const late = unpaid.filter((b) => b.state === "late");
  const open = requests.filter((r) => r.status === "requested");
  const patientHref = (id: string) => `${BASE}/patients/${id}${qs}`;

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-sm text-muted-foreground">{formatDay(new Date().toISOString())}</p>
      <h1 className="mb-6 text-3xl">أهلًا، {staff?.name}</h1>

      {unpaid.length > 0 && (
        <Link
          href={`${BASE}/finance${qs}`}
          className={`mb-6 flex items-center gap-3 rounded-card border px-5 py-4 text-sm ${late.length ? "border-destructive/30 bg-destructive/5 text-destructive" : "border-accent/40 bg-accent/10"}`}
        >
          <Wallet className="size-5 shrink-0" strokeWidth={1.5} aria-hidden />
          <span>
            {late.length ? `${late.length} مصاريف ثابتة متأخرة` : `${unpaid.length} مصاريف ثابتة بانتظار الدفع هالشهر`}
            <span className="block text-xs opacity-80">{unpaid.map((b) => b.title).join("، ")}</span>
          </span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="مواعيد اليوم" value={stats.today.length} icon={CalendarDays} href={`${BASE}/calendar${qs}`} />
        <StatCard label="طلبات جديدة" value={stats.newRequests} icon={Inbox} href={`${BASE}/requests${qs}`} highlight={stats.newRequests > 0} />
        <StatCard label="مواعيد قادمة" value={stats.upcomingCount} icon={CalendarCheck} />
        <StatCard label="المرضى" value={stats.patientsCount} icon={Users} href={`${BASE}/patients${qs}`} />
        {stats.dueTotal !== null && <StatCard label="مستحق على المرضى" value={formatMoney(stats.dueTotal)} icon={Wallet} href={`${BASE}/finance${qs}`} />}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <section>
          <h2 className="mb-3 font-sans text-sm font-medium text-muted-foreground">يومي</h2>
          <TodayBoard appointments={stats.today} patientHref={`${BASE}/patients/{id}${qs}`} showClinic={!clinicId} />
          {tomorrow.some((t) => !t.reminded) && (
            <Link href={`${BASE}/reminders${qs}`} className="mt-4 flex items-center justify-between gap-3 rounded-card border border-border/70 bg-card px-5 py-4 text-sm hover:border-primary/40">
              <span className="flex items-center gap-2">
                <BellRing className="size-4 text-primary" strokeWidth={1.5} aria-hidden />
                ذكّري مرضى بكرة ({tomorrow.filter((t) => !t.reminded).length})
              </span>
              <span className="text-primary">←</span>
            </Link>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-sans text-sm font-medium text-muted-foreground">طلبات بانتظار ردّك</h2>
            {open.length > 2 && (
              <Link href={`${BASE}/requests${qs}`} className="text-xs text-primary hover:underline">
                كل الطلبات ({open.length})
              </Link>
            )}
          </div>
          {open.length === 0 ? (
            <p className="rounded-card border border-border/70 bg-card p-6 text-sm text-muted-foreground">لا توجد طلبات جديدة.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {open.slice(0, 2).map((r) => (
                <RequestCard key={r.id} request={r} patientHref={patientHref(r.patient.id)} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
