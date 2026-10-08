"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { Button } from "../Button";
import Price from "../Price";
import ServiceIcon from "../ServiceIcon";
import type { Clinic, ServiceAdmin, ServiceCard } from "@/lib/queries/types";
import type { ActionResult, ServiceInput } from "@/lib/actions/types";

type Row = ServiceCard & { visible: boolean; doctorId: string; description: string };
type DoctorOption = { id: string; name: string };
const ICONS = ["sparkles", "shield-check", "heart", "activity", "crown", "stethoscope", "smile"];
const field = "h-11 w-full rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";

export type ServicesActions = {
  save: (input: ServiceInput) => Promise<ActionResult<{ id: string; slug: string }>>;
  reorder: (ids: string[]) => Promise<ActionResult<null>>;
};

// Task 5.5 (D-17): the doctor enters and edits services and prices herself. Kept simple on purpose:
// one card per service, tap "تعديل", change, save. With `actions` it saves through lib/actions/admin/settings.ts;
// without (the /dev preview) it only changes the page.
// doctors: who can perform a service (D-20); serviceDoctor: current link, everything else is the first doctor.
export default function ServicesEditor({ services, clinics, doctors, serviceDoctor = {}, actions }: {
  services: (ServiceCard & Partial<Pick<ServiceAdmin, "visible" | "doctorIds" | "description">>)[];
  clinics: Clinic[];
  doctors: DoctorOption[];
  serviceDoctor?: Record<string, string>;
  actions?: ServicesActions;
}) {
  const [rows, setRows] = useState<Row[]>(services.map((s) => ({
    ...s,
    visible: s.visible ?? true,
    description: s.description ?? "",
    doctorId: s.doctorIds?.[0] ?? serviceDoctor[s.id] ?? doctors[0]?.id ?? "",
  })));
  const categories = [...new Set(rows.map((r) => r.category).filter(Boolean))];
  const [editing, setEditing] = useState<string | null>(null);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Saves one row; returns it with its real id, or null (the error is shown).
  async function persist(row: Row): Promise<Row | null> {
    if (!actions) return row;
    setBusy(true);
    setError("");
    const { id, doctorId, ...rest } = row;
    const result = await actions.save({ ...rest, id: id.startsWith("new-") ? undefined : id, doctorIds: [doctorId] });
    setBusy(false);
    if (!result.ok) {
      setError(result.error.message);
      return null;
    }
    return { ...row, id: result.data.id, slug: result.data.slug };
  }

  async function save(row: Row) {
    const stored = await persist(row);
    if (!stored) return;
    setRows((prev) => prev.map((r) => (r.id === row.id ? stored : r)));
    setEditing(null);
    setSaved(row.name.ar);
  }

  async function toggle(row: Row) {
    const stored = await persist({ ...row, visible: !row.visible });
    if (stored) setRows((prev) => prev.map((r) => (r.id === row.id ? stored : r)));
  }

  function add() {
    const id = `new-${Date.now()}`;
    setRows([...rows, { id, slug: id, name: { ar: "" }, category: categories[0] ?? "", doctorId: doctors[0]?.id ?? "", icon: "smile", shortDescription: "", description: "", durationMin: 30, priceFrom: null, showPrice: false, clinicIds: clinics.map((c) => c.id), visible: true }]);
    setEditing(id);
  }

  async function move(i: number, dir: -1 | 1) {
    const before = rows;
    const next = [...rows];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    setRows(next);
    if (!actions) return;
    const result = await actions.reorder(next.filter((r) => !r.id.startsWith("new-")).map((r) => r.id));
    if (!result.ok) {
      setError(result.error.message);
      setRows(before);
    }
  }

  return (
    <div>
      {error ? (
        <p role="alert" className="mb-4 rounded-field bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
      ) : saved ? (
        <p role="status" className="mb-4 rounded-field bg-secondary px-4 py-3 text-sm">
          تمّ حفظ «{saved}». التغيير بيظهر على الموقع فورًا.
        </p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {rows.map((row, i) =>
          editing === row.id ? (
            <ServiceForm key={row.id} row={row} clinics={clinics} categories={categories} doctors={doctors} busy={busy} onSave={save} onCancel={() => (row.name.ar ? setEditing(null) : (setRows(rows.filter((r) => r.id !== row.id)), setEditing(null)))} />
          ) : (
            <li key={row.id} className={`flex flex-wrap items-center gap-4 rounded-card border border-border/70 bg-card p-4 ${row.visible ? "" : "opacity-60"}`}>
              <ServiceIcon name={row.icon} className="size-5 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px]">{row.name.ar}</span>
                <span className="text-xs text-muted-foreground">
                  {row.category}{row.doctorId !== doctors[0]?.id ? ` · ${doctors.find((d) => d.id === row.doctorId)?.name}` : ""} · {row.durationMin} دقيقة · <Price priceFrom={row.priceFrom} showPrice={row.showPrice} /> ·{" "}
                  {row.clinicIds.length === clinics.length ? "العيادتين" : clinics.filter((c) => row.clinicIds.includes(c.id)).map((c) => c.name.replace("عيادة ", "")).join("، ")}
                  {!row.visible && " · مخفية"}
                </span>
              </span>
              <span className="flex items-center gap-1">
                <IconButton label="لفوق" disabled={i === 0 || busy} onClick={() => move(i, -1)}><ArrowUp className="size-4" /></IconButton>
                <IconButton label="لتحت" disabled={i === rows.length - 1 || busy} onClick={() => move(i, 1)}><ArrowDown className="size-4" /></IconButton>
                <IconButton label={row.visible ? "إخفاء من الموقع" : "إظهار على الموقع"} disabled={busy} onClick={() => toggle(row)}>
                  {row.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                </IconButton>
                <Button variant="outline" onClick={() => setEditing(row.id)} className="h-9 px-4">
                  <Pencil className="size-3.5" aria-hidden />
                  تعديل
                </Button>
              </span>
            </li>
          ),
        )}
      </ul>
      {!editing && (
        <Button variant="outline" onClick={add} className="mt-4">
          <Plus className="size-4" aria-hidden />
          خدمة جديدة
        </Button>
      )}
    </div>
  );
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30">
      {children}
    </button>
  );
}

function ServiceForm({ row, clinics, categories, doctors, busy, onSave, onCancel }: { row: Row; clinics: Clinic[]; categories: string[]; doctors: DoctorOption[]; busy: boolean; onSave: (r: Row) => void; onCancel: () => void }) {
  const [r, setR] = useState(row);
  const [price, setPrice] = useState(row.priceFrom?.toString() ?? "");
  const valid = r.name.ar.trim().length >= 2 && r.category.trim().length >= 2 && r.clinicIds.length > 0 && r.durationMin >= 5;

  return (
    <li className="rounded-card border border-primary/30 bg-card p-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onSave({ ...r, priceFrom: price ? Number(price) : null, showPrice: r.showPrice && !!price });
        }}
        className="grid gap-4 sm:grid-cols-2"
      >
        <label className="text-sm sm:col-span-2">
          اسم الخدمة
          <input value={r.name.ar} onChange={(e) => setR({ ...r, name: { ...r.name, ar: e.target.value } })} required className={`${field} mt-1.5`} />
        </label>
        <label className="text-sm sm:col-span-2">
          وصف قصير (بيظهر على الكرت)
          <textarea rows={2} value={r.shortDescription} onChange={(e) => setR({ ...r, shortDescription: e.target.value })} className={`${field} mt-1.5 h-auto py-2`} />
        </label>
        <label className="text-sm">
          الفئة <span className="text-xs text-muted-foreground">(اختاري أو اكتبي فئة جديدة، مثلًا «تجميل الوجه»)</span>
          <input list={`cats-${r.id}`} value={r.category} onChange={(e) => setR({ ...r, category: e.target.value })} required className={`${field} mt-1.5`} />
          <datalist id={`cats-${r.id}`}>
            {categories.map((c) => <option key={c} value={c} />)}
          </datalist>
        </label>
        <label className="text-sm">
          مين بيعملها
          <select value={r.doctorId} onChange={(e) => setR({ ...r, doctorId: e.target.value })} className={`${field} mt-1.5`}>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          {r.doctorId !== doctors[0]?.id && <span className="mt-1 block text-xs text-muted-foreground">بتنحجز بس بأيام زيارة الطبيب (من «الأطباء الزائرين»).</span>}
        </label>
        <fieldset className="text-sm">
          <legend>الأيقونة</legend>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {ICONS.map((ic) => (
              <button key={ic} type="button" aria-pressed={r.icon === ic} aria-label={ic} onClick={() => setR({ ...r, icon: ic })} className="grid size-10 place-items-center rounded-field border border-border aria-pressed:border-primary aria-pressed:bg-secondary">
                <ServiceIcon name={ic} className="size-4 text-primary" />
              </button>
            ))}
          </div>
        </fieldset>
        <label className="text-sm">
          المدة التقريبية (دقيقة)
          <input type="number" min={5} step={5} value={r.durationMin} onChange={(e) => setR({ ...r, durationMin: Number(e.target.value) })} dir="ltr" className={`${field} mt-1.5`} />
        </label>
        <div className="text-sm">
          <label htmlFor={`price-${r.id}`}>السعر «ابتداءً من» ₪ (اختياري)</label>
          <input id={`price-${r.id}`} type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} dir="ltr" className={`${field} mt-1.5`} />
          <label className="mt-2 flex items-center gap-2 text-xs">
            <input type="checkbox" checked={r.showPrice} disabled={!price} onChange={(e) => setR({ ...r, showPrice: e.target.checked })} className="size-4 accent-primary" />
            أظهر السعر على الموقع (وإلا: «السعر بعد الكشف»)
          </label>
        </div>
        <fieldset className="text-sm sm:col-span-2">
          <legend>متوفرة في</legend>
          <div className="mt-1.5 flex flex-wrap gap-4">
            {clinics.map((c) => (
              <label key={c.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={r.clinicIds.includes(c.id)}
                  onChange={(e) => setR({ ...r, clinicIds: e.target.checked ? [...r.clinicIds, c.id] : r.clinicIds.filter((x) => x !== c.id) })}
                  className="size-4 accent-primary"
                />
                {c.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" arrow disabled={!valid || busy}>{busy ? "عم بنحفظ…" : "حفظ"}</Button>
          <Button type="button" variant="outline" onClick={onCancel}>تراجع</Button>
        </div>
      </form>
    </li>
  );
}
