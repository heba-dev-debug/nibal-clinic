"use client";

import { useState } from "react";
import { Button } from "../Button";
import type { ActionResult } from "@/lib/actions/types";
import type { BookingRules } from "@/lib/queries/types";

const field = "h-11 w-28 rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";

type Values = BookingRules;

// Task 5.10: the booking rules, each with a plain explanation.
// With `save` it saves through lib/actions/admin/settings.ts; without (the /dev preview) it only shows "saved".
export default function BookingSettings({ initial, save }: { initial: Values; save?: (v: Values) => Promise<ActionResult<Values>> }) {
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const rows: [keyof Values, string, string][] = [
    ["minNoticeHours", "أقل مدة قبل الموعد (أيام)", "0 = بنفس اليوم، 1 = من بكرة. ما في حجز أقرب من هيك."],
    ["maxDaysAhead", "أبعد يوم للحجز (أيام)", "المريض بيقدر يطلب موعد لحد هالعدد من الأيام لقدّام."],
    ["proposalHoldHours", "مهلة الرد على الوقت المقترح (ساعات)", "الوقت المقترح بيضل محجوز للمريض هالمدة، وبعدها بيتحرّر."],
    ["cancelBeforeHours", "إلغاء المريض قبل (ساعات)", "المريض بيقدر يلغي موعده بنفسه لحد قبل هالمدة."],
  ];

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (save) {
          setBusy(true);
          setError("");
          const result = await save(v);
          setBusy(false);
          if (!result.ok) return setError(result.error.message);
        }
        setSaved(true);
      }}
      className="rounded-card border border-border/70 bg-card"
    >
      <ul className="divide-y divide-border">
        {rows.map(([key, label, hint]) => (
          <li key={key} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <label htmlFor={key} className="text-sm">
              {label}
              <span className="block text-xs text-muted-foreground">{hint}</span>
            </label>
            <input
              id={key}
              type="number"
              min={0}
              max={key === "minNoticeHours" ? 7 : undefined}
              // the database keeps hours; the doctor thinks of this one in days
              value={key === "minNoticeHours" ? Math.round(v[key] / 24) : v[key]}
              onChange={(e) => {
                const n = Number(e.target.value);
                setV({ ...v, [key]: key === "minNoticeHours" ? n * 24 : n });
                setSaved(false);
              }}
              dir="ltr"
              className={field}
            />
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3 border-t border-border px-5 py-4">
        <Button type="submit" arrow disabled={busy}>{busy ? "عم بنحفظ…" : "حفظ"}</Button>
        {error ? <span role="alert" className="text-sm text-destructive">{error}</span> : saved && <span role="status" className="text-sm text-primary">تمّ الحفظ.</span>}
      </div>
    </form>
  );
}
