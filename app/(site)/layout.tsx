import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import BookButton from "@/components/BookButton";
import { getSettings } from "@/lib/mocks/settings"; // MOCK until #25: then "@/lib/queries"
import { getAnnouncement } from "@/lib/mocks/admin-tools"; // MOCK until #95

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const [settings, announcement] = await Promise.all([getSettings(), getAnnouncement()]);

  return (
    <>
      <Header name={settings.name} announcement={announcement?.text} />
      <main className="flex flex-1 flex-col">{children}</main>
      <Footer name={settings.name} whatsapp={settings.whatsapp} phone={settings.phones[0]} />
      <WhatsAppButton number={settings.whatsapp} />
      <BookButton whatsapp={settings.whatsapp} />
    </>
  );
}
