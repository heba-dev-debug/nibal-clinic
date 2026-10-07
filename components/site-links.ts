// Main menu: sections of the home page (D-23).
export const NAV_LINKS = [
  { href: "/#services", label: "الخدمات" },
  { href: "/#clinics", label: "عياداتنا" },
  { href: "/cases", label: "حالاتنا" },
  { href: "/#about", label: "من نحن" },
  { href: "/#contact", label: "التواصل" },
] as const;

// Public address of the site, for the sitemap, canonical links and Google data. A sets NEXT_PUBLIC_SITE_URL at launch (7.3).
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const BOOK_HREF = "/book";

// sessionStorage key: the contact form on the home page hands the name and phone to /book (D-22).
export const BOOKING_CONTACT_KEY = "nc:booking-contact";

// sessionStorage key: /book hands the request summary to /book/done.
export const LAST_REQUEST_KEY = "nc:last-request";

export const WHATSAPP_GREETING = "مرحبًا، أودّ الاستفسار عن موعد في عيادة نبال محاسنة.";

// wa.me wants the number without "+" (D-15 numbers always carry the country code).
export function whatsappUrl(number: string, text?: string): string {
  const url = `https://wa.me/${number.replace(/\D/g, "")}`;
  return text ? `${url}?text=${encodeURIComponent(text)}` : url;
}
