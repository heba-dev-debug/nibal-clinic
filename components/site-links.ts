// Main menu: sections of the home page (D-23).
export const NAV_LINKS = [
  { href: "/#services", label: "الخدمات" },
  { href: "/#clinics", label: "عياداتنا" },
  { href: "/#about", label: "من نحن" },
  { href: "/#contact", label: "التواصل" },
] as const;

export const BOOK_HREF = "/book";

export const WHATSAPP_GREETING = "مرحبًا، أودّ الاستفسار عن موعد في عيادة نبال محاسنة.";

// wa.me wants the number without "+" (D-15 numbers always carry the country code).
export function whatsappUrl(number: string, text?: string): string {
  const url = `https://wa.me/${number.replace(/\D/g, "")}`;
  return text ? `${url}?text=${encodeURIComponent(text)}` : url;
}
