import type { Metadata } from "next";
import AuthPage from "@/components/account/AuthPage";
import { getSettings } from "@/lib/mocks/settings"; // MOCK until #25: then "@/lib/queries"

export const metadata: Metadata = { title: "تسجيل الدخول | نبال محاسنة", robots: { index: false } };

export default async function LoginPage() {
  const settings = await getSettings();
  return (
    <AuthPage
      mode="login"
      title="تسجيل الدخول"
      lead="تابع مواعيدك وطلباتك في مكان واحد. الحجز نفسه لا يحتاج حسابًا."
      whatsapp={settings.whatsapp}
    />
  );
}
