import type { MetadataRoute } from "next";
import { SITE_URL } from "@/components/site-links";

// Task 2.9: private pages (dashboard, accounts, request links) stay out of search results.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/book/done", "/book/proposal", "/a/", "/dev"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
