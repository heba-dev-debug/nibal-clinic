"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "../Button";
import BeforeAfterSlider from "../BeforeAfterSlider";
import { compressImage } from "./compress-image";
import { uploadCasePhoto } from "./upload-photo";
import type { ActionResult } from "@/lib/actions/types";
import type { GalleryAdminItem } from "@/lib/queries/types";

type Draft = Omit<GalleryAdminItem, "id"> & { id?: string };
type Upload = (dataUrl: string) => Promise<ActionResult<string>>;
export type GalleryActions = {
  save: (item: Draft) => Promise<ActionResult<GalleryAdminItem>>;
  remove: (id: string) => Promise<ActionResult<{ id: string }>>;
  reorder: (ids: string[]) => Promise<ActionResult<{ ids: string[] }>>;
};
type Actions = GalleryActions;

const field = "h-11 w-full rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";
const EMPTY: Draft = { category: "", title: "", description: null, beforeUrl: "", afterUrl: "", consentConfirmed: false, consentNote: null, visible: true };

// Task 5.23 (R-11, D-19): the doctor publishes before/after cases. Consent is required; no patient names.
// uploadPhotos: put each photo in Storage right away (6.1). Off in the /dev preview, where photos stay data URLs.
export default function GalleryEditor({ items: initial, actions, uploadPhotos = false }: { items: GalleryAdminItem[]; actions: Actions; uploadPhotos?: boolean }) {
  const [items, setItems] = useState(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [saved, setSaved] = useState("");
  const categories = [...new Set(items.map((i) => i.category))];

  async function persist(next: GalleryAdminItem[]) {
    setItems(next);
    await actions.reorder(next.map((i) => i.id));
  }

  return (
    <div>
      {saved && <p role="status" className="mb-4 rounded-field bg-secondary px-4 py-3 text-sm">{saved}</p>}

      {draft ? (
        <CaseForm
          draft={draft}
          upload={uploadPhotos ? uploadCasePhoto : undefined}
          categories={categories}
          onCancel={() => setDraft(null)}
          onSave={async (d) => {
            const result = await actions.save(d);
            if (!result.ok) return result.error.message;
            setItems(d.id ? items.map((i) => (i.id === d.id ? result.data : i)) : [result.data, ...items]);
            setDraft(null);
            setSaved(`تمّ حفظ «${result.data.title}»${result.data.visible ? "، وظاهرة بالموقع بصفحة حالاتنا" : " (مخفية)"}.`);
            return null;
          }}
        />
      ) : (
        <Button onClick={() => setDraft({ ...EMPTY, category: categories[0] ?? "" })} className="mb-6">
          <Plus className="size-4" aria-hidden />
          حالة جديدة
        </Button>
      )}

      {items.length === 0 ? (
        <p className="rounded-card border border-border/70 bg-card p-6 text-sm text-muted-foreground">ما في حالات منشورة بعد.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {items.map((item, i) => (
            <li key={item.id} className={`rounded-card border border-border/70 bg-card p-3 ${item.visible ? "" : "opacity-60"}`}>
              <div className="grid grid-cols-2 gap-1 overflow-hidden rounded-field">
                {[item.beforeUrl, item.afterUrl].map((src, j) => (
                  <div key={j} className="relative aspect-[4/3] bg-muted">
                    <Image src={src} alt="" fill unoptimized className="object-cover" />
                    <span className="absolute top-1.5 right-1.5 rounded-full bg-primary-deep/70 px-2 text-[10px] text-primary-foreground">{j === 0 ? "قبل" : "بعد"}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 px-1 pt-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px]">{item.title}</span>
                  <span className="text-xs text-muted-foreground">{item.category}{!item.visible && " · مخفية"}</span>
                </span>
                <IconBtn label="لفوق" disabled={i === 0} onClick={() => { const n = [...items]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; persist(n); }}><ArrowUp className="size-4" /></IconBtn>
                <IconBtn label="لتحت" disabled={i === items.length - 1} onClick={() => { const n = [...items]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; persist(n); }}><ArrowDown className="size-4" /></IconBtn>
                <IconBtn label={item.visible ? "إخفاء من الموقع" : "إظهار"} onClick={async () => { const r = await actions.save({ ...item, visible: !item.visible }); if (r.ok) setItems(items.map((x) => (x.id === item.id ? r.data : x))); }}>
                  {item.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                </IconBtn>
                <IconBtn label="تعديل" onClick={() => setDraft(item)}><Pencil className="size-4" /></IconBtn>
                {confirmDelete === item.id ? (
                  <button type="button" onClick={async () => { await actions.remove(item.id); setItems(items.filter((x) => x.id !== item.id)); setConfirmDelete(null); }} className="text-xs font-medium text-destructive">احذف نهائيًا؟</button>
                ) : (
                  <IconBtn label="حذف" onClick={() => setConfirmDelete(item.id)}><Trash2 className="size-4" /></IconBtn>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30">
      {children}
    </button>
  );
}

function PhotoPicker({ label, value, upload, onChange, onError }: { label: string; value: string; upload?: Upload; onChange: (url: string) => void; onError: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <label className="block cursor-pointer text-sm">
      {label}
      <span className="relative mt-1.5 grid aspect-[4/3] place-items-center overflow-hidden rounded-field border-2 border-dashed border-border bg-muted/50 text-muted-foreground hover:border-primary">
        {value ? (
          <Image src={value} alt="" fill unoptimized className="object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1 text-xs">
            <ImagePlus className="size-6" strokeWidth={1.5} aria-hidden />
            {busy ? "جاري التجهيز…" : "اختاري صورة أو صوّري"}
          </span>
        )}
      </span>
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setBusy(true);
          const small = await compressImage(file);
          const stored = upload ? await upload(small) : ({ ok: true, data: small } as const);
          setBusy(false);
          if (stored.ok) onChange(stored.data);
          else onError(stored.error.message);
        }}
      />
    </label>
  );
}

function CaseForm({ draft, categories, upload, onSave, onCancel }: { draft: Draft; categories: string[]; upload?: Upload; onSave: (d: Draft) => Promise<string | null>; onCancel: () => void }) {
  const [d, setD] = useState(draft);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const ready = d.beforeUrl && d.afterUrl && d.title.trim().length >= 2 && d.category.trim().length >= 2 && d.consentConfirmed;

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setPending(true);
        const err = await onSave(d);
        setPending(false);
        if (err) setError(err);
      }}
      className="mb-8 grid gap-4 rounded-card border border-primary/30 bg-card p-5 sm:grid-cols-2"
    >
      <h3 className="text-xl sm:col-span-2">{d.id ? "تعديل الحالة" : "حالة جديدة"}</h3>
      <PhotoPicker label="صورة قبل" value={d.beforeUrl} upload={upload} onError={setError} onChange={(beforeUrl) => setD((prev) => ({ ...prev, beforeUrl }))} />
      <PhotoPicker label="صورة بعد" value={d.afterUrl} upload={upload} onError={setError} onChange={(afterUrl) => setD((prev) => ({ ...prev, afterUrl }))} />
      {d.beforeUrl && d.afterUrl && (
        <div className="sm:col-span-2">
          <p className="mb-1.5 text-xs text-muted-foreground">هيك بتطلع بالموقع (اسحبي):</p>
          <BeforeAfterSlider before={d.beforeUrl} after={d.afterUrl} alt={d.title || "معاينة"} className="max-w-md" />
        </div>
      )}
      <label className="text-sm">
        نوع الحالة
        <input list="case-categories" value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })} placeholder="تبييض، تلبيس، تقويم…" className={`${field} mt-1.5`} />
        <datalist id="case-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
      </label>
      <label className="text-sm">
        عنوان قصير
        <input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="تبييض بجلسة واحدة" className={`${field} mt-1.5`} />
      </label>
      <label className="text-sm sm:col-span-2">
        وصف (اختياري)
        <textarea rows={2} value={d.description ?? ""} onChange={(e) => setD({ ...d, description: e.target.value || null })} className={`${field} mt-1.5 h-auto py-2`} />
      </label>

      <fieldset className="rounded-field border border-accent/50 bg-accent/5 p-4 sm:col-span-2">
        <legend className="flex items-center gap-2 px-1 text-sm">
          <ShieldCheck className="size-4 text-accent" strokeWidth={1.5} aria-hidden />
          موافقة المريض (إجباري)
        </legend>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={d.consentConfirmed} onChange={(e) => setD({ ...d, consentConfirmed: e.target.checked })} className="mt-1 size-4 accent-primary" />
          عندي موافقة مكتوبة من المريض على نشر هالصور، وما في اسمه ولا وجهه كامل.
        </label>
        <input value={d.consentNote ?? ""} onChange={(e) => setD({ ...d, consentNote: e.target.value || null })} placeholder="وين محفوظة الموافقة؟ (اختياري، ما بيطلع بالموقع)" className={`${field} mt-3`} />
      </fieldset>

      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" checked={d.visible} onChange={(e) => setD({ ...d, visible: e.target.checked })} className="size-4 accent-primary" />
        أظهرها بالموقع
      </label>
      {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" arrow pending={pending} disabled={!ready}>حفظ ونشر</Button>
        <Button type="button" variant="outline" onClick={onCancel}>تراجع</Button>
      </div>
    </form>
  );
}
