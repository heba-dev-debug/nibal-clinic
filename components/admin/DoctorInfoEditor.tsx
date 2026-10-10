"use client";

import { useState } from "react";
import { Eye, EyeOff, Pencil } from "lucide-react";
import { Button } from "../Button";
import type { ActionResult } from "@/lib/actions/types";
import type { DoctorAdmin } from "@/lib/queries/types";

const field = "h-11 w-full rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";

type Save = (input: { id: string; name: string; title: string; bio: string; visible: boolean }) => Promise<ActionResult<{ id: string }>>;

// Task 5.6: each doctor's name, title and a short bio, and whether they show on the site. Which services they do
// is chosen per service («الخدمات والأسعار»), and their visit days in «الأطباء الزائرين».
// Without `save` (the /dev preview) it only changes the page.
export default function DoctorInfoEditor({ doctors: initial, save }: { doctors: DoctorAdmin[]; save?: Save }) {
  const [doctors, setDoctors] = useState(initial);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function store(next: DoctorAdmin): Promise<boolean> {
    if (save) {
      setBusy(true);
      setError("");
      const result = await save({ id: next.id, name: next.name, title: next.title, bio: next.bio, visible: next.visible });
      setBusy(false);
      if (!result.ok) {
        setError(result.error.message);
        return false;
      }
    }
    setDoctors((prev) => prev.map((d) => (d.id === next.id ? next : d)));
    return true;
  }

  return (
    <div>
      {error && <p role="alert" className="mb-4 rounded-field bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
      <ul className="flex flex-col gap-3">
        {doctors.map((d) =>
          editing === d.id ? (
            <DoctorForm key={d.id} doctor={d} busy={busy} onCancel={() => setEditing(null)} onSave={async (next) => { if (await store(next)) setEditing(null); }} />
          ) : (
            <li key={d.id} className={`flex flex-wrap items-center gap-4 rounded-card border border-border/70 bg-card p-4 text-sm ${d.visible ? "" : "opacity-60"}`}>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px]">{d.name}</span>
                <span className="text-xs text-muted-foreground">
                  {d.title || "بدون تخصص"}{d.isVisiting ? " · طبيب زائر" : ""}{!d.visible && " · مخفي"}
                </span>
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => store({ ...d, visible: !d.visible })}
                aria-label={d.visible ? "إخفاء من الموقع" : "إظهار على الموقع"}
                title={d.visible ? "إخفاء من الموقع" : "إظهار على الموقع"}
                className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
              >
                {d.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              </button>
              <Button variant="outline" onClick={() => setEditing(d.id)} className="h-9 px-4">
                <Pencil className="size-3.5" aria-hidden />
                تعديل
              </Button>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

function DoctorForm({ doctor, busy, onSave, onCancel }: { doctor: DoctorAdmin; busy: boolean; onSave: (d: DoctorAdmin) => void; onCancel: () => void }) {
  const [d, setD] = useState(doctor);
  return (
    <li className="rounded-card border border-primary/30 bg-card p-5">
      <form onSubmit={(e) => { e.preventDefault(); onSave(d); }} className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">الاسم<input value={d.name} required onChange={(e) => setD({ ...d, name: e.target.value })} className={`${field} mt-1.5`} /></label>
        <label className="text-sm">التخصص<input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="طبّ وتجميل الأسنان" className={`${field} mt-1.5`} /></label>
        <label className="text-sm sm:col-span-2">
          نبذة قصيرة (اختياري)
          <textarea rows={3} value={d.bio} onChange={(e) => setD({ ...d, bio: e.target.value })} className={`${field} mt-1.5 h-auto py-2`} />
        </label>
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" arrow disabled={busy}>{busy ? "عم بنحفظ…" : "حفظ"}</Button>
          <Button type="button" variant="outline" onClick={onCancel}>تراجع</Button>
        </div>
      </form>
    </li>
  );
}
