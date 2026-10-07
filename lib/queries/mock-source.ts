// The only place lib/queries and lib/actions read trial data from. When a function gets its real Supabase
// query, its line here goes. When this file is empty, delete it and lib/mocks (launch checklist).
export { getSettings } from "@/lib/mocks/settings";
export { getClinics } from "@/lib/mocks/clinics";
export { getService, getServices } from "@/lib/mocks/services";
export { getDoctors, getVisitingDays } from "@/lib/mocks/doctors";
export { getGallery } from "@/lib/mocks/gallery";
export { getAnnouncement, getSiteContent } from "@/lib/mocks/admin-tools";
export { bookAppointment, getAvailableSlots, getOpenDays } from "@/lib/mocks/booking";
export {
  cancelByToken, cancelMyAppointment, getAppointmentByToken, getMyAppointments, getProposal,
  requestPasswordReset, respondToProposal, signIn, signUp,
} from "@/lib/mocks/account";
