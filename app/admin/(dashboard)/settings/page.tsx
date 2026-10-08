import SettingsScreen from "@/components/admin/SettingsScreen";
import { pageAccess } from "../access";

// Tasks 5.5, 5.7, 5.10, 5.15, 5.20. The staff tab comes with its own task (5.14).
export default async function SettingsPage() {
  const denied = await pageAccess("settings");
  if (denied) return denied;
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-6 text-3xl">الإعدادات</h1>
      <SettingsScreen />
    </div>
  );
}
