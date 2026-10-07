import type { MetadataRoute } from "next";
import { SITE_URL } from "@/components/site-links";
import { getServices } from "@/lib/mocks/services"; // MOCK until #25: then "@/lib/queries"

// Task 2.9: the public pages Google should know about.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const services = await getServices();
  return [
    { url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/book`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/cases`, changeFrequency: "weekly", priority: 0.7 },
    ...services.map((s) => ({ url: `${SITE_URL}/services/${s.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
