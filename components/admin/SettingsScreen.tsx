// The settings screen on real data (tasks 5.5, 5.6, 5.7, 5.10, 5.15, 5.20). Server Component: the /admin settings page
// renders <SettingsScreen /> once /admin is protected (5.1). Needs `settings`; the queries refuse without it.
import SettingsTabs from "./SettingsTabs";
import ServicesEditor from "./ServicesEditor";
import ClinicsEditor from "./ClinicsEditor";
import BookingSettings from "./BookingSettings";
import DoctorsEditor from "./DoctorsEditor";
import DoctorInfoEditor from "./DoctorInfoEditor";
import SiteContentEditor from "./SiteContentEditor";
import { getAnnouncement, getClinics, getSiteContent } from "@/lib/queries";
import {
  getBookingRules, getDoctorOptions, getDoctorsAdmin, getDoctorSessions, getServicesAdmin, getTimeOff, getVisitingDoctors,
} from "@/lib/queries/admin";
import { hebronToday } from "@/lib/queries/time";
import {
  addDoctorSessions, addTimeOff, addVisitingDoctor, deleteDoctorSession, deleteTimeOff, reorderServices, saveBookingRules,
  saveClinic, saveService, updateDoctor,
} from "@/lib/actions/admin/settings";
import { saveAnnouncement, saveSiteContent } from "@/lib/actions/admin/content";

export default async function SettingsScreen() {
  const [clinics, services, doctors, allDoctors, visiting, sessions, timeOff, rules, content, announcement] = await Promise.all([
    getClinics(), getServicesAdmin(), getDoctorOptions(), getDoctorsAdmin(), getVisitingDoctors(), getDoctorSessions(), getTimeOff(),
    getBookingRules(), getSiteContent(), getAnnouncement(),
  ]);
  return (
    <SettingsTabs
      tabs={[
        {
          key: "services",
          label: "الخدمات والأسعار",
          content: <ServicesEditor services={services} clinics={clinics} doctors={doctors} actions={{ save: saveService, reorder: reorderServices }} />,
        },
        {
          key: "doctor-info",
          label: "الأطباء",
          content: <DoctorInfoEditor doctors={allDoctors} save={updateDoctor} />,
        },
        {
          key: "doctors",
          label: "الأطباء الزائرين",
          content: (
            <DoctorsEditor
              doctors={visiting}
              sessions={sessions}
              clinics={clinics}
              today={hebronToday()}
              actions={{ addDoctor: addVisitingDoctor, addSessions: addDoctorSessions, deleteSession: deleteDoctorSession }}
            />
          ),
        },
        {
          key: "site",
          label: "محتوى الموقع",
          content: <SiteContentEditor content={content} announcement={announcement} actions={{ saveSiteContent, saveAnnouncement }} />,
        },
        {
          key: "clinics",
          label: "العيادات والدوام",
          content: <ClinicsEditor clinics={clinics} timeOff={timeOff} actions={{ saveClinic, addTimeOff, deleteTimeOff }} />,
        },
        { key: "booking", label: "قواعد الحجز", content: <BookingSettings initial={rules} save={saveBookingRules} /> },
      ]}
    />
  );
}
