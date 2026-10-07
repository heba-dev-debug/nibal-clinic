"use client";

import { useState, useSyncExternalStore } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";

type State = "unsupported" | "ios-install" | "default" | "granted" | "denied";

function readState(): State {
  if (typeof window === "undefined") return "default";
  const ios = /iPhone|iPad/.test(navigator.userAgent);
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  if (ios && !standalone) return "ios-install";
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return "unsupported";
  return Notification.permission as State;
}

// D-26 / task 3.6: the doctor turns on new-request notifications on this phone.
// The browser part is here; A's lib/notify/push.ts saves the subscription (TODO when it lands).
export default function EnablePushButton() {
  const initial = useSyncExternalStore(() => () => {}, readState, () => "default" as State);
  const [state, setState] = useState<State | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const current = state ?? initial;

  async function enable() {
    const result = await Notification.requestPermission();
    setState(result as State);
    // A: register public/admin-sw.js and send the PushSubscription to the server here.
  }

  if (current === "granted") {
    return (
      <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
        <BellRing className="size-4 text-primary" strokeWidth={1.5} aria-hidden />
        الإشعارات مفعّلة
      </span>
    );
  }

  if (current === "ios-install") {
    return (
      <div className="relative">
        <button type="button" onClick={() => setShowHelp((v) => !v)} className="inline-flex items-center gap-2 text-xs text-primary">
          <Bell className="size-4" strokeWidth={1.5} aria-hidden />
          فعّل الإشعارات
        </button>
        {showHelp && (
          <p className="absolute top-full z-10 mt-2 w-64 rounded-field border border-border bg-card p-3 text-xs leading-relaxed shadow-lg ltr:right-0 rtl:left-0">
            على آيفون: اكبس زر المشاركة في Safari ← «إضافة إلى الشاشة الرئيسية»، وافتح اللوحة من الأيقونة، ثم فعّل الإشعارات.
          </p>
        )}
      </div>
    );
  }

  if (current === "denied" || current === "unsupported") {
    return (
      <span className="inline-flex items-center gap-2 text-xs text-muted-foreground" title="فعّلها من إعدادات المتصفح">
        <BellOff className="size-4" strokeWidth={1.5} aria-hidden />
        الإشعارات متوقفة
      </span>
    );
  }

  return (
    <button type="button" onClick={enable} className="inline-flex items-center gap-2 text-xs text-primary hover:underline">
      <Bell className="size-4" strokeWidth={1.5} aria-hidden />
      فعّل الإشعارات على هذا الجهاز
    </button>
  );
}
