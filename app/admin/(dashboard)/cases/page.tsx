import CasesScreen from "@/components/admin/CasesScreen";
import { pageAccess } from "../access";

// Task 5.23 (R-11, D-19).
export default async function CasesPage() {
  const denied = await pageAccess("settings");
  if (denied) return denied;
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-1 text-3xl">حالاتنا</h1>
      <p className="mb-6 text-sm text-muted-foreground">صور قبل وبعد بتطلع بصفحة «حالاتنا» بالموقع، وأول حالة بتطلع كعيّنة بالرئيسية. رتّبيهم بالأسهم.</p>
      <CasesScreen />
    </div>
  );
}
