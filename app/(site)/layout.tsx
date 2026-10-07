import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import BookButton from "@/components/BookButton";
import { getSettings } from "@/lib/mocks/settings"; // MOCK until #25: then "@/lib/queries"

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const settings = await getSettings();

  return (
    <>
      <Header name={settings.name} />
      <main className="flex flex-1 flex-col">{children}</main>
      <Footer name={settings.name} />
      <WhatsAppButton number={settings.whatsapp} />
      <BookButton whatsapp={settings.whatsapp} />
    </>
  );
}
