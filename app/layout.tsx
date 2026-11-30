import type { Metadata } from "next";
import { SITE_URL } from "@/components/site-links";
import { fontClasses } from "./fonts";
import "./globals.css";
import { BRAND } from "@/lib/brand";

const description = `${BRAND.clinic} لطبّ وتجميل الأسنان ${BRAND.place}. اطلب موعدك أونلاين.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${BRAND.name} | طبّ وتجميل الأسنان`,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ar_PS",
    siteName: BRAND.name,
    title: `${BRAND.name} | عناية هادئة، وابتسامة أجمل`,
    description,
    images: [{ url: "/images/clinic-interior.webp", width: 1920, height: 1200, alt: `غرفة العلاج في ${BRAND.clinic}` }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${fontClasses} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
