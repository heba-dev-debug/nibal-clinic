import type { Metadata } from "next";
import AuthPage from "@/components/account/AuthPage";
import { getSettings } from "@/lib/queries";
import { titled } from "@/lib/brand";

export const metadata: Metadata = { title: titled("حساب جديد"), robots: { index: false } };

export default async function RegisterPage() {
  const settings = await getSettings();
  return (
    <AuthPage
      mode="register"
      title="حساب جديد"
      lead="الحساب اختياري: يساعدك على متابعة مواعيدك والرد على الأوقات المقترحة."
      whatsapp={settings.whatsapp}
    />
  );
}
