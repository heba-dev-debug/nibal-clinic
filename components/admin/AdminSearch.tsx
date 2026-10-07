"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarClock, Search, User } from "lucide-react";
import { useAdminActions } from "./AdminActions";
import type { SearchHit } from "@/lib/queries/types";

// Task 5.22: find a patient by part of the name or number, or an appointment by its number (#1042).
// patientHref: "/admin/patients/{id}?clinic=…" ({id} is replaced).
export default function AdminSearch({ patientHref }: { patientHref: string }) {
  const { search: searchAdmin } = useAdminActions();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      const result = await searchAdmin(q);
      if (alive) setHits(result);
    }, 150);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, searchAdmin]);

  useEffect(() => {
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={box} className="relative w-full sm:w-64">
      <label className="relative block">
        <span className="sr-only">بحث عن مريض أو موعد</span>
        <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          placeholder="بحث: اسم، رقم، #موعد"
          className="h-10 w-full rounded-full border border-border bg-card ps-10 pe-4 text-sm focus:border-primary focus:outline-none"
        />
      </label>
      {open && q.trim().length >= 2 && (
        <ul className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-field border border-border bg-card shadow-lg">
          {hits.length === 0 ? (
            <li className="px-4 py-3 text-sm text-muted-foreground">ما في نتائج.</li>
          ) : (
            hits.map((h) => (
              <li key={`${h.kind}-${h.id}`}>
                <Link
                  href={patientHref.replace("{id}", h.kind === "patient" ? h.id : h.patientId)}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted"
                >
                  {h.kind === "patient" ? <User className="size-4 text-primary" strokeWidth={1.5} aria-hidden /> : <CalendarClock className="size-4 text-primary" strokeWidth={1.5} aria-hidden />}
                  <span className="min-w-0">
                    <span className="block truncate">{h.title}</span>
                    <span className="block truncate text-xs text-muted-foreground" dir={h.kind === "patient" ? "ltr" : undefined}>{h.subtitle}</span>
                  </span>
                </Link>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
