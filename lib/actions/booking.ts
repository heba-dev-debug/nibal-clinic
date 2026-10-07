"use server";

// Booking Server Actions (tasks 3.4, 1.5). The browser calls these; the server decides what is free (D-30).
import * as mocks from "@/lib/queries/mock-source";
import type { Slot } from "@/lib/queries/types";
import type { ActionResult, BookAppointmentInput, BookAppointmentResult } from "./types";

export async function bookAppointment(input: BookAppointmentInput): Promise<ActionResult<BookAppointmentResult>> {
  return mocks.bookAppointment(input); // TODO(3.4): validate → book_appointment() → Web Push to the doctor (D-26)
}

/** For the day picker in /book (Client Component). */
export async function fetchOpenDays(opts: { clinicId: string; serviceId: string; days?: number }): Promise<{ date: string; open: boolean }[]> {
  return mocks.getOpenDays(opts); // TODO(1.5)
}

/** For the time buttons in /book (Client Component). */
export async function fetchAvailableSlots(opts: { clinicId: string; serviceId: string; date: string }): Promise<Slot[]> {
  return mocks.getAvailableSlots(opts); // TODO(1.5)
}
