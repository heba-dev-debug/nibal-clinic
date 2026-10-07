import Link from "next/link";
import type { LucideIcon } from "lucide-react";

type StatCardProps = { label: string; value: string | number; icon: LucideIcon; href?: string; highlight?: boolean };

// One number on the dashboard home (R-6). Highlighted when it needs action (new requests).
export default function StatCard({ label, value, icon: Icon, href, highlight }: StatCardProps) {
  const body = (
    <>
      <Icon className={`size-5 ${highlight ? "text-accent" : "text-primary"}`} strokeWidth={1.5} aria-hidden />
      <p className="mt-4 text-2xl font-medium sm:text-3xl" dir="ltr">
        <span className="block text-start">{value}</span>
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </>
  );
  const cls = `block rounded-card border bg-card p-5 transition-colors ${highlight ? "border-accent/60" : "border-border/70"}`;
  return href ? (
    <Link href={href} className={`${cls} hover:border-primary/40`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
