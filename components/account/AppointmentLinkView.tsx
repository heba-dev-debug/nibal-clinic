"use client";

import { useState } from "react";
import { CalendarPlus, MapPin } from "lucide-react";
import { ButtonLink } from "../Button";
import StatusBadge from "./StatusBadge";
import ProposalResponse from "./ProposalResponse";
import { downloadIcs } from "./ics";
import { formatDate, formatTime } from "../format";
import { BOOK_HREF } from "../site-links";
import { cancelByToken } from "@/lib/mocks/account"; // MOCK until 3.9: then "@/lib/actions"
import type { PublicAppointment } from "@/lib/mocks/types";

// Task 3.9 (D-33): one appointment, opened from the link in the WhatsApp message. No login.
export default function AppointmentLinkView({ token, appointment }: { token: string; appointment: PublicAppointment }) {
  const [a, setA] = useState(appointment);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function cancel() {
    setPending(true);
    setError("");
    const result = await cancelByToken(token);
    setPending(false);
    setConfirming(false);
    if (result.ok) setA({ ...a, status: "cancelled", canCancel: false });
    else setError(result.error.message);
  }

  const upcoming = ["requested", "proposed", "confirmed"].includes(a.status);

  return (
    <div>
      <p className="mb-3 text-[13px] font-medium text-accent">
        موعد رقم <span dir="ltr">#{a.number}</span>
      </p>
      <h1 className="text-4xl">أهلًا {a.firstName}</h1>

      <article className="mt-8 rounded-card border border-border/70 bg-card p-6 sm:p-8">
        <StatusBadge status={a.status} />
        <h2 className="mt-3 text-2xl">{a.serviceName}</h2>

        {a.status === "proposed" && a.proposal ? (
          <div className="mt-5 border-t border-border pt-5">
            <ProposalResponse token={a.proposal.token} clinicName={a.clinicName} requestedStartsAt={a.proposal.requestedStartsAt} proposedStartsAt={a.startsAt} />
          </div>
        ) : (
          <p className={`mt-2 text-lg ${a.status === "cancelled" ? "text-muted-foreground line-through" : ""}`}>
            {formatDate(a.startsAt)}، {formatTime(a.startsAt)}
          </p>
        )}

        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="size-4" strokeWidth={1.5} aria-hidden />
          {a.clinicName}
          {a.clinicAddress && ` · ${a.clinicAddress}`}
          {a.mapUrl && (
            <a href={a.mapUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
              الخريطة
            </a>
          )}
        </p>

        {a.status === "requested" && <p className="mt-4 rounded-field bg-accent/10 px-4 py-3 text-sm">طلبك وصل، وبانتظار تأكيد الدكتورة. بيوصلك الرد على واتساب.</p>}
        {a.status === "cancelled" && (
          <p className="mt-4 rounded-field bg-muted px-4 py-3 text-sm">
            هذا الموعد ملغى{a.cancelReason ? `: ${a.cancelReason}` : "."}
          </p>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}

        {upcoming && (
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-5 text-sm">
            {a.status === "confirmed" && (
              <button type="button" onClick={() => downloadIcs(a)} className="inline-flex items-center gap-2 text-primary hover:underline">
                <CalendarPlus className="size-4" strokeWidth={1.5} aria-hidden />
                أضف إلى التقويم
              </button>
            )}
            {a.canCancel &&
              (confirming ? (
                <span className="flex flex-wrap items-center gap-3">
                  <span>متأكد من إلغاء الموعد؟</span>
                  <button type="button" onClick={cancel} disabled={pending} className="font-medium text-destructive hover:underline">
                    {pending ? "جاري…" : "نعم، ألغِ الموعد"}
                  </button>
                  <button type="button" onClick={() => setConfirming(false)} className="text-muted-foreground hover:underline">تراجع</button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirming(true)} className="text-muted-foreground hover:text-destructive">
                  إلغاء الموعد
                </button>
              ))}
          </div>
        )}
      </article>

      {a.status === "cancelled" && (
        <ButtonLink href={BOOK_HREF} arrow className="mt-6">
          احجز موعدًا جديدًا
        </ButtonLink>
      )}
    </div>
  );
}
