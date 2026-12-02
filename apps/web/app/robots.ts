import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// The exporter and farmer sections sit behind sign-in; only the public pages are for search.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/eksportir", "/petani"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
