import type { Metadata } from "next";
import AuthPage from "@/components/account/AuthPage";
import { getSettings } from "@/lib/queries";

export const metadata: Metadata = { title: "نسيت كلمة السر؟ | نبال محاسنة", robots: { index: false } };

// ?expired=1: /auth/callback sends an old or already used email link back here.
export default async function ResetPasswordPage({ searchParams }: PageProps<"/account/reset-password">) {
  const [settings, { expired }] = await Promise.all([getSettings(), searchParams]);
  return (
    <AuthPage
      mode="reset"
      title="نسيت كلمة السر؟"
      lead="اكتب رقم موبايلك أو بريدك الإلكتروني، ونرسل لك رابطًا لكلمة سر جديدة."
      whatsapp={settings.whatsapp}
      notice={expired ? "الرابط انتهى أو انستعمل قبل. اطلب رابطًا جديدًا." : undefined}
    />
  );
}
