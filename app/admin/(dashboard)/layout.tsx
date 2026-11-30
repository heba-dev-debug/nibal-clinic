import { Suspense } from "react";
import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";
import { AdminActionsProvider } from "@/components/admin/AdminActions";
import { liveAdminActions } from "@/components/admin/admin-actions-live";
import LiveRefresh from "@/components/admin/LiveRefresh";
import AppBadge from "@/components/admin/AppBadge";
import { can } from "@/lib/auth/staff";
import { getClinics, getServices } from "@/lib/queries";
import { getPatients, getRequests } from "@/lib/queries/admin";
import { staffOrLogin } from "./access";
import { BRAND } from "@/lib/brand";

// The doctor's "app" on her home screen opens on the dashboard, with its own name (iPhone needs this for notifications).
export const metadata: Metadata = {
  title: `لوحة التحكم | ${BRAND.doctor}`,
  robots: { index: false },
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "لوحة العيادة", statusBarStyle: "default" },
};

// The real dashboard (task 5.1): staff only (D-27), the same components as /dev/admin-preview, real data, and every
// button saves for real (liveAdminActions). middleware.ts already sent visitors without a session to the login.
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const staff = await staffOrLogin();
  const [clinics, services, requests, patients] = await Promise.all([
    getClinics(),
    getServices(),
    can(staff, "appointments") ? getRequests() : Promise.resolve([]),
    can(staff, "patients") ? getPatients() : Promise.resolve([]),
  ]);
  return (
    <AdminActionsProvider actions={liveAdminActions}>
      {can(staff, "appointments") && <LiveRefresh />}
      {can(staff, "appointments") && <AppBadge count={requests.filter((r) => r.status === "requested").length} />}
      <Suspense>
        <AdminShell
          base="/admin"
          clinics={clinics}
          userName={staff.name}
          newRequests={requests.filter((r) => r.status === "requested").length}
          patients={patients.map((p) => ({ id: p.id, name: p.name, phone: p.phone }))}
          services={services}
          permissions={staff.permissions}
          logoutHref="/admin/logout"
        >
          {children}
        </AdminShell>
      </Suspense>
    </AdminActionsProvider>
  );
}
