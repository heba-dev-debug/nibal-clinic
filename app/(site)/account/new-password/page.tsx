import type { Metadata } from "next";
import AuthPage from "@/components/account/AuthPage";
import { getSettings } from "@/lib/queries";
import { titled } from "@/lib/brand";

export const metadata: Metadata = { title: titled("كلمة سر جديدة"), robots: { index: false } };

// Task 4.1 (D-35): the link in the "forgot password" email lands here, through /auth/callback (already signed in).
export default async function NewPasswordPage() {
  const settings = await getSettings();
  return (
    <AuthPage
      mode="new-password"
      title="كلمة سر جديدة"
      lead="اختر كلمة سر جديدة لحسابك (8 أحرف على الأقل)."
      whatsapp={settings.whatsapp}
    />
  );
}
