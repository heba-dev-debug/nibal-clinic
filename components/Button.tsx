import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

type Variant = "primary" | "light" | "outline";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors disabled:pointer-events-none disabled:opacity-60";

const variants: Record<Variant, string> = {
  // green on light backgrounds
  primary: "bg-primary text-primary-foreground hover:bg-primary-deep",
  // white on the hero photo and the green bands
  light: "bg-primary-foreground text-primary hover:bg-secondary",
  outline: "border border-border text-primary hover:bg-muted",
};

const sizes = { md: "h-11 px-6 text-sm", lg: "h-12 px-7 text-[15px]" };

type Common = { variant?: Variant; size?: keyof typeof sizes; arrow?: boolean; children: ReactNode; className?: string };

function classes({ variant = "primary", size = "md", className = "" }: Common) {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`;
}

function Content({ children, arrow }: { children: ReactNode; arrow?: boolean }) {
  return (
    <>
      {children}
      {arrow && <ArrowLeft className="size-4" aria-hidden />}
    </>
  );
}

/** A link styled as the design's pill button. */
export function ButtonLink({ href, ...props }: Common & { href: string }) {
  return (
    <Link href={href} className={classes(props)}>
      <Content arrow={props.arrow}>{props.children}</Content>
    </Link>
  );
}

/** A real button. `pending` disables it and shows "جاري…" (no double submits). */
export function Button({
  pending,
  variant,
  size,
  arrow,
  className,
  children,
  ...rest
}: Common & { pending?: boolean } & Omit<ComponentProps<"button">, "children" | "className">) {
  return (
    <button {...rest} disabled={pending || rest.disabled} className={classes({ variant, size, className, children })}>
      {pending ? "جاري…" : <Content arrow={arrow}>{children}</Content>}
    </button>
  );
}
