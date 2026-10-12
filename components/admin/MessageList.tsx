"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import WhatsAppIcon from "../WhatsAppIcon";
import { whatsappUrl } from "../site-links";
import { formatClock, formatDay } from "./admin-format";

export type MessageItem = { id: string; name: string; phone: string; startsAt?: string; detail?: string; text: string; sent?: boolean; late?: boolean };

// One screen to send many ready WhatsApp messages (D-26): reminders, closures, debts.
// Each tap opens WhatsApp with the text; the row turns "انبعتت" and the counter moves.
export default function MessageList({ items, onSent }: { items: MessageItem[]; onSent?: (id: string) => void }) {
  const [sent, setSent] = useState<Set<string>>(new Set(items.filter((i) => i.sent).map((i) => i.id)));

  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground" role="status">
        انبعت <span className="font-medium text-foreground">{sent.size}</span> من {items.length}
      </p>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full bg-primary transition-[width]" style={{ width: `${items.length ? (sent.size / items.length) * 100 : 0}%` }} />
      </div>
      <ul className="divide-y divide-border rounded-card border border-border/70 bg-card">
        {items.map((item) => {
          const done = sent.has(item.id);
          return (
            <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
              <span className="min-w-0 flex-1">
                <span className="block text-[15px]">{item.name}</span>
                <span className={`block text-xs ${item.late ? "text-destructive" : "text-muted-foreground"}`}>
                  {item.startsAt ? `${formatDay(item.startsAt)}، ${formatClock(item.startsAt)}` : null}
                  {item.detail ? `${item.startsAt ? " · " : ""}${item.detail}` : null}
                </span>
              </span>
              <a
                href={whatsappUrl(item.phone, item.text)}
                target="_blank"
                rel="noopener noreferrer"
                title={item.text}
                onClick={() => {
                  setSent((s) => new Set(s).add(item.id));
                  onSent?.(item.id);
                }}
                className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm ${done ? "border border-border text-primary" : "bg-primary text-primary-foreground hover:bg-primary-deep"}`}
              >
                {done ? <Check className="size-4" aria-hidden /> : <WhatsAppIcon className="size-4" />}
                {done ? "انبعتت" : "أرسل"}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
