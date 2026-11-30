import type { Metadata } from "next";
import AuthPage from "@/components/account/AuthPage";
import DemoLocked from "@/components/account/DemoLocked";
import { DEMO_MODE } from "@/lib/demo";
import { getSettings } from "@/lib/queries";
import { titled } from "@/lib/brand";

export const metadata: Metadata = { title: titled("نسيت كلمة السر؟"), robots: { index: false } };

// ?expired=1: /auth/callback sends an old or already used email link back here.
export default async function ResetPasswordPage({ searchParams }: PageProps<"/account/reset-password">) {
  const [settings, { expired }] = await Promise.all([getSettings(), searchParams]);
  if (DEMO_MODE) return <DemoLocked />;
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
