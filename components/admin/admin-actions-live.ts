// The real dashboard actions (Server Actions), for <AdminActionsProvider actions={liveAdminActions}> in the /admin
// layout (5.1). Each one checks the signed-in staff member's permission before doing anything (D-27).
import type { AdminActions } from "./AdminActions";
import {
  acceptRequest, cancelAppointment, completeWithPayment, createManualAppointment, deleteAppointment, markPatientNotified,
  proposeNewTime, rejectRequest, setStatus,
} from "@/lib/actions/admin/appointments";
import {
  addExpense, addPayment, deleteExpense, markDebtReminded, payBill, saveRecurringExpense, stopRecurringExpense, unpayBill, updateExpense,
} from "@/lib/actions/admin/finance";
import { markProcedureDone, saveVisit, updatePatient } from "@/lib/actions/admin/patients";
import { savePushDevice, sendTestPush } from "@/lib/actions/admin/push";
import { changeEmail, updatePassword } from "@/lib/actions/account";
import { closeTime, fetchAffected, fetchSearch } from "@/lib/actions/admin/tools";
import { fetchAvailableSlots, fetchOpenDays } from "@/lib/actions/booking";

export const liveAdminActions: AdminActions = {
  acceptRequest,
  rejectRequest,
  proposeNewTime,
  cancelAppointment,
  deleteAppointment,
  setStatus,
  completeWithPayment,
  markPatientNotified,
  createManualAppointment,
  openDays: fetchOpenDays,
  slots: fetchAvailableSlots,
  affected: fetchAffected,
  closeTime,
  search: fetchSearch,
  addPayment,
  addExpense,
  updateExpense,
  deleteExpense,
  saveRecurringExpense,
  stopRecurringExpense,
  payBill,
  unpayBill,
  markDebtReminded,
  saveVisit,
  markProcedureDone,
  updatePatient,
  savePushDevice,
  sendTestPush,
  changeMyEmail: changeEmail,
  changeMyPassword: updatePassword,
};
