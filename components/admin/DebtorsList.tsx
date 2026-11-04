"use client";

import MessageList from "./MessageList";
import { formatMoney } from "./admin-format";
import { useAdminActions } from "./AdminActions";
import { debtText } from "@/lib/messages";
import type { PatientSummary } from "@/lib/queries/types";
import { ltrDate } from "@/lib/ltr-date";

const DAY = 24 * 3600_000;
const short = (iso: string) => ltrDate(new Intl.DateTimeFormat("ar-PS-u-nu-latn", { day: "numeric", month: "numeric", year: "numeric", timeZone: "Asia/Hebron" }).format(new Date(iso)));

// Patients who owe money, oldest first in red after a month without paying, with a ready WhatsApp reminder.
// Sending it records the date, so the list shows "آخر تذكير" and she doesn't send it again tomorrow.
// now: the page's time (Server Component), so the list renders the same on the server and in the browser.
export default function DebtorsList({ debtors, now }: { debtors: PatientSummary[]; now: number }) {
  const { markDebtReminded } = useAdminActions();
  const items = debtors.map((p) => {
    const since = p.owedSince ? Date.parse(p.owedSince) : null;
    const lastPaid = p.lastPaidAt ? Date.parse(p.lastPaidAt) : null;
    // late: owing for over a month, with no payment in the last month either
    const late = since != null && now - since > 30 * DAY && (lastPaid == null || now - lastPaid > 30 * DAY);
    const parts = [`عليه ${formatMoney(p.balance ?? 0)}`];
    if (p.owedSince) parts.push(`من ${short(p.owedSince)}`);
    if (p.lastPaidAt) parts.push(`آخر دفعة ${short(p.lastPaidAt)}`);
    if (p.remindedAt) parts.push(`آخر تذكير ${short(p.remindedAt)}`);
    // reminded in the last week counts as sent already
    const sent = !!p.remindedAt && now - Date.parse(p.remindedAt) < 7 * DAY;
    return { id: p.id, name: p.name, phone: p.phone, detail: parts.join(" · "), text: debtText(p), late, sent };
  });
  return <MessageList items={items} onSent={(id) => void markDebtReminded(id)} />;
}
