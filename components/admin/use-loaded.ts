"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Loads data for a key (like BookingSteps): null while loading, then the result. An empty key loads nothing.
 * An answer for an old key is dropped, so a quick change of day never shows the previous day's times.
 */
export function useLoaded<T>(key: string, load: () => Promise<T>): T | null {
  const [result, setResult] = useState<{ key: string; data: T } | null>(null);
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });
  useEffect(() => {
    if (!key) return;
    let alive = true;
    loader.current().then((data) => alive && setResult({ key, data }));
    return () => {
      alive = false;
    };
  }, [key]);
  return key && result?.key === key ? result.data : null;
}
