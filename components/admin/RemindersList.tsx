"use client";

// Tomorrow's reminders (5.19): the shared message list, and each "أرسل" is saved, so after a refresh (or on another
// device) the patient still shows as reminded.
import MessageList, { type MessageItem } from "./MessageList";
import { markReminded } from "@/lib/actions/admin/appointments";

export default function RemindersList({ items }: { items: MessageItem[] }) {
  return <MessageList items={items} onSent={(id) => void markReminded(id)} />;
}
