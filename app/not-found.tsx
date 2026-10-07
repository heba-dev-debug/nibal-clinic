import Header from "@/components/Header";
import Footer from "@/components/Footer";
import NotFoundContent from "@/components/NotFoundContent";
import { getSettings } from "@/lib/mocks/settings"; // MOCK until #25: then "@/lib/queries"
import { getAnnouncement } from "@/lib/mocks/admin-tools"; // MOCK until #95

// URLs that match no route render outside app/(site)/layout.tsx, so this page brings its own header and footer.
export default async function NotFound() {
  const [settings, announcement] = await Promise.all([getSettings(), getAnnouncement()]);
  return (
    <>
      <Header name={settings.name} announcement={announcement?.text} />
      <main className="flex flex-1 flex-col">
        <NotFoundContent />
      </main>
      <Footer name={settings.name} whatsapp={settings.whatsapp} phone={settings.phones[0]} />
    </>
  );
}
