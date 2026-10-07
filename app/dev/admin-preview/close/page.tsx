import CloseTimeFlow from "@/components/admin/CloseTimeFlow";
import { getClinics } from "@/lib/mocks/clinics";
import { hebronToday } from "@/lib/mocks/dates";
import { saveAnnouncementAction } from "../actions";

export default async function ClosePreview() {
  const clinics = await getClinics();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-3xl">إغلاق يوم أو وقت</h1>
      <p className="mb-6 text-sm text-muted-foreground">إجازة، ظرف طارئ، أو مشوار. بهالفترة ما بتطلع أوقات للحجز، والمرضى اللي عندهم مواعيد بتبلّغيهم من هون.</p>
      <CloseTimeFlow clinics={clinics} today={hebronToday()} saveAnnouncement={saveAnnouncementAction} />
    </div>
  );
}
