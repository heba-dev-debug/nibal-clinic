"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { CalendarDays, CircleCheck, MapPin } from "lucide-react";
import { ButtonLink } from "../Button";
import WhatsAppIcon from "../WhatsAppIcon";
import { formatDate, formatTime } from "../format";
import { LAST_REQUEST_KEY, WHATSAPP_GREETING, whatsappUrl } from "../site-links";

type LastRequest = { number: number; startsAt: string; clinicName: string; clinicArea: string; serviceName: string };

function readLastRequest(): string | null {
  try {
    return sessionStorage.getItem(LAST_REQUEST_KEY);
  } catch {
    return null;
  }
}

// Task 3.5: what happens next, in plain words. The details come from the booking page (sessionStorage);
// if they're missing (new tab), the number alone still makes sense.
export default function RequestDone({ number, whatsapp }: { number: string | null; whatsapp: string }) {
  const raw = useSyncExternalStore(() => () => {}, readLastRequest, () => null);
  const saved: LastRequest | null = raw ? JSON.parse(raw) : null;
  const request = saved && String(saved.number) === number ? saved : null;

  return (
    <div className="text-center">
      <CircleCheck className="mx-auto mb-6 size-12 text-primary" strokeWidth={1.25} aria-hidden />
      <p className="mb-3 text-[13px] font-medium text-accent">وصلنا طلبك</p>
      <h1 className="text-4xl sm:text-5xl">شكرًا لك، طلبك قيد المراجعة</h1>
      <p className="mx-auto mt-5 max-w-md text-muted-foreground">
        تراجع الدكتورة طلبك وتؤكّده، ويصلك الرد على واتساب. قد تقترح وقتًا آخر إذا لم يكن الوقت متاحًا.
      </p>

      {(request || number) && (
        <dl className="mx-auto mt-10 max-w-md divide-y divide-border rounded-card border border-border bg-card text-start text-sm">
          {number && (
            <div className="flex justify-between px-5 py-4">
              <dt className="text-muted-foreground">رقم الطلب</dt>
              <dd className="font-medium" dir="ltr">#{number}</dd>
            </div>
          )}
          {request && (
            <>
              <div className="flex justify-between gap-4 px-5 py-4">
                <dt className="text-muted-foreground">الخدمة</dt>
                <dd>{request.serviceName}</dd>
              </div>
              <div className="flex justify-between gap-4 px-5 py-4">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <CalendarDays className="size-4" strokeWidth={1.5} aria-hidden />
                  الموعد المطلوب
                </dt>
                <dd>
                  {formatDate(request.startsAt)}، {formatTime(request.startsAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 px-5 py-4">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="size-4" strokeWidth={1.5} aria-hidden />
                  العيادة
                </dt>
                <dd>{request.clinicName}</dd>
              </div>
              <div className="flex justify-between gap-4 px-5 py-4">
                <dt className="text-muted-foreground">الحالة</dt>
                <dd className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-status-pending" aria-hidden />
                  بانتظار تأكيد الدكتورة
                </dd>
              </div>
            </>
          )}
        </dl>
      )}

      {/* Task 4.4: optional account, so the patient can follow the request and answer a proposed time */}
      <p className="mx-auto mt-8 max-w-md rounded-field bg-secondary px-5 py-4 text-sm">
        تابع طلباتك وردّ على الأوقات المقترحة بسهولة:{" "}
        <Link href="/account/register" className="font-medium text-primary hover:underline">
          أنشئ حسابًا بنفس رقمك
        </Link>
      </p>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/" variant="outline">
          العودة للرئيسية
        </ButtonLink>
        <a
          href={whatsappUrl(whatsapp, number ? `مرحبًا، بخصوص طلب الموعد رقم ${number}` : WHATSAPP_GREETING)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary-deep"
        >
          <WhatsAppIcon className="size-4" />
          تواصل عبر واتساب
        </a>
      </div>
    </div>
  );
}
