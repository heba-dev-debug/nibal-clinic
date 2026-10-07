import type { Metadata } from "next";
import Image from "next/image";
import StaffLoginForm from "@/components/admin/StaffLoginForm";

export const metadata: Metadata = { title: "دخول لوحة التحكم", robots: { index: false } };

// Preview of /admin/login (task 5.1). Any input opens the dashboard preview; nothing is checked or sent.
export default function DoctorLoginPreview() {
  return (
    <main className="flex flex-1 items-center justify-center bg-secondary px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src="/brand/logo-mark.svg" alt="" width={72} height={72} priority />
          <h1 className="mt-4 text-3xl">لوحة التحكم</h1>
          <p className="mt-1 text-sm text-muted-foreground">نبال محاسنة · للدكتورة وطاقم العيادة</p>
        </div>
        <div className="rounded-card border border-border/70 bg-card p-6 sm:p-8">
          <StaffLoginForm next="/dev/admin-preview" />
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">معاينة: أي قيم بتفتح اللوحة التجريبية. الدخول الحقيقي بيجهز مع الحسابات (5.1).</p>
      </div>
    </main>
  );
}
