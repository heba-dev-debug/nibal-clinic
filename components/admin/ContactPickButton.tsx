"use client";

// "من جهات الاتصال": picks one person from the phone's contacts (Android Chrome's Contact Picker) to fill a new
// patient's name and number. Nothing else leaves the phone. Hidden where the browser can't (iPhone: its keyboard
// already offers "AutoFill Contact" on the name field).
import { useSyncExternalStore } from "react";
import { Contact } from "lucide-react";

type Picked = { name?: string[]; tel?: string[] };
type ContactsNavigator = Navigator & { contacts?: { select: (props: string[], opts?: { multiple?: boolean }) => Promise<Picked[]> } };

const supported = () => typeof navigator !== "undefined" && !!(navigator as ContactsNavigator).contacts?.select;

export default function ContactPickButton({ onPick }: { onPick: (c: { name?: string; tel?: string }) => void }) {
  const can = useSyncExternalStore(() => () => {}, supported, () => false);
  if (!can) return null;

  async function pick() {
    try {
      const [c] = await (navigator as ContactsNavigator).contacts!.select(["name", "tel"], { multiple: false });
      if (c) onPick({ name: c.name?.[0], tel: c.tel?.[0] });
    } catch {
      // closed without choosing
    }
  }

  return (
    <button type="button" onClick={pick} className="mt-3 me-3 inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
      <Contact className="size-4" strokeWidth={1.5} aria-hidden />
      من جهات الاتصال
    </button>
  );
}
