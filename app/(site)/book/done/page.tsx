import type { Metadata } from "next";
import RequestDone from "@/components/booking/RequestDone";
import { getSettings } from "@/lib/mocks/settings"; // MOCK until #25: then "@/lib/queries"

export const metadata: Metadata = {
  title: "وصلنا طلبك | نبال محاسنة",
  robots: { index: false },
};

export default async function BookDonePage({ searchParams }: PageProps<"/book/done">) {
  const { n } = await searchParams;
  const settings = await getSettings();
  const number = typeof n === "string" && /^\d+$/.test(n) ? n : null;

  return (
    <section className="page-container max-w-2xl pt-32 pb-20">
      <RequestDone number={number} whatsapp={settings.whatsapp} />
    </section>
  );
}
