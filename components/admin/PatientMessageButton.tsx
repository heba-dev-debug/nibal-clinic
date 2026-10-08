"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import WhatsAppIcon from "../WhatsAppIcon";
import { whatsappUrl } from "../site-links";
import { useAdminActions } from "./AdminActions";
import type { PatientMessage } from "@/lib/actions/types";

// D-26: after accepting, rejecting, proposing or cancelling, the doctor sends the ready message from her own WhatsApp.
export default function PatientMessageButton({ appointmentId, message, sent: initiallySent = false, onSent }: { appointmentId: string; message: PatientMessage; sent?: boolean; onSent?: () => void }) {
  const { markPatientNotified } = useAdminActions();
  const [sent, setSent] = useState(initiallySent);

  return (
    <div className="rounded-field bg-secondary p-4">
      <p className="mb-3 text-xs leading-relaxed text-muted-foreground">«{message.text}»</p>
      <a
        href={whatsappUrl(message.phone, message.text)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          setSent(true);
          onSent?.();
          void markPatientNotified(appointmentId);
        }}
        className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors ${
          sent ? "border border-border text-primary" : "bg-primary text-primary-foreground hover:bg-primary-deep"
        }`}
      >
        {sent ? <Check className="size-4" aria-hidden /> : <WhatsAppIcon className="size-4" />}
        {sent ? "انبعتت، أرسل مرة ثانية" : "أرسل للمريض عبر واتساب"}
      </a>
    </div>
  );
}
