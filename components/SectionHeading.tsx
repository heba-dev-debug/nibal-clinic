import type { ReactNode } from "react";

/** The small sand-colored line above a heading ("عناية تبدأ بك"). */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`mb-3 text-[13px] font-medium text-accent ${className}`}>{children}</p>;
}

type SectionHeadingProps = {
  eyebrow: ReactNode;
  title: ReactNode;
  /** Short text beside the title on wide screens (the design's services header). */
  aside?: ReactNode;
  /** Text under the title. */
  lead?: ReactNode;
  align?: "start" | "center";
  /** For headings on the green bands. */
  onDark?: boolean;
};

export default function SectionHeading({ eyebrow, title, aside, lead, align = "start", onDark }: SectionHeadingProps) {
  const center = align === "center";
  return (
    <div className={`mb-12 flex flex-col gap-4 ${aside ? "md:flex-row md:items-end md:justify-between" : ""} ${center ? "items-center text-center" : ""}`}>
      <div>
        <Eyebrow className={onDark ? "text-accent-light" : ""}>{eyebrow}</Eyebrow>
        <h2 className="text-3xl sm:text-4xl">{title}</h2>
        {lead && <p className={`mt-4 max-w-xl text-[15px] ${onDark ? "text-primary-foreground/70" : "text-muted-foreground"} ${center ? "mx-auto" : ""}`}>{lead}</p>}
      </div>
      {aside && <p className="max-w-xs text-sm text-muted-foreground md:text-start">{aside}</p>}
    </div>
  );
}
