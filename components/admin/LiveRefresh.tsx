"use client";

// The dashboard updates by itself: a new booking request (or a change to one) refreshes the page's data at once,
// and so does coming back to the app after it sat in the background. Nothing is shown; it only refreshes.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// A card that is showing a ready WhatsApp message holds the refresh: refreshing would move or remove the card (the
// request isn't "new" any more) and take the "send" button with it. The refresh waits until it's sent or left.
let holds = 0;
let waiting: (() => void) | null = null;
export function holdRefresh(): () => void {
  holds++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds--;
    if (holds === 0 && waiting) {
      const run = waiting;
      waiting = null;
      run();
    }
  };
}

export default function LiveRefresh() {
  const router = useRouter();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    // several changes in a row (accepting a request writes more than once) make one refresh
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (holds > 0) waiting = () => router.refresh();
        else router.refresh();
      }, 400);
    };

    const supabase = createClient();
    const channel = supabase
      .channel("admin-appointments")
      .on("postgres_changes", { event: "*", schema: "public", table: "appointments" }, refresh)
      .subscribe();

    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(timer);
      waiting = null;
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [router]);

  return null;
}
