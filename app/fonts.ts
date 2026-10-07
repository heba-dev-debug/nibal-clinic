import { Amiri, Tajawal } from "next/font/google";

// Shared by app/layout.tsx and app/global-error.tsx (which replaces the root layout and brings its own <html>).

// Headings and the clinic name (D-24)
export const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

// Everything else (D-24)
export const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "700"],
  variable: "--font-tajawal",
  display: "swap",
});

export const fontClasses = `${amiri.variable} ${tajawal.variable}`;
