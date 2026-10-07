// The read side of the contract (task 1.12). Pages and server components import from "@/lib/queries" only.
// Server-only: called from Server Components; the browser goes through Server Actions in lib/actions.
//
// Until the database is ready, each function returns the trial data from lib/mocks. When a table lands,
// only the inside of the function changes (Supabase query), never the signature, so no page changes.
import "server-only";

import * as mocks from "./mock-source";
import type {
  Announcement, Clinic, ClinicSettings, DoctorCard, GalleryItem, MyAppointment, Proposal,
  PublicAppointment, ServiceCard, ServiceDetail, SiteContent, Slot, Viewer, VisitingDay,
} from "./types";

export type * from "./types";
export { APPOINTMENT_STATUS_LABEL } from "./types";

// ---------- clinic and content (1.1, 1.8, 5.20) ----------

export async function getSettings(): Promise<ClinicSettings> {
  return mocks.getSettings(); // TODO(1.1): clinic_settings
}

export async function getClinics(): Promise<Clinic[]> {
  return mocks.getClinics(); // TODO(1.1, 1.2): clinics + working_hours
}

export async function getServices(opts: { clinicId?: string } = {}): Promise<ServiceCard[]> {
  return mocks.getServices(opts); // TODO(1.1): services + clinic_services, visible only, by sort
}

export async function getService(slug: string): Promise<ServiceDetail | null> {
  return mocks.getService(slug); // TODO(1.1)
}

export async function getDoctors(): Promise<DoctorCard[]> {
  return mocks.getDoctors(); // TODO(1.1)
}

export async function getVisitingDays(opts: { serviceId: string }): Promise<VisitingDay[]> {
  return mocks.getVisitingDays(opts); // TODO(5.15): doctor_sessions
}

export async function getGallery(opts: { category?: string } = {}): Promise<GalleryItem[]> {
  return mocks.getGallery(opts); // TODO(1.8, 5.23): gallery_items, consent and visible only
}

export async function getSiteContent(): Promise<SiteContent> {
  return mocks.getSiteContent(); // TODO(5.20): site_content
}

export async function getAnnouncement(): Promise<Announcement | null> {
  return mocks.getAnnouncement(); // TODO(5.17, 5.20): announcements, current only
}

// ---------- booking (1.5, D-30: the server decides what is free) ----------

export async function getOpenDays(opts: { clinicId: string; serviceId: string; days?: number }): Promise<{ date: string; open: boolean }[]> {
  return mocks.getOpenDays(opts); // TODO(1.5): from get_available_slots()
}

export async function getAvailableSlots(opts: { clinicId: string; serviceId: string; date: string }): Promise<Slot[]> {
  return mocks.getAvailableSlots(opts); // TODO(1.5): get_available_slots()
}

// ---------- the patient (4.1, 3.8, 3.9) ----------

export async function getViewer(): Promise<Viewer> {
  return { kind: "guest" }; // TODO(4.1): from the Supabase session + staff
}

export async function getMyAppointments(): Promise<MyAppointment[]> {
  return mocks.getMyAppointments(); // TODO(4.1): appointments of the signed-in patient (RLS)
}

export async function getProposal(token: string): Promise<Proposal | null> {
  return mocks.getProposal(token); // TODO(3.8): by proposal_token_hash
}

export async function getAppointmentByToken(token: string): Promise<PublicAppointment | null> {
  return mocks.getAppointmentByToken(token); // TODO(3.9): by access_token_hash
}
