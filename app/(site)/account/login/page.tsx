import type { Metadata } from "next";
import AuthPage from "@/components/account/AuthPage";
import { redirect } from "next/navigation";
import { getSettings, getViewer } from "@/lib/queries";

export const metadata: Metadata = { title: "تسجيل الدخول | نبال محاسنة", robots: { index: false } };

// The one login (patients and the doctor). ?denied=1: a patient's account tried the dashboard.
export default async function LoginPage({ searchParams }: PageProps<"/account/login">) {
  const [settings, { denied, next }, viewer] = await Promise.all([getSettings(), searchParams, getViewer()]);
  // already signed in: straight on (the doctor to the dashboard, a patient to their appointments)
  if (viewer.kind === "staff") redirect(typeof next === "string" && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
  if (viewer.kind === "patient" && !denied) redirect("/account");
  return (
    <AuthPage
      mode="login"
      title="تسجيل الدخول"
      lead="تابع مواعيدك وطلباتك في مكان واحد. الحجز نفسه لا يحتاج حسابًا."
      whatsapp={settings.whatsapp}
      notice={denied ? "هذا الحساب ما إله صلاحية على لوحة التحكم. ادخل بحساب العيادة." : undefined}
    />
  );
}
