"use server";

// Patient Server Actions: accounts (4.1), "مواعيدي" (4.3), proposed time (3.8), private link (3.9).
import * as mocks from "@/lib/queries/mock-source";
import type { ActionResult } from "./types";

export async function signIn(input: { login: string; password: string }): Promise<ActionResult<null>> {
  return mocks.signIn(input); // TODO(4.1)
}

export async function signUp(input: { name: string; phone: string; email: string; password: string }): Promise<ActionResult<null>> {
  return mocks.signUp(input); // TODO(4.1)
}

export async function requestPasswordReset(input: { login: string }): Promise<ActionResult<null>> {
  return mocks.requestPasswordReset(input); // TODO(4.1)
}

export async function cancelMyAppointment(id: string): Promise<ActionResult<{ id: string }>> {
  return mocks.cancelMyAppointment(id); // TODO(4.3): own appointment only, before cancel_before_hours
}

export async function respondToProposal(input: { token: string; accept: boolean }): Promise<ActionResult<{ state: "accepted" | "declined" }>> {
  return mocks.respondToProposal(input); // TODO(3.8): respond_to_proposal()
}

export async function cancelByToken(token: string): Promise<ActionResult<{ token: string }>> {
  return mocks.cancelByToken(token); // TODO(3.9)
}
