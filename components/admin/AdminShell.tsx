"use client";

import { useCallback, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { BellRing, CalendarDays, CalendarOff, Ellipsis, Images, Inbox, LayoutDashboard, LogOut, Settings, Users, Wallet, type LucideIcon } from "lucide-react";
import ClinicSwitcher from "./ClinicSwitcher";
import EnablePushButton from "./EnablePushButton";
import AdminSearch from "./AdminSearch";
import QuickAppointment from "./QuickAppointment";
import { RequestHandledProvider } from "./AdminActions";
import type { Clinic, Permission, ServiceCard } from "@/lib/queries/types";
import { BRAND } from "@/lib/brand";
import { DEMO_MODE } from "@/lib/demo";

type NavItem = { href: string; label: string; icon: LucideIcon; badge?: number; needs: Permission };

type AdminShellProps = {
  /** "/admin" in the real dashboard, "/dev/admin-preview" for the preview. */
  base: string;
  clinics: Clinic[];
  userName: string;
  newRequests: number;
  /** For the "+ موعد" dialog (D-29). */
  patients: { id: string; name: string; phone: string }[];
  services: ServiceCard[];
  /** What this person may open (D-27); pages without it stay out of the menu. Leave out = everything (preview). */
  permissions?: Permission[];
  /** Where "خروج" posts to (the real dashboard: "/admin/logout"). Leave out = no button (preview). */
  logoutHref?: string;
  children: ReactNode;
};

// The dashboard frame: a side menu on wide screens, a bottom tab bar on the phone (the doctor uses both).
export default function AdminShell({ base, clinics, userName, newRequests, patients, services, permissions, logoutHref, children }: AdminShellProps) {
  const pathname = usePathname();
  // The badge goes down as soon as she answers a request, without reloading. A fresh count from the server
  // (after a navigation that refetches the layout) replaces it.
  const [handled, setHandled] = useState({ base: newRequests, n: 0 });
  const requestsBadge = Math.max(0, newRequests - (handled.base === newRequests ? handled.n : 0));
  const markHandled = useCallback(
    () => setHandled((h) => ({ base: newRequests, n: (h.base === newRequests ? h.n : 0) + 1 })),
    [newRequests],
  );
  const params = useSearchParams();
  const qs = params.get("clinic") ? `?clinic=${params.get("clinic")}` : "";

  // `needs` matches each page's pageAccess() in app/admin/(dashboard)
  const nav: NavItem[] = ([
    { href: base, label: "الرئيسية", icon: LayoutDashboard, needs: "appointments" },
    { href: `${base}/requests`, label: "الطلبات", icon: Inbox, badge: requestsBadge, needs: "appointments" },
    { href: `${base}/calendar`, label: "التقويم", icon: CalendarDays, needs: "appointments" },
    { href: `${base}/patients`, label: "المرضى", icon: Users, needs: "patients" },
    { href: `${base}/finance`, label: "المالية", icon: Wallet, needs: "finance" },
    { href: `${base}/reminders`, label: "تذكير بكرة", icon: BellRing, needs: "appointments" },
    { href: `${base}/close`, label: "إغلاق يوم أو وقت", icon: CalendarOff, needs: "settings" },
    { href: `${base}/cases`, label: "حالاتنا (قبل وبعد)", icon: Images, needs: "settings" },
    { href: `${base}/settings`, label: "الإعدادات", icon: Settings, needs: "settings" },
  ] satisfies NavItem[]).filter((item) => !permissions || permissions.includes(item.needs));
  // Phone: four tabs + "المزيد" for the rest.
  const tabs = nav.slice(0, 4);
  const more = nav.slice(4);
  const [moreOpen, setMoreOpen] = useState(false);
  const isActive = (href: string) => (href === base ? pathname === base : pathname.startsWith(href));

  return (
    <div className="flex min-h-full flex-1">
      {/* Side menu (md and up) */}
      <aside className="sticky top-0 hidden h-svh w-60 shrink-0 flex-col border-e border-border bg-card md:flex">
        <Link href={`${base}${qs}`} className="flex items-center gap-3 px-5 py-6">
          <Image src={BRAND.logo} alt="" width={40} height={40} />
          <span className="leading-tight">
            <span className="block font-display text-lg text-primary">{BRAND.name}</span>
            <span className="text-[11px] text-muted-foreground">لوحة التحكم</span>
          </span>
        </Link>
        <nav aria-label="لوحة التحكم" className="flex-1 px-3">
          <ul className="flex flex-col gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={`${item.href}${qs}`}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="flex items-center gap-3 rounded-field px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current=page]:bg-secondary aria-[current=page]:font-medium aria-[current=page]:text-primary"
                >
                  <item.icon className="size-[18px]" strokeWidth={1.5} aria-hidden />
                  {item.label}
                  {!!item.badge && (
                    <span className="ms-auto rounded-full bg-accent px-2 text-[11px] leading-5 text-primary-foreground">{item.badge}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center justify-between gap-2 border-t border-border px-5 py-4 text-xs text-muted-foreground">
          <Link href={`${base}/account${qs}`} title="حسابي: البريد وكلمة السر" className="hover:text-primary hover:underline">{userName}</Link>
          {logoutHref && <LogoutButton href={logoutHref} />}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
          <Link href={`${base}${qs}`} className="flex items-center gap-2 md:hidden">
            <Image src="/brand/logo-mark.svg" alt="" width={32} height={32} />
            <span className="font-display text-lg text-primary">لوحة التحكم</span>
          </Link>
          <ClinicSwitcher clinics={clinics} />
          <div className="order-last w-full sm:order-none sm:w-auto">
            <AdminSearch patientHref={`${base}/patients/{id}${qs}`} />
          </div>
          <div className="flex items-center gap-4">
            {logoutHref && <LogoutButton href={logoutHref} />}
            <EnablePushButton />
            <QuickAppointment patients={patients} clinics={clinics} services={services} />
          </div>
        </header>

        <main className="flex-1 px-4 pt-6 pb-28 sm:px-6 md:pb-10">
          {DEMO_MODE && (
            <p role="note" className="mb-4 rounded-field bg-accent/15 px-4 py-2 text-center text-xs text-foreground">
              نسخة تجريبية للعرض: كل البيانات وهمية، وتغيير البريد وكلمة السر متوقف.
            </p>
          )}
          <RequestHandledProvider value={markHandled}>{children}</RequestHandledProvider>
        </main>
      </div>

      {/* Bottom tabs (phone) */}
      <nav aria-label="لوحة التحكم" className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 backdrop-blur md:hidden">
        {moreOpen && (
          <ul className="border-b border-border px-2 py-2">
            {more.map((item) => (
              <li key={item.href}>
                <Link href={`${item.href}${qs}`} onClick={() => setMoreOpen(false)} className="flex items-center gap-3 rounded-field px-3 py-3 text-sm aria-[current=page]:text-primary" aria-current={isActive(item.href) ? "page" : undefined}>
                  <item.icon className="size-5" strokeWidth={1.5} aria-hidden />
                  {item.label}
                </Link>
              </li>
            ))}
            {logoutHref && (
              <li className="flex items-center justify-between border-t border-border px-3 pt-3 pb-1 text-xs text-muted-foreground">
                <Link href={`${base}/account${qs}`} onClick={() => setMoreOpen(false)} className="hover:text-primary">{userName} · حسابي</Link>
                <LogoutButton href={logoutHref} />
              </li>
            )}
          </ul>
        )}
        <ul className="grid grid-cols-5">
          {tabs.map((item) => (
            <li key={item.href}>
              <Link
                href={`${item.href}${qs}`}
                aria-current={isActive(item.href) ? "page" : undefined}
                className="relative flex flex-col items-center gap-1 py-2.5 text-[11px] text-muted-foreground aria-[current=page]:text-primary"
              >
                <item.icon className="size-5" strokeWidth={1.5} aria-hidden />
                {item.label}
                {!!item.badge && (
                  <span className="absolute top-1.5 left-1/2 ms-3 rounded-full bg-accent px-1.5 text-[10px] leading-4 text-primary-foreground">{item.badge}</span>
                )}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              className={`flex w-full flex-col items-center gap-1 py-2.5 text-[11px] ${more.some((m) => isActive(m.href)) ? "text-primary" : "text-muted-foreground"}`}
            >
              <Ellipsis className="size-5" strokeWidth={1.5} aria-hidden />
              المزيد
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

// A form, not a link: Next.js prefetches links, and a prefetched logout would sign her out by itself.
function LogoutButton({ href }: { href: string }) {
  return (
    <form action={href} method="post">
      <button type="submit" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive">
        <LogOut className="size-3.5" strokeWidth={1.5} aria-hidden />
        خروج
      </button>
    </form>
  );
}
