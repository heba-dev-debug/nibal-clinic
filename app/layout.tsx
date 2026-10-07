import type { Metadata } from "next";
import { Amiri, Tajawal } from "next/font/google";
import { SITE_URL } from "@/components/site-links";
import "./globals.css";

// Headings and the clinic name (D-24)
const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

// Everything else (D-24)
const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "700"],
  variable: "--font-tajawal",
  display: "swap",
});

const description = "عيادة نبال محاسنة لطبّ وتجميل الأسنان في جنين: دير أبو ضعيف والمغيّر. اطلب موعدك أونلاين.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "نبال محاسنة | طبّ وتجميل الأسنان",
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ar_PS",
    siteName: "نبال محاسنة",
    title: "نبال محاسنة | عناية هادئة، وابتسامة أجمل",
    description,
    images: [{ url: "/images/clinic-interior.webp", width: 1920, height: 1200, alt: "غرفة العلاج في عيادة نبال محاسنة" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${amiri.variable} ${tajawal.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
