"use client";

import { useState, useSyncExternalStore } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { useAdminActions } from "./AdminActions";
import { fromB64url } from "@/lib/notify/web-push";

type State = "unsupported" | "ios-install" | "default" | "granted" | "denied";

function readState(): State {
  if (typeof window === "undefined") return "default";
  const ios = /iPhone|iPad/.test(navigator.userAgent);
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  if (ios && !standalone) return "ios-install";
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) return "unsupported";
  return Notification.permission as State;
}

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

/** This browser's push address, saved on the server (again is fine: the same browser replaces its row). */
async function subscribe(save: ReturnType<typeof useAdminActions>["savePushDevice"]): Promise<string | null> {
  if (!PUBLIC_KEY) return null; // no keys yet (local preview): permission only
  // scope "/": with "/admin/", the dashboard's home "/admin" was outside it and `ready` never resolved.
  // The worker only shows notifications (no fetch handler), so covering the whole site changes nothing else.
  await navigator.serviceWorker.register("/admin-sw.js", { scope: "/" });
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64url(PUBLIC_KEY) }));
  const json = sub.toJSON();
  const result = await save({ endpoint: sub.endpoint, keys: { p256dh: json.keys!.p256dh, auth: json.keys!.auth }, userAgent: navigator.userAgent });
  return result.ok ? null : result.error.message;
}

// D-26 / task 3.6: the doctor turns on new-request notifications on this phone, and can send herself a test.
export default function EnablePushButton() {
  const { savePushDevice, sendTestPush } = useAdminActions();
  const initial = useSyncExternalStore(() => () => {}, readState, () => "default" as State);
  const [state, setState] = useState<State | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const current = state ?? initial;

  async function enable() {
    setBusy(true);
    setNote("");
    const result = await Notification.requestPermission();
    setState(result as State);
    if (result === "granted") {
      const error = await subscribe(savePushDevice).catch(() => "ما قدرنا نفعّل الإشعارات على هذا الجهاز.");
      if (error) setNote(error);
    }
    setBusy(false);
  }

  async function test() {
    setBusy(true);
    setNote("");
    const error = await subscribe(savePushDevice).catch(() => "ما قدرنا نفعّل الإشعارات على هذا الجهاز.");
    const result = error ? null : await sendTestPush();
    setBusy(false);
    setNote(error ?? (result && !result.ok ? result.error.message : "انبعت إشعار تجريبي، لازم يوصلك هلّق."));
  }

  if (current === "granted") {
    return (
      <span className="relative inline-flex items-center gap-2 text-xs text-muted-foreground">
        <BellRing className="size-4 text-primary" strokeWidth={1.5} aria-hidden />
        الإشعارات مفعّلة
        <button type="button" disabled={busy} onClick={test} className="text-primary hover:underline disabled:opacity-50">جرّبي</button>
        {note && <span role="status" className="absolute top-full z-10 mt-2 w-60 rounded-field border border-border bg-card p-3 leading-relaxed shadow-lg ltr:right-0 rtl:left-0">{note}</span>}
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
    <span className="relative inline-flex">
      <button type="button" disabled={busy} onClick={enable} className="inline-flex items-center gap-2 text-xs text-primary hover:underline disabled:opacity-50">
        <Bell className="size-4" strokeWidth={1.5} aria-hidden />
        فعّل الإشعارات على هذا الجهاز
      </button>
      {note && <span role="alert" className="absolute top-full z-10 mt-2 w-60 rounded-field border border-border bg-card p-3 text-xs leading-relaxed shadow-lg ltr:right-0 rtl:left-0">{note}</span>}
    </span>
  );
}
