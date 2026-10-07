// Re-exports so the dashboard mocks keep compiling. The real types live in lib/queries/types.ts and lib/actions/types.ts.
export type * from "@/lib/queries/types";
export type { PatientMessage, AppointmentActionResult } from "@/lib/actions/types";
