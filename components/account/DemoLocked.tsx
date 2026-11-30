import Link from "next/link";
import { DEMO_LOCKED } from "@/lib/demo";

// "نسيت كلمة السر" and "كلمة سر جديدة" on the demo copy: closed, with a way back.
export default function DemoLocked() {
  return (
    <section className="page-container py-16">
      <div className="mx-auto max-w-md rounded-card border border-border bg-card p-8 text-center">
        <h1 className="text-2xl">نسخة تجريبية</h1>
        <p className="mt-3 text-sm text-muted-foreground">{DEMO_LOCKED}</p>
        <Link href="/account/login" className="mt-6 inline-block text-sm text-primary hover:underline">الرجوع لتسجيل الدخول</Link>
      </div>
    </section>
  );
}
