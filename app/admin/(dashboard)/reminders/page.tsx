import RemindersList from "@/components/admin/RemindersList";
import { clinicIdFromParam } from "@/components/admin/clinic-param";
import { getClinics } from "@/lib/queries";
import { reminderText } from "@/lib/messages";
import { pageAccess } from "../access";
import { getTomorrowReminders } from "@/lib/queries/admin";

// Task 5.19: tomorrow's confirmed patients, each with a ready reminder. Free (D-26), cuts no-shows.
export default async function RemindersPage({ searchParams }: PageProps<"/admin/reminders">) {
  const denied = await pageAccess("appointments");
  if (denied) return denied;
  const { clinic } = await searchParams;
  const clinics = await getClinics();
  const list = await getTomorrowReminders({ clinicId: clinicIdFromParam(clinics, clinic) });

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-3xl">تذكير مواعيد بكرة</h1>
      <p className="mb-6 text-sm text-muted-foreground">كبسة على «أرسل» بتفتح واتساب والرسالة جاهزة.</p>
      {list.length === 0 ? (
        <p className="rounded-card border border-border/70 bg-card p-6 text-sm text-muted-foreground">ما في مواعيد مؤكدة بكرة.</p>
      ) : (
        <RemindersList items={list.map((a) => ({ id: a.id, name: a.patient.name, phone: a.patient.phone, startsAt: a.startsAt, detail: a.clinicName.replace("عيادة ", ""), text: reminderText(a), sent: a.reminded }))} />
      )}
    </div>
  );
}
