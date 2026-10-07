import type { Metadata } from "next";
import BookingSteps from "@/components/booking/BookingSteps";
// MOCK until #25 and #80: then all from "@/lib/queries"
import { getClinics } from "@/lib/mocks/clinics";
import { getServices } from "@/lib/mocks/services";
import { getDoctors } from "@/lib/mocks/doctors";

export const metadata: Metadata = {
  title: "طلب موعد | نبال محاسنة",
  description: "اختر العيادة والخدمة والوقت المناسب، وتؤكّد الدكتورة طلبك.",
};

export default async function BookPage({ searchParams }: PageProps<"/book">) {
  const { clinic, service } = await searchParams;
  const [clinics, services, doctors] = await Promise.all([getClinics(), getServices(), getDoctors()]);

  return (
    <section className="page-container max-w-2xl pt-28 pb-20 sm:pt-32">
      <BookingSteps
        clinics={clinics}
        services={services}
        doctors={doctors}
        initialClinic={typeof clinic === "string" ? clinic : undefined}
        initialService={typeof service === "string" ? service : undefined}
      />
    </section>
  );
}
