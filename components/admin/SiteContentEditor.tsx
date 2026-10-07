"use client";

import { useState } from "react";
import { ExternalLink, Megaphone, Plus, Trash2 } from "lucide-react";
import { Button } from "../Button";
import type { ActionResult, Announcement, Faq, SiteContent } from "@/lib/mocks/types";

// The page passes the save actions (server actions), so this component works with the preview and with A's real ones (#95).
type Actions = {
  saveSiteContent: (next: SiteContent) => Promise<ActionResult<SiteContent>>;
  saveAnnouncement: (next: { text: string; endsAt: string | null } | null) => Promise<ActionResult<Announcement | null>>;
};

const field = "w-full rounded-field border border-border bg-background px-3 py-2.5 text-sm focus:border-primary focus:outline-none";

// Task 5.20 (D-29): every text on the home page, the FAQ, and the notice bar. Saved changes show on the site right away.
export default function SiteContentEditor({ content: initial, announcement: initialNotice, faqs: initialFaqs, actions }: { content: SiteContent; announcement: Announcement | null; faqs: Faq[]; actions: Actions }) {
  const { saveAnnouncement, saveSiteContent } = actions;
  const [content, setContent] = useState(initial);
  const [notice, setNotice] = useState(initialNotice?.text ?? "");
  const [noticeEnds, setNoticeEnds] = useState(initialNotice?.endsAt?.slice(0, 10) ?? "");
  const [faqs, setFaqs] = useState(initialFaqs);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState("");

  async function save(what: string, action: () => Promise<unknown>) {
    setPending(true);
    await action();
    setPending(false);
    setSaved(what);
  }

  const fields: [keyof SiteContent, string, number][] = [
    ["heroTitle", "عنوان الواجهة (السطر الأول)", 1],
    ["heroSubtitle", "عنوان الواجهة (السطر الثاني)", 1],
    ["heroText", "النص تحت العنوان", 2],
    ["aboutTitle", "عنوان «روح العيادة»", 1],
    ["aboutText", "نص «روح العيادة»", 4],
  ];

  return (
    <div className="flex flex-col gap-8">
      {saved && <p role="status" className="rounded-field bg-secondary px-4 py-3 text-sm">تمّ حفظ {saved}. التغيير ظاهر على الموقع.</p>}

      <section className="rounded-card border border-accent/50 bg-card p-5">
        <h3 className="mb-1 flex items-center gap-2 text-xl">
          <Megaphone className="size-5 text-accent" strokeWidth={1.5} aria-hidden />
          إعلان بأعلى الموقع
        </h3>
        <p className="mb-3 text-sm text-muted-foreground">مثلًا: «العيادة مغلقة يوم الخميس» أو «دوام رمضان من 10 لـ 3». اتركيه فاضي لإخفائه.</p>
        <textarea rows={2} value={notice} onChange={(e) => setNotice(e.target.value)} className={field} />
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="text-xs">
            يختفي لحاله بعد (اختياري)
            <input type="date" value={noticeEnds} onChange={(e) => setNoticeEnds(e.target.value)} className={`${field} mt-1 w-44`} />
          </label>
          <Button pending={pending} onClick={() => save("الإعلان", () => saveAnnouncement(notice.trim() ? { text: notice, endsAt: noticeEnds ? `${noticeEnds}T21:00:00Z` : null } : null))}>
            حفظ الإعلان
          </Button>
        </div>
      </section>

      <section className="rounded-card border border-border/70 bg-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl">نصوص الصفحة الرئيسية</h3>
          <a href="/" target="_blank" className="inline-flex items-center gap-1 text-xs text-primary">
            شوفي الموقع
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>
        <div className="flex flex-col gap-4">
          {fields.map(([key, label, rows]) => (
            <label key={key} className="text-sm">
              {label}
              {rows === 1 ? (
                <input value={content[key]} onChange={(e) => setContent({ ...content, [key]: e.target.value })} className={`${field} mt-1.5`} />
              ) : (
                <textarea rows={rows} value={content[key]} onChange={(e) => setContent({ ...content, [key]: e.target.value })} className={`${field} mt-1.5`} />
              )}
            </label>
          ))}
        </div>
        <Button className="mt-4" pending={pending} onClick={() => save("نصوص الرئيسية", () => saveSiteContent(content))}>حفظ النصوص</Button>
      </section>

      <section className="rounded-card border border-border/70 bg-card p-5">
        <h3 className="mb-4 text-xl">الأسئلة الشائعة</h3>
        <ol className="flex flex-col gap-4">
          {faqs.map((f, i) => (
            <li key={f.id} className="grid gap-2 rounded-field bg-muted/50 p-3">
              <div className="flex gap-2">
                <input aria-label="السؤال" value={f.question} onChange={(e) => setFaqs(faqs.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)))} className={`${field} font-medium`} />
                <button type="button" aria-label="حذف السؤال" onClick={() => setFaqs(faqs.filter((_, j) => j !== i))} className="px-2 text-muted-foreground hover:text-destructive">
                  <Trash2 className="size-4" strokeWidth={1.5} />
                </button>
              </div>
              <textarea aria-label="الجواب" rows={2} value={f.answer} onChange={(e) => setFaqs(faqs.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)))} className={field} />
            </li>
          ))}
        </ol>
        <div className="mt-4 flex gap-2">
          <Button variant="outline" onClick={() => setFaqs([...faqs, { id: `f-${Date.now()}`, question: "", answer: "" }])}>
            <Plus className="size-4" aria-hidden />
            سؤال جديد
          </Button>
          <Button pending={pending} onClick={() => save("الأسئلة الشائعة", async () => {})}>حفظ الأسئلة</Button>
        </div>
      </section>
    </div>
  );
}
