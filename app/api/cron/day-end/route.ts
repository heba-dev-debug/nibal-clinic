// The end-of-day nudge: half an hour after the day's last appointment ends, if some of today's appointments are still
// open (no «وصل» / «خلص» yet), one notification asks the doctor to close them and record the payments. Called every
// 30 minutes by the Worker's Cron Trigger (custom-worker.js); it only speaks in the half hour that starts 30 minutes
// after the last appointment's end, so there is one message a day at most, and none on a day without appointments.
import { NextResponse, type NextRequest } from "next/server";
import { cronAllowed } from "@/lib/cron-auth";
import { pushToStaff } from "@/lib/notify/push";
import { hebronDay } from "@/lib/queries/time";
import { createAdminClient } from "@/lib/supabase/admin";

const MINUTE = 60_000;

export async function POST(request: NextRequest) {
  if (!cronAllowed(request)) return NextResponse.json({ ok: false }, { status: 401 });

  const db = createAdminClient();
  const { from, to } = hebronDay(0);
  const { data, error } = await db.from("appointments").select("ends_at, status")
    .in("status", ["confirmed", "arrived", "completed", "no_show"]).gte("starts_at", from).lt("starts_at", to);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  if (!data.length) return NextResponse.json({ ok: true, sent: 0, reason: "no appointments today" });

  const lastEnd = Math.max(...data.map((a) => Date.parse(a.ends_at)));
  const since = Date.now() - lastEnd;
  if (since < 30 * MINUTE || since >= 60 * MINUTE) return NextResponse.json({ ok: true, sent: 0, reason: "not the moment" });

  const open = data.filter((a) => a.status === "confirmed" || a.status === "arrived").length;
  if (!open) return NextResponse.json({ ok: true, sent: 0, reason: "all closed" });

  const out = await pushToStaff({
    title: open === 1 ? "مواعيد اليوم: موعد لسا مش مسكّر" : `مواعيد اليوم: ${open} لسا مش مسكّرة`,
    body: "حطي «وصل» للي إجوا و«خلص» للي خلصت جلستهم، وسجّلي دفعتهم.",
    url: "/admin",
    tag: `day-end-${from}`,
  });
  return NextResponse.json({ ok: true, sent: out.sent });
}
