import { MessageCircleWarning } from "lucide-react";

// D-26, task 3.7: the appointment changed and the patient hasn't been messaged yet.
export default function NotSentBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 text-xs text-accent">
      <MessageCircleWarning className="size-3.5" strokeWidth={1.75} aria-hidden />
      لسا ما انبعتت رسالة للمريض
    </span>
  );
}
