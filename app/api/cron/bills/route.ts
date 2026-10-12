// The morning reminder about the fixed costs (finance, second round). Not scheduled yet (the doctor decided the
// banner on the dashboard's home is enough for now): when wanted, a daily caller (a Cloudflare Cron Trigger, or a
// GitHub schedule) POSTs here with the shared secret CRON_SECRET. It sends a notification to whoever has
// `finance` on: the 1st of the month (what's waiting this month), and the day before and the day a cost is due.
// Late ones are listed in those messages too, so there's no reminder every single day.
import { NextResponse, type NextRequest } from "next/server";
import { ensureMonthBills } from "@/lib/finance/bills";
import { pushToStaff } from "@/lib/notify/push";
import { addDays, hebronToday } from "@/lib/queries/time";
import { createAdminClient } from "@/lib/supabase/admin";

/** Same length and same bytes, without leaking where they differ. */
function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function POST(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || !sameSecret(given, secret)) return NextResponse.json({ ok: false }, { status: 401 });

  const db = createAdminClient();
  const today = hebronToday();
  const month = today.slice(0, 7);
  await ensureMonthBills(db, month);
  const { data: bills, error } = await db.from("expense_bills").select("title, amount, due_date")
    .eq("month", `${month}-01`).is("expense_id", null).order("due_date");
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  const tomorrow = addDays(today, 1);
  const firstOfMonth = today.endsWith("-01");
  const dueSoon = bills.filter((b) => b.due_date === today || b.due_date === tomorrow);
  if (!bills.length || (!firstOfMonth && !dueSoon.length)) return NextResponse.json({ ok: true, sent: 0, reason: "nothing due" });

  const late = bills.filter((b) => b.due_date < today);
  const list = (firstOfMonth ? bills : [...dueSoon, ...late]).map((b) => b.title).join("، ");
  const title = firstOfMonth ? `مصاريف هالشهر: ${bills.length} بانتظار الدفع` : late.length ? `مصاريف متأخرة ومستحقة قريبًا` : `مصروف مستحق ${dueSoon[0].due_date === today ? "اليوم" : "بكرة"}`;

  // only staff who handle money hear about it
  const { data: staff } = await db.from("staff").select("id, role, permissions").eq("is_active", true);
  const ids = (staff ?? []).filter((s) => s.role === "owner" || s.permissions.includes("finance")).map((s) => s.id);
  const out = ids.length ? await pushToStaff({ title, body: list, url: "/admin/finance", tag: `bills-${today}` }, ids) : { sent: 0 };
  return NextResponse.json({ ok: true, sent: out.sent });
}
