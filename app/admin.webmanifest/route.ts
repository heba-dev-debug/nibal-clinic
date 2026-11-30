// The dashboard's own "app" (the doctor's home screen opens straight on /admin, and iPhone needs it for
// notifications). Built from lib/brand.ts so another copy of the system shows its own name.
import { BRAND } from "@/lib/brand";

export const dynamic = "force-static";

export function GET() {
  const icons = BRAND.icons;
  return Response.json(
    {
      name: `لوحة ${BRAND.clinic}`,
      short_name: "لوحة العيادة",
      description: "طلبات المواعيد والمرضى والإشعارات",
      lang: "ar",
      dir: "rtl",
      id: "/admin",
      start_url: "/admin",
      scope: "/",
      display: "standalone",
      background_color: "#F4F8F6",
      theme_color: "#344B40",
      icons: [
        { src: `${icons}/icon-192.png`, sizes: "192x192", type: "image/png" },
        { src: `${icons}/icon-512.png`, sizes: "512x512", type: "image/png" },
        { src: `${icons}/icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "content-type": "application/manifest+json" } },
  );
}
