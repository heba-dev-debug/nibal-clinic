import type { Metadata } from "next";
import AuthPage from "@/components/account/AuthPage";
import { getSettings } from "@/lib/mocks/settings"; // MOCK until #25: then "@/lib/queries"

export const metadata: Metadata = { title: "نسيت كلمة السر؟ | نبال محاسنة", robots: { index: false } };

export default async function ResetPasswordPage() {
  const settings = await getSettings();
  return (
    <AuthPage
      mode="reset"
      title="نسيت كلمة السر؟"
      lead="اكتب رقم موبايلك أو بريدك الإلكتروني، ونرسل لك رابطًا لكلمة سر جديدة."
      whatsapp={settings.whatsapp}
    />
  );
}
