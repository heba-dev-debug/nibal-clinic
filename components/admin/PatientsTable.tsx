"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { formatMoney, formatPhone, formatShortDate } from "./admin-format";
import type { PatientSummary } from "@/lib/mocks/admin-types";

// Task 5.8: every patient, searchable by name or phone, with what's still owed.
// patientHref: "/admin/patients/{id}?clinic=…" ({id} is replaced).
export default function PatientsTable({ patients, patientHref }: { patients: PatientSummary[]; patientHref: string }) {
  const [q, setQ] = useState("");
  const query = q.trim();
  const digits = query.replace(/\D/g, "").replace(/^0/, "");
  const list = patients.filter((p) => !query || p.name.includes(query) || (digits.length > 2 && p.phone.includes(digits)));

  return (
    <div>
      <label className="relative mb-4 block max-w-md">
        <span className="sr-only">ابحث بالاسم أو رقم الموبايل</span>
        <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث بالاسم أو رقم الموبايل"
          className="h-11 w-full rounded-full border border-border bg-card ps-11 pe-4 text-sm focus:border-primary focus:outline-none"
        />
      </label>

      {list.length === 0 ? (
        <p className="rounded-card border border-border/70 bg-card p-6 text-sm text-muted-foreground">لا يوجد مريض بهذا الاسم أو الرقم.</p>
      ) : (
        <ul className="divide-y divide-border rounded-card border border-border/70 bg-card">
          {list.map((p) => (
            <li key={p.id}>
              <Link href={patientHref.replace("{id}", p.id)} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-4 hover:bg-muted/50">
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px]">{p.name}</span>
                  <span className="text-xs text-muted-foreground" dir="ltr">{formatPhone(p.phone)}</span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {p.appointmentsCount} مواعيد
                  {p.lastVisit && ` · آخر زيارة ${formatShortDate(p.lastVisit)}`}
                  {p.noShowCount > 0 && <span className="text-destructive"> · لم يحضر {p.noShowCount}</span>}
                </span>
                {p.balance !== null && p.balance > 0 && (
                  <span className="rounded-full bg-accent/15 px-3 py-1 text-xs" dir="ltr">
                    {formatMoney(p.balance)}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
