import SettingsTabs from "@/components/admin/SettingsTabs";
import ServicesEditor from "@/components/admin/ServicesEditor";
import ClinicsEditor from "@/components/admin/ClinicsEditor";
import StaffEditor from "@/components/admin/StaffEditor";
import BookingSettings from "@/components/admin/BookingSettings";
import DoctorsEditor from "@/components/admin/DoctorsEditor";
import DoctorInfoEditor from "@/components/admin/DoctorInfoEditor";
import SiteContentEditor from "@/components/admin/SiteContentEditor";
// MOCK until A's lib/queries/admin (permission "settings"; staff is owner only, D-27)
import { getClinics } from "@/lib/mocks/clinics";
import { getServices } from "@/lib/mocks/services";
import { getStaffMembers } from "@/lib/mocks/admin";
import { getAnnouncement, getDoctorSessions, getSiteContent, visitingDoctors } from "@/lib/mocks/admin-tools";
import { SERVICE_DOCTOR, mockDoctors } from "@/lib/mocks/doctors";
import { hebronToday } from "@/lib/mocks/dates";
import { saveAnnouncementAction, saveSiteContentAction } from "../actions";

// Tasks 5.5, 5.7, 5.10, 5.14, 5.15, 5.20.
export default async function SettingsPreview() {
  const [clinics, services, staff, sessions, content, announcement] = await Promise.all([
    getClinics(), getServices(), getStaffMembers(), getDoctorSessions(), getSiteContent(), getAnnouncement(),
  ]);
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-6 text-3xl">الإعدادات</h1>
      <SettingsTabs
        tabs={[
          { key: "services", label: "الخدمات والأسعار", content: <ServicesEditor services={services} clinics={clinics} doctors={mockDoctors} serviceDoctor={SERVICE_DOCTOR} /> },
          {
            key: "doctor-info",
            label: "الأطباء",
            content: <DoctorInfoEditor doctors={mockDoctors.map((d) => ({ id: d.id, name: d.name, title: d.title, bio: "", isVisiting: d.id !== "d1", visible: true }))} />,
          },
          { key: "doctors", label: "الأطباء الزائرين", content: <DoctorsEditor doctors={visitingDoctors()} sessions={sessions} clinics={clinics} today={hebronToday()} /> },
          { key: "site", label: "محتوى الموقع", content: <SiteContentEditor content={content} announcement={announcement} actions={{ saveSiteContent: saveSiteContentAction, saveAnnouncement: saveAnnouncementAction }} /> },
          { key: "clinics", label: "العيادات والدوام", content: <ClinicsEditor clinics={clinics} /> },
          { key: "booking", label: "قواعد الحجز", content: <BookingSettings initial={{ minNoticeHours: 2, maxDaysAhead: 30, proposalHoldHours: 24, cancelBeforeHours: 24 }} /> },
          { key: "staff", label: "الموظفين والصلاحيات", content: <StaffEditor staff={staff} /> },
        ]}
      />
    </div>
  );
}
