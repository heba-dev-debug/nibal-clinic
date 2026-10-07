import Header from "@/components/Header";
import Footer from "@/components/Footer";
import NotFoundContent from "@/components/NotFoundContent";
import { getSettings } from "@/lib/mocks/settings"; // MOCK until #25: then "@/lib/queries"

// URLs that match no route render outside app/(site)/layout.tsx, so this page brings its own header and footer.
export default async function NotFound() {
  const settings = await getSettings();
  return (
    <>
      <Header name={settings.name} />
      <main className="flex flex-1 flex-col">
        <NotFoundContent />
      </main>
      <Footer name={settings.name} />
    </>
  );
}
