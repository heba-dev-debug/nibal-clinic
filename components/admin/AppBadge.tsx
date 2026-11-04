"use client";

// The number on the dashboard app's icon (home screen): requests still waiting for the doctor. The service worker
// sets it when a notification arrives; this keeps it right while she uses the app (0 clears it).
import { useEffect } from "react";

type BadgeNavigator = Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };

export default function AppBadge({ count }: { count: number }) {
  useEffect(() => {
    const nav = navigator as BadgeNavigator;
    if (!nav.setAppBadge) return; // not every browser has it (iPhone: only the app added to the home screen)
    (count > 0 ? nav.setAppBadge(count) : nav.clearAppBadge?.())?.catch(() => {});
  }, [count]);
  return null;
}
