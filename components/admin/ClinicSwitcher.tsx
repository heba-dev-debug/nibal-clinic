"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Clinic } from "@/lib/mocks/types"; // MOCK until #80

// D-25: every dashboard page can show one clinic or both. The choice lives in ?clinic= so links and reloads keep it.
export default function ClinicSwitcher({ clinics }: { clinics: Clinic[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get("clinic") ?? "all";

  function pick(slug: string) {
    const next = new URLSearchParams(params);
    if (slug === "all") next.delete("clinic");
    else next.set("clinic", slug);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const options = [{ slug: "all", label: "الكل" }, ...clinics.map((c) => ({ slug: c.slug, label: c.name.replace("عيادة ", "") }))];

  return (
    <div role="radiogroup" aria-label="العيادة" className="inline-flex rounded-full border border-border bg-card p-1 text-sm">
      {options.map((o) => (
        <button
          key={o.slug}
          type="button"
          role="radio"
          aria-checked={current === o.slug}
          onClick={() => pick(o.slug)}
          className="rounded-full px-3.5 py-1.5 whitespace-nowrap transition-colors aria-checked:bg-primary aria-checked:text-primary-foreground sm:px-4"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
