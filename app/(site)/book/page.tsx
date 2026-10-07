import type { Metadata } from "next";
import BookingSteps from "@/components/booking/BookingSteps";
// MOCK until #25 and #80: then all from "@/lib/queries"
import { getClinics } from "@/lib/mocks/clinics";
import { getServices } from "@/lib/mocks/services";
import { getDoctors, getVisitingDays } from "@/lib/mocks/doctors";

export const metadata: Metadata = {
  title: "طلب موعد | نبال محاسنة",
  description: "اختر العيادة والخدمة والوقت المناسب، وتؤكّد الدكتورة طلبك.",
};

export default async function BookPage({ searchParams }: PageProps<"/book">) {
  const { clinic, service } = await searchParams;
  const [clinics, services, doctors] = await Promise.all([getClinics(), getServices(), getDoctors()]);
  // Services done by a visiting doctor are bookable only on their visit days (D-28).
  const visiting = Object.fromEntries(
    (await Promise.all(services.map(async (s) => [s.id, await getVisitingDays({ serviceId: s.id })] as const))).filter(([, days]) => days.length > 0),
  );

  return (
    <section className="page-container max-w-2xl pt-28 pb-20 sm:pt-32">
      <BookingSteps
        clinics={clinics}
        services={services}
        doctors={doctors}
        visiting={visiting}
        initialClinic={typeof clinic === "string" ? clinic : undefined}
        initialService={typeof service === "string" ? service : undefined}
      />
    </section>
  );
}
