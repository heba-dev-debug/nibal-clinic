"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronsLeftRight } from "lucide-react";

type Props = { before: string; after: string; alt: string; className?: string };

// Task 2.6 (D-19): drag across the photo to compare. "قبل" sits on the right (where Arabic reading starts).
// A transparent range input does the work, so touch, mouse and arrow keys all move it.
export default function BeforeAfterSlider({ before, after, alt, className = "" }: Props) {
  const [pos, setPos] = useState(50); // % from the left edge where "before" begins

  return (
    <div className={`relative isolate aspect-[4/3] overflow-hidden rounded-card bg-muted select-none ${className}`} dir="ltr">
      <Image src={after} alt={`${alt}: بعد`} fill unoptimized sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" draggable={false} />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
        <Image src={before} alt={`${alt}: قبل`} fill unoptimized sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" draggable={false} />
      </div>

      <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-primary-deep/70 px-3 py-1 text-xs text-primary-foreground">قبل</span>
      <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-primary-foreground/85 px-3 py-1 text-xs text-primary">بعد</span>

      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-primary-foreground shadow" style={{ left: `${pos}%` }}>
        <span className="absolute top-1/2 left-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary-foreground text-primary shadow-md">
          <ChevronsLeftRight className="size-5" aria-hidden />
        </span>
      </div>

      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label={`قارن قبل وبعد: ${alt}`}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
