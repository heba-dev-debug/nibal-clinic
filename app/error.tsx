"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/Button";

// Task 0.11: any error inside a page shows this calm Arabic page instead of a blank or English screen.
// It matches the 404 page. global-error.tsx reuses it for errors in the root layout.
export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="page-container flex flex-1 flex-col items-center justify-center py-32 text-center">
      <h1 className="text-4xl sm:text-5xl">عذرًا، حدث خطأ غير متوقع</h1>
      <p className="mt-5 max-w-md text-muted-foreground">
        لم نتمكّن من عرض هذه الصفحة الآن. حاول مرة أخرى بعد لحظات، أو ارجع للصفحة الرئيسية.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/" variant="outline">
          الصفحة الرئيسية
        </ButtonLink>
        <Button type="button" onClick={() => retry()}>
          حاول مرة أخرى
        </Button>
      </div>
      {/* Server errors reach the browser without details; the digest matches the server log. */}
      {error.digest && (
        <p className="mt-10 text-xs text-muted-foreground">
          رمز الخطأ: <span dir="ltr">{error.digest}</span>
        </p>
      )}
    </section>
  );
}
