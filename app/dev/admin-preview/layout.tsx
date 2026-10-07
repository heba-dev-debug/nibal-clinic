import { Suspense } from "react";
import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";
import { PREVIEW_BASE } from "./base";
// MOCK: the real dashboard is app/admin (A), with the same components and real data + permissions (D-27).
import { getClinics } from "@/lib/mocks/clinics";
import { getRequests, mockPatients } from "@/lib/mocks/admin";
import { getServices } from "@/lib/mocks/services";

export const metadata: Metadata = { title: "معاينة لوحة التحكم", robots: { index: false } };


// B's preview of the dashboard UI on mocks (FRONTEND.md, weeks 5-8). Not linked from the site.
export default async function AdminPreviewLayout({ children }: LayoutProps<"/dev/admin-preview">) {
  const [clinics, requests, services] = await Promise.all([getClinics(), getRequests(), getServices()]);
  return (
    <Suspense>
      <AdminShell
        base={PREVIEW_BASE}
        clinics={clinics}
        userName="الدكتورة نبال محاسنة"
        newRequests={requests.filter((r) => r.status === "requested").length}
        patients={mockPatients}
        services={services}
      >
        {children}
      </AdminShell>
    </Suspense>
  );
}
