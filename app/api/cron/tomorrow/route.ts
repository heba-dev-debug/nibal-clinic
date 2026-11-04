// The evening nudge, 9 at night in Hebron: "عندك 4 مواعيد بكرة، ذكّريهم", opening the reminders page. Nothing is sent
// when tomorrow has no confirmed appointment left to remind. Called by .github/workflows/bills-reminder.yml at 18:00
// and 19:00 UTC with ?at=18|19: 9 pm Hebron is 18:00 UTC in summer and 19:00 UTC in winter, so only the run that
// matches today's clock sends (a late GitHub run still counts, and there is never a second message).
import { NextResponse, type NextRequest } from "next/server";
import { cronAllowed } from "@/lib/cron-auth";
import { pushToStaff } from "@/lib/notify/push";
import { hebronDay } from "@/lib/queries/time";
import { createAdminClient } from "@/lib/supabase/admin";

/** The UTC hour of 9 pm in Hebron today (18 in summer, 19 in winter). */
function ninePmUtcHour(): number {
  const local = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Hebron", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  const offset = (local - new Date().getUTCHours() + 24) % 24;
  return (21 - offset + 24) % 24;
}

export async function POST(request: NextRequest) {
  if (!cronAllowed(request)) return NextResponse.json({ ok: false }, { status: 401 });
  const at = Number(request.nextUrl.searchParams.get("at"));
  if (at !== ninePmUtcHour()) return NextResponse.json({ ok: true, sent: 0, reason: "the other run is today's 9 pm" });

  const db = createAdminClient();
  const { from, to } = hebronDay(1);
  const { count, error } = await db.from("appointments").select("id", { count: "exact", head: true })
    .eq("status", "confirmed").is("reminded_at", null).gte("starts_at", from).lt("starts_at", to);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  if (!count) return NextResponse.json({ ok: true, sent: 0, reason: "nobody to remind" });

  const title = count === 1 ? "عندك موعد واحد بكرة" : count === 2 ? "عندك موعدين بكرة" : `عندك ${count} مواعيد بكرة`;
  // staff who handle appointments (pushToStaff's default)
  const out = await pushToStaff({ title, body: "ذكّريهم برسالة واتساب جاهزة.", url: "/admin/reminders", tag: `tomorrow-${from}` });
  return NextResponse.json({ ok: true, sent: out.sent });
}
