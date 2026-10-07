import SettingsTabs from "@/components/admin/SettingsTabs";
import ServicesEditor from "@/components/admin/ServicesEditor";
import ClinicsEditor from "@/components/admin/ClinicsEditor";
import StaffEditor from "@/components/admin/StaffEditor";
import BookingSettings from "@/components/admin/BookingSettings";
// MOCK until A's lib/queries/admin (permission "settings"; staff is owner only, D-27)
import { getClinics } from "@/lib/mocks/clinics";
import { getServices } from "@/lib/mocks/services";
import { getStaffMembers } from "@/lib/mocks/admin";

// Tasks 5.5, 5.7, 5.10, 5.14.
export default async function SettingsPreview() {
  const [clinics, services, staff] = await Promise.all([getClinics(), getServices(), getStaffMembers()]);
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-6 text-3xl">الإعدادات</h1>
      <SettingsTabs
        tabs={[
          { key: "services", label: "الخدمات والأسعار", content: <ServicesEditor services={services} clinics={clinics} /> },
          { key: "clinics", label: "العيادات والدوام", content: <ClinicsEditor clinics={clinics} /> },
          { key: "booking", label: "قواعد الحجز", content: <BookingSettings initial={{ minNoticeHours: 2, maxDaysAhead: 30, proposalHoldHours: 24, cancelBeforeHours: 24 }} /> },
          { key: "staff", label: "الموظفين والصلاحيات", content: <StaffEditor staff={staff} /> },
        ]}
      />
    </div>
  );
}
