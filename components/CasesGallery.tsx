"use client";

import { useState } from "react";
import BeforeAfterSlider from "./BeforeAfterSlider";
import type { GalleryItem } from "@/lib/mocks/types"; // MOCK until #32: then "@/lib/queries/types"

// Task 2.6: the cases page body: type chips on top, then one card per case.
export default function CasesGallery({ items }: { items: GalleryItem[] }) {
  const categories = [...new Set(items.map((i) => i.category))];
  const [active, setActive] = useState("all");
  const list = active === "all" ? items : items.filter((i) => i.category === active);

  return (
    <div>
      {categories.length > 1 && (
        <div role="radiogroup" aria-label="نوع الحالة" className="mb-8 flex flex-wrap gap-2">
          {[["all", "الكل"], ...categories.map((c) => [c, c])].map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={active === key}
              onClick={() => setActive(key)}
              className="rounded-full border border-border bg-card px-4 py-2 text-sm transition-colors aria-checked:border-primary aria-checked:bg-primary aria-checked:text-primary-foreground"
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {list.map((item) => (
          <article key={item.id} className="rounded-card border border-border/70 bg-card p-3">
            <BeforeAfterSlider before={item.beforeUrl} after={item.afterUrl} alt={item.title} />
            <div className="px-2 pt-4 pb-2">
              <p className="text-xs text-accent">{item.category}</p>
              <h2 className="mt-1 text-2xl">{item.title}</h2>
              {item.description && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
