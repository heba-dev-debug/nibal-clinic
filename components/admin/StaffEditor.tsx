"use client";

import { useState } from "react";
import { Lock, Plus } from "lucide-react";
import { Button } from "../Button";
import type { Permission, StaffMember } from "@/lib/mocks/admin-types"; // MOCK until A's dashboard contract

const PERMISSIONS: [Permission, string, string][] = [
  ["appointments", "المواعيد", "الطلبات والتقويم"],
  ["patients", "المرضى", "البيانات الأساسية"],
  ["medical", "الملف الطبي", "التشخيص والملاحظات"],
  ["finance", "المالية", "الدفعات والمصاريف"],
  ["settings", "الإعدادات", "الخدمات والدوام"],
];
const field = "h-11 w-full rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";

// Task 5.14 (R-7, D-27): who can see what. The owner always has everything. Enforced by A in RLS, not by this screen.
export default function StaffEditor({ staff: initial }: { staff: StaffMember[] }) {
  const [staff, setStaff] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newLogin, setNewLogin] = useState("");

  function toggle(id: string, p: Permission) {
    setStaff(staff.map((s) => (s.id === id ? { ...s, permissions: s.permissions.includes(p) ? s.permissions.filter((x) => x !== p) : [...s.permissions, p] } : s)));
  }

  return (
    <div>
      <ul className="flex flex-col gap-3">
        {staff.map((s) => (
          <li key={s.id} className="rounded-card border border-border/70 bg-card p-5">
            <div className="flex items-center justify-between gap-3">
              <span>
                <span className="block text-[15px]">{s.name}</span>
                <span className="text-xs text-muted-foreground">{s.role === "owner" ? "صاحبة العيادة" : s.role === "doctor" ? "طبيب" : "استقبال"}</span>
              </span>
              {s.role === "owner" && (
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Lock className="size-3.5" aria-hidden />
                  كل الصلاحيات
                </span>
              )}
            </div>
            {s.role !== "owner" && (
              <fieldset className="mt-4 grid gap-2 sm:grid-cols-5">
                <legend className="sr-only">صلاحيات {s.name}</legend>
                {PERMISSIONS.map(([key, label, hint]) => (
                  <label key={key} className="flex items-start gap-2 rounded-field border border-border p-3 text-sm has-checked:border-primary has-checked:bg-secondary">
                    <input type="checkbox" checked={s.permissions.includes(key)} onChange={() => toggle(s.id, key)} className="mt-1 size-4 accent-primary" />
                    <span>
                      {label}
                      <span className="block text-[11px] text-muted-foreground">{hint}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
          </li>
        ))}
      </ul>

      {adding ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (newName.trim().length < 2) return;
            // A: creates the login and sends the invite; new staff start with appointments + patients.
            setStaff([...staff, { id: `st-${Date.now()}`, name: newName.trim(), role: "reception", permissions: ["appointments", "patients"], clinicIds: [] }]);
            setAdding(false);
            setNewName("");
            setNewLogin("");
          }}
          className="mt-4 grid gap-3 rounded-card border border-primary/30 bg-card p-5 sm:grid-cols-3"
        >
          <label className="text-xs">الاسم<input value={newName} onChange={(e) => setNewName(e.target.value)} className={`${field} mt-1`} /></label>
          <label className="text-xs">الموبايل أو البريد<input value={newLogin} onChange={(e) => setNewLogin(e.target.value)} dir="ltr" className={`${field} mt-1`} /></label>
          <div className="flex items-end gap-2">
            <Button type="submit" arrow>إضافة</Button>
            <Button type="button" variant="outline" onClick={() => setAdding(false)}>تراجع</Button>
          </div>
        </form>
      ) : (
        <Button variant="outline" onClick={() => setAdding(true)} className="mt-4">
          <Plus className="size-4" aria-hidden />
          موظف جديد
        </Button>
      )}
    </div>
  );
}
