"use client"; // Error boundaries must be Client Components

import ErrorPage from "./error";
import { fontClasses } from "./fonts";
import "./globals.css";
import { titled } from "@/lib/brand";

// Task 0.11: errors in the root layout. This replaces app/layout.tsx, so it brings its own <html>, fonts and styles.
export default function GlobalError(props: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="ar" dir="rtl" className={`${fontClasses} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <title>{titled("حدث خطأ")}</title>
        <ErrorPage {...props} />
      </body>
    </html>
  );
}
