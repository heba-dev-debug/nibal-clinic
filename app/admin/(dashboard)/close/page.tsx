import CloseTimeFlow from "@/components/admin/CloseTimeFlow";
import { getClinics } from "@/lib/queries";
import { hebronToday } from "@/lib/queries/time";
import { saveAnnouncement } from "@/lib/actions/admin/content";
import { pageAccess } from "../access";

// Task 5.17 (D-29): closing a day or some hours needs `settings` (closeTime checks it again).
export default async function ClosePage() {
  const denied = await pageAccess("settings");
  if (denied) return denied;
  const clinics = await getClinics();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-3xl">إغلاق يوم أو وقت</h1>
      <p className="mb-6 text-sm text-muted-foreground">إجازة، ظرف طارئ، أو مشوار. بهالفترة ما بتطلع أوقات للحجز، والمرضى اللي عندهم مواعيد بتبلّغيهم من هون.</p>
      <CloseTimeFlow clinics={clinics} today={hebronToday()} saveAnnouncement={saveAnnouncement} />
    </div>
  );
}
