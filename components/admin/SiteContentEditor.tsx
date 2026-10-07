"use client";

import { useState } from "react";
import { ExternalLink, Megaphone } from "lucide-react";
import { Button } from "../Button";
import type { ActionResult } from "@/lib/actions/types";
import type { Announcement, SiteContent } from "@/lib/queries/types";
import { addDays, hebronToIso } from "@/lib/queries/time";

// The page passes the save actions (server actions), so this component works with the preview and with A's real ones (#95).
type Actions = {
  saveSiteContent: (next: SiteContent) => Promise<ActionResult<SiteContent>>;
  saveAnnouncement: (next: { text: string; endsAt: string | null } | null) => Promise<ActionResult<Announcement | null>>;
};

const field = "w-full rounded-field border border-border bg-background px-3 py-2.5 text-sm focus:border-primary focus:outline-none";

// Task 5.20 (D-29): every text on the home page and the notice bar. Saved changes show on the site right away.
export default function SiteContentEditor({ content: initial, announcement: initialNotice, actions }: { content: SiteContent; announcement: Announcement | null; actions: Actions }) {
  const { saveAnnouncement, saveSiteContent } = actions;
  const [content, setContent] = useState(initial);
  const [notice, setNotice] = useState(initialNotice?.text ?? "");
  // the last day it shows, in Hebron (it ends at the start of the next day)
  const [noticeEnds, setNoticeEnds] = useState(initialNotice?.endsAt ? lastDay(initialNotice.endsAt) : "");
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");

  async function save(what: string, action: () => Promise<ActionResult<unknown>>) {
    setPending(true);
    setError("");
    setSaved("");
    const result = await action();
    setPending(false);
    if (result.ok) setSaved(what);
    else setError(result.error.message);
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
      {error && <p role="alert" className="rounded-field bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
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
          <Button pending={pending} onClick={() => save("الإعلان", () => saveAnnouncement(notice.trim() ? { text: notice, endsAt: noticeEnds ? hebronToIso(addDays(noticeEnds, 1)) : null } : null))}>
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

    </div>
  );
}

function lastDay(endsAt: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Hebron" }).format(new Date(Date.parse(endsAt) - 1));
}
