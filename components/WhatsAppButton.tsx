import WhatsAppIcon from "./WhatsAppIcon";
import { WHATSAPP_GREETING, whatsappUrl } from "./site-links";

// Floating WhatsApp button on larger screens. On phones it lives in the bottom bar (BookButton).
export default function WhatsAppButton({ number }: { number: string }) {
  return (
    <a
      href={whatsappUrl(number, WHATSAPP_GREETING)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل معنا عبر واتساب"
      className="fixed bottom-6 left-6 z-20 hidden size-13 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition-colors hover:bg-primary-deep md:grid"
    >
      <WhatsAppIcon className="size-6" />
    </a>
  );
}
