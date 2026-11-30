import type { Metadata } from "next";
import AuthPage from "@/components/account/AuthPage";
import { getSettings } from "@/lib/queries";
import { titled } from "@/lib/brand";

export const metadata: Metadata = { title: titled("تسجيل الدخول"), robots: { index: false } };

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
