import type { Metadata } from "next";
import AppointmentCard from "@/components/account/AppointmentCard";
import SignOutButton from "@/components/account/SignOutButton";
import { ButtonLink } from "@/components/Button";
import { Eyebrow } from "@/components/SectionHeading";
import { BOOK_HREF } from "@/components/site-links";
import { redirect } from "next/navigation";
import { getMyAppointments, getViewer } from "@/lib/queries";

export const metadata: Metadata = { title: "مواعيدي | نبال محاسنة", robots: { index: false } };

const UPCOMING = ["proposed", "requested", "confirmed"];

// Task 4.3: the signed-in patient's own appointments (RLS). A visitor signs in first and comes back here.
// Staff who sign in from the site's login land here too: their place is the dashboard.
export default async function AccountPage() {
  const viewer = await getViewer();
  if (viewer.kind === "guest") redirect("/account/login?next=/account");
  if (viewer.kind === "staff") redirect("/admin");
  const appointments = await getMyAppointments();
  const upcoming = appointments
    .filter((a) => UPCOMING.includes(a.status))
    // a proposed time waits for the patient, so it goes first; then by date
    .sort((a, b) => Number(b.status === "proposed") - Number(a.status === "proposed") || a.startsAt.localeCompare(b.startsAt));
  const past = appointments.filter((a) => !UPCOMING.includes(a.status)).sort((a, b) => b.startsAt.localeCompare(a.startsAt));

  return (
    <section className="page-container max-w-3xl pt-28 pb-20 sm:pt-32">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>حسابي</Eyebrow>
          <h1 className="text-4xl">مواعيدي</h1>
        </div>
        <div className="flex items-center gap-5">
          <SignOutButton />
          <ButtonLink href={BOOK_HREF} arrow>
            طلب موعد جديد
          </ButtonLink>
        </div>
      </div>

      {appointments.length === 0 ? (
        <div className="rounded-card border border-border/70 bg-card p-8 text-center">
          <p className="text-muted-foreground">لا توجد مواعيد بعد.</p>
          <ButtonLink href={BOOK_HREF} arrow className="mt-5">
            احجز موعدك
          </ButtonLink>
        </div>
      ) : (
        <>
          <h2 className="mb-4 font-sans text-sm font-medium text-muted-foreground">القادمة</h2>
          {upcoming.length === 0 ? (
            <p className="mb-10 text-sm text-muted-foreground">لا توجد مواعيد قادمة.</p>
          ) : (
            <div className="mb-12 flex flex-col gap-4">
              {upcoming.map((a) => (
                <AppointmentCard key={a.id} appointment={a} />
              ))}
            </div>
          )}
          {past.length > 0 && (
            <>
              <h2 className="mb-4 font-sans text-sm font-medium text-muted-foreground">السابقة</h2>
              <div className="flex flex-col gap-4 opacity-90">
                {past.map((a) => (
                  <AppointmentCard key={a.id} appointment={a} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
