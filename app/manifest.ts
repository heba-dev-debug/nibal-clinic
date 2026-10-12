import type { MetadataRoute } from "next";

// "Add to home screen" for patients: the site opens like an app (task 3.6). The dashboard has its own
// (public/admin.webmanifest), so the doctor's app opens straight on the dashboard.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "عيادة الدكتورة نبال محاسنة",
    short_name: "عيادة نبال",
    description: "طبّ وتجميل الأسنان في جنين: دير أبو ضعيف والمغيّر. اطلب موعدك.",
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F4F8F6",
    theme_color: "#344B40",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
