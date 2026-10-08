import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import StaffLoginForm from "@/components/admin/StaffLoginForm";
import { getStaff } from "@/lib/auth/staff";

export const metadata: Metadata = { title: "دخول لوحة التحكم", robots: { index: false } };

/** Only a path on this site, so a crafted link can't send the doctor elsewhere after logging in. */
function safeNext(next: string | string[] | undefined): string {
  return typeof next === "string" && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin";
}

// The doctor's and staff's login (task 5.1, D-27). Signed-in staff go straight to the dashboard.
export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { next, denied } = await searchParams;
  const target = safeNext(next);
  if (await getStaff()) redirect(target);

  return (
    <main className="flex flex-1 items-center justify-center bg-secondary px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src="/brand/logo-mark.svg" alt="" width={72} height={72} priority />
          <h1 className="mt-4 text-3xl">لوحة التحكم</h1>
          <p className="mt-1 text-sm text-muted-foreground">الدكتورة نبال محاسنة · للدكتورة وطاقم العيادة</p>
        </div>
        {denied && (
          <p role="alert" className="mb-4 rounded-card border border-destructive/30 bg-card p-4 text-sm text-destructive">
            هذا الحساب ما إله صلاحية على لوحة التحكم. ادخلي بحساب العيادة، أو اطلبي الصلاحية من الدكتورة نبال.
          </p>
        )}
        <div className="rounded-card border border-border/70 bg-card p-6 sm:p-8">
          <StaffLoginForm next={target} live />
        </div>
      </div>
    </main>
  );
}
