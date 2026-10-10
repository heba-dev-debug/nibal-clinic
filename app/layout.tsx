import type { Metadata } from "next";
import { SITE_URL } from "@/components/site-links";
import { fontClasses } from "./fonts";
import "./globals.css";

const description = "عيادة الدكتورة نبال محاسنة لطبّ وتجميل الأسنان في جنين: دير أبو ضعيف والمغيّر. اطلب موعدك أونلاين.";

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
    images: [{ url: "/images/clinic-interior.webp", width: 1920, height: 1200, alt: "غرفة العلاج في عيادة الدكتورة نبال محاسنة" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${fontClasses} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
