import MessageList from "@/components/admin/MessageList";
import { clinicIdFromParam } from "@/components/admin/clinic-param";
// MOCK until A's getTomorrowReminders / markReminded (#94)
import { getClinics } from "@/lib/mocks/clinics";
import { getTomorrowReminders, reminderText } from "@/lib/mocks/admin-tools";

// Task 5.19: tomorrow's confirmed patients, each with a ready reminder. Free (D-26), cuts no-shows.
export default async function RemindersPreview({ searchParams }: PageProps<"/dev/admin-preview/reminders">) {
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
        <MessageList items={list.map((a) => ({ id: a.id, name: a.patient.name, phone: a.patient.phone, startsAt: a.startsAt, detail: a.clinicName.replace("عيادة ", ""), text: reminderText(a) }))} />
      )}
    </div>
  );
}
